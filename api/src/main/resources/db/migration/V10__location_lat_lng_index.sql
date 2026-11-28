-- the map asks for locations one lat/lng cell at a time
CREATE INDEX idx_restaurant_locations_lng_lat ON restaurant_locations (longitude, latitude);
