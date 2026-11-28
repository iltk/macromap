package ca.macromap.api;

import ca.macromap.api.support.PostgisContainer;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Boots the whole app against a real PostGIS database, with Flyway migrations and seed data applied. */
@SpringBootTest
@AutoConfigureMockMvc
class ApiApplicationTests {

	@DynamicPropertySource
	static void database(DynamicPropertyRegistry registry) {
		PostgisContainer.register(registry);
	}

	@Autowired
	MockMvc mvc;

	@Test
	void seededMenuIsServed() throws Exception {
		mvc.perform(get("/api/restaurants/aw"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("A&W"));
	}

	@Test
	void searchFindsSeededItems() throws Exception {
		mvc.perform(get("/api/search").param("q", "teen burger"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.items[0].name").exists());
	}

	@Test
	void downtownTorontoCellHasPinsAndNearestIsSorted() throws Exception {
		// -79.38 / 0.5 -> -159, 43.65 / 0.5 -> 87
		mvc.perform(get("/api/pins/-159/87"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(org.hamcrest.Matchers.greaterThan(100)))
				.andExpect(jsonPath("$[*].longitude", org.hamcrest.Matchers.everyItem(
						org.hamcrest.Matchers.both(org.hamcrest.Matchers.greaterThanOrEqualTo(-79.5)).and(org.hamcrest.Matchers.lessThan(-79.0)))));
		mvc.perform(get("/api/restaurants/aw/nearest").param("lat", "43.6532").param("lng", "-79.3832").param("limit", "3"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(3))
				.andExpect(jsonPath("$[0].distanceMeters").value(org.hamcrest.Matchers.lessThan(2000.0)));
	}

	@Test
	void overviewCountsEveryLocation() throws Exception {
		mvc.perform(get("/api/pins/overview"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.sum($[*].count)").value(5117.0));
	}

	@Test
	void healthIsUp() throws Exception {
		mvc.perform(get("/actuator/health"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("UP"));
	}
}
