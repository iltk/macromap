package ca.macromap.api.repository;

import java.math.BigDecimal;
import java.util.UUID;

/** One location returned by the PostGIS nearby query, with its distance from the viewer. */
public interface NearbyLocationRow {
    UUID getId();

    Long getRestaurantId();

    String getAddress();

    BigDecimal getLatitude();

    BigDecimal getLongitude();

    Double getDistanceMeters();

    String getOpeningHours();
}
