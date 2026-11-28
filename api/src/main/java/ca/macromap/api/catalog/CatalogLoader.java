package ca.macromap.api.catalog;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.cache.CacheManager;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.IOException;
import java.io.StringReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Date;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Loads the catalog (restaurants, menus, locations) from the CSV files in {@code classpath:catalog/}
 * into the database on startup, but only when the files changed since the last load.
 *
 * <p>Flyway owns the schema; this owns the data. It connects with the owner credentials Flyway uses,
 * because the app itself reads with a read-only user. The whole load is one transaction under an
 * advisory lock, so two instances starting together don't load twice and readers never see half a catalog.
 */
@Component
public class CatalogLoader implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(CatalogLoader.class);
    private static final long LOCK_KEY = 0x4d4d4341544c4f47L; // "MMCATLOG"

    private final String url;
    private final String user;
    private final String password;
    private final boolean enabled;
    private final CacheManager caches;

    public CatalogLoader(CacheManager caches,
                         @Value("${spring.datasource.url}") String url,
                         @Value("${spring.flyway.user}") String user,
                         @Value("${spring.flyway.password}") String password,
                         @Value("${macromap.catalog.load:true}") boolean enabled) {
        this.url = url;
        this.user = user;
        this.password = password;
        this.enabled = enabled;
        this.caches = caches;
    }

    @Override
    public void run(ApplicationArguments args) throws IOException {
        if (enabled) load(Catalog.read());
    }

    /** Loads the catalog if its checksum differs from the last load; returns true when it loaded. */
    public boolean load(Catalog catalog) {
        DriverManagerDataSource ds = new DriverManagerDataSource(url, user, password);
        JdbcTemplate jdbc = new JdbcTemplate(ds);
        Boolean loaded = new TransactionTemplate(new DataSourceTransactionManager(ds)).execute(status -> {
            jdbc.queryForObject("SELECT pg_advisory_xact_lock(?)", Object.class, LOCK_KEY);
            List<String> current = jdbc.queryForList("SELECT checksum FROM catalog_import", String.class);
            if (!current.isEmpty() && current.get(0).equals(catalog.checksum())) return false;
            write(jdbc, catalog);
            jdbc.update("""
                    INSERT INTO catalog_import (id, checksum, imported_at) VALUES (1, ?, ?)
                    ON CONFLICT (id) DO UPDATE SET checksum = EXCLUDED.checksum, imported_at = EXCLUDED.imported_at""",
                    catalog.checksum(), java.sql.Timestamp.from(Instant.now()));
            return true;
        });
        if (Boolean.TRUE.equals(loaded)) {
            caches.getCacheNames().forEach(name -> java.util.Objects.requireNonNull(caches.getCache(name)).clear());
            log.info("Loaded catalog: {} restaurants, {} menu items, {} locations",
                    catalog.restaurants().size(), catalog.menus().values().stream().mapToInt(List::size).sum(), catalog.locations().size());
        }
        return Boolean.TRUE.equals(loaded);
    }

    private static void write(JdbcTemplate jdbc, Catalog c) {
        // restaurants keep their ids (pins and links use them), so upsert by slug
        for (Map<String, String> r : c.restaurants()) {
            jdbc.update("""
                    INSERT INTO restaurants (slug, name, category, website, description, brand_color, logo_url, source, source_date, third_party)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, website = EXCLUDED.website,
                        description = EXCLUDED.description, brand_color = EXCLUDED.brand_color, logo_url = EXCLUDED.logo_url,
                        source = EXCLUDED.source, source_date = EXCLUDED.source_date, third_party = EXCLUDED.third_party""",
                    r.get("slug"), r.get("name"), r.get("category"), r.get("website"), r.get("description"), r.get("brand_color"),
                    r.get("logo_url"), r.get("source"), date(r.get("source_date")), bool(r.get("third_party")));
        }
        Map<String, Long> ids = jdbc.query("SELECT slug, id FROM restaurants", rs -> {
            Map<String, Long> m = new java.util.HashMap<>();
            while (rs.next()) m.put(rs.getString(1), rs.getLong(2));
            return m;
        });

        // items and locations have their ids in the files, so replacing them all keeps every id stable
        jdbc.update("DELETE FROM menu_items");
        jdbc.update("DELETE FROM restaurant_locations");
        String slugs = c.restaurants().stream().map(r -> r.get("slug")).collect(Collectors.joining("','", "'", "'"));
        jdbc.update("DELETE FROM restaurants WHERE slug NOT IN (" + slugs + ")"); // chains dropped from the catalog

        List<Object[]> items = new ArrayList<>();
        c.menus().forEach((slug, rows) -> {
            for (int i = 0; i < rows.size(); i++) {
                Map<String, String> m = rows.get(i);
                items.add(new Object[]{UUID.fromString(m.get("id")), ids.get(slug), i, m.get("section"), m.get("name"), m.get("size"),
                        dec(m.get("serving_g")), integer(m.get("calories")), dec(m.get("protein_g")), dec(m.get("carbs_g")),
                        dec(m.get("fat_g")), bool(m.get("needs_check")), bool(m.get("shareable")), m.get("description"), m.get("image_url")});
            }
        });
        jdbc.batchUpdate("""
                INSERT INTO menu_items (id, restaurant_id, position, menu_category, name, size_label, serving_g, calories, protein, carbs, fat,
                    needs_check, shareable, description, image_url)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""", items);

        List<Object[]> locs = new ArrayList<>();
        for (Map<String, String> l : c.locations()) {
            Long rid = ids.get(l.get("slug"));
            if (rid == null) continue; // location of a chain that isn't in the catalog
            locs.add(new Object[]{UUID.fromString(l.get("id")), rid, Long.parseLong(l.get("osm_id")), new BigDecimal(l.get("lat")),
                    new BigDecimal(l.get("lon")), address(l), l.get("city"), l.get("phone"), l.get("opening_hours")});
        }
        jdbc.batchUpdate("""
                INSERT INTO restaurant_locations (id, restaurant_id, osm_id, latitude, longitude, address, city, phone, opening_hours)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""", locs);
    }

    /** "85 Front Street East, M5E 1B8, Toronto, ON", or null when OpenStreetMap has none of it. */
    static String address(Map<String, String> l) {
        String joined = java.util.stream.Stream.of(l.get("street"), l.get("postcode"), l.get("city"))
                .filter(s -> s != null && !s.isBlank()).collect(Collectors.joining(", "));
        return joined.isEmpty() ? null : joined + ", ON";
    }

    private static Date date(String s) {
        return s == null ? null : Date.valueOf(LocalDate.parse(s));
    }

    private static BigDecimal dec(String s) {
        return s == null ? null : new BigDecimal(s);
    }

    private static Integer integer(String s) {
        return s == null ? null : (int) Math.round(Double.parseDouble(s));
    }

    private static boolean bool(String s) {
        return "true".equalsIgnoreCase(s);
    }

    /** The parsed catalog files plus a checksum over all of them. */
    public record Catalog(List<Map<String, String>> restaurants, Map<String, List<Map<String, String>>> menus,
                          List<Map<String, String>> locations, String checksum) {

        static Catalog read() throws IOException {
            MessageDigest sha = sha256();
            String restaurantsCsv = text("catalog/restaurants.csv", sha);
            List<Map<String, String>> restaurants = Csv.read(new StringReader(restaurantsCsv));
            Map<String, List<Map<String, String>>> menus = new java.util.LinkedHashMap<>();
            for (Map<String, String> r : restaurants) {
                String slug = r.get("slug");
                menus.put(slug, Csv.read(new StringReader(text("catalog/menus/" + slug + ".csv", sha))));
            }
            List<Map<String, String>> locations = Csv.read(new StringReader(text("catalog/locations.csv", sha)));
            return new Catalog(restaurants, menus, locations, HexFormat.of().formatHex(sha.digest()));
        }

        private static String text(String path, MessageDigest sha) throws IOException {
            try (var in = new ClassPathResource(path).getInputStream()) {
                byte[] bytes = in.readAllBytes();
                sha.update(path.getBytes(StandardCharsets.UTF_8));
                sha.update(bytes);
                return new String(bytes, StandardCharsets.UTF_8);
            }
        }

        private static MessageDigest sha256() {
            try {
                return MessageDigest.getInstance("SHA-256");
            } catch (NoSuchAlgorithmException e) {
                throw new IllegalStateException(e);
            }
        }
    }
}
