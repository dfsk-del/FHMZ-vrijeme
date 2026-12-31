import type { CityWeather } from '../../shared/weather.ts';
import { CITY_COORDS, type Coordinates } from '../../shared/cityCoordinates.ts';

export type { Coordinates };

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLon * sinLon;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function findNearestCity(
  coords: Coordinates,
  cities: CityWeather[]
): { city: CityWeather; distanceKm: number } | null {
  let best: { city: CityWeather; distanceKm: number } | null = null;

  for (const city of cities) {
    const cityCoord = CITY_COORDS[city.id];
    if (!cityCoord) continue;
    const distanceKm = haversineKm(coords, cityCoord);
    if (!best || distanceKm < best.distanceKm) {
      best = { city, distanceKm };
    }
  }

  return best;
}
