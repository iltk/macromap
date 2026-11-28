package ca.macromap.api.support;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

/** One PostGIS database in Docker, shared by every integration test in the run. */
public final class PostgisContainer {

    private static final PostgreSQLContainer DB = new PostgreSQLContainer(
            DockerImageName.parse("imresamu/postgis:16-3.4").asCompatibleSubstituteFor("postgres"))
            .withDatabaseName("macromap")
            .withUsername("test")
            .withPassword("test");

    static {
        DB.start();
    }

    private PostgisContainer() {
    }

    /** Points the app's DB_* settings at the container, so the real application.properties is used. */
    public static void register(DynamicPropertyRegistry registry) {
        registry.add("DB_HOST", DB::getHost);
        registry.add("DB_PORT", () -> DB.getMappedPort(5432));
        registry.add("DB_NAME", DB::getDatabaseName);
        registry.add("DB_USER", DB::getUsername);
        registry.add("DB_PASSWORD", DB::getPassword);
    }
}
