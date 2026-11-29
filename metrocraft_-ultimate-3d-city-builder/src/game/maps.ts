import {
  CELL_WORLD_SIZE,
  GRID_SIZE,
  HALF_WORLD,
  LandTileInfo,
  MapDefinition,
  TILE_CELLS,
  TILES_PER_SIDE,
} from './types';

export const MAPS: MapDefinition[] = [
  {
    id: 'green_valley',
    name: 'Green Valley',
    subtitle: 'Winding river & fertile rolling meadows',
    description:
      'A classic temperate river valley framed by gentle wooded ridges. Ideal for learning urban planning with ample flatland and fresh water.',
    biome: 'temperate',
    waterLevel: 1.6,
    baseLandPrice: 12000,
    resources: { water: 4, forest: 4, fertile: 5, minerals: 3 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 101,
    colors: {
      deepWater: '#1a4f6e',
      shallowWater: '#2f7fa0',
      sand: '#c9bc95',
      grassLow: '#5a8a4b',
      grassHigh: '#46703d',
      rock: '#6e7377',
      peak: '#959ba1',
      treePrimary: '#2f5e35',
      treeSecondary: '#447942',
      skyHorizon: '#b9d5e8',
    },
  },
  {
    id: 'coastal_paradise',
    name: 'Coastal Paradise',
    subtitle: 'Sunlit bay, sandy peninsula & deep shipping lane',
    description:
      'Build a glamorous harbor metropolis curving along an azure bay. Prime waterfront boosts land value and enables booming maritime trade.',
    biome: 'coastal',
    waterLevel: 2.35,
    baseLandPrice: 15000,
    resources: { water: 5, forest: 3, fertile: 3, minerals: 2 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 204,
    colors: {
      deepWater: '#124d73',
      shallowWater: '#2a9ab8',
      sand: '#dfd0a5',
      grassLow: '#66994e',
      grassHigh: '#4e7d42',
      rock: '#7a7e82',
      peak: '#a4a9ae',
      treePrimary: '#34683a',
      treeSecondary: '#51874a',
      skyHorizon: '#bfe0f2',
    },
  },
  {
    id: 'river_valley',
    name: 'River Valley',
    subtitle: 'Broad twin rivers & bridged delta plains',
    description:
      'Two majestic waterways split the valley into distinct boroughs, rewarding bold bridge engineering and ferry-linked districts.',
    biome: 'temperate',
    waterLevel: 1.9,
    baseLandPrice: 13000,
    resources: { water: 5, forest: 4, fertile: 5, minerals: 3 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 317,
    colors: {
      deepWater: '#184b68',
      shallowWater: '#2d7b98',
      sand: '#c4b68e',
      grassLow: '#538647',
      grassHigh: '#3f6b3a',
      rock: '#686e74',
      peak: '#8f969d',
      treePrimary: '#2b5831',
      treeSecondary: '#3f733e',
      skyHorizon: '#b4d0e4',
    },
  },
  {
    id: 'desert_frontier',
    name: 'Desert Frontier',
    subtitle: 'Red-ochre mesas & desert oasis canyon',
    description:
      'Carve an oasis metropolis amid sun-baked canyonlands. Solar power thrives here while water access along the canyon stream is precious.',
    biome: 'desert',
    waterLevel: 1.25,
    baseLandPrice: 11000,
    resources: { water: 2, forest: 1, fertile: 2, minerals: 5 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 429,
    colors: {
      deepWater: '#1c5a6d',
      shallowWater: '#348396',
      sand: '#d9b580',
      grassLow: '#c99c67',
      grassHigh: '#b17b4f',
      rock: '#8d5b44',
      peak: '#a97962',
      treePrimary: '#5e733b',
      treeSecondary: '#738546',
      skyHorizon: '#e5ccb0',
    },
  },
  {
    id: 'mountain_kingdom',
    name: 'Mountain Kingdom',
    subtitle: 'Dramatic alpine ridges & high-altitude basin',
    description:
      'Surrounded by soaring crags and mountain streams, land is scarce and terraced urban engineering separates thriving hubs from sprawl.',
    biome: 'alpine',
    waterLevel: 1.4,
    baseLandPrice: 14500,
    resources: { water: 3, forest: 4, fertile: 2, minerals: 5 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 538,
    colors: {
      deepWater: '#184664',
      shallowWater: '#2c6f8d',
      sand: '#a8a293',
      grassLow: '#527848',
      grassHigh: '#466142',
      rock: '#646b73',
      peak: '#dce3eb',
      treePrimary: '#254a34',
      treeSecondary: '#355f44',
      skyHorizon: '#c2d4e6',
    },
  },
  {
    id: 'island_city',
    name: 'Island City',
    subtitle: 'Central archipelago ringed by open ocean',
    description:
      'An ambitious island basin linked to the mainland by a causeway highway. Expand across surrounding islets with bridges and seaports.',
    biome: 'coastal',
    waterLevel: 2.55,
    baseLandPrice: 16500,
    resources: { water: 5, forest: 3, fertile: 3, minerals: 2 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 641,
    colors: {
      deepWater: '#104469',
      shallowWater: '#268fb0',
      sand: '#e3d5ac',
      grassLow: '#5e944c',
      grassHigh: '#49793f',
      rock: '#71787d',
      peak: '#9da5ab',
      treePrimary: '#2e6238',
      treeSecondary: '#478048',
      skyHorizon: '#b9def2',
    },
  },
  {
    id: 'lake_district',
    name: 'Lake District',
    subtitle: 'Crystal highland lakes & scenic timber shores',
    description:
      'Glacial lakes mirror pine-covered hills, creating unbeatable scenic land values for resorts, universities, and clean residential towns.',
    biome: 'forest',
    waterLevel: 2.1,
    baseLandPrice: 14000,
    resources: { water: 5, forest: 5, fertile: 3, minerals: 2 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 752,
    colors: {
      deepWater: '#144968',
      shallowWater: '#2d7f9f',
      sand: '#bfb595',
      grassLow: '#4e8047',
      grassHigh: '#3c683a',
      rock: '#676e75',
      peak: '#9ca4ac',
      treePrimary: '#244f31',
      treeSecondary: '#356840',
      skyHorizon: '#b8d3e6',
    },
  },
  {
    id: 'flatlands',
    name: 'Flatlands',
    subtitle: 'Expansive prairie ideal for megacity grids',
    description:
      'Vast, level agricultural plains with a calm irrigation canal. Maximum buildable space for massive rail networks, airports, and skyscrapers.',
    biome: 'temperate',
    waterLevel: 1.05,
    baseLandPrice: 9500,
    resources: { water: 3, forest: 2, fertile: 5, minerals: 3 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 863,
    colors: {
      deepWater: '#1c526f',
      shallowWater: '#347d99',
      sand: '#c9be97',
      grassLow: '#69944c',
      grassHigh: '#598241',
      rock: '#75797d',
      peak: '#999ea3',
      treePrimary: '#366435',
      treeSecondary: '#4f7f44',
      skyHorizon: '#c5dceb',
    },
  },
  {
    id: 'snow_valley',
    name: 'Snow Valley',
    subtitle: 'Frosty alpine corridor & evergreen taiga',
    description:
      'A crisp winterland with snow-dusted valleys and icy streams. Higher power demand meets breathtaking winter-resort tourism potential.',
    biome: 'snow',
    waterLevel: 1.55,
    baseLandPrice: 13500,
    resources: { water: 4, forest: 4, fertile: 1, minerals: 4 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 974,
    colors: {
      deepWater: '#173e5c',
      shallowWater: '#326787',
      sand: '#b9c4cf',
      grassLow: '#cfd9e2',
      grassHigh: '#dfe7ef',
      rock: '#636d78',
      peak: '#f0f5fa',
      treePrimary: '#21453a',
      treeSecondary: '#2d594c',
      skyHorizon: '#cedbe8',
    },
  },
  {
    id: 'industrial_frontier',
    name: 'Industrial Frontier',
    subtitle: 'Mineral-rich basin & heavy freight shipping channel',
    description:
      'Rich ore and oil veins line a wide navigable river channel—engineered for heavy manufacturing, freight rail, and container ports.',
    biome: 'industrial',
    waterLevel: 1.75,
    baseLandPrice: 10500,
    resources: { water: 4, forest: 2, fertile: 2, minerals: 5 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 1085,
    colors: {
      deepWater: '#1c4457',
      shallowWater: '#316578',
      sand: '#b0a58a',
      grassLow: '#6e7e4b',
      grassHigh: '#5d6b42',
      rock: '#5e6166',
      peak: '#84888e',
      treePrimary: '#375436',
      treeSecondary: '#4a6641',
      skyHorizon: '#bcc9d4',
    },
  },
  {
    id: 'tropical_coast',
    name: 'Tropical Coast',
    subtitle: 'Emerald lagoon, warm coves & lush headlands',
    description:
      'Turquoise lagoons and emerald hills invite a vibrant resort and cruise-ship capital. Balance tourism growth with coastal preservation.',
    biome: 'tropical',
    waterLevel: 2.3,
    baseLandPrice: 16000,
    resources: { water: 5, forest: 5, fertile: 4, minerals: 2 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 1196,
    colors: {
      deepWater: '#0c5c75',
      shallowWater: '#21b2b8',
      sand: '#ebdcb0',
      grassLow: '#4f9c46',
      grassHigh: '#398039',
      rock: '#6d7570',
      peak: '#959e99',
      treePrimary: '#236b32',
      treeSecondary: '#398c3e',
      skyHorizon: '#b9e5f0',
    },
  },
  {
    id: 'forest_highlands',
    name: 'Forest Highlands',
    subtitle: 'Ancient timberland & stepped scenic plateaus',
    description:
      'Dense old-growth conifers cloak wide elevated plateaus above a clear mountain creek. Timber wealth and eco-friendly living shine here.',
    biome: 'forest',
    waterLevel: 1.5,
    baseLandPrice: 12500,
    resources: { water: 3, forest: 5, fertile: 4, minerals: 4 },
    startTile: [2, 3],
    highwaySide: 'south',
    seed: 1307,
    colors: {
      deepWater: '#164a63',
      shallowWater: '#2c7791',
      sand: '#b5ab8d',
      grassLow: '#487941',
      grassHigh: '#386336',
      rock: '#63696e',
      peak: '#8e959c',
      treePrimary: '#1f4d2b',
      treeSecondary: '#306639',
      skyHorizon: '#b3cde0',
    },
  },
];

export function getMapById(mapId: string): MapDefinition {
  return MAPS.find((m) => m.id === mapId) ?? MAPS[0];
}

// Fast deterministic 2D value noise + fBM
function hash2(ix: number, iz: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2(x: number, z: number, seed: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, z * freq, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return value / norm;
}

/**
 * Computes natural base terrain height at world coordinates (wx, wz)
 * where playable map spans [-HALF_WORLD, +HALF_WORLD] = [-60, +60].
 * Guarantees the starting tile + external highway corridor is gently flat & above water!
 */
export function sampleNaturalElevation(map: MapDefinition, wx: number, wz: number): number {
  const nx = wx / 60; // -1..1 across playable area
  const nz = wz / 60;
  const s = map.seed;

  const n1 = fbm2(wx * 0.016, wz * 0.016, s, 4);
  const n2 = fbm2(wx * 0.045 + 17.3, wz * 0.045 - 9.1, s + 97, 3);
  const ridge = 1 - Math.abs(fbm2(wx * 0.014 - 5, wz * 0.014 + 3, s + 211, 3) * 2 - 1);

  let h = 2.6 + (n1 - 0.45) * 4.5 + (n2 - 0.5) * 1.4;

  switch (map.id) {
    case 'green_valley': {
      // Gentle winding river from west-north to east
      const riverZ = -14 + Math.sin(wx * 0.045) * 11;
      const distRiver = Math.abs(wz - riverZ);
      const riverCarve = Math.max(0, 1 - distRiver / 9.5);
      h -= riverCarve * riverCarve * 3.8;
      // Distant scenic hills around north/west/east
      const rim = Math.max(0, Math.hypot(nx, nz * 0.9) - 0.85);
      h += rim * rim * 12;
      break;
    }
    case 'coastal_paradise': {
      // Ocean on north/northeast side
      const coastLine = -12 + Math.sin(wx * 0.05) * 12 - wx * 0.12;
      if (wz < coastLine) {
        const d = (coastLine - wz) / 24;
        h -= Math.min(4.8, d * 5.2);
      } else {
        h += Math.min(2.2, (wz - coastLine) * 0.04);
      }
      break;
    }
    case 'river_valley': {
      const r1 = Math.abs(wz - (-18 + Math.sin(wx * 0.05) * 8));
      const r2 = Math.abs(wx - (-22 + Math.cos(wz * 0.05) * 9));
      h -= Math.max(0, 1 - r1 / 8.5) ** 2 * 3.9;
      h -= Math.max(0, 1 - r2 / 8.0) ** 2 * 3.6;
      break;
    }
    case 'desert_frontier': {
      // Mesas + oasis stream
      const mesa = n1 > 0.63 ? (n1 - 0.63) * 18 : 0;
      h = 2.4 + mesa + (n2 - 0.5) * 0.9;
      const oasisDist = Math.abs(wz - (-20 + Math.sin(wx * 0.06) * 7));
      h -= Math.max(0, 1 - oasisDist / 7.5) ** 2 * 3.0;
      break;
    }
    case 'mountain_kingdom': {
      const distCenter = Math.hypot(nx, nz - 0.15);
      h = 2.5 + ridge * ridge * 7.5 * Math.max(0.12, distCenter) + (n2 - 0.5) * 1.6;
      const creek = Math.abs(wx - (18 + Math.sin(wz * 0.07) * 8));
      h -= Math.max(0, 1 - creek / 6.5) ** 2 * 3.3;
      break;
    }
    case 'island_city': {
      // Central large island + 2 side islets surrounded by ocean
      const dMain = Math.hypot(nx * 1.15, (nz - 0.12) * 1.25);
      const dWest = Math.hypot((nx + 0.72) * 2.1, (nz + 0.35) * 2.1);
      const dEast = Math.hypot((nx - 0.7) * 2.0, (nz + 0.3) * 2.0);
      const landFactor = Math.max(
        1.15 - dMain,
        0.75 - dWest,
        0.75 - dEast
      );
      h = 1.4 + landFactor * 4.4 + (n2 - 0.5) * 1.1;
      break;
    }
    case 'lake_district': {
      const l1 = Math.hypot(wx + 16, wz + 16);
      const l2 = Math.hypot(wx - 22, wz + 10);
      h -= Math.max(0, 1 - l1 / 20) ** 2 * 3.8;
      h -= Math.max(0, 1 - l2 / 17) ** 2 * 3.5;
      const outer = Math.max(0, Math.hypot(nx, nz) - 0.9);
      h += outer * 8;
      break;
    }
    case 'flatlands': {
      h = 2.3 + (n1 - 0.5) * 1.2 + (n2 - 0.5) * 0.4;
      const canal = Math.abs(wz + 22);
      h -= Math.max(0, 1 - canal / 6.2) ** 2 * 2.6;
      break;
    }
    case 'snow_valley': {
      const valley = Math.abs(nx) * 7.5;
      h = 2.5 + Math.max(0, valley - 2.6) * (0.7 + ridge) + (n2 - 0.5) * 1.2;
      const stream = Math.abs(wx - (-14 + Math.sin(wz * 0.06) * 7));
      h -= Math.max(0, 1 - stream / 7.0) ** 2 * 3.1;
      break;
    }
    case 'industrial_frontier': {
      h = 2.6 + (n1 - 0.45) * 3.4;
      const channel = Math.abs(wz - (-10 + Math.sin(wx * 0.03) * 6));
      h -= Math.max(0, 1 - channel / 9.5) ** 2 * 3.9;
      break;
    }
    case 'tropical_coast': {
      const lagoon = -8 + Math.sin(wx * 0.07) * 14;
      if (wz < lagoon) {
        h -= Math.min(4.6, ((lagoon - wz) / 20) * 4.8);
      } else {
        h += ridge * 2.8;
      }
      break;
    }
    case 'forest_highlands': {
      const plateau = Math.round(n1 * 3) * 1.5;
      h = 2.4 + plateau * 0.8 + (n2 - 0.5) * 1.1;
      const creek = Math.abs(wz - (-16 + Math.cos(wx * 0.05) * 9));
      h -= Math.max(0, 1 - creek / 7.5) ** 2 * 3.4;
      break;
    }
  }

  // Smoothly flatten the starting tile + southern external highway entry corridor
  // Start tile [2, 3] spans cells x: 24..35, z: 36..47 -> world x: [-12, +12], z: [12, 36]
  // External highway runs from world z = +130 down to z = +34 at x ≈ 0..2
  const startCenterX = (map.startTile[0] + 0.5) * TILE_CELLS * CELL_WORLD_SIZE - HALF_WORLD;
  const startCenterZ = (map.startTile[1] + 0.5) * TILE_CELLS * CELL_WORLD_SIZE - HALF_WORLD;
  const distStart = Math.hypot(wx - startCenterX, wz - startCenterZ);
  const flatHeight = Math.max(map.waterLevel + 1.15, 2.7);

  if (distStart < 22) {
    const t = Math.max(0, Math.min(1, (22 - distStart) / 10));
    const blend = t * t * (3 - 2 * t);
    h = h * (1 - blend) + flatHeight * blend;
  }

  // Flatten highway corridor entering from the south edge (x around 0, z >= startCenterZ)
  if (wz >= startCenterZ - 2) {
    const distHwy = Math.abs(wx - startCenterX);
    if (distHwy < 12) {
      const t = Math.max(0, Math.min(1, (12 - distHwy) / 6));
      const blend = t * t * (3 - 2 * t);
      h = h * (1 - blend) + flatHeight * blend;
    }
  }

  return Math.max(0.1, h);
}

/**
 * Returns whether a natural tree grows on cell (cx, cz) on an untouched map.
 */
export function sampleNaturalTree(map: MapDefinition, cx: number, cz: number, elev: number): boolean {
  if (elev < map.waterLevel + 0.45 || elev > 7.8) return false;
  // Keep highway entry corridor clear
  const hwyX = map.startTile[0] * TILE_CELLS + Math.floor(TILE_CELLS / 2);
  const startZMin = map.startTile[1] * TILE_CELLS + TILE_CELLS - 3;
  if (Math.abs(cx - hwyX) <= 3 && cz >= startZMin) return false;

  const wx = (cx + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
  const wz = (cz + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
  const density = fbm2(wx * 0.055 + 41, wz * 0.055 - 23, map.seed + 503, 3);
  const threshold = 0.72 - map.resources.forest * 0.075;
  const jitter = hash2(cx, cz, map.seed + 991);
  return density > threshold && jitter > 0.38;
}

/**
 * Computes tile metadata for all 5x5 purchasable land tiles on a given map.
 */
export function computeLandTiles(map: MapDefinition, ownedSet: Set<string>): LandTileInfo[] {
  const tiles: LandTileInfo[] = [];
  for (let tz = 0; tz < TILES_PER_SIDE; tz++) {
    for (let tx = 0; tx < TILES_PER_SIDE; tx++) {
      let waterCells = 0;
      let treeCells = 0;
      let elevSum = 0;
      const total = TILE_CELLS * TILE_CELLS;

      for (let dz = 0; dz < TILE_CELLS; dz++) {
        for (let dx = 0; dx < TILE_CELLS; dx++) {
          const cx = tx * TILE_CELLS + dx;
          const cz = tz * TILE_CELLS + dz;
          const wx = (cx + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
          const wz = (cz + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
          const e = sampleNaturalElevation(map, wx, wz);
          elevSum += e;
          if (e < map.waterLevel) waterCells++;
          if (sampleNaturalTree(map, cx, cz, e)) treeCells++;
        }
      }

      const waterPercent = Math.round((waterCells / total) * 100);
      const forestRating = Math.min(100, Math.round((treeCells / total) * 190));
      const avgElevation = +(elevSum / total).toFixed(1);
      const fertileNoise = fbm2(tx * 0.9 + 5, tz * 0.9 + 2, map.seed + 71, 2);
      const oreNoise = fbm2(tx * 1.1 - 3, tz * 1.1 + 7, map.seed + 131, 2);
      const oilNoise = fbm2(tx * 1.2 + 9, tz * 1.2 - 4, map.seed + 199, 2);

      const fertileRating = Math.round(
        Math.min(100, fertileNoise * 65 + map.resources.fertile * 10)
      );
      const oreRating = Math.round(
        Math.min(100, oreNoise * 60 + map.resources.minerals * 10 + (avgElevation > 4 ? 15 : 0))
      );
      const oilRating = Math.round(
        Math.min(100, oilNoise * 55 + map.resources.minerals * 8)
      );

      // Price scales with distance from start tile and scenic waterfront
      const dist = Math.abs(tx - map.startTile[0]) + Math.abs(tz - map.startTile[1]);
      const waterBonus = waterPercent > 8 && waterPercent < 70 ? 1.25 : 1.0;
      const price = Math.round((map.baseLandPrice * (1 + dist * 0.22) * waterBonus) / 500) * 500;

      tiles.push({
        tx,
        tz,
        owned: ownedSet.has(`${tx},${tz}`),
        price,
        waterPercent,
        forestRating,
        fertileRating,
        oreRating,
        oilRating,
        avgElevation,
      });
    }
  }
  return tiles;
}

/**
 * Returns the external highway entry cells inside the playable grid (only the boundary stub
 * leading from the south border z = 59 up to the start tile's southern edge z = 47).
 * No internal road network is prebuilt!
 */
export function getExternalHighwayCells(map: MapDefinition): Array<{ x: number; z: number }> {
  const hwyX = map.startTile[0] * TILE_CELLS + Math.floor(TILE_CELLS / 2); // cell 30
  const startBottomZ = (map.startTile[1] + 1) * TILE_CELLS - 1; // cell 47
  const cells: Array<{ x: number; z: number }> = [];
  for (let z = GRID_SIZE - 1; z >= startBottomZ; z--) {
    cells.push({ x: hwyX, z });
  }
  return cells;
}

/**
 * External Line 1 — Independent Passenger Railway entering beside the highway (west flank, hwyX - 2).
 */
export function getExternalPassengerRailCells(map: MapDefinition): Array<{ x: number; z: number }> {
  const railX = map.startTile[0] * TILE_CELLS + Math.floor(TILE_CELLS / 2) - 2; // cell 28
  const startBottomZ = (map.startTile[1] + 1) * TILE_CELLS - 1; // cell 47
  const cells: Array<{ x: number; z: number }> = [];
  for (let z = GRID_SIZE - 1; z >= startBottomZ; z--) {
    cells.push({ x: railX, z });
  }
  return cells;
}

/**
 * External Line 2 — Independent Cargo Freight Railway entering beside the highway (east flank, hwyX + 2).
 */
export function getExternalCargoRailCells(map: MapDefinition): Array<{ x: number; z: number }> {
  const railX = map.startTile[0] * TILE_CELLS + Math.floor(TILE_CELLS / 2) + 2; // cell 32
  const startBottomZ = (map.startTile[1] + 1) * TILE_CELLS - 1; // cell 47
  const cells: Array<{ x: number; z: number }> = [];
  for (let z = GRID_SIZE - 1; z >= startBottomZ; z--) {
    cells.push({ x: railX, z });
  }
  return cells;
}

