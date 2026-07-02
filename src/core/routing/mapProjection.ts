// The background asset is Wikimedia's "Russia_edcp_location_map.svg" —
// viewBox 1181×637, rasterized at 1600×863 with a +80 X offset so the
// silhouette clears the left UI sidebar. The world rectangle the image
// occupies is therefore (80, 0) to (1680, 863).
export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 863;
export const MAP_X_OFFSET = 80;

// Equidistant Conic Projection parameters taken from the SVG's own metadata
// (https://commons.wikimedia.org/wiki/File:Russia_edcp_location_map.svg):
//   φ₁ = 49°N, φ₂ = 59°N (standard parallels)
//   φ₀ = 54°N             (central / origin parallel)
//   λ₀ = 100°E            (central meridian — NOT 97° as in
//                          en.wikipedia Module:Location_map/data/Russia,
//                          which is a similarly named but differently-framed
//                          image).
const DEG = Math.PI / 180;
const PHI1 = 49 * DEG;
const PHI2 = 59 * DEG;
const PHI0 = 54 * DEG;
const LAMBDA0 = 100 * DEG;
const N = (Math.cos(PHI1) - Math.cos(PHI2)) / (PHI2 - PHI1);
const G = Math.cos(PHI1) / N + PHI1;
const RHO0 = G - PHI0;

function project(lat: number, lon: number): { px: number; py: number } {
  const phi = lat * DEG;
  const lam = (lon < 0 ? lon + 360 : lon) * DEG;
  const rho = G - phi;
  const theta = N * (lam - LAMBDA0);
  // px / py are in unit-radian space; py is positive going north (math
  // convention), so the SVG mapping below flips it.
  return {
    px: rho * Math.sin(theta),
    py: RHO0 - rho * Math.cos(theta),
  };
}

// Calibrate the unit-radian projection onto the SVG viewBox (1181×637) by
// pinning the four geographic extremes of Russia (chosen so they coincide
// with the silhouette edges in any EDCP Russia map):
//   • West:  Kaliningrad sand-spit (54.4°N, 19.6°E)
//   • East:  Cape Dezhnev          (66.1°N, 169.7°E)
//   • North: Cape Fligely / Franz Josef Land (81.85°N, 59.25°E)
//   • South: Vladivostok           (43.13°N, 131.91°E) — projects further
//            south than Bazarduzu under EDCP because it sits near λ₀ and
//            doesn't get curved up.
// We reserve a 30 px margin so the dots don't kiss the SVG edge.
const SVG_W = 1181;
const SVG_H = 637;
const MARGIN = 30;
const WEST = project(54.4, 19.6);
const EAST = project(66.1, 169.7);
const NORTH = project(81.85, 59.25);
const SOUTH = project(43.13, 131.91);

const SVG_SCALE = (SVG_W - 2 * MARGIN) / (EAST.px - WEST.px);
const SVG_OFFSET_X = MARGIN - SVG_SCALE * WEST.px;
const SVG_Y_SCALE = (SVG_H - 2 * MARGIN) / (SOUTH.py - NORTH.py);
const SVG_OFFSET_Y = MARGIN - SVG_Y_SCALE * NORTH.py;
const RENDER_SCALE_X = MAP_WIDTH / SVG_W;
const RENDER_SCALE_Y = MAP_HEIGHT / SVG_H;

export function latLonToMap(lat: number, lon: number): { x: number; y: number } {
  const { px, py } = project(lat, lon);
  const svgX = SVG_SCALE * px + SVG_OFFSET_X;
  const svgY = SVG_Y_SCALE * py + SVG_OFFSET_Y;
  return {
    x: MAP_X_OFFSET + svgX * RENDER_SCALE_X,
    y: svgY * RENDER_SCALE_Y,
  };
}

// Legacy bounds (used elsewhere for safe defaults / tests). EDCP doesn't have
// rectangular bounds, but exporting these stops other modules from breaking
// on import.
export const MAP_LON_MIN = 19;
export const MAP_LON_MAX = 191;
export const MAP_LAT_MIN = 40;
export const MAP_LAT_MAX = 82;
