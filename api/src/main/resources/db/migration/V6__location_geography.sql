-- Store each location as a PostGIS point so "near me" is an indexed query instead of a scan in Java
CREATE EXTENSION IF NOT EXISTS postgis;

ALTER TABLE restaurant_locations
    ADD COLUMN geog geography(Point, 4326)
        GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude::double precision, latitude::double precision), 4326)::geography) STORED;

CREATE INDEX idx_restaurant_locations_geog ON restaurant_locations USING GIST (geog);
