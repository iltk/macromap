-- allergen data was too sparse to filter on safely, so the app no longer shows or uses it
ALTER TABLE menu_items DROP COLUMN allergens;
