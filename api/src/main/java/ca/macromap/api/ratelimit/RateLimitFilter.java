package ca.macromap.api.ratelimit;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/** Limits the two endpoints that load the whole catalog (search and suggestions), per client IP. */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final List<String> LIMITED = List.of("/api/search", "/api/suggestions");

    private final RateLimiter limiter;

    public RateLimitFilter(@Value("${macromap.rate-limit.per-minute:60}") int perMinute) {
        this.limiter = new RateLimiter(perMinute, 60_000);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !LIMITED.contains(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        // getRemoteAddr is the real client once server.forward-headers-strategy is set behind a proxy
        if (limiter.tryAcquire(request.getRemoteAddr(), System.currentTimeMillis())) {
            chain.doFilter(request, response);
            return;
        }
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader("Retry-After", "10");
        response.setContentType("application/problem+json");
        response.getWriter().write("{\"status\":429,\"title\":\"Too Many Requests\",\"detail\":\"Slow down and try again in a few seconds.\"}");
    }
}
