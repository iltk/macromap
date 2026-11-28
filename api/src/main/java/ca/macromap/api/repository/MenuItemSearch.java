package ca.macromap.api.repository;

import ca.macromap.api.entity.MenuItem;
import ca.macromap.api.search.SearchQuery;

import java.util.List;

/** Search queries that need SQL built at runtime (one LIKE per query word). */
public interface MenuItemSearch {

    /**
     * Items that could match the query, with their restaurant loaded. Always a superset of what
     * {@link SearchQuery#matchScore} accepts, so the Java ranking sees every real match.
     */
    List<MenuItem> findSearchCandidates(SearchQuery q);
}
