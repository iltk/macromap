package ca.macromap.api.dto;

import ca.macromap.api.entity.MenuItem;


import java.math.BigDecimal;
import java.util.UUID;

public record MenuItemDto(
        UUID id,
        String name,
        String description,
        String menuCategory,
        /* "Small", "Large" etc. when the dish comes in sizes */
        String size,
        BigDecimal servingG,
        Integer calories,
        BigDecimal protein,
        BigDecimal carbs,
        BigDecimal fat,
        /* the source's numbers don't add up */
        boolean needsCheck,
        /* a whole pizza, platter or family pack */
        boolean shareable,
        String imageUrl
) {
    public static MenuItemDto from(MenuItem m) {
        return new MenuItemDto(m.getId(), m.getName(), m.getDescription(), m.getMenuCategory(), m.getSizeLabel(), m.getServingG(),
                m.getCalories(), m.getProtein(), m.getCarbs(), m.getFat(), m.isNeedsCheck(), m.isShareable(), m.getImageUrl());
    }
}
