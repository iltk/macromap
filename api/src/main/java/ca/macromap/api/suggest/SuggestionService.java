package ca.macromap.api.suggest;

import ca.macromap.api.dto.MenuItemDto;
import ca.macromap.api.dto.SuggestionResponse;
import ca.macromap.api.dto.SuggestionResponse.ComboSuggestion;
import ca.macromap.api.dto.SuggestionResponse.ItemSuggestion;
import ca.macromap.api.dto.SuggestionResponse.NearbyLocation;
import ca.macromap.api.dto.SuggestionResponse.RestaurantRef;
import ca.macromap.api.entity.MenuItem;
import ca.macromap.api.entity.Restaurant;
import ca.macromap.api.entity.RestaurantLocation;
import ca.macromap.api.repository.MenuItemRepository;
import ca.macromap.api.repository.RestaurantLocRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class SuggestionService {

    static final int LOCATIONS_PER_CHAIN = 3;
    static final int MAX_COMBOS_PER_CHAIN = 2;

    private final MenuItemRepository menuItems;
    private final RestaurantLocRepository locations;

    public SuggestionService(MenuItemRepository menuItems, RestaurantLocRepository locations) {
        this.menuItems = menuItems;
        this.locations = locations;
    }

    public SuggestionResponse suggest(SuggestionQuery q) {
        Remaining r = q.remaining();
        if (r.calories() != null && r.calories() < 50) {
            return new SuggestionResponse(List.of(), List.of()); // the day's calories are used up
        }

        if (q.proteinTopUp() && (r.protein() == null || r.protein() <= 0)) {
            return new SuggestionResponse(List.of(), List.of()); // protein target already reached
        }
        Map<Long, List<NearbyLocation>> nearby = q.lat() != null && q.lng() != null ? nearbyByChain(q) : null;

        Map<Restaurant, List<MenuItem>> byChain = menuItems.findAllWithRestaurant().stream()
                .filter(m -> q.slug() == null || q.slug().equals(m.getRestaurant().getSlug()))
                .filter(m -> nearby == null || nearby.containsKey(m.getRestaurant().getId()))
                .filter(m -> SuggestionScorer.eligible(m, q.avoid()))
                .collect(Collectors.groupingBy(MenuItem::getRestaurant, LinkedHashMap::new, Collectors.toList()));

        List<ItemSuggestion> items = new ArrayList<>();
        List<ComboSuggestion> combos = new ArrayList<>();

        byChain.forEach((restaurant, menu) -> {
            RestaurantRef ref = ref(restaurant);
            List<NearbyLocation> locs = nearby == null ? List.of() : nearby.get(restaurant.getId());

            for (MenuItem m : menu) {
                if (SuggestionScorer.fitsCalories(m.getCalories(), r)) {
                    double score = q.proteinTopUp()
                            ? SuggestionScorer.topUpScore(m, r.protein())
                            : SuggestionScorer.score(List.of(m), r);
                    if (score > 0) items.add(new ItemSuggestion(MenuItemDto.from(m), ref, round(score), locs));
                }
            }
            if (q.proteinTopUp()) return; // single items only

            List<ComboSuggestion> chainCombos = new ArrayList<>();
            // Classify each item once (regex work), instead of once per pair
            List<Candidate> mains = new ArrayList<>();
            List<Candidate> sides = new ArrayList<>();
            for (int i = 0; i < menu.size(); i++) {
                MenuItem m = menu.get(i);
                if (SuggestionScorer.condiment(m)) continue;
                Candidate c = new Candidate(m, i, SuggestionScorer.baseName(m.getName()), m.getCalories() == null ? 0 : m.getCalories());
                (SuggestionScorer.sideLike(m) ? sides : mains).add(c);
            }
            // A combo is always one main + one side, and sides sorted by calories let us stop early
            sides.sort(Comparator.comparingDouble(Candidate::calories));
            List<ScoredPair> scored = new ArrayList<>();
            for (Candidate main : mains) {
                for (Candidate side : sides) {
                    double cal = main.calories() + side.calories();
                    if (!SuggestionScorer.fitsCalories(cal, r)) break; // every later side is bigger
                    if (main.base().equals(side.base())) continue;
                    // keep the menu order inside the pair, as the response always had
                    List<MenuItem> pair = main.index() < side.index() ? List.of(main.item(), side.item()) : List.of(side.item(), main.item());
                    double score = SuggestionScorer.score(pair, r);
                    if (score <= 0) continue; // same rule as single items
                    scored.add(new ScoredPair(pair, cal, round(score), Math.min(main.index(), side.index()), Math.max(main.index(), side.index())));
                }
            }
            // Build response objects only for the few pairs that will be returned
            // ties break by menu order, the order the old all-pairs loop produced
            scored.sort(Comparator.comparingDouble(ScoredPair::score).reversed()
                    .thenComparingInt(ScoredPair::first).thenComparingInt(ScoredPair::second));
            for (ScoredPair sp : scored.subList(0, Math.min(MAX_COMBOS_PER_CHAIN, scored.size()))) {
                List<MenuItem> pair = sp.items();
                chainCombos.add(new ComboSuggestion(
                        pair.stream().map(MenuItemDto::from).toList(), ref, (int) sp.calories(),
                        dec(SuggestionScorer.sumDecimal(pair, MenuItem::getProtein)),
                        dec(SuggestionScorer.sumDecimal(pair, MenuItem::getCarbs)),
                        dec(SuggestionScorer.sumDecimal(pair, MenuItem::getFat)),
                        sp.score(), locs));
            }
            chainCombos.sort(Comparator.comparingDouble(ComboSuggestion::score).reversed());
            combos.addAll(chainCombos.stream().limit(MAX_COMBOS_PER_CHAIN).toList());
        });

        Comparator<ItemSuggestion> itemOrder = Comparator.comparingDouble(ItemSuggestion::score).reversed()
                .thenComparing(s -> distance(s.locations()));
        Comparator<ComboSuggestion> comboOrder = Comparator.comparingDouble(ComboSuggestion::score).reversed()
                .thenComparing(s -> distance(s.locations()));

        return new SuggestionResponse(
                items.stream().sorted(itemOrder).limit(q.limit()).toList(),
                combos.stream().sorted(comboOrder).limit(Math.max(1, q.limit() / 2)).toList());
    }

    private record Candidate(MenuItem item, int index, String base, double calories) {
    }

    private record ScoredPair(List<MenuItem> items, double calories, double score, int first, int second) {
    }

    /** Nearest few locations of each chain within the radius, keyed by restaurant id. */
    private Map<Long, List<NearbyLocation>> nearbyByChain(SuggestionQuery q) {
        Map<Long, List<NearbyLocation>> out = new HashMap<>();
        for (RestaurantLocation l : locations.findAllWithRestaurant()) {
            int d = (int) Math.round(haversineMeters(q.lat(), q.lng(), l.getLatitude().doubleValue(), l.getLongitude().doubleValue()));
            if (d > q.radiusKm() * 1000) continue;
            out.computeIfAbsent(l.getRestaurant().getId(), k -> new ArrayList<>())
                    .add(new NearbyLocation(l.getId(), l.getAddress(), l.getLatitude(), l.getLongitude(), d, l.getOpeningHours()));
        }
        out.replaceAll((k, list) -> list.stream()
                .sorted(Comparator.comparingInt(NearbyLocation::distanceMeters))
                .limit(LOCATIONS_PER_CHAIN).toList());
        return out;
    }

    static double haversineMeters(double lat1, double lng1, double lat2, double lng2) {
        double R = 6_371_000;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double h = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * R * Math.asin(Math.sqrt(h));
    }

    private static int distance(List<NearbyLocation> locs) {
        return locs.isEmpty() ? Integer.MAX_VALUE : locs.get(0).distanceMeters();
    }

    private static RestaurantRef ref(Restaurant r) {
        return new RestaurantRef(r.getId(), r.getSlug(), r.getName(), r.getCategory(), r.getBrandColor(), r.getLogoUrl());
    }

    private static double round(double v) {
        return Math.round(v * 1000) / 1000.0;
    }

    private static BigDecimal dec(double v) {
        return BigDecimal.valueOf(v).setScale(1, RoundingMode.HALF_UP);
    }
}
