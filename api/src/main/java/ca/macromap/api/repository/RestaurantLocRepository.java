package ca.macromap.api.repository;

import ca.macromap.api.dto.MapPins.Pin;
import ca.macromap.api.entity.RestaurantLocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RestaurantLocRepository extends JpaRepository<RestaurantLocation, UUID> {

    /** Locations inside a lat/lng box; the lower edges are included and the upper ones aren't, so cells don't overlap. */
    @Query("""
        SELECT new ca.macromap.api.dto.MapPins$Pin(rl.id, rl.restaurant.id, rl.latitude, rl.longitude, rl.openingHours)
        FROM RestaurantLocation rl
        WHERE rl.longitude >= :west AND rl.longitude < :east AND rl.latitude >= :south AND rl.latitude < :north
        """)
    List<Pin> findPinsIn(BigDecimal west, BigDecimal south, BigDecimal east, BigDecimal north);

    /** Locations counted per map cell and chain. */
    @Query(value = """
        SELECT restaurant_id AS restaurantId, avg(latitude)::float8 AS latitude, avg(longitude)::float8 AS longitude,
               count(*) AS count
        FROM restaurant_locations
        GROUP BY floor(longitude / :cell), floor(latitude / :cell), restaurant_id
        """, nativeQuery = true)
    List<OverviewRow> countPerCell(double cell);

    @Query("SELECT rl FROM RestaurantLocation rl JOIN FETCH rl.restaurant WHERE rl.id = :id")
    Optional<RestaurantLocation> findWithRestaurantById(UUID id);

    long countByRestaurantId(Long restaurantId);

    /** The {@code limit} locations of one chain closest to a point, closest first (KNN on the geog GiST index). */
    @Query(value = """
        SELECT l.id, l.restaurant_id AS restaurantId, l.address, l.latitude, l.longitude,
               ST_Distance(l.geog, p.g, false) AS distanceMeters, l.opening_hours AS openingHours
        FROM restaurant_locations l,
             (SELECT ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography AS g) p
        WHERE l.restaurant_id = :restaurantId
        ORDER BY l.geog <-> p.g
        LIMIT :limit
        """, nativeQuery = true)
    List<NearbyLocationRow> findNearestOfChain(long restaurantId, double lat, double lng, int limit);
}
