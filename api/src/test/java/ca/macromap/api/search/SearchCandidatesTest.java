package ca.macromap.api.search;

import ca.macromap.api.entity.MenuItem;
import ca.macromap.api.repository.MenuItemRepository;
import ca.macromap.api.support.PostgisContainer;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/** The SQL prefilter must never drop an item the Java matcher would accept. */
@SpringBootTest
@Transactional
class SearchCandidatesTest {

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        PostgisContainer.register(registry);
    }

    @Autowired
    MenuItemRepository items;

    @ParameterizedTest
    @ValueSource(strings = {"teen", "teen burgers", "burger teen", "teenburger", "lettuce wrapped", "a w", "fries",
            "onion rings", "root beer", "chicken", "high protein", "burger under 400 cal", "low carb", "30g protein", "x"})
    void candidatesContainEveryRealMatch(String raw) {
        SearchQuery q = SearchQuery.parse(raw);
        Set<UUID> candidates = items.findSearchCandidates(q).stream().map(MenuItem::getId).collect(Collectors.toSet());

        Set<UUID> expected = items.findAllWithRestaurant().stream()
                .filter(m -> q.matchScore(m.getName() + " " + Objects.toString(m.getMenuCategory(), "") + " " + m.getRestaurant().getName()) > 0)
                .filter(m -> !q.hasMacroFilter() || (!m.hasUnverifiedNumbers()
                        && (q.maxCalories() == null || (m.getCalories() != null && m.getCalories() <= q.maxCalories()))
                        && (q.minProtein() == null || (m.getProtein() != null && m.getProtein().doubleValue() >= q.minProtein()))
                        && (q.maxCarbs() == null || (m.getCarbs() != null && m.getCarbs().doubleValue() <= q.maxCarbs()))))
                .map(MenuItem::getId)
                .collect(Collectors.toSet());

        assertThat(candidates).containsAll(expected);
    }
}
