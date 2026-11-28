package ca.macromap.api.repository;

/** One row of the overview query: a chain's locations in one map cell. */
public interface OverviewRow {
    Long getRestaurantId();

    Double getLatitude();

    Double getLongitude();

    Long getCount();
}
