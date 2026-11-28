package ca.macromap.api.service;

import ca.macromap.api.config.CatalogCacheConfig;
import ca.macromap.api.dto.MapPins;
import org.springframework.cache.annotation.Cacheable;

import ca.macromap.api.dto.LocationDetails;
import ca.macromap.api.dto.MenuItemDto;
import ca.macromap.api.dto.RestaurantMenu;
import ca.macromap.api.dto.RestaurantSummary;
import ca.macromap.api.entity.Restaurant;
import ca.macromap.api.entity.RestaurantLocation;
import ca.macromap.api.exception.BadRequestException;
import ca.macromap.api.exception.NotFoundException;
import ca.macromap.api.repository.MenuItemRepository;
import ca.macromap.api.repository.RestaurantLocRepository;
import ca.macromap.api.repository.RestaurantRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class RestaurantService {

    private final RestaurantLocRepository locationRepository;
    private final RestaurantRepository restaurantRepository;
    private final MenuItemRepository menuItemRepository;

    public RestaurantService(RestaurantLocRepository locationRepository,
                             RestaurantRepository restaurantRepository,
                             MenuItemRepository menuItemRepository) {
        this.locationRepository = locationRepository;
        this.restaurantRepository = restaurantRepository;
        this.menuItemRepository = menuItemRepository;
    }

    /** Locations in map cell (x, y): longitudes [x, x+1) and latitudes [y, y+1) times the cell size. */
    @Cacheable(CatalogCacheConfig.PINS)
    public List<MapPins.Pin> getPinsInCell(int x, int y) {
        if (Math.abs(x * MapPins.CELL_DEGREES) > 180 || Math.abs(y * MapPins.CELL_DEGREES) > 90) {
            throw new BadRequestException("Cell " + x + "/" + y + " is off the map");
        }
        BigDecimal cell = BigDecimal.valueOf(MapPins.CELL_DEGREES);
        BigDecimal west = cell.multiply(BigDecimal.valueOf(x));
        BigDecimal south = cell.multiply(BigDecimal.valueOf(y));
        return locationRepository.findPinsIn(west, south, west.add(cell), south.add(cell));
    }

    @Cacheable(CatalogCacheConfig.OVERVIEW)
    public List<MapPins.OverviewCell> getOverview() {
        return locationRepository.countPerCell(MapPins.CELL_DEGREES).stream()
                .map(r -> new MapPins.OverviewCell(r.getRestaurantId(), r.getLatitude(), r.getLongitude(), r.getCount()))
                .toList();
    }

    public List<MapPins.NearbyPin> getNearest(String slug, double lat, double lng, int limit) {
        if (Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new BadRequestException("lat/lng out of range");
        Restaurant r = restaurantRepository.findBySlug(slug)
                .orElseThrow(() -> new NotFoundException("Restaurant '" + slug + "' not found"));
        return locationRepository.findNearestOfChain(r.getId(), lat, lng, Math.clamp(limit, 1, 100)).stream()
                .map(row -> new MapPins.NearbyPin(row.getId(), row.getLatitude(), row.getLongitude(), row.getDistanceMeters()))
                .toList();
    }

    @Cacheable(CatalogCacheConfig.RESTAURANTS)
    public List<RestaurantSummary> getAllRestaurants() {
        return restaurantRepository.findAllSummaries();
    }

    @Cacheable(CatalogCacheConfig.MENUS)
    public RestaurantMenu getRestaurantMenu(String slug) {
        Restaurant r = restaurantRepository.findBySlug(slug)
                .orElseThrow(() -> new NotFoundException("Restaurant '" + slug + "' not found"));
        return RestaurantMenu.from(r, locationRepository.countByRestaurantId(r.getId()), menuFor(r.getId()));
    }

    public LocationDetails getLocationDetails(UUID locationId) {
        RestaurantLocation loc = locationRepository.findWithRestaurantById(locationId)
                .orElseThrow(() -> new NotFoundException("Location " + locationId + " not found"));
        return LocationDetails.from(loc, menuFor(loc.getRestaurant().getId()));
    }

    private List<MenuItemDto> menuFor(Long restaurantId) {
        return menuItemRepository.findByRestaurantIdOrderByPositionAsc(restaurantId)
                .stream().map(MenuItemDto::from).toList();
    }
}
