package ca.macromap.api.repository;

import ca.macromap.api.entity.MenuItem;
import ca.macromap.api.search.SearchQuery;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

class MenuItemSearchImpl implements MenuItemSearch {

    @PersistenceContext
    private EntityManager em;

    @Override
    @SuppressWarnings("unchecked")
    public List<MenuItem> findSearchCandidates(SearchQuery q) {
        StringBuilder sql = new StringBuilder("SELECT m.id FROM menu_items m WHERE 1 = 1");
        List<Object> params = new ArrayList<>();

        if (q.hasText()) {
            // Every word must appear, or the spaceless query must (the "bigmac" case). Trigram index serves each LIKE.
            List<String> parts = new ArrayList<>();
            for (String word : q.words()) {
                params.add("%" + stem(word) + "%");
                parts.add("m.search_text LIKE ?" + params.size());
            }
            String allWords = String.join(" AND ", parts);
            if (q.collapsed().isEmpty()) {
                sql.append(" AND (").append(allWords).append(")");
            } else {
                params.add("%" + q.collapsed() + "%");
                sql.append(" AND ((").append(allWords).append(") OR m.search_text LIKE ?").append(params.size()).append(")");
            }
        }
        if (q.hasMacroFilter()) {
            sql.append(" AND (m.source IS NULL OR LOWER(m.source) NOT LIKE '%needs check%')");
            if (q.maxCalories() != null) {
                params.add(q.maxCalories());
                sql.append(" AND m.calories <= ?").append(params.size());
            }
            if (q.minProtein() != null) {
                params.add(q.minProtein());
                sql.append(" AND m.protein >= ?").append(params.size());
            }
            if (q.maxCarbs() != null) {
                params.add(q.maxCarbs());
                sql.append(" AND m.carbs <= ?").append(params.size());
            }
        }

        Query query = em.createNativeQuery(sql.toString(), UUID.class);
        for (int i = 0; i < params.size(); i++) query.setParameter(i + 1, params.get(i));
        List<UUID> ids = query.getResultList();
        if (ids.isEmpty()) return List.of();

        return em.createQuery(
                        "SELECT m FROM MenuItem m JOIN FETCH m.restaurant WHERE m.id IN :ids "
                                + "ORDER BY m.restaurant.name, m.menuCategory, m.name", MenuItem.class)
                .setParameter("ids", ids)
                .getResultList();
    }

    /**
     * The part of a query word that must appear in the raw text. SearchQuery singularises tokens, so
     * "fry" matches the token "fries": drop a trailing y, since "ies" became "y".
     */
    static String stem(String word) {
        return word.endsWith("y") ? word.substring(0, word.length() - 1) : word;
    }
}
