export type VenueCategory = "restaurant" | "cafe" | "bar";

/** One map pin (a single restaurant location), from GET /api/restaurants/pins. */
export interface Venue {
  locationId: string;
  restaurantId: number;
  slug: string;
  name: string;
  category: VenueCategory;
  brandColor: string | null;
  logoUrl: string | null;
  latitude: number;
  longitude: number;
  /** Raw OpenStreetMap opening_hours; null when unknown. */
  openingHours: string | null;
}

export interface MenuItem {
  id: string;
  name: string;
  /** Short description for menu cards; null when not entered. */
  description: string | null;
  menuCategory: string | null;
  /** "Small", "Large", 12" … when the dish comes in sizes. */
  size: string | null;
  servingG: number | null;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  /** The source's macros don't add up to its calories. */
  needsCheck: boolean;
  /** A whole pizza, platter or family pack: more than one person's serving. */
  shareable: boolean;
  /** Photo URL or app path; null = show a placeholder. */
  imageUrl: string | null;
}

/** GET /api/locations/{id} */
export interface LocationDetails {
  locationId: string;
  restaurantId: number;
  slug: string;
  name: string;
  category: VenueCategory;
  brandColor: string | null;
  logoUrl: string | null;
  website: string | null;
  address: string;
  city: string | null;
  phone: string | null;
  openingHours: string | null;
  latitude: number;
  longitude: number;
  menu: MenuItem[];
}

export interface RestaurantHit {
  restaurantId: number;
  slug: string;
  name: string;
  category: VenueCategory;
  locationCount: number;
}

export interface MenuItemHit {
  id: string;
  restaurantId: number;
  restaurantSlug: string;
  restaurantName: string;
  name: string;
  size: string | null;
  calories: number | null;
  protein: number | null;
  imageUrl: string | null;
}

export interface SearchResponse {
  restaurants: RestaurantHit[];
  items: MenuItemHit[];
}

export interface Coordinates {
  lat: number;
  lng: number;
}

/** One entry of GET /api/restaurants */
export interface RestaurantSummary {
  restaurantId: number;
  slug: string;
  name: string;
  category: VenueCategory;
  description: string | null;
  brandColor: string | null;
  logoUrl: string | null;
  locationCount: number;
  menuItemCount: number;
  lightestCalories: number | null;
  topProtein: number | null;
}

/** GET /api/restaurants/{slug} */
export interface RestaurantMenu {
  restaurantId: number;
  slug: string;
  name: string;
  category: VenueCategory;
  description: string | null;
  brandColor: string | null;
  logoUrl: string | null;
  website: string | null;
  /** The nutrition guide the menu comes from, its date, and whether it's a third-party copy. */
  source: string | null;
  sourceDate: string | null;
  thirdParty: boolean;
  locationCount: number;
  menu: MenuItem[];
}

/** GET /api/suggestions */
