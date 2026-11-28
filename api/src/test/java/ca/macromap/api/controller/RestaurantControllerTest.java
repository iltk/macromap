package ca.macromap.api.controller;

import ca.macromap.api.dto.LocationDetails;
import ca.macromap.api.dto.MenuItemDto;
import ca.macromap.api.dto.RestaurantMenu;
import ca.macromap.api.dto.MapPins;
import ca.macromap.api.dto.RestaurantSummary;
import ca.macromap.api.dto.SearchResponse;
import ca.macromap.api.exception.BadRequestException;
import ca.macromap.api.exception.NotFoundException;
import ca.macromap.api.search.SearchService;
import ca.macromap.api.service.RestaurantService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import ca.macromap.api.config.CatalogCacheConfig;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RestaurantController.class)
@Import(CatalogCacheConfig.class)
class RestaurantControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    RestaurantService service;

    @MockitoBean
    SearchService searchService;

    private static final UUID LOC_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    @Test
    void pinsComeOneCellAtATime() throws Exception {
        when(service.getPinsInCell(-159, 87)).thenReturn(List.of(
                new MapPins.Pin(LOC_ID, 1L, new BigDecimal("43.648832"), new BigDecimal("-79.372345"), "24/7")));

        mvc.perform(get("/api/pins/-159/87"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(LOC_ID.toString()))
                .andExpect(jsonPath("$[0].restaurantId").value(1))
                .andExpect(jsonPath("$[0].latitude").value(43.648832))
                .andExpect(jsonPath("$[0].openingHours").value("24/7"));
    }

    @Test
    void catalogResponsesCarryAnEtagAndMaxAge() throws Exception {
        when(service.getPinsInCell(0, 0)).thenReturn(List.of());
        mvc.perform(get("/api/pins/0/0"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "public, max-age=300"))
                .andExpect(header().exists("ETag"));
    }

    @Test
    void cellOffTheMapIs400() throws Exception {
        when(service.getPinsInCell(9999, 0)).thenThrow(new BadRequestException("off the map"));
        mvc.perform(get("/api/pins/9999/0")).andExpect(status().isBadRequest());
    }

    @Test
    void overviewIsNotTreatedAsACell() throws Exception {
        when(service.getOverview()).thenReturn(List.of(new MapPins.OverviewCell(1L, 43.7, -79.4, 12)));
        mvc.perform(get("/api/pins/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].count").value(12));
    }

    @Test
    void nearestNeedsAPosition() throws Exception {
        mvc.perform(get("/api/restaurants/aw/nearest")).andExpect(status().isBadRequest());
        when(service.getNearest("aw", 43.6, -79.4, 20)).thenReturn(List.of(
                new MapPins.NearbyPin(LOC_ID, new BigDecimal("43.6"), new BigDecimal("-79.4"), 120.5)));
        mvc.perform(get("/api/restaurants/aw/nearest").param("lat", "43.6").param("lng", "-79.4"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].distanceMeters").value(120.5));
    }

    @Test
    void locationDetailsIncludesMenu() throws Exception {
        MenuItemDto item = new MenuItemDto(UUID.randomUUID(), "Teen Burger", "Beef burger with bacon", "Burger", null, new BigDecimal("250"), 500,
                new BigDecimal("27"), new BigDecimal("36"), new BigDecimal("30"), false, false, "/images/menu/aw/teen.jpg");
        when(service.getLocationDetails(LOC_ID)).thenReturn(new LocationDetails(
                LOC_ID, 1L, "aw", "A&W", "restaurant", "#e36b0a", null, "https://web.aw.ca/", "85 Front Street East, Toronto, ON",
                "Toronto", null, "24/7", new BigDecimal("43.648832"), new BigDecimal("-79.372345"), List.of(item)));

        mvc.perform(get("/api/locations/{id}", LOC_ID))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("A&W"))
                .andExpect(jsonPath("$.openingHours").value("24/7"))
                .andExpect(jsonPath("$.menu[0].name").value("Teen Burger"))
                .andExpect(jsonPath("$.menu[0].calories").value(500))
                .andExpect(jsonPath("$.menu[0].imageUrl").value("/images/menu/aw/teen.jpg"));
    }

    @Test
    void restaurantDirectoryListsSummaries() throws Exception {
        when(service.getAllRestaurants()).thenReturn(List.of(
                new RestaurantSummary(1L, "aw", "A&W", "restaurant", "Burgers", "#e36b0a", "/logos/aw.svg", 68L, 53L,
                        35, new BigDecimal("56"))));

        mvc.perform(get("/api/restaurants"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("aw"))
                .andExpect(jsonPath("$[0].locationCount").value(68))
                .andExpect(jsonPath("$[0].lightestCalories").value(35))
                .andExpect(jsonPath("$[0].logoUrl").value("/logos/aw.svg"));
    }

    @Test
    void restaurantMenuBySlug() throws Exception {
        when(service.getRestaurantMenu("aw")).thenReturn(new RestaurantMenu(
                1L, "aw", "A&W", "restaurant", "Burgers", "#e36b0a", null, "https://web.aw.ca/",
                "A&W Canada nutrition guide", null, false, 68, List.of()));

        mvc.perform(get("/api/restaurants/aw"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("A&W"))
                .andExpect(jsonPath("$.locationCount").value(68));
    }

    @Test
    void unknownRestaurantIs404() throws Exception {
        when(service.getRestaurantMenu("nope")).thenThrow(new NotFoundException("nope"));
        mvc.perform(get("/api/restaurants/nope")).andExpect(status().isNotFound());
    }

    @Test
    void unknownLocationIs404() throws Exception {
        when(service.getLocationDetails(any())).thenThrow(new NotFoundException("nope"));

        mvc.perform(get("/api/locations/{id}", LOC_ID)).andExpect(status().isNotFound());
    }

    @Test
    void malformedLocationIdIs400() throws Exception {
        mvc.perform(get("/api/locations/not-a-uuid")).andExpect(status().isBadRequest());
    }

    @Test
    void searchPassesQueryThrough() throws Exception {
        when(searchService.search("teen")).thenReturn(new SearchResponse(
                List.of(),
                List.of(new SearchResponse.MenuItemHit(UUID.randomUUID(), 1L, "aw", "A&W", "Teen Burger", null, 500, new BigDecimal("27"), null))));

        mvc.perform(get("/api/search").param("q", "teen"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].restaurantSlug").value("aw"))
                .andExpect(jsonPath("$.restaurants").isEmpty());
    }
}
