package ca.macromap.api.controller;

import ca.macromap.api.dto.LocationDetails;
import ca.macromap.api.dto.RestaurantMenu;
import ca.macromap.api.dto.MapPins;
import ca.macromap.api.dto.RestaurantSummary;
import ca.macromap.api.dto.SearchResponse;
import ca.macromap.api.search.SearchService;
import ca.macromap.api.service.RestaurantService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class RestaurantController {

    private final RestaurantService restaurantService;
    private final SearchService searchService;

    public RestaurantController(RestaurantService restaurantService, SearchService searchService) {
        this.restaurantService = restaurantService;
        this.searchService = searchService;
    }

    @GetMapping("/pins/{x}/{y}")
    public List<MapPins.Pin> getPinsInCell(@PathVariable int x, @PathVariable int y) {
        return restaurantService.getPinsInCell(x, y);
    }

    @GetMapping("/pins/overview")
    public List<MapPins.OverviewCell> getOverview() {
        return restaurantService.getOverview();
    }

    @GetMapping("/restaurants/{slug}/nearest")
    public List<MapPins.NearbyPin> getNearest(@PathVariable String slug, @RequestParam double lat, @RequestParam double lng,
                                              @RequestParam(defaultValue = "20") int limit) {
        return restaurantService.getNearest(slug, lat, lng, limit);
    }

    @GetMapping("/restaurants")
    public List<RestaurantSummary> getAllRestaurants() {
        return restaurantService.getAllRestaurants();
    }

    @GetMapping("/restaurants/{slug}")
    public RestaurantMenu getRestaurantMenu(@PathVariable String slug) {
        return restaurantService.getRestaurantMenu(slug);
    }

    @GetMapping("/locations/{id}")
    public LocationDetails getLocation(@PathVariable UUID id) {
        return restaurantService.getLocationDetails(id);
    }

    @GetMapping("/search")
    public SearchResponse search(@RequestParam(name = "q", defaultValue = "") String q) {
        return searchService.search(q);
    }
}
