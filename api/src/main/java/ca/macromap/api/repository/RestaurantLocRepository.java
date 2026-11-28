package ca.macromap.api.repository;

import ca.macromap.api.dto.RestaurantPin;
import ca.macromap.api.entity.RestaurantLocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RestaurantLocRepository extends JpaRepository<RestaurantLocation, UUID> {

    @Query("""
        SELECT new ca.macromap.api.dto.RestaurantPin(
            rl.id, r.id, r.slug, r.name, r.category, r.brandColor, r.logoUrl, rl.latitude, rl.longitude, rl.openingHours)
        FROM RestaurantLocation rl
        JOIN rl.restaurant r
        """)
    List<RestaurantPin> findAllPins();

    @Query("SELECT rl FROM RestaurantLocation rl JOIN FETCH rl.restaurant WHERE rl.id = :id")
    Optional<RestaurantLocation> findWithRestaurantById(UUID id);

    long countByRestaurantId(Long restaurantId);

    @Query("SELECT rl FROM RestaurantLocation rl JOIN FETCH rl.restaurant")
    List<RestaurantLocation> findAllWithRestaurant();

    /**
     * The nearest {@code perChain} locations of each chain within {@code meters} of the point, closest first.
     * ST_DWithin uses the GiST index on geog; distances are on a sphere, like the old haversine code.
     */
    @Query(value = """
        SELECT id, restaurant_id AS restaurantId, address, latitude, longitude,
               distance AS distanceMeters, opening_hours AS openingHours
        FROM (
            SELECT l.*, ST_Distance(l.geog, p.g, false) AS distance,
                   row_number() OVER (PARTITION BY l.restaurant_id ORDER BY ST_Distance(l.geog, p.g, false)) AS rn
            FROM restaurant_locations l,
                 (SELECT ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography AS g) p
            WHERE ST_DWithin(l.geog, p.g, :meters, false)
        ) ranked
        WHERE rn <= :perChain
        ORDER BY restaurant_id, distance
        """, nativeQuery = true)
    List<NearbyLocationRow> findNearestPerChain(double lat, double lng, double meters, int perChain);
}
