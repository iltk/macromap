# MacroMap

[![CI](https://github.com/iltk/macromap/actions/workflows/ci.yml/badge.svg)](https://github.com/iltk/macromap/actions/workflows/ci.yml)

Find chain restaurants near you in Ontario and see the calories, protein, carbs and fat for what's on
their menus. Plan an order before you buy it and watch the numbers add up.

There are no accounts. The server only serves the shared restaurant catalog; your order, saved orders
and comparisons stay in your browser.

## Features

- **Map:** 5,117 locations of 31 chains across Ontario, with each chain's logo on its pins, a nearby list,
  and opening hours where OpenStreetMap has them.
- **Menus:** about 3,500 items, with sizes grouped on one card and photos for about a third of them. Sort
  by fewest calories, most protein or most protein per calorie. Items whose numbers don't add up in the
  source are flagged, and whole pizzas, platters and family packs are marked as meant for sharing.
- **Nutrition sources:** each menu names the guide its numbers came from, with the date when it's known,
  and says so when the guide is a third-party copy.
- **Search:** finds chains and dishes, is forgiving about spacing, plurals and word order, and understands
  phrases like "high protein under 500 calories".
- **Build a meal:** add items to an order, see the totals, and save the orders you repeat.
- **Compare:** two items side by side.
- **Themes:** light and dark.

## Tech stack

| Part | Built with |
|---|---|
| Web | React 19, TypeScript, Vite, Tailwind CSS, MapLibre, React Router |
| API | Java 21, Spring Boot 4, Spring Data JPA |
| Database | PostgreSQL with PostGIS, Flyway |
| Testing and CI | Vitest, Testcontainers, GitHub Actions |

## How it works

```mermaid
flowchart LR
    U[React app] -->|/api| A[Spring Boot API]
    A -->|read-only user| D[(Postgres + PostGIS)]
    C[Catalog CSVs] --> L[CatalogLoader]
    L -->|owner user, on startup| D
    U -->|map tiles| M[MapTiler]
    U <-->|orders, compare| S[localStorage]
```

- **Catalog:** Flyway owns the schema and the data lives in CSV files. `CatalogLoader` loads them on
  startup when their checksum has changed, in one transaction under an advisory lock. The API itself reads
  with a read-only database user.
- **Map pins:** the map loads pins in 0.5° cells for the area on screen, and switches to location counts
  when zoomed out. A PostGIS query finds a chain's nearest locations.
- **Search:** a trigram index narrows the candidates in SQL, then Java parses the query and ranks the
  results. Search is rate-limited per IP.
- **Caching:** the data only changes when the API starts, so catalog responses are cached in memory and
  sent with an ETag and `max-age`.
- **Client state:** small stores built on `useSyncExternalStore` keep orders and comparisons in
  `localStorage`.

## API

| Method | Route | Returns |
|---|---|---|
| GET | `/api/pins/{x}/{y}` | locations in one 0.5° map cell |
| GET | `/api/pins/overview` | location counts per cell and chain, for zoomed-out views |
| GET | `/api/restaurants` | all chains, with location and menu counts |
| GET | `/api/restaurants/{slug}` | a chain's full menu and where its numbers come from |
| GET | `/api/restaurants/{slug}/nearest?lat=&lng=` | a chain's closest locations to a point |
| GET | `/api/locations/{id}` | one location's details |
| GET | `/api/search?q=` | matching chains and dishes |

## Project structure

```
api/                         Spring Boot API
├── src/main/java/           catalog loader, controllers, search, rate limiting
├── src/main/resources/
│   ├── catalog/             restaurants, menus and locations as CSV
│   └── db/migration/        Flyway schema migrations
└── src/test/                unit and integration tests
web/                         React app
├── public/                  chain logos and menu photos
└── src/
    ├── pages/               map, restaurants, menu, build
    ├── components/          UI by feature
    ├── hooks/               data and UI hooks
    ├── stores/              order, saved orders, compare, theme
    └── utils/               macros, menu queries, opening hours, geo
```

## Data and credits

Restaurant locations © OpenStreetMap contributors, under the
[ODbL](https://www.openstreetmap.org/copyright). Restaurant logos are trademarks of their owners and are
used only to identify each chain. Nutrition values come from the guides named on each menu and are
approximate.
