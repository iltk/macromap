package ca.macromap.api.repository;

import ca.macromap.api.dto.RestaurantSummary;
import ca.macromap.api.entity.Restaurant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public interface RestaurantRepository extends JpaRepository<Restaurant, Long> {

    Optional<Restaurant> findBySlug(String slug);

    @Query("SELECT r FROM Restaurant r ORDER BY LOWER(r.name)")
    List<Restaurant> findAllByName();

    /** restaurant id, location count */
    @Query("SELECT rl.restaurant.id, COUNT(rl) FROM RestaurantLocation rl GROUP BY rl.restaurant.id")
    List<Object[]> countLocations();

    /** restaurant id, item count, lowest calories, highest protein */
    @Query("SELECT m.restaurant.id, COUNT(m), MIN(m.calories), MAX(m.protein) FROM MenuItem m GROUP BY m.restaurant.id")
    List<Object[]> menuStats();

    /** The directory: two grouped queries joined in memory, instead of four subqueries per restaurant. */
    default List<RestaurantSummary> findAllSummaries() {
        Map<Long, Long> locations = new HashMap<>();
        for (Object[] row : countLocations()) locations.put((Long) row[0], (Long) row[1]);
        Map<Long, Object[]> stats = new HashMap<>();
        for (Object[] row : menuStats()) stats.put((Long) row[0], row);
        return findAllByName().stream().map(r -> {
            Object[] st = stats.get(r.getId());
            return new RestaurantSummary(r.getId(), r.getSlug(), r.getName(), r.getCategory(), r.getDescription(), r.getBrandColor(),
                    r.getLogoUrl(), locations.getOrDefault(r.getId(), 0L), st == null ? 0L : (Long) st[1],
                    st == null ? null : (Integer) st[2], st == null ? null : (BigDecimal) st[3]);
        }).toList();
    }

}
