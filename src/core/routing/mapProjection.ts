// Bounding box covering mainland Russia (Kaliningrad → Vladivostok west↔east,
// Caucasus → arctic north↔south).
export const MAP_LON_MIN = 15;
export const MAP_LON_MAX = 145;
export const MAP_LAT_MIN = 41;
export const MAP_LAT_MAX = 65;

export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 700;

export function latLonToMap(lat: number, lon: number): { x: number; y: number } {
  const x = ((lon - MAP_LON_MIN) / (MAP_LON_MAX - MAP_LON_MIN)) * MAP_WIDTH;
  const y = ((MAP_LAT_MAX - lat) / (MAP_LAT_MAX - MAP_LAT_MIN)) * MAP_HEIGHT;
  return { x, y };
}
