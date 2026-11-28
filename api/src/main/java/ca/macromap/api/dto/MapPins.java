package ca.macromap.api.dto;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * What the map loads, in pieces. The map is cut into square cells of {@link #CELL_DEGREES} and the browser
 * asks only for the cells on screen; zoomed out too far for that, it draws {@link OverviewCell} counts instead.
 * Chain names, colours and logos come from GET /api/restaurants, so pins carry only an id.
 */
public final class MapPins {

    /** Cell size in degrees. The web app uses the same value (web/src/utils/cells.ts). */
    public static final double CELL_DEGREES = 0.5;

    private MapPins() {}

    public record Pin(UUID id, Long restaurantId, BigDecimal latitude, BigDecimal longitude,
                      /* raw OpenStreetMap opening_hours, null when unknown */ String openingHours) {}

    /** How many locations one chain has in one cell, placed at their average position. */
    public record OverviewCell(Long restaurantId, double latitude, double longitude, long count) {}

    /** A location of one chain and how far it is from the point asked about. */
    public record NearbyPin(UUID id, BigDecimal latitude, BigDecimal longitude, double distanceMeters) {}
}
