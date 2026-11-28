package ca.macromap.api.dto;

import java.math.BigDecimal;

/**
 * One row in the restaurant directory.
 *
 * @param lightestCalories lowest-calorie item on the menu (null when there's no nutrition data)
 * @param topProtein       highest protein (g) of any single item
 */
public record RestaurantSummary(
        Long restaurantId,
        String slug,
        String name,
        String category,
        String description,
        String brandColor,
        String logoUrl,
        Long locationCount,
        Long menuItemCount,
        Integer lightestCalories,
        BigDecimal topProtein
) {}
