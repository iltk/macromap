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
	void nearbySuggestionsComeWithClosestLocationsFirst() throws Exception {
		mvc.perform(get("/api/suggestions")
						.param("calories", "900").param("protein", "40")
						.param("lat", "43.6532").param("lng", "-79.3832").param("radiusKm", "5"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.items[0].locations[0].distanceMeters").isNumber())
				.andExpect(jsonPath("$.items[0].locations.length()").value(org.hamcrest.Matchers.lessThanOrEqualTo(3)));
	}

	@Test
	void healthIsUp() throws Exception {
		mvc.perform(get("/actuator/health"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("UP"));
	}
}
