package ca.macromap.api.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

import java.io.IOException;

/**
 * The catalog only changes when CatalogLoader loads new files at startup, so its responses are cached in
 * memory (CatalogLoader clears the caches after a load) and sent with an ETag and a short max-age, letting
 * browsers revalidate pin cells and menus with a 304 instead of downloading it again.
 */
@Configuration
@EnableCaching
public class CatalogCacheConfig {

    public static final String PINS = "pins";
    public static final String OVERVIEW = "overview";
    public static final String RESTAURANTS = "restaurants";
    public static final String MENUS = "menus";
    private static final String[] CATALOG_PATHS = {"/api/restaurants", "/api/restaurants/*", "/api/locations/*", "/api/pins/*"};

    @Bean
    CacheManager cacheManager() {
        return new ConcurrentMapCacheManager(PINS, OVERVIEW, RESTAURANTS, MENUS);
    }

    @Bean
    FilterRegistrationBean<ShallowEtagHeaderFilter> catalogEtags() {
        FilterRegistrationBean<ShallowEtagHeaderFilter> bean = new FilterRegistrationBean<>(new ShallowEtagHeaderFilter());
        bean.addUrlPatterns(CATALOG_PATHS);
        return bean;
    }

    @Bean
    FilterRegistrationBean<OncePerRequestFilter> catalogMaxAge() {
        FilterRegistrationBean<OncePerRequestFilter> bean = new FilterRegistrationBean<>(new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                    throws ServletException, IOException {
                if ("GET".equals(req.getMethod())) res.setHeader("Cache-Control", "public, max-age=300");
                chain.doFilter(req, res);
            }
        });
        bean.addUrlPatterns(CATALOG_PATHS);
        return bean;
    }
}
