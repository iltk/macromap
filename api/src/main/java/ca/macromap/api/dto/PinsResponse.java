package ca.macromap.api.dto;

import ca.macromap.api.entity.Restaurant;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

/**
 * Everything the map draws: each chain's details once, and every location as just its position and hours.
 * Sending the chain's name, colour and logo with each of 5,000 locations used to make this twice as big.
 */
public record PinsResponse(List<Chain> chains, List<LocationPin> locations) {

    public record Chain(Long restaurantId, String slug, String name, String category, String brandColor, String logoUrl) {}

    public record LocationPin(
            UUID id,
            Long restaurantId,
            BigDecimal latitude,
            BigDecimal longitude,
            /* raw OpenStreetMap opening_hours, null when unknown */
            String openingHours
    ) {}

    public static PinsResponse from(List<Restaurant> restaurants, List<LocationPin> locations) {
        List<Chain> chains = restaurants.stream()
                .sorted(Comparator.comparing(Restaurant::getSlug))
                .map(r -> new Chain(r.getId(), r.getSlug(), r.getName(), r.getCategory(), r.getBrandColor(), r.getLogoUrl()))
                .toList();
        return new PinsResponse(chains, locations);
    }
}
