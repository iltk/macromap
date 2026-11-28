package ca.macromap.api.dto;

import java.time.LocalDate;

import ca.macromap.api.entity.Restaurant;

import java.util.List;

/** A chain's full menu page. */
public record RestaurantMenu(
        Long restaurantId,
        String slug,
        String name,
        String category,
        String description,
        String brandColor,
        String logoUrl,
        String website,
        /* the nutrition guide the menu comes from, its date, and whether it's a third-party copy */
        String source,
        LocalDate sourceDate,
        boolean thirdParty,
        long locationCount,
        List<MenuItemDto> menu
) {
    public static RestaurantMenu from(Restaurant r, long locationCount, List<MenuItemDto> menu) {
        return new RestaurantMenu(r.getId(), r.getSlug(), r.getName(), r.getCategory(), r.getDescription(),
                r.getBrandColor(), r.getLogoUrl(), r.getWebsite(), r.getSource(), r.getSourceDate(), r.isThirdParty(), locationCount, menu);
    }
}
