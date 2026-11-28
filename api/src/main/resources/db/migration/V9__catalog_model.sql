-- Where a chain's numbers come from belongs to the chain, not to each of its items
ALTER TABLE restaurants
    ADD COLUMN source      TEXT,
    ADD COLUMN source_date DATE,
    ADD COLUMN third_party BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE menu_items
    ADD COLUMN position    INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN serving_g   NUMERIC(6, 1),
    ADD COLUMN size_label  VARCHAR(64),
    ADD COLUMN needs_check BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN shareable   BOOLEAN NOT NULL DEFAULT FALSE,
    DROP COLUMN serving_size,
    DROP COLUMN source,
    DROP COLUMN last_verified;

CREATE INDEX idx_menu_items_restaurant_position ON menu_items (restaurant_id, position);

-- OpenStreetMap often has no street address
ALTER TABLE restaurant_locations ALTER COLUMN address DROP NOT NULL;

-- Checksum of the catalog files last loaded by CatalogLoader
CREATE TABLE catalog_import (
    id          INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    checksum    VARCHAR(64) NOT NULL,
    imported_at TIMESTAMPTZ NOT NULL
);

-- Keep menu_items.search_text right when a restaurant is renamed
CREATE FUNCTION restaurants_refresh_search_text() RETURNS trigger
    LANGUAGE plpgsql AS
$$
BEGIN
    UPDATE menu_items m SET search_text = macromap_search_text(m.name, m.menu_category, NEW.name)
    WHERE m.restaurant_id = NEW.id;
    RETURN NEW;
END
$$;

CREATE TRIGGER restaurants_search_text
    AFTER UPDATE OF name ON restaurants
    FOR EACH ROW WHEN (OLD.name IS DISTINCT FROM NEW.name)
    EXECUTE FUNCTION restaurants_refresh_search_text();
