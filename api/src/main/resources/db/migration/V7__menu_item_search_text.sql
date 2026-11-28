-- Trigram-indexed search text, so search narrows candidates in SQL instead of loading every item.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Same normalisation as SearchQuery.normalise in Java, with spaces removed:
-- "Teen Burger (Lettuce-Wrapped)" at A&W -> "teenburgerlettucewrappedburgerawandw"
CREATE FUNCTION macromap_search_text(name TEXT, category TEXT, restaurant TEXT) RETURNS TEXT
    LANGUAGE SQL IMMUTABLE AS
$$
SELECT regexp_replace(replace(lower(coalesce(name, '') || ' ' || coalesce(category, '') || ' ' || coalesce(restaurant, '')), '&', ' and '),
                      '[^a-z0-9]+', '', 'g')
$$;

ALTER TABLE menu_items ADD COLUMN search_text TEXT;

-- Keep it filled on every insert/update, whatever writes the row (seed, scripts)
CREATE FUNCTION menu_items_set_search_text() RETURNS trigger
    LANGUAGE plpgsql AS
$$
BEGIN
    NEW.search_text := macromap_search_text(NEW.name, NEW.menu_category,
                                            (SELECT r.name FROM restaurants r WHERE r.id = NEW.restaurant_id));
    RETURN NEW;
END
$$;

CREATE TRIGGER menu_items_search_text
    BEFORE INSERT OR UPDATE ON menu_items
    FOR EACH ROW EXECUTE FUNCTION menu_items_set_search_text();

UPDATE menu_items m SET search_text = macromap_search_text(m.name, m.menu_category, r.name)
FROM restaurants r WHERE r.id = m.restaurant_id;

CREATE INDEX idx_menu_items_search_text ON menu_items USING GIN (search_text gin_trgm_ops);
