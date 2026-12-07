export interface Coordinates {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_METERS = 6371000;

export function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes straight-line (Haversine) distance in meters between two WGS84 coordinates.
 * Always labeled clearly as "ระยะทางเส้นตรง" (straight-line distance), never as road travel distance.
 */
export function calculateStraightLineDistanceMeters(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);

  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(EARTH_RADIUS_METERS * c);
}

export function formatDistance(meters: number, lang: "th" | "en" = "th"): string {
  if (meters < 1000) {
    return lang === "th" ? `${Math.round(meters)} ม.` : `${Math.round(meters)} m`;
  }
  const km = (meters / 1000).toFixed(1);
  return lang === "th" ? `${km} กม.` : `${km} km`;
}

export function getBoundingBox(center: Coordinates, radiusMeters: number) {
  const latDelta = (radiusMeters / EARTH_RADIUS_METERS) * (180 / Math.PI);
  const lonDelta = latDelta / Math.cos(toRadians(center.latitude));
  return {
    minLat: center.latitude - latDelta,
    maxLat: center.latitude + latDelta,
    minLng: center.longitude - lonDelta,
    maxLng: center.longitude + lonDelta,
  };
}

export function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}
