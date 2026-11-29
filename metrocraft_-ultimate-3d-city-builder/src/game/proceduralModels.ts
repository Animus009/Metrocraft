import * as THREE from 'three';
import {
  AircraftCategory,
  AirportGroundVehicleKind,
  BridgeStyle,
  BuildingType,
  CargoTrainCategory,
  CELL_WORLD_SIZE,
  CityBuilding,
  RoadSurfaceStyle,
  RoadType,
  VehicleCategory,
} from './types';
import {
  addParkPropsToGroup,
  buildExpansionBuilding,
  createBridgeStructure,
  createCitizenMesh as buildCitizenMesh,
  createExpandedVehicleMesh as buildExpandedVehicleMesh,
  createTrafficLightMesh as buildTrafficLightMesh,
  ExpansionModelContext,
} from './expansionModels';
import {
  AirportAndRailTextures,
  buildAirportOrRailBuilding,
  createAircraftMesh as buildAircraftMesh,
  createAirportAndRailTextures,
  createAirportGroundVehicleMesh as buildAirportGroundVehicleMesh,
  createCargoTrainMesh as buildCargoTrainMesh,
  createPassengerTrainMesh as buildPassengerTrainMesh,
} from './airportAndRailModels';
import { createPropMesh as buildPropMesh } from './propModels';
import { PROPS_BY_ID } from './propsCatalog';

export interface ProceduralAssetLibrary {
  windowEmissiveMats: THREE.MeshStandardMaterial[];
  streetLampGlowMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  runwayLightMat: THREE.MeshStandardMaterial;
  airportRailTextures: AirportAndRailTextures;
  roadTextures: {
    asphalt2: THREE.CanvasTexture;
    asphalt4: THREE.CanvasTexture;
    asphalt6: THREE.CanvasTexture;
    highway: THREE.CanvasTexture;
    rail: THREE.CanvasTexture;
    railCargo: THREE.CanvasTexture;
    intersection: THREE.CanvasTexture;
  };
  getRoadTexture: (
    roadType: RoadType,
    surface: RoadSurfaceStyle,
    isIntersection: boolean
  ) => THREE.CanvasTexture;
  createBuildingMesh: (b: CityBuilding) => THREE.Group;
  createBridgeMesh: (
    style: BridgeStyle,
    horiz: boolean,
    yDeck: number,
    waterLevel: number
  ) => THREE.Group;
  createPowerPylonMesh: (powered: boolean, isWater: boolean) => THREE.Group;
  powerCableMat: THREE.MeshStandardMaterial;
  createVehicleMesh: (kind: 'car' | 'truck' | 'bus' | 'emergency', colorHex: number) => THREE.Group;
  createExpandedVehicleMesh: (category: VehicleCategory, colorHex: number) => THREE.Group;
  createCitizenMesh: (shirtHex: number) => THREE.Group;
  createTrafficLightMesh: () => THREE.Group;
  createCityEntranceArch: (style: 'standard' | 'grand_arch' | 'futuristic', accentHex: string) => THREE.Group;
  createTrainMesh: () => THREE.Group;
  createPassengerTrainMesh: () => THREE.Group;
  createCargoTrainMesh: (type: CargoTrainCategory) => THREE.Group;
  createShipMesh: (kind: 'cargo' | 'cruise' | 'ferry' | 'fishing') => THREE.Group;
  createAirplaneMesh: () => THREE.Group;
  createAircraftMesh: (category: AircraftCategory) => THREE.Group;
  createAirportGroundVehicleMesh: (kind: AirportGroundVehicleKind) => THREE.Group;
  createPropMesh: (propId: string) => THREE.Group;
  setNightFactor: (nightFactor: number) => void; // 0 = day, 1 = night
  dispose: () => void;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  anisotropy: number,
  srgb = true
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralAssetLibrary(maxAnisotropy: number): ProceduralAssetLibrary {
  const disposableTextures: THREE.Texture[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const windowEmissiveMats: THREE.MeshStandardMaterial[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const airportRailTextures = createAirportAndRailTextures(maxAnisotropy);

  // --- Shared Road & Rail Textures ---
  const roadTextures = {
    asphalt2: makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#39414a';
        ctx.fillRect(0, 0, w, h);
        // Sidewalks on edges
        ctx.fillStyle = '#9aa3ad';
        ctx.fillRect(0, 0, 26, h);
        ctx.fillRect(w - 26, 0, 26, h);
        ctx.fillStyle = '#79828c';
        ctx.fillRect(24, 0, 4, h);
        ctx.fillRect(w - 28, 0, 4, h);
        // Subtle asphalt grain
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        for (let i = 0; i < 400; i++) {
          ctx.fillRect(28 + Math.random() * (w - 56), Math.random() * h, 2, 2);
        }
        // Dashed yellow center line
        ctx.fillStyle = '#e5b84b';
        for (let y = 14; y < h; y += 52) {
          ctx.fillRect(w / 2 - 3, y, 6, 26);
        }
      },
      maxAnisotropy
    ),
    asphalt4: makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#323a44';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#96a0aa';
        ctx.fillRect(0, 0, 18, h);
        ctx.fillRect(w - 18, 0, 18, h);
        // Double yellow median
        ctx.fillStyle = '#e8b949';
        ctx.fillRect(w / 2 - 6, 0, 4, h);
        ctx.fillRect(w / 2 + 2, 0, 4, h);
        // White lane dashes
        ctx.fillStyle = '#d7e0ea';
        for (let y = 10; y < h; y += 44) {
          ctx.fillRect(w * 0.28, y, 4, 22);
          ctx.fillRect(w * 0.72 - 4, y, 4, 22);
        }
      },
      maxAnisotropy
    ),
    asphalt6: makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#2d353f';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#8e99a4';
        ctx.fillRect(0, 0, 12, h);
        ctx.fillRect(w - 12, 0, 12, h);
        // Landscaped center divider
        ctx.fillStyle = '#4f7a49';
        ctx.fillRect(w / 2 - 8, 0, 16, h);
        ctx.fillStyle = '#a0aab4';
        ctx.fillRect(w / 2 - 10, 0, 2, h);
        ctx.fillRect(w / 2 + 8, 0, 2, h);
        // Lane markers
        ctx.fillStyle = '#d9e2ec';
        for (let y = 12; y < h; y += 40) {
          ctx.fillRect(w * 0.2, y, 3, 20);
          ctx.fillRect(w * 0.34, y, 3, 20);
          ctx.fillRect(w * 0.66 - 3, y, 3, 20);
          ctx.fillRect(w * 0.8 - 3, y, 3, 20);
        }
      },
      maxAnisotropy
    ),
    highway: makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#262d36';
        ctx.fillRect(0, 0, w, h);
        // Concrete shoulder & barriers
        ctx.fillStyle = '#b4bcc4';
        ctx.fillRect(0, 0, 12, h);
        ctx.fillRect(w - 12, 0, 12, h);
        // Solid edge lines
        ctx.fillStyle = '#f0f4f8';
        ctx.fillRect(16, 0, 4, h);
        ctx.fillRect(w - 20, 0, 4, h);
        // Center jersey barrier
        ctx.fillStyle = '#c4cbd2';
        ctx.fillRect(w / 2 - 6, 0, 12, h);
        ctx.fillStyle = '#e8b949';
        ctx.fillRect(w / 2 - 11, 0, 3, h);
        ctx.fillRect(w / 2 + 8, 0, 3, h);
        // Dashed lane markings
        ctx.fillStyle = '#e5edf5';
        for (let y = 10; y < h; y += 44) {
          ctx.fillRect(w * 0.27, y, 4, 24);
          ctx.fillRect(w * 0.73 - 4, y, 4, 24);
        }
      },
      maxAnisotropy
    ),
    rail: airportRailTextures.passengerRailTex,
    railCargo: airportRailTextures.cargoRailTex,
    intersection: makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#353d47';
        ctx.fillRect(0, 0, w, h);
        // Corner sidewalk pads
        ctx.fillStyle = '#9aa3ad';
        const c = 26;
        ctx.fillRect(0, 0, c, c);
        ctx.fillRect(w - c, 0, c, c);
        ctx.fillRect(0, h - c, c, c);
        ctx.fillRect(w - c, h - c, c, c);
        // Crosswalk stripes on all 4 sides
        ctx.fillStyle = '#d7e0e9';
        for (let i = 40; i < w - 40; i += 24) {
          ctx.fillRect(i, 12, 12, 22);
          ctx.fillRect(i, h - 34, 12, 22);
          ctx.fillRect(12, i, 22, 12);
          ctx.fillRect(w - 34, i, 22, 12);
        }
      },
      maxAnisotropy
    ),
  };
  Object.values(roadTextures).forEach((t) => {
    if (t !== airportRailTextures.passengerRailTex && t !== airportRailTextures.cargoRailTex) {
      disposableTextures.push(t);
    }
  });

  // Additional v2.1 specialized road & surface textures (lazy cached by key)
  const dynamicRoadTexCache = new Map<string, THREE.CanvasTexture>();
  const surfaceBaseHex: Record<RoadSurfaceStyle, string> = {
    asphalt: '#353d47',
    concrete: '#76808a',
    brick: '#8a5243',
    slate: '#475569',
  };

  function getRoadTexture(
    roadType: RoadType,
    surface: RoadSurfaceStyle,
    isIntersection: boolean
  ): THREE.CanvasTexture {
    if (roadType === 'rail') return roadTextures.rail;
    if (roadType === 'rail_cargo') return roadTextures.railCargo;
    if (surface === 'asphalt') {
      if (isIntersection && roadType !== 'road_roundabout' && roadType !== 'road_pedestrian' && roadType !== 'road_decorative') {
        return roadTextures.intersection;
      }
      if (roadType === 'road_2lane') return roadTextures.asphalt2;
      if (roadType === 'road_4lane') return roadTextures.asphalt4;
      if (roadType === 'road_6lane') return roadTextures.asphalt6;
      if (roadType === 'highway') return roadTextures.highway;
    }

    const cacheKey = `${roadType}|${surface}|${isIntersection ? 1 : 0}`;
    const cached = dynamicRoadTexCache.get(cacheKey);
    if (cached) return cached;

    const tex = makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        const baseColor =
          roadType === 'road_pedestrian' || roadType === 'road_decorative'
            ? '#9a6251'
            : roadType === 'road_industrial'
            ? '#646e78'
            : surfaceBaseHex[surface] ?? '#353d47';

        ctx.fillStyle = baseColor;
        ctx.fillRect(0, 0, w, h);

        // Brick cobblestone texture when brick surface or decorative/pedestrian road
        if (surface === 'brick' || roadType === 'road_pedestrian' || roadType === 'road_decorative') {
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          for (let y = 0; y < h; y += 16) {
            for (let x = (y % 32 === 0 ? 0 : 12); x < w; x += 24) {
              ctx.fillRect(x, y, 20, 12);
            }
          }
        }

        if (isIntersection && roadType !== 'road_roundabout') {
          ctx.fillStyle = '#9aa3ad';
          const c = 24;
          ctx.fillRect(0, 0, c, c);
          ctx.fillRect(w - c, 0, c, c);
          ctx.fillRect(0, h - c, c, c);
          ctx.fillRect(w - c, h - c, c, c);
          ctx.fillStyle = '#e2e8f0';
          for (let i = 40; i < w - 40; i += 24) {
            ctx.fillRect(i, 10, 12, 20);
            ctx.fillRect(i, h - 30, 12, 20);
            ctx.fillRect(10, i, 20, 12);
            ctx.fillRect(w - 30, i, 20, 12);
          }
          return;
        }

        if (roadType === 'road_roundabout') {
          // Circular rotary asphalt + painted white ring + central curb
          ctx.fillStyle = '#333b45';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 6;
          ctx.setLineDash([18, 14]);
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 84, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#4e7d47';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 46, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 6;
          ctx.stroke();
          return;
        }

        // Sidewalks
        const sw = roadType === 'road_residential' || roadType === 'road_pedestrian' ? 32 : roadType === 'road_8lane' || roadType === 'highway' ? 10 : 20;
        ctx.fillStyle = roadType === 'road_decorative' ? '#d6c7b2' : '#9aa3ad';
        ctx.fillRect(0, 0, sw, h);
        ctx.fillRect(w - sw, 0, sw, h);

        if (roadType === 'road_bicycle') {
          // Emerald green cycleway stripes
          ctx.fillStyle = '#059669';
          ctx.fillRect(sw + 8, 0, w - sw * 2 - 16, h);
          ctx.fillStyle = '#ecfdf5';
          for (let y = 16; y < h; y += 50) {
            ctx.fillRect(w / 2 - 3, y, 6, 26);
          }
        } else if (roadType === 'road_bus') {
          // Crimson BRT bus-only lanes
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(sw + 10, 0, w - sw * 2 - 20, h);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(w / 2 - 3, 0, 6, h);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 28px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('BUS', w * 0.3, 140);
          ctx.fillText('BUS', w * 0.7, 140);
        } else if (roadType === 'road_tram') {
          // Embedded gleaming tram rails in asphalt
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(w * 0.32, 0, 5, h);
          ctx.fillRect(w * 0.44, 0, 5, h);
          ctx.fillRect(w * 0.56, 0, 5, h);
          ctx.fillRect(w * 0.68, 0, 5, h);
          ctx.fillStyle = '#e5b84b';
          ctx.fillRect(w / 2 - 2, 0, 4, h);
        } else if (roadType === 'road_oneway') {
          // Crisp directional white chevrons
          ctx.fillStyle = '#e2e8f0';
          for (let y = 36; y < h; y += 90) {
            ctx.beginPath();
            ctx.moveTo(w / 2, y);
            ctx.lineTo(w / 2 - 22, y + 26);
            ctx.lineTo(w / 2 + 22, y + 26);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(w / 2 - 7, y + 26, 14, 24);
          }
        } else if (roadType === 'road_8lane') {
          // Grand 8-lane boulevard with landscaped median & 3 dashed dividers per side
          ctx.fillStyle = '#3f6e42';
          ctx.fillRect(w / 2 - 9, 0, 18, h);
          ctx.fillStyle = '#e2e8f0';
          for (let y = 10; y < h; y += 38) {
            for (const fx of [0.16, 0.27, 0.38, 0.62, 0.73, 0.84]) {
              ctx.fillRect(w * fx - 1.5, y, 3, 18);
            }
          }
        } else if (roadType === 'road_pedestrian') {
          // Decorative stone central runner
          ctx.fillStyle = '#e7dfd5';
          ctx.fillRect(w / 2 - 14, 0, 28, h);
        } else if (roadType === 'road_tunnel') {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(14, 0, w - 28, h);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(16, 0, 4, h);
          ctx.fillRect(w - 20, 0, 4, h);
          ctx.fillStyle = '#e8b949';
          for (let y = 14; y < h; y += 44) ctx.fillRect(w / 2 - 3, y, 6, 22);
        } else {
          // Standard dashed yellow center line + zebra crosswalk ends
          ctx.fillStyle = '#e5b84b';
          for (let y = 14; y < h; y += 52) {
            ctx.fillRect(w / 2 - 3, y, 6, 26);
          }
          // Parking bay ticks on small/2-lane roads
          if (roadType === 'road_residential' || roadType === 'road_2lane') {
            ctx.fillStyle = 'rgba(226,232,240,0.45)';
            for (let y = 12; y < h; y += 64) {
              ctx.fillRect(sw + 2, y, 16, 3);
              ctx.fillRect(w - sw - 18, y, 16, 3);
            }
          }
        }
      },
      maxAnisotropy
    );
    disposableTextures.push(tex);
    dynamicRoadTexCache.set(cacheKey, tex);
    return tex;
  }

  // --- Procedural Building Facade + Emissive Window Maps ---
  function createFacadeMaterial(
    wallHex: string,
    winTint: string,
    glowHex: string,
    cols: number,
    rows: number,
    glassy: boolean
  ): THREE.MeshStandardMaterial {
    const litMask: boolean[] = [];
    for (let i = 0; i < cols * rows; i++) {
      litMask.push(Math.random() > 0.36);
    }

    const albedo = makeCanvasTexture(
      128,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = wallHex;
        ctx.fillRect(0, 0, w, h);
        // Subtle floor banding
        ctx.fillStyle = 'rgba(0,0,0,0.09)';
        const rh = h / rows;
        const cw = w / cols;
        for (let r = 0; r < rows; r++) {
          ctx.fillRect(0, r * rh, w, 3);
          for (let c = 0; c < cols; c++) {
            const padX = glassy ? 2 : 5;
            const padY = glassy ? 4 : 7;
            ctx.fillStyle = winTint;
            ctx.fillRect(c * cw + padX, r * rh + padY, cw - padX * 2, rh - padY * 2);
            // Window reflection highlight
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(c * cw + padX, r * rh + padY, (cw - padX * 2) * 0.45, 3);
          }
        }
      },
      maxAnisotropy,
      true
    );

    const emissiveMap = makeCanvasTexture(
      128,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        const rh = h / rows;
        const cw = w / cols;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (!litMask[r * cols + c]) continue;
            const padX = glassy ? 2 : 5;
            const padY = glassy ? 4 : 7;
            ctx.fillStyle = glowHex;
            ctx.fillRect(c * cw + padX, r * rh + padY, cw - padX * 2, rh - padY * 2);
          }
        }
      },
      maxAnisotropy,
      true
    );

    disposableTextures.push(albedo, emissiveMap);
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: albedo,
        emissive: new THREE.Color(glowHex),
        emissiveMap,
        emissiveIntensity: 0.05,
        roughness: glassy ? 0.22 : 0.72,
        metalness: glassy ? 0.55 : 0.08,
      })
    );
    windowEmissiveMats.push(mat);
    return mat;
  }

  const resFacadeMats = [
    createFacadeMaterial('#e7dfd3', '#496378', '#ffd996', 3, 4, false),
    createFacadeMaterial('#d9cbb8', '#3c5368', '#ffcf7d', 4, 5, false),
    createFacadeMaterial('#cbd5df', '#2d4b66', '#ffe4ad', 4, 8, true),
    createFacadeMaterial('#d8e1e9', '#25425c', '#ffdca0', 5, 10, true),
  ];

  const comFacadeMats = [
    createFacadeMaterial('#cfd8e0', '#2b5575', '#9ee6ff', 4, 4, false),
    createFacadeMaterial('#9bb2c7', '#1e4260', '#a8eeff', 5, 8, true),
    createFacadeMaterial('#6f95b8', '#173754', '#b8f3ff', 6, 12, true),
    createFacadeMaterial('#557c9e', '#132e47', '#ffe8a8', 6, 14, true),
  ];

  const indFacadeMats = [
    createFacadeMaterial('#7f7a74', '#394149', '#ffb86b', 4, 3, false),
    createFacadeMaterial('#6f7479', '#2e3842', '#ffa95c', 5, 3, false),
  ];

  // --- Dedicated Architectural Office Zone Curtain-Wall Facades ---
  function createOfficeCurtainWall(
    frameHex: string,
    glassHex: string,
    glowHex: string,
    cols: number,
    rows: number
  ): THREE.MeshStandardMaterial {
    const litRows: boolean[] = [];
    for (let r = 0; r < rows; r++) litRows.push(Math.random() > 0.28);

    const albedo = makeCanvasTexture(
      128,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = glassHex;
        ctx.fillRect(0, 0, w, h);
        const rh = h / rows;
        const cw = w / cols;
        // Horizontal spandrel bands + glossy sky reflection gradient
        for (let r = 0; r < rows; r++) {
          const grad = ctx.createLinearGradient(0, r * rh, 0, (r + 1) * rh);
          grad.addColorStop(0, 'rgba(255,255,255,0.22)');
          grad.addColorStop(0.55, 'rgba(255,255,255,0.04)');
          grad.addColorStop(1, 'rgba(0,0,0,0.18)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, r * rh, w, rh);
          // Aluminum spandrel floor divider
          ctx.fillStyle = frameHex;
          ctx.fillRect(0, r * rh, w, 4);
        }
        // Crisp vertical steel mullions
        ctx.fillStyle = frameHex;
        for (let c = 0; c <= cols; c++) {
          ctx.fillRect(Math.floor(c * cw) - 1, 0, 2, h);
        }
      },
      maxAnisotropy,
      true
    );

    const emissiveMap = makeCanvasTexture(
      128,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        const rh = h / rows;
        const cw = w / cols;
        for (let r = 0; r < rows; r++) {
          if (!litRows[r]) continue;
          for (let c = 0; c < cols; c++) {
            if ((r * 7 + c * 3) % 5 === 0) continue;
            ctx.fillStyle = glowHex;
            ctx.fillRect(c * cw + 2, r * rh + 5, cw - 4, rh - 7);
          }
        }
      },
      maxAnisotropy,
      true
    );

    disposableTextures.push(albedo, emissiveMap);
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: albedo,
        emissive: new THREE.Color(glowHex),
        emissiveMap,
        emissiveIntensity: 0.06,
        roughness: 0.16,
        metalness: 0.68,
      })
    );
    windowEmissiveMats.push(mat);
    return mat;
  }

  const officeFacadeMats = [
    createOfficeCurtainWall('#c6d1dc', '#336282', '#d7f4ff', 4, 4),
    createOfficeCurtainWall('#9fb1c4', '#234e70', '#c8f0ff', 5, 9),
    createOfficeCurtainWall('#869cb5', '#193b59', '#e2f7ff', 6, 14),
    createOfficeCurtainWall('#a8bacb', '#204a61', '#fff0c4', 6, 16),
  ];

  // --- Dedicated Service Building Procedural Textures (Albedo + Night Emissive) ---
  function createServiceFacade(
    drawAlbedo: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    drawEmissive: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    emissiveHex: string,
    roughness: number,
    metalness: number
  ): THREE.MeshStandardMaterial {
    const albedo = makeCanvasTexture(256, 256, drawAlbedo, maxAnisotropy, true);
    const emissiveMap = makeCanvasTexture(256, 256, drawEmissive, maxAnisotropy, true);
    disposableTextures.push(albedo, emissiveMap);
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: albedo,
        emissive: new THREE.Color(emissiveHex),
        emissiveMap,
        emissiveIntensity: 0.05,
        roughness,
        metalness,
      })
    );
    windowEmissiveMats.push(mat);
    return mat;
  }

  // 1. Hospital / Clinic: White architectural panels + teal glass bands + crimson emergency stripe
  const hospitalFacadeMat = createServiceFacade(
    (ctx, w, h) => {
      ctx.fillStyle = '#eef3f7';
      ctx.fillRect(0, 0, w, h);
      // Architectural panel seams
      ctx.fillStyle = '#d3dde6';
      for (let x = 0; x < w; x += 32) ctx.fillRect(x, 0, 2, h);
      for (let y = 0; y < h; y += 64) ctx.fillRect(0, y, w, 3);
      // Clinical ribbon windows across 4 floors
      for (let r = 0; r < 4; r++) {
        const wy = r * 64 + 16;
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = '#2d637d';
          ctx.fillRect(c * 64 + 8, wy, 48, 30);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(c * 64 + 8, wy, 48, 5);
        }
      }
      // Emergency crimson band along top parapet
      ctx.fillStyle = '#d13636';
      ctx.fillRect(0, 4, w, 8);
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e6f9ff';
      for (let r = 0; r < 4; r++) {
        const wy = r * 64 + 16;
        for (let c = 0; c < 4; c++) {
          if ((r + c) % 3 === 0) continue;
          ctx.fillRect(c * 64 + 8, wy, 48, 30);
        }
      }
    },
    '#d8f5ff',
    0.42,
    0.16
  );

  // 2. School / University: Classic terracotta brick masonry + mortar joints + multi-pane classroom windows
  const schoolBrickMat = createServiceFacade(
    (ctx, w, h) => {
      ctx.fillStyle = '#9f4f3c';
      ctx.fillRect(0, 0, w, h);
      // Brick courses & subtle brick tone variation
      for (let row = 0; row < 32; row++) {
        const y = row * 8;
        const offset = (row % 2) * 12;
        for (let col = -1; col < 12; col++) {
          const x = col * 24 + offset;
          ctx.fillStyle = (row * 3 + col * 5) % 3 === 0 ? '#8c4232' : '#ab5843';
          ctx.fillRect(x + 1, y + 1, 22, 6);
        }
      }
      // Stone floor stringcourses
      ctx.fillStyle = '#dfd7c8';
      ctx.fillRect(0, 0, w, 10);
      ctx.fillRect(0, 124, w, 8);
      ctx.fillRect(0, 246, w, 10);
      // Tall classroom windows with stone sills & mullions
      for (let r = 0; r < 2; r++) {
        const wy = r * 124 + 28;
        for (let c = 0; c < 4; c++) {
          const wx = c * 64 + 12;
          ctx.fillStyle = '#dfd7c8';
          ctx.fillRect(wx - 3, wy - 4, 46, 74);
          ctx.fillStyle = '#334d66';
          ctx.fillRect(wx, wy, 40, 64);
          // Window panes
          ctx.fillStyle = '#ece6da';
          ctx.fillRect(wx + 19, wy, 2, 64);
          ctx.fillRect(wx, wy + 31, 40, 2);
        }
      }
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffe09e';
      for (let r = 0; r < 2; r++) {
        const wy = r * 124 + 28;
        for (let c = 0; c < 4; c++) {
          if ((r + c) % 4 === 2) continue;
          ctx.fillRect(c * 64 + 12, wy, 40, 64);
        }
      }
    },
    '#ffd98a',
    0.78,
    0.05
  );

  // 3. Police Station: Civic limestone ashlar blocks + navy police fascia + precinct windows
  const policeStoneMat = createServiceFacade(
    (ctx, w, h) => {
      ctx.fillStyle = '#c4ccd4';
      ctx.fillRect(0, 0, w, h);
      // Ashlar stone courses
      for (let row = 0; row < 16; row++) {
        const y = row * 16;
        const off = (row % 2) * 16;
        for (let col = -1; col < 9; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? '#cdd4dc' : '#bac3cc';
          ctx.fillRect(col * 32 + off + 1, y + 1, 30, 14);
        }
      }
      // Civic navy blue band + gold accent pinstripe
      ctx.fillStyle = '#1b4785';
      ctx.fillRect(0, 10, w, 26);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 36, w, 4);
      // Vertical precinct windows
      for (let r = 0; r < 2; r++) {
        const wy = 56 + r * 92;
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = '#203b59';
          ctx.fillRect(c * 64 + 14, wy, 36, 62);
          ctx.fillStyle = '#9aa6b4';
          ctx.fillRect(c * 64 + 12, wy + 62, 40, 5);
        }
      }
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#bfe9ff';
      for (let r = 0; r < 2; r++) {
        const wy = 56 + r * 92;
        for (let c = 0; c < 4; c++) {
          ctx.fillRect(c * 64 + 14, wy, 36, 62);
        }
      }
    },
    '#a6e0ff',
    0.66,
    0.12
  );

  // 4. Fire Station: Deep crimson firehouse brick + dorm windows + concrete cornice
  const fireBrickMat = createServiceFacade(
    (ctx, w, h) => {
      ctx.fillStyle = '#a82c29';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 32; row++) {
        const y = row * 8;
        const off = (row % 2) * 12;
        for (let col = -1; col < 12; col++) {
          ctx.fillStyle = (row + col * 2) % 3 === 0 ? '#932320' : '#b83430';
          ctx.fillRect(col * 24 + off + 1, y + 1, 22, 6);
        }
      }
      // Concrete cornice & trim band
      ctx.fillStyle = '#d4dbe2';
      ctx.fillRect(0, 0, w, 12);
      ctx.fillRect(0, 120, w, 8);
      // Upper station dormitory windows
      for (let c = 0; c < 4; c++) {
        const wx = c * 64 + 14;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(wx - 3, 28, 42, 66);
        ctx.fillStyle = '#2d3f52';
        ctx.fillRect(wx, 32, 36, 56);
      }
      // Lower garage bay arch trim
      ctx.fillStyle = '#d4dbe2';
      ctx.fillRect(14, 140, 102, 116);
      ctx.fillRect(140, 140, 102, 116);
      // Ribbed aluminum roll-up doors with safety stripes
      for (const gx of [20, 146]) {
        ctx.fillStyle = '#8b96a3';
        ctx.fillRect(gx, 148, 90, 108);
        ctx.fillStyle = '#687380';
        for (let y = 156; y < 252; y += 12) {
          ctx.fillRect(gx, y, 90, 3);
        }
        // Glass door observation strip
        ctx.fillStyle = '#2b4761';
        ctx.fillRect(gx + 8, 174, 74, 18);
        // Yellow/red safety threshold
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(gx, 246, 90, 8);
      }
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffdf9a';
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(c * 64 + 14, 32, 36, 56);
      }
      ctx.fillStyle = '#fff1c9';
      ctx.fillRect(28, 174, 74, 18);
      ctx.fillRect(154, 174, 74, 18);
    },
    '#ffd984',
    0.72,
    0.15
  );

  // 5. Recycling / Eco Facility: Ribbed green-steel corrugated siding + skylights + loading bays
  const recyclingCladdingMat = createServiceFacade(
    (ctx, w, h) => {
      ctx.fillStyle = '#3f7c4b';
      ctx.fillRect(0, 0, w, h);
      // Vertical corrugated ribs
      for (let x = 0; x < w; x += 8) {
        ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.14)';
        ctx.fillRect(x, 0, 4, h);
      }
      // Galvanized lower apron
      ctx.fillStyle = '#7b8794';
      ctx.fillRect(0, 168, w, 88);
      // Clerestory high-bay skylight windows
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = '#26536b';
        ctx.fillRect(c * 64 + 8, 28, 48, 34);
      }
      // Eco stripe & loading door
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(0, 154, w, 12);
      ctx.fillStyle = '#374151';
      ctx.fillRect(34, 180, 74, 76);
      ctx.fillRect(148, 180, 74, 76);
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#d9f99d';
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(c * 64 + 8, 28, 48, 34);
      }
    },
    '#d9f99d',
    0.58,
    0.34
  );

  // 6. Civic Utility / Transit Concrete Cladding (Water Pump, Bus Depot, Ferry Terminal)
  const utilityCladdingMat = createServiceFacade(
    (ctx, w, h) => {
      ctx.fillStyle = '#9aa6b2';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) {
        ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)';
        ctx.fillRect(x, 0, 6, h);
      }
      ctx.fillStyle = '#1e5b8a';
      ctx.fillRect(0, 16, w, 18);
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = '#254863';
        ctx.fillRect(c * 64 + 10, 64, 44, 52);
      }
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 176, w, 80);
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#bae6fd';
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(c * 64 + 10, 64, 44, 52);
      }
    },
    '#bae6fd',
    0.55,
    0.28
  );

  // 7. Harbor Timber Deck texture for Ferry Pier & Docks
  const timberDeckTex = makeCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#7c6248';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 12) {
        ctx.fillStyle = y % 24 === 0 ? '#8c7054' : '#6f573f';
        ctx.fillRect(0, y + 1, w, 10);
      }
    },
    maxAnisotropy,
    true
  );
  disposableTextures.push(timberDeckTex);
  const timberDeckMat = trackMat(
    new THREE.MeshStandardMaterial({ map: timberDeckTex, roughness: 0.88, metalness: 0.04 })
  );

  // 8. Ship Cabin Illuminated Window Strip (glows across harbors at night!)
  const shipCabinMat = createServiceFacade(
    (ctx, w, h) => {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 224, w, 24);
      for (let r = 0; r < 3; r++) {
        const y = 26 + r * 64;
        for (let c = 0; c < 6; c++) {
          ctx.fillStyle = '#204564';
          ctx.fillRect(c * 42 + 6, y, 30, 32);
        }
      }
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffe9ad';
      for (let r = 0; r < 3; r++) {
        const y = 26 + r * 64;
        for (let c = 0; c < 6; c++) {
          ctx.fillRect(c * 42 + 6, y, 30, 32);
        }
      }
    },
    '#ffe49e',
    0.36,
    0.2
  );

  // 9. Plowed Golden Wheat Field Texture (Grain Farm)
  const wheatFieldTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#c9a64c';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = '#b48d36';
        ctx.fillRect(0, y, w, 6);
        ctx.fillStyle = '#dec16c';
        ctx.fillRect(0, y + 6, w, 10);
      }
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(130,96,28,0.28)' : 'rgba(255,244,196,0.25)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 4, 2);
      }
    },
    maxAnisotropy,
    true
  );
  disposableTextures.push(wheatFieldTex);
  const wheatFieldMat = trackMat(
    new THREE.MeshStandardMaterial({ map: wheatFieldTex, roughness: 0.92, metalness: 0.0 })
  );

  // 10. Classic Red Timber Barn Cladding
  const barnWoodTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#9e2b25';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 12) {
        ctx.fillStyle = x % 24 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, 0, 3, h);
      }
      // White corner trim & double barn doors with X bracing
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, 10, h);
      ctx.fillRect(w - 10, 0, 10, h);
      ctx.fillRect(68, 128, 120, 128);
      ctx.fillStyle = '#8b231e';
      ctx.fillRect(76, 136, 104, 120);
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(76, 136);
      ctx.lineTo(180, 256);
      ctx.moveTo(180, 136);
      ctx.lineTo(76, 256);
      ctx.stroke();
      // Hayloft window
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(102, 38, 52, 52);
      ctx.fillStyle = '#2b241d';
      ctx.fillRect(108, 44, 40, 40);
    },
    maxAnisotropy,
    true
  );
  disposableTextures.push(barnWoodTex);
  const barnWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ map: barnWoodTex, roughness: 0.84, metalness: 0.04 })
  );

  const coalPileMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.94, metalness: 0.08 }));
  const oreQuarryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.9, metalness: 0.14 }));
  const oilTankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.36, metalness: 0.45 }));
  const powerCableMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.4 }));
  const pylonInsulatorLitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.25,
      roughness: 0.25,
    })
  );
  const pylonInsulatorOffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 0.55,
      roughness: 0.5,
    })
  );

  const concreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb0b8c0, roughness: 0.85, metalness: 0.05 }));
  const darkRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b434d, roughness: 0.78, metalness: 0.12 }));
  const warmRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c4d3b, roughness: 0.82, metalness: 0.05 }));
  const slateRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x45566b, roughness: 0.75, metalness: 0.15 }));
  const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8e99a6, roughness: 0.32, metalness: 0.78 }));
  const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0f4f8, roughness: 0.48, metalness: 0.1 }));
  const glassCyanMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5aa4c8, roughness: 0.16, metalness: 0.65 }));
  const solarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16345e, roughness: 0.18, metalness: 0.72 }));
  const redAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc83e3b, roughness: 0.52, metalness: 0.12 }));
  const blueAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2665b8, roughness: 0.48, metalness: 0.18 }));
  const amberAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd98a22, roughness: 0.45, metalness: 0.25 }));
  const parkGrassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x498f46, roughness: 0.9, metalness: 0.0 }));
  const waterPoolMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2898c8, roughness: 0.15, metalness: 0.25 }));
  const woodTrunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4230, roughness: 0.9, metalness: 0.0 }));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f6e36, roughness: 0.85, metalness: 0.0 }));
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.9, metalness: 0.05 }));
  const wakeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  const navGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: new THREE.Color(0x22c55e),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );

  const streetLampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: new THREE.Color(0xffca6b),
      emissiveIntensity: 0.15,
      roughness: 0.2,
    })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xfff5d6),
      emissiveIntensity: 0.2,
      roughness: 0.15,
    })
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcc2222,
      emissive: new THREE.Color(0xff2b2b),
      emissiveIntensity: 0.35,
      roughness: 0.2,
    })
  );
  const runwayLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa6f4ff,
      emissive: new THREE.Color(0x38e0ff),
      emissiveIntensity: 0.6,
      roughness: 0.15,
    })
  );

  // v2.1 Expansion signature materials (ANIMUS TOWER, gardens, beaches)
  const animusCyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 1.1,
      roughness: 0.16,
      metalness: 0.45,
    })
  );
  const animusGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.85,
    })
  );
  const animusGlassMat = createFacadeMaterial('#15263d', '#58b7e6', '#7dd3fc', 6, 12, true);
  const cherryBlossomMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4a8c5, roughness: 0.82, metalness: 0.0 }));
  const sandBeachMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6d3a3, roughness: 0.92, metalness: 0.0 }));
  const flowerMagentaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.8, metalness: 0.0 }));
  const flowerYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8, metalness: 0.0 }));

  // Shared unit geometries
  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const cylGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 12));
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.65, 1, 4));
  const sphereGeo = trackGeo(new THREE.SphereGeometry(0.5, 12, 10));

  function addBox(
    g: THREE.Group,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    cast = true
  ): THREE.Mesh {
    const m = new THREE.Mesh(boxGeo, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y + h * 0.5, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    g.add(m);
    return m;
  }

  function addCyl(
    g: THREE.Group,
    rTop: number,
    rBot: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material
  ): THREE.Mesh {
    const geo = rTop === rBot ? cylGeo : trackGeo(new THREE.CylinderGeometry(rTop, rBot, 1, 12));
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(rTop === rBot ? rTop * 2 : 1, h, rTop === rBot ? rTop * 2 : 1);
    m.position.set(x, y + h * 0.5, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  }

  const expansionCtx: ExpansionModelContext = {
    boxGeo,
    cylGeo,
    coneGeo,
    sphereGeo,
    addBox: (parent, w, h, d, x, y, z, mat, cast = true) =>
      addBox(parent as THREE.Group, w, h, d, x, y, z, mat, cast),
    addCyl: (parent, rt, rb, h, x, y, z, mat) =>
      addCyl(parent as THREE.Group, rt, rb, h, x, y, z, mat),
    mats: {
      concrete: concreteMat,
      darkRoof: darkRoofMat,
      warmRoof: warmRoofMat,
      slateRoof: slateRoofMat,
      steel: steelMat,
      glassCyan: glassCyanMat,
      parkGrass: parkGrassMat,
      waterPool: waterPoolMat,
      woodTrunk: woodTrunkMat,
      foliage: foliageMat,
      redAccent: redAccentMat,
      blueAccent: blueAccentMat,
      amberAccent: amberAccentMat,
      white: whiteMat,
      timberDeck: timberDeckMat,
      policeStone: policeStoneMat,
      schoolBrick: schoolBrickMat,
      utilityCladding: utilityCladdingMat,
      streetLampGlow: streetLampGlowMat,
      headlight: headlightMat,
      taillight: taillightMat,
      navGreen: navGreenMat,
      tire: tireMat,
      animusCyanGlow: animusCyanGlowMat,
      animusGold: animusGoldMat,
      animusGlass: animusGlassMat,
      cherryBlossom: cherryBlossomMat,
      sandBeach: sandBeachMat,
      flowerMagenta: flowerMagentaMat,
      flowerYellow: flowerYellowMat,
      offGlass0: officeFacadeMats[0],
      offGlass1: officeFacadeMats[1],
      comGlass0: comFacadeMats[0],
      comGlass1: comFacadeMats[1],
      resTower: resFacadeMats[2],
    },
  };

  function createBuildingMesh(b: CityBuilding): THREE.Group {
    const g = new THREE.Group();
    const footW = b.sizeX * CELL_WORLD_SIZE;
    const footD = b.sizeZ * CELL_WORLD_SIZE;
    const v = b.variant;

    // Ground plinth / lot pad so every building sits flush with terrain
    addBox(g, footW * 0.94, 0.14, footD * 0.94, 0, 0, 0, concreteMat, false);

    const t: BuildingType = b.type;

    // --- ZONED RESIDENTIAL ---
    if (t === 'zoned_res_1') {
      const h = 0.72 + (v % 3) * 0.16;
      const wall = resFacadeMats[v % 2];
      // Yard lawn
      addBox(g, footW * 0.9, 0.04, footD * 0.9, 0, 0.14, 0, parkGrassMat, false);
      // House body
      addBox(g, 1.15, h, 1.05, 0, 0.18, -0.05, wall);
      // Pitched roof
      const roof = new THREE.Mesh(coneGeo, v % 2 === 0 ? warmRoofMat : slateRoofMat);
      roof.scale.set(1.45, 0.55, 1.35);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0, 0.18 + h + 0.27, -0.05);
      roof.castShadow = true;
      g.add(roof);
      // Porch canopy + chimney
      addBox(g, 0.45, 0.08, 0.32, 0, 0.48, 0.58, whiteMat);
      addBox(g, 0.16, 0.42, 0.16, 0.35, 0.18 + h + 0.1, -0.25, concreteMat);
    } else if (t === 'zoned_res_2') {
      const h = 1.9 + (v % 4) * 0.35;
      const wall = resFacadeMats[1 + (v % 2)];
      addBox(g, 1.48, h, 1.42, 0, 0.14, 0, wall);
      // Roof parapet + penthouse core
      addBox(g, 1.54, 0.12, 1.48, 0, 0.14 + h, 0, concreteMat);
      addBox(g, 0.75, 0.45, 0.7, 0.15, 0.26 + h, -0.1, darkRoofMat);
      // Balcony accents
      addBox(g, 0.9, 0.08, 0.18, 0, 0.9, 0.76, whiteMat);
      addBox(g, 0.9, 0.08, 0.18, 0, 1.5, 0.76, whiteMat);
    } else if (t === 'zoned_res_3') {
      const h1 = 3.8 + (v % 4) * 0.65;
      const wall = resFacadeMats[2 + (v % 2)];
      // Podium lobby
      addBox(g, 1.72, 0.65, 1.72, 0, 0.14, 0, concreteMat);
      // Main residential tower
      addBox(g, 1.38, h1, 1.38, 0, 0.79, 0, wall);
      // Crown setback + rooftop terrace + mast
      addBox(g, 1.0, 0.75, 1.0, 0, 0.79 + h1, 0, wall);
      addBox(g, 1.06, 0.1, 1.06, 0, 0.79 + h1 + 0.75, 0, steelMat);
      addCyl(g, 0.04, 0.04, 0.9, 0, 0.79 + h1 + 0.85, 0, steelMat);
    }
    // --- ZONED COMMERCIAL ---
    else if (t === 'zoned_com_1') {
      const h = 0.95 + (v % 3) * 0.2;
      addBox(g, 1.48, h, 1.35, 0, 0.14, 0, comFacadeMats[0]);
      // Shopfront awning + sign
      addBox(g, 1.32, 0.12, 0.34, 0, 0.56, 0.74, v % 2 === 0 ? blueAccentMat : redAccentMat);
      addBox(g, 1.54, 0.14, 1.42, 0, 0.14 + h, 0, darkRoofMat);
      addBox(g, 0.45, 0.22, 0.45, -0.3, 0.28 + h, -0.2, steelMat);
    } else if (t === 'zoned_com_2') {
      const h = 2.4 + (v % 3) * 0.45;
      addBox(g, 1.66, 0.55, 1.66, 0, 0.14, 0, glassCyanMat);
      addBox(g, 1.5, h, 1.46, 0, 0.69, 0, comFacadeMats[1]);
      addBox(g, 1.56, 0.14, 1.52, 0, 0.69 + h, 0, steelMat);
      addBox(g, 0.62, 0.35, 0.55, 0, 0.83 + h, 0, darkRoofMat);
    } else if (t === 'zoned_com_3') {
      const h = 4.9 + (v % 5) * 0.75;
      const wall = comFacadeMats[2 + (v % 2)];
      // Glass atrium base
      addBox(g, 1.76, 0.85, 1.76, 0, 0.14, 0, glassCyanMat);
      // Tapered skyscraper shafts
      addBox(g, 1.46, h * 0.68, 1.46, 0, 0.99, 0, wall);
      addBox(g, 1.12, h * 0.32, 1.12, 0, 0.99 + h * 0.68, 0, wall);
      // Lit architectural crown + spire
      addBox(g, 1.16, 0.14, 1.16, 0, 0.99 + h, 0, streetLampGlowMat);
      addBox(g, 0.55, 0.45, 0.55, 0, 1.13 + h, 0, steelMat);
      addCyl(g, 0.03, 0.06, 1.35, 0, 1.58 + h, 0, steelMat);
    }
    // --- ZONED INDUSTRIAL ---
    else if (t === 'zoned_ind_1' || t === 'zoned_ind_2' || t === 'zoned_ind_3') {
      const lv = b.level;
      const h = 0.9 + lv * 0.38;
      addBox(g, 1.62, h, 1.38, 0, 0.14, -0.08, indFacadeMats[v % 2]);
      // Sawtooth roof ridges
      addBox(g, 1.64, 0.18, 0.45, 0, 0.14 + h, -0.35, darkRoofMat);
      addBox(g, 1.64, 0.18, 0.45, 0, 0.14 + h, 0.25, darkRoofMat);
      // Smokestack(s) + storage silo
      addCyl(g, 0.13, 0.18, 1.2 + lv * 0.55, 0.55, 0.14, -0.45, steelMat);
      if (lv >= 2) {
        addCyl(g, 0.28, 0.28, 1.15, -0.55, 0.14, 0.42, concreteMat);
      }
      if (lv === 3) {
        addCyl(g, 0.11, 0.15, 2.2, 0.2, 0.14, -0.48, redAccentMat);
      }
    }
    // --- ZONED OFFICE ---
    else if (t === 'zoned_off_1') {
      const h = 1.45 + (v % 3) * 0.28;
      // Landscaped entry courtyard + sleek modern business studio
      addBox(g, footW * 0.9, 0.04, footD * 0.9, 0, 0.14, 0, parkGrassMat, false);
      addBox(g, 1.52, h, 1.32, 0, 0.18, -0.08, officeFacadeMats[0]);
      // Cantilevered steel/glass entry canopy
      addBox(g, 1.05, 0.1, 0.44, 0, 0.65, 0.68, steelMat);
      addBox(g, 1.58, 0.12, 1.38, 0, 0.18 + h, -0.08, steelMat);
      // Rooftop mechanical screen
      addBox(g, 0.72, 0.24, 0.56, 0, 0.3 + h, -0.15, darkRoofMat);
    } else if (t === 'zoned_off_2') {
      const h = 3.2 + (v % 4) * 0.48;
      const wall = officeFacadeMats[1 + (v % 2)];
      // Double-height lobby podium
      addBox(g, 1.72, 0.7, 1.66, 0, 0.14, 0, glassCyanMat);
      addBox(g, 1.78, 0.1, 1.72, 0, 0.84, 0, steelMat);
      // Curtain-wall mid-rise shaft + vertical structural corner fins
      addBox(g, 1.46, h, 1.42, 0, 0.94, 0, wall);
      for (const [fx, fz] of [
        [-0.72, -0.7],
        [0.72, -0.7],
        [-0.72, 0.7],
        [0.72, 0.7],
      ]) {
        addBox(g, 0.1, h + 0.15, 0.1, fx, 0.94, fz, steelMat);
      }
      // Illuminated executive roof band
      addBox(g, 1.5, 0.12, 1.46, 0, 0.94 + h, 0, runwayLightMat);
      addBox(g, 0.85, 0.38, 0.85, 0, 1.06 + h, 0, darkRoofMat);
    } else if (t === 'zoned_off_3') {
      const h = 5.8 + (v % 4) * 0.85;
      const wall = officeFacadeMats[2 + (v % 2)];
      // Monumental glass atrium base
      addBox(g, 1.82, 0.95, 1.82, 0, 0.14, 0, glassCyanMat);
      addBox(g, 1.86, 0.12, 1.86, 0, 1.09, 0, steelMat);
      // Stepped supertall corporate tiers
      addBox(g, 1.56, h * 0.54, 1.56, 0, 1.21, 0, wall);
      addBox(g, 1.28, h * 0.3, 1.28, 0, 1.21 + h * 0.54, 0, wall);
      addBox(g, 0.96, h * 0.16, 0.96, 0, 1.21 + h * 0.84, 0, wall);
      // Illuminated sky-lobby divider & crown beacon
      addBox(g, 1.34, 0.12, 1.34, 0, 1.21 + h * 0.54, 0, runwayLightMat);
      addBox(g, 1.02, 0.14, 1.02, 0, 1.21 + h, 0, streetLampGlowMat);
      // Twin corporate radio spires
      addCyl(g, 0.03, 0.05, 1.8, -0.22, 1.35 + h, 0, steelMat);
      addCyl(g, 0.025, 0.04, 1.35, 0.24, 1.35 + h, 0, steelMat);
    }
    // --- UTILITIES ---
    else if (t === 'wind_turbine') {
      addCyl(g, 0.35, 0.48, 0.25, 0, 0.14, 0, concreteMat);
      addCyl(g, 0.08, 0.17, 3.4, 0, 0.39, 0, whiteMat);
      addBox(g, 0.26, 0.24, 0.48, 0, 3.68, 0.05, whiteMat);
      // Spinning rotor hub
      const rotor = new THREE.Group();
      rotor.position.set(0, 3.8, 0.32);
      rotor.userData.spinZ = 2.6;
      for (let i = 0; i < 3; i++) {
        const bladeWrap = new THREE.Group();
        bladeWrap.rotation.z = (i * Math.PI * 2) / 3;
        const blade = new THREE.Mesh(boxGeo, whiteMat);
        blade.scale.set(0.11, 1.38, 0.04);
        blade.position.y = 0.7;
        blade.castShadow = true;
        bladeWrap.add(blade);
        rotor.add(bladeWrap);
      }
      g.add(rotor);
    } else if (t === 'solar_farm') {
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const panel = new THREE.Mesh(boxGeo, solarMat);
          panel.scale.set(0.95, 0.06, 0.72);
          panel.position.set(c * 1.15, 0.52, r * 1.1);
          panel.rotation.x = 0.38;
          panel.castShadow = true;
          g.add(panel);
          addCyl(g, 0.05, 0.05, 0.42, c * 1.15, 0.14, r * 1.1, steelMat);
        }
      }
      // Inverter substation box
      addBox(g, 0.7, 0.55, 0.5, 1.3, 0.14, 1.3, whiteMat);
    } else if (t === 'coal_plant') {
      addBox(g, 2.7, 1.55, 2.2, -0.35, 0.14, 0.3, indFacadeMats[0]);
      addBox(g, 1.2, 0.95, 1.5, 1.2, 0.14, 0.5, darkRoofMat);
      // Twin tall striped smokestacks
      addCyl(g, 0.24, 0.34, 3.8, -0.8, 0.14, -1.1, concreteMat);
      addCyl(g, 0.24, 0.34, 3.8, 0.4, 0.14, -1.1, concreteMat);
      addCyl(g, 0.25, 0.26, 0.45, -0.8, 3.3, -1.1, redAccentMat);
      addCyl(g, 0.25, 0.26, 0.45, 0.4, 3.3, -1.1, redAccentMat);
    } else if (t === 'nuclear_plant') {
      // Twin hyperbolic-style cooling towers
      addCyl(g, 0.75, 1.08, 3.1, -1.45, 0.14, -0.8, concreteMat);
      addCyl(g, 0.75, 1.08, 3.1, 1.45, 0.14, -0.8, concreteMat);
      // Containment dome
      addCyl(g, 0.95, 0.95, 1.2, 0, 0.14, 1.2, whiteMat);
      const dome = new THREE.Mesh(sphereGeo, whiteMat);
      dome.scale.set(1.9, 1.4, 1.9);
      dome.position.set(0, 1.34, 1.2);
      dome.castShadow = true;
      g.add(dome);
      // Turbine hall
      addBox(g, 2.4, 0.95, 1.2, 0, 0.14, -1.65, steelMat);
    } else if (t === 'water_tower') {
      // Steel legs
      for (const [lx, lz] of [
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ]) {
        addCyl(g, 0.06, 0.07, 1.85, lx, 0.14, lz, steelMat);
      }
      // Tank cylinder + conical cap
      addCyl(g, 0.56, 0.56, 0.95, 0, 1.95, 0, blueAccentMat);
      const cap = new THREE.Mesh(coneGeo, steelMat);
      cap.scale.set(1.05, 0.48, 1.05);
      cap.position.set(0, 3.14, 0);
      cap.castShadow = true;
      g.add(cap);
    } else if (t === 'water_pump') {
      addBox(g, 2.9, 1.05, 1.2, 0, 0.14, 0, utilityCladdingMat);
      addBox(g, 2.6, 0.22, 1.0, 0, 1.19, 0, blueAccentMat);
      addCyl(g, 0.22, 0.22, 1.4, -0.9, 0.14, 0.68, steelMat);
      addCyl(g, 0.22, 0.22, 1.4, 0.9, 0.14, 0.68, steelMat);
    } else if (t === 'sewage_plant') {
      addBox(g, 1.3, 0.9, 1.5, -1.0, 0.14, -0.8, utilityCladdingMat);
      // Two clarifier basins
      addCyl(g, 0.72, 0.72, 0.42, 0.75, 0.14, -0.65, concreteMat);
      addCyl(g, 0.62, 0.62, 0.44, 0.75, 0.14, -0.65, waterPoolMat);
      addCyl(g, 0.72, 0.72, 0.42, 0.75, 0.14, 0.85, concreteMat);
      addCyl(g, 0.62, 0.62, 0.44, 0.75, 0.14, 0.85, waterPoolMat);
      addBox(g, 1.1, 0.55, 1.1, -1.0, 0.14, 0.9, steelMat);
    }
    // --- SERVICES (Textured Architectural Facades + Night Lighting) ---
    else if (t === 'clinic' || t === 'hospital') {
      const big = t === 'hospital';
      const w = big ? 3.2 : 1.52;
      const h = big ? 2.55 : 1.15;
      const d = big ? 2.65 : 1.38;
      // Main textured medical wings
      addBox(g, w, h, d, 0, 0.14, 0, hospitalFacadeMat);
      if (big) {
        // Upper clinical tower wing + helipad deck
        addBox(g, 1.65, 1.1, 1.5, -0.5, 0.14 + h, -0.25, hospitalFacadeMat);
        addBox(g, 1.72, 0.12, 1.56, -0.5, 0.14 + h + 1.1, -0.25, darkRoofMat);
        addCyl(g, 0.58, 0.58, 0.08, 0.88, 0.14 + h + 0.14, 0.15, darkRoofMat);
      }
      addBox(g, w * 0.96, 0.14, d * 0.94, 0, 0.14 + h, 0, concreteMat);
      // Red medical cross emblem + glowing ambulance bay canopy
      addBox(g, 0.62, 0.12, 0.2, big ? -0.5 : 0, 0.28 + h + (big ? 1.1 : 0), big ? -0.25 : 0, redAccentMat);
      addBox(g, 0.2, 0.12, 0.62, big ? -0.5 : 0, 0.28 + h + (big ? 1.1 : 0), big ? -0.25 : 0, redAccentMat);
      addBox(g, w * 0.48, 0.14, 0.42, 0, 0.54, d * 0.5 + 0.18, redAccentMat);
      addBox(g, w * 0.42, 0.06, 0.36, 0, 0.48, d * 0.5 + 0.18, streetLampGlowMat);
    } else if (t === 'school' || t === 'university') {
      const uni = t === 'university';
      // Textured brick academic wings
      addBox(g, footW * 0.82, uni ? 1.9 : 1.18, footD * 0.6, 0, 0.14, -0.22, schoolBrickMat);
      // Limestone portico & central hall
      addBox(g, footW * 0.34, uni ? 2.65 : 1.48, footD * 0.48, 0, 0.14, 0.22, policeStoneMat);
      addBox(g, footW * 0.86, 0.12, footD * 0.64, 0, 0.14 + (uni ? 1.9 : 1.18), -0.22, slateRoofMat);
      // Clock / academic bell tower on University
      if (uni) {
        addBox(g, 0.72, 1.45, 0.72, 0, 2.79, 0.22, schoolBrickMat);
        addBox(g, 0.42, 0.42, 0.76, 0, 3.45, 0.22, streetLampGlowMat);
        const spire = new THREE.Mesh(coneGeo, slateRoofMat);
        spire.scale.set(0.92, 0.95, 0.92);
        spire.position.set(0, 4.68, 0.22);
        spire.castShadow = true;
        g.add(spire);
      }
      // Landscaped quad lawn
      addBox(g, footW * 0.88, 0.05, footD * 0.26, 0, 0.14, footD * 0.32, parkGrassMat, false);
    } else if (t === 'police_station') {
      // Ashlar stone textured precinct + navy fascia + lit skylight penthouse
      addBox(g, 1.58, 1.32, 1.42, 0, 0.14, 0, policeStoneMat);
      addBox(g, 1.64, 0.16, 1.48, 0, 1.46, 0, blueAccentMat);
      addBox(g, 0.68, 0.32, 0.62, 0, 1.62, -0.05, glassCyanMat);
      // Entry canopy + beacon antenna
      addBox(g, 0.78, 0.1, 0.32, 0, 0.52, 0.82, blueAccentMat);
      addCyl(g, 0.03, 0.04, 0.85, 0.48, 1.62, -0.45, steelMat);
    } else if (t === 'fire_station') {
      // Textured crimson firehouse brick + built-in bay doors + hose tower
      addBox(g, 1.58, 1.24, 1.46, 0, 0.14, 0, fireBrickMat);
      addBox(g, 1.64, 0.14, 1.52, 0, 1.38, 0, concreteMat);
      // Brick hose-drying watch tower
      addBox(g, 0.48, 1.05, 0.48, -0.46, 1.52, -0.36, fireBrickMat);
      addBox(g, 0.54, 0.12, 0.54, -0.46, 2.57, -0.36, darkRoofMat);
      addBox(g, 0.22, 0.12, 0.22, -0.46, 2.69, -0.36, streetLampGlowMat);
    } else if (t === 'recycling_center') {
      // Corrugated eco-green metal sorting hall + hopper bins + solar skylights
      addBox(g, 2.68, 1.12, 1.38, -0.28, 0.14, 0, recyclingCladdingMat);
      addBox(g, 2.74, 0.14, 1.44, -0.28, 1.26, 0, steelMat);
      addBox(g, 0.7, 0.6, 0.95, 1.34, 0.14, 0, utilityCladdingMat);
      addCyl(g, 0.22, 0.22, 0.9, 1.34, 0.74, -0.2, steelMat);
    }
    // --- TRANSIT ---
    else if (t === 'bus_depot') {
      addBox(g, 3.15, 1.05, 1.35, 0, 0.14, -0.15, utilityCladdingMat);
      addBox(g, 3.3, 0.16, 1.52, 0, 1.19, -0.15, amberAccentMat);
      addBox(g, 2.6, 0.08, 0.55, 0, 0.62, 0.68, glassCyanMat);
    } else if (t === 'ferry_terminal') {
      // Harbor timber pier deck extending over shoreline + glass passenger waiting pavilion
      addBox(g, 3.7, 0.24, 1.85, 0, 0.08, 0, timberDeckMat);
      // Timber pilings
      for (const px of [-1.55, -0.5, 0.5, 1.55]) {
        addCyl(g, 0.09, 0.09, 1.2, px, -0.9, 0.75, woodTrunkMat);
        addCyl(g, 0.09, 0.09, 1.2, px, -0.9, -0.75, woodTrunkMat);
      }
      // Ticket pavilion + glowing harbor beacon mast
      addBox(g, 2.1, 0.88, 1.0, -0.35, 0.32, -0.15, utilityCladdingMat);
      addBox(g, 2.35, 0.12, 1.2, -0.35, 1.2, -0.15, blueAccentMat);
      addCyl(g, 0.05, 0.07, 1.85, 1.35, 0.32, 0.45, steelMat);
      addBox(g, 0.2, 0.2, 0.2, 1.35, 2.15, 0.45, navGreenMat);
    } else if (t === 'metro_station') {
      addBox(g, 1.48, 0.42, 1.48, 0, 0.14, 0, policeStoneMat);
      // Arched glass canopy entrance
      addBox(g, 1.25, 0.65, 1.1, 0, 0.56, 0, glassCyanMat);
      addBox(g, 1.32, 0.12, 1.18, 0, 1.21, 0, blueAccentMat);
      addCyl(g, 0.06, 0.06, 1.75, 0.66, 0.14, 0.66, steelMat);
      addBox(g, 0.32, 0.32, 0.1, 0.66, 1.65, 0.66, streetLampGlowMat);
    } else if (t === 'train_station') {
      // Grand vaulted terminal hall + twin platforms
      addBox(g, 4.8, 1.25, 1.9, 0, 0.14, -0.65, comFacadeMats[1]);
      addBox(g, 5.1, 0.28, 2.1, 0, 1.39, -0.65, glassCyanMat);
      addBox(g, 5.4, 0.22, 1.05, 0, 0.14, 1.05, concreteMat);
      addBox(g, 5.2, 0.1, 0.9, 0, 0.95, 1.05, steelMat);
    } else if (t === 'seaport') {
      // Wharf deck + container stacks + gantry cranes
      addBox(g, 5.6, 0.38, 3.5, 0, 0.05, 0, concreteMat);
      // Colorful shipping containers
      addBox(g, 1.2, 0.48, 0.55, -1.6, 0.43, -0.7, redAccentMat);
      addBox(g, 1.2, 0.48, 0.55, -1.6, 0.91, -0.7, blueAccentMat);
      addBox(g, 1.2, 0.48, 0.55, -0.1, 0.43, -0.7, amberAccentMat);
      // Tall yellow/orange port gantry crane
      addBox(g, 0.18, 2.4, 0.18, 1.2, 0.43, 0.35, amberAccentMat);
      addBox(g, 0.18, 2.4, 0.18, 2.1, 0.43, 0.35, amberAccentMat);
      addBox(g, 1.2, 0.22, 2.4, 1.65, 2.65, 0.75, amberAccentMat);
    } else if (t === 'airport') {
      // Long asphalt runway with glowing runway edge lights
      addBox(g, 9.4, 0.16, 2.2, 0, 0.12, -1.3, darkRoofMat);
      // Runway centerline dashes
      for (let rx = -3.8; rx <= 3.8; rx += 1.25) {
        addBox(g, 0.65, 0.04, 0.14, rx, 0.28, -1.3, whiteMat, false);
      }
      // Runway edge beacon lights
      for (let rx = -4.2; rx <= 4.2; rx += 1.4) {
        addBox(g, 0.12, 0.14, 0.12, rx, 0.28, -2.35, runwayLightMat, false);
        addBox(g, 0.12, 0.14, 0.12, rx, 0.28, -0.25, runwayLightMat, false);
      }
      // Terminal concourse + control tower + hangar
      addBox(g, 4.6, 1.05, 1.5, -1.1, 0.14, 1.45, glassCyanMat);
      addBox(g, 4.8, 0.16, 1.65, -1.1, 1.19, 1.45, whiteMat);
      // Control tower
      addCyl(g, 0.26, 0.34, 2.6, 2.6, 0.14, 1.45, concreteMat);
      addCyl(g, 0.62, 0.48, 0.55, 2.6, 2.74, 1.45, glassCyanMat);
      addCyl(g, 0.66, 0.66, 0.14, 2.6, 3.29, 1.45, whiteMat);
      // Hangar
      addBox(g, 1.6, 0.95, 1.4, 3.8, 0.14, 1.45, steelMat);
    }
    // --- STARTING SPECIALIZED INDUSTRIES ---
    else if (t === 'farm_estate') {
      // Golden plowed wheat field + red timber barn + corrugated metallic grain silo
      addBox(g, 3.72, 0.08, 3.72, 0, 0.14, 0, wheatFieldMat, false);
      // Red timber barn + pitched roof
      addBox(g, 1.38, 1.05, 1.62, -0.92, 0.22, -0.78, barnWoodMat);
      const barnRoof = new THREE.Mesh(coneGeo, darkRoofMat);
      barnRoof.scale.set(1.25, 0.72, 1.42);
      barnRoof.rotation.y = Math.PI / 4;
      barnRoof.position.set(-0.92, 1.62, -0.78);
      barnRoof.castShadow = true;
      g.add(barnRoof);
      // Grain silo + silver dome cap
      addCyl(g, 0.36, 0.38, 1.72, 0.15, 0.22, -1.05, steelMat);
      const siloDome = new THREE.Mesh(sphereGeo, steelMat);
      siloDome.scale.set(0.72, 0.52, 0.72);
      siloDome.position.set(0.15, 1.94, -1.05);
      g.add(siloDome);
      // Small wooden fence lines along crop perimeter
      addBox(g, 3.5, 0.14, 0.06, 0, 0.24, 1.76, timberDeckMat, false);
      addBox(g, 0.06, 0.14, 3.5, 1.76, 0.24, 0, timberDeckMat, false);
    } else if (t === 'forestry_camp') {
      // Timber yard pad + wooden sawmill shed + stacked pine logs + planted saplings
      addBox(g, 3.68, 0.08, 3.68, 0, 0.14, 0, parkGrassMat, false);
      addBox(g, 1.85, 0.1, 1.65, -0.7, 0.18, -0.65, timberDeckMat, false);
      // Sawmill hall
      addBox(g, 1.55, 0.92, 1.2, -0.72, 0.24, -0.68, timberDeckMat);
      addBox(g, 1.68, 0.16, 1.34, -0.72, 1.16, -0.68, warmRoofMat);
      addCyl(g, 0.1, 0.14, 1.35, -1.25, 1.15, -1.0, steelMat);
      // Stacked timber log bundles
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3 - r; c++) {
          const log = new THREE.Mesh(cylGeo, woodTrunkMat);
          log.scale.set(0.24, 1.35, 0.24);
          log.rotation.z = Math.PI / 2;
          log.position.set(0.85, 0.32 + r * 0.22, -0.95 + c * 0.26 + r * 0.13);
          log.castShadow = true;
          g.add(log);
        }
      }
      // Managed forestry trees
      for (const [tx, tz] of [
        [0.9, 0.8],
        [1.35, 0.45],
        [0.3, 1.15],
        [-0.95, 1.05],
      ]) {
        addCyl(g, 0.06, 0.08, 0.48, tx, 0.2, tz, woodTrunkMat);
        const pine = new THREE.Mesh(coneGeo, foliageMat);
        pine.scale.set(0.6, 1.15, 0.6);
        pine.position.set(tx, 1.02, tz);
        pine.castShadow = true;
        g.add(pine);
      }
    } else if (t === 'coal_mine') {
      // Dark rocky yard + steel shaft headframe winding tower + slanted conveyor + coal mounds
      addBox(g, 3.66, 0.1, 3.66, 0, 0.14, 0, darkRoofMat, false);
      // Mine control house
      addBox(g, 1.25, 0.85, 1.1, -1.0, 0.22, 0.85, utilityCladdingMat);
      addBox(g, 1.32, 0.12, 1.18, -1.0, 1.07, 0.85, darkRoofMat);
      // Tall steel headframe A-frame tower
      addBox(g, 0.14, 2.55, 0.14, -0.55, 0.22, -0.75, steelMat);
      addBox(g, 0.14, 2.55, 0.14, 0.25, 0.22, -0.75, steelMat);
      addBox(g, 0.98, 0.14, 0.72, -0.15, 2.58, -0.75, steelMat);
      // Winding pulley wheel at top
      const wheel = new THREE.Mesh(cylGeo, amberAccentMat);
      wheel.scale.set(0.75, 0.12, 0.75);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(-0.15, 2.25, -0.75);
      wheel.userData.spinZ = 1.8;
      g.add(wheel);
      // Slanted coal conveyor belt chute
      const conv = new THREE.Mesh(boxGeo, steelMat);
      conv.scale.set(1.55, 0.18, 0.36);
      conv.position.set(0.55, 1.15, -0.15);
      conv.rotation.z = -0.52;
      conv.castShadow = true;
      g.add(conv);
      // Black anthracite coal stockpiles
      for (const [cx, cz, s] of [
        [1.05, 0.65, 1.05],
        [0.45, 1.1, 0.82],
        [1.15, -0.75, 0.75],
      ]) {
        const pile = new THREE.Mesh(coneGeo, coalPileMat);
        pile.scale.set(s, s * 0.65, s);
        pile.position.set(cx, 0.22 + s * 0.32, cz);
        pile.castShadow = true;
        g.add(pile);
      }
    } else if (t === 'ore_mine') {
      // Terraced ochre quarry + corrugated ore crusher mill + twin hoppers + ore piles
      addBox(g, 3.66, 0.1, 3.66, 0, 0.14, 0, oreQuarryMat, false);
      // Terraced quarry steps
      addBox(g, 1.75, 0.28, 1.65, -0.82, 0.22, -0.8, concreteMat);
      addBox(g, 1.25, 0.28, 1.15, -0.95, 0.5, -0.92, oreQuarryMat);
      // Ore processing & crushing plant
      addBox(g, 1.55, 1.18, 1.3, 0.82, 0.22, -0.65, utilityCladdingMat);
      addBox(g, 1.65, 0.16, 1.4, 0.82, 1.4, -0.65, amberAccentMat);
      // Twin cylindrical ore hoppers
      addCyl(g, 0.36, 0.24, 1.25, 0.45, 0.22, 0.85, steelMat);
      addCyl(g, 0.36, 0.24, 1.25, 1.25, 0.22, 0.85, steelMat);
      // Ochre mineral piles
      const ore1 = new THREE.Mesh(coneGeo, amberAccentMat);
      ore1.scale.set(0.95, 0.62, 0.95);
      ore1.position.set(-0.78, 0.52, 0.92);
      ore1.castShadow = true;
      g.add(ore1);
    } else if (t === 'oil_rig') {
      // Concrete industrial pad + lattice drilling derrick + animated pumpjack + twin crude storage tanks
      addBox(g, 3.66, 0.1, 3.66, 0, 0.14, 0, concreteMat, false);
      // Tall tapered steel oil derrick
      const derrick = new THREE.Mesh(coneGeo, steelMat);
      derrick.scale.set(0.88, 2.85, 0.88);
      derrick.rotation.y = Math.PI / 4;
      derrick.position.set(-0.92, 1.62, -0.85);
      derrick.castShadow = true;
      g.add(derrick);
      addBox(g, 0.32, 0.25, 0.32, -0.92, 2.95, -0.85, amberAccentMat);
      // Animated rocking pumpjack ("nodding donkey")
      addBox(g, 0.24, 0.95, 0.24, -0.78, 0.24, 0.82, darkRoofMat);
      const beam = new THREE.Group();
      beam.position.set(-0.78, 1.18, 0.82);
      beam.userData.pumpOsc = true;
      addBox(beam, 1.35, 0.16, 0.18, 0, 0, 0, amberAccentMat);
      addBox(beam, 0.22, 0.34, 0.22, 0.62, -0.08, 0, darkRoofMat);
      g.add(beam);
      // Twin cylindrical white crude oil storage tanks with red safety bands
      for (const tz of [-0.68, 0.72]) {
        addCyl(g, 0.62, 0.62, 1.15, 0.92, 0.22, tz, oilTankMat);
        addCyl(g, 0.64, 0.64, 0.14, 0.92, 0.92, tz, redAccentMat);
      }
      // Connecting steel pipeline
      addBox(g, 1.25, 0.12, 0.12, 0.05, 0.42, 0.02, steelMat);
    } else if (t === 'cargo_port') {
      // Starting industrial waterfront freight wharf + warehouse + shipping containers + gantry crane
      addBox(g, 3.85, 0.34, 3.72, 0, 0.05, 0, concreteMat);
      // Corrugated freight warehouse
      addBox(g, 1.75, 0.92, 1.25, -0.85, 0.39, -0.95, utilityCladdingMat);
      addBox(g, 1.84, 0.14, 1.34, -0.85, 1.31, -0.95, blueAccentMat);
      // Stacked intermodal shipping containers
      addBox(g, 1.1, 0.42, 0.48, -0.95, 0.39, 0.65, redAccentMat);
      addBox(g, 1.1, 0.42, 0.48, -0.95, 0.81, 0.65, amberAccentMat);
      addBox(g, 1.1, 0.42, 0.48, -0.95, 0.39, 1.25, blueAccentMat);
      // Bright yellow dockside gantry crane
      addBox(g, 0.16, 2.25, 0.16, 0.72, 0.39, 0.18, amberAccentMat);
      addBox(g, 0.16, 2.25, 0.16, 1.48, 0.39, 0.18, amberAccentMat);
      addBox(g, 1.05, 0.2, 2.15, 1.1, 2.52, 0.48, amberAccentMat);
      addBox(g, 0.28, 0.28, 0.34, 1.1, 2.15, 0.92, darkRoofMat);
    }
    // --- PARKS & LANDMARKS ---
    else if (t === 'city_park') {
      addBox(g, 1.82, 0.08, 1.82, 0, 0.14, 0, parkGrassMat, false);
      // Central stone fountain basin
      addCyl(g, 0.42, 0.46, 0.22, 0, 0.22, 0, concreteMat);
      addCyl(g, 0.34, 0.34, 0.24, 0, 0.22, 0, waterPoolMat);
      // 4 decorative park trees
      for (const [tx, tz] of [
        [-0.6, -0.6],
        [0.6, -0.6],
        [-0.6, 0.6],
        [0.6, 0.6],
      ]) {
        addCyl(g, 0.06, 0.08, 0.45, tx, 0.22, tz, woodTrunkMat);
        const crown = new THREE.Mesh(sphereGeo, foliageMat);
        crown.scale.set(0.55, 0.6, 0.55);
        crown.position.set(tx, 0.85, tz);
        crown.castShadow = true;
        g.add(crown);
      }
      addParkPropsToGroup(expansionCtx, g, b.parkProps ?? [], footW, footD);
    } else if (t === 'stadium') {
      // Green pitch + tiered bowl stands + 4 floodlight towers
      addBox(g, 3.2, 0.14, 2.2, 0, 0.14, 0, parkGrassMat, false);
      // Bowl walls
      addBox(g, 4.8, 1.25, 0.78, 0, 0.14, -1.9, whiteMat);
      addBox(g, 4.8, 1.25, 0.78, 0, 0.14, 1.9, whiteMat);
      addBox(g, 0.78, 1.15, 3.4, -2.1, 0.14, 0, whiteMat);
      addBox(g, 0.78, 1.15, 3.4, 2.1, 0.14, 0, whiteMat);
      // Canopy rim
      addBox(g, 5.1, 0.14, 0.95, 0, 1.4, -1.95, blueAccentMat);
      addBox(g, 5.1, 0.14, 0.95, 0, 1.4, 1.95, blueAccentMat);
      // 4 Floodlight masts
      for (const [fx, fz] of [
        [-2.3, -2.1],
        [2.3, -2.1],
        [-2.3, 2.1],
        [2.3, 2.1],
      ]) {
        addCyl(g, 0.08, 0.1, 2.6, fx, 0.14, fz, steelMat);
        addBox(g, 0.48, 0.26, 0.16, fx, 2.68, fz, streetLampGlowMat);
      }
    } else if (t === 'monument') {
      // Grand architectural plaza + spiraling obelisk spire + glowing observation deck
      addBox(g, 3.6, 0.28, 3.6, 0, 0.14, 0, concreteMat);
      addCyl(g, 1.1, 1.4, 0.4, 0, 0.42, 0, whiteMat);
      addCyl(g, 0.48, 0.85, 4.8, 0, 0.82, 0, glassCyanMat);
      // Observation ring
      addCyl(g, 1.15, 0.95, 0.55, 0, 5.3, 0, whiteMat);
      addCyl(g, 1.18, 1.18, 0.16, 0, 5.52, 0, streetLampGlowMat);
      // Upper spire needle
      addCyl(g, 0.05, 0.32, 2.6, 0, 5.85, 0, steelMat);
    } else {
      // First check v3.0 Massive Airport & Cargo Railway facilities, then v2.1 expansion buildings
      const handled = buildAirportOrRailBuilding(
        expansionCtx,
        airportRailTextures,
        g,
        b,
        footW,
        footD
      );
      if (!handled) {
        buildExpansionBuilding(expansionCtx, g, b, footW, footD);
      }
    }

    // Fire / Damage visual cue
    if (b.onFire) {
      const fireMat = new THREE.MeshStandardMaterial({
        color: 0xff6219,
        emissive: new THREE.Color(0xff4500),
        emissiveIntensity: 1.8,
        roughness: 0.4,
      });
      const flame = new THREE.Mesh(coneGeo, fireMat);
      flame.scale.set(0.85, 1.4, 0.85);
      flame.position.set(0, 1.4, 0);
      g.add(flame);
    }

    g.rotation.y = (b.rotation * Math.PI) / 2;
    return g;
  }

  function createPowerPylonMesh(powered: boolean, isWater: boolean): THREE.Group {
    const g = new THREE.Group();
    const insMat = powered ? pylonInsulatorLitMat : pylonInsulatorOffMat;

    // Concrete footing (deeper pier when spanning rivers/water)
    if (isWater) {
      addBox(g, 0.62, 1.8, 0.62, 0, -1.1, 0, concreteMat);
    } else {
      addBox(g, 0.56, 0.18, 0.56, 0, 0.0, 0, concreteMat);
    }

    // Tapered steel lattice legs (4-corner frame + core)
    addCyl(g, 0.08, 0.22, 2.85, 0, 0.18, 0, steelMat);
    addBox(g, 0.42, 0.08, 0.42, 0, 0.95, 0, steelMat, false);
    addBox(g, 0.3, 0.08, 0.3, 0, 1.72, 0, steelMat, false);

    // Lower & upper transmission cross-arms
    addBox(g, 1.42, 0.09, 0.12, 0, 2.28, 0, steelMat);
    addBox(g, 1.04, 0.09, 0.12, 0, 2.82, 0, steelMat);
    // Lightning arrestor top spike
    addCyl(g, 0.02, 0.05, 0.45, 0, 2.98, 0, steelMat);

    // Hanging ceramic insulators (glow cyan when energized, red/dim when disconnected)
    for (const [ix, iy] of [
      [-0.64, 2.15],
      [0.64, 2.15],
      [-0.46, 2.69],
      [0.46, 2.69],
    ]) {
      addCyl(g, 0.05, 0.05, 0.18, ix, iy, 0, insMat);
    }
    return g;
  }

  function createVehicleMesh(kind: 'car' | 'truck' | 'bus' | 'emergency', colorHex: number): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.32,
      metalness: 0.42,
    });
    const len = kind === 'bus' ? 1.05 : kind === 'truck' ? 0.92 : 0.62;
    const w = kind === 'bus' || kind === 'truck' ? 0.36 : 0.3;
    const h = kind === 'bus' ? 0.32 : kind === 'truck' ? 0.34 : 0.18;

    // Lower chassis
    addBox(g, w, h, len, 0, 0.07, 0, bodyMat, false);
    // Cabin / windows
    if (kind === 'car' || kind === 'emergency') {
      addBox(g, w * 0.86, 0.14, len * 0.52, 0, 0.07 + h, -0.04, glassCyanMat, false);
    } else if (kind === 'truck') {
      addBox(g, w * 0.94, 0.32, len * 0.66, 0, 0.12, -len * 0.16, whiteMat, false);
      addBox(g, w * 0.84, 0.12, 0.16, 0, 0.24, len * 0.32, glassCyanMat, false);
    } else if (kind === 'bus') {
      addBox(g, w * 1.02, 0.12, len * 0.84, 0, 0.22, 0, glassCyanMat, false);
    }

    if (kind === 'emergency') {
      addBox(g, 0.18, 0.06, 0.08, 0, 0.07 + h + 0.14, 0, redAccentMat, false);
    }

    // 4 wheels
    for (const [wx, wz] of [
      [-w * 0.48, len * 0.28],
      [w * 0.48, len * 0.28],
      [-w * 0.48, -len * 0.28],
      [w * 0.48, -len * 0.28],
    ]) {
      addBox(g, 0.06, 0.1, 0.12, wx, 0.01, wz, tireMat, false);
    }

    // Headlights (+Z front) and Taillights (-Z rear)
    addBox(g, 0.08, 0.06, 0.04, -w * 0.3, 0.12, len * 0.5, headlightMat, false);
    addBox(g, 0.08, 0.06, 0.04, w * 0.3, 0.12, len * 0.5, headlightMat, false);
    addBox(g, 0.08, 0.06, 0.04, -w * 0.3, 0.12, -len * 0.5, taillightMat, false);
    addBox(g, 0.08, 0.06, 0.04, w * 0.3, 0.12, -len * 0.5, taillightMat, false);

    return g;
  }

  function createTrainMesh(): THREE.Group {
    const g = new THREE.Group();
    // 3 linked modern metro-rail cars
    for (let i = -1; i <= 1; i++) {
      const zOff = i * 1.55;
      addBox(g, 0.48, 0.42, 1.38, 0, 0.1, zOff, whiteMat, false);
      addBox(g, 0.5, 0.14, 1.24, 0, 0.28, zOff, blueAccentMat, false);
      addBox(g, 0.51, 0.1, 1.15, 0, 0.36, zOff, glassCyanMat, false);
    }
    addBox(g, 0.32, 0.09, 0.05, 0, 0.2, 2.26, headlightMat, false);
    addBox(g, 0.32, 0.09, 0.05, 0, 0.2, -2.26, taillightMat, false);
    return g;
  }

  function createShipMesh(kind: 'cargo' | 'cruise' | 'ferry' | 'fishing'): THREE.Group {
    const g = new THREE.Group();
    if (kind === 'cargo') {
      // Deep hull + tapered bow + red waterline + multi-tier container stacks + lit rear bridge
      addBox(g, 1.25, 0.46, 4.1, 0, 0.0, 0, darkRoofMat);
      addBox(g, 1.28, 0.14, 4.16, 0, 0.0, 0, redAccentMat);
      const bow = new THREE.Mesh(coneGeo, darkRoofMat);
      bow.scale.set(0.95, 1.1, 0.95);
      bow.rotation.x = Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.position.set(0, 0.22, 2.55);
      g.add(bow);
      // Stacked container rows
      addBox(g, 0.96, 0.42, 0.95, 0, 0.46, 0.95, blueAccentMat);
      addBox(g, 0.96, 0.42, 0.95, 0, 0.88, 0.95, redAccentMat);
      addBox(g, 0.96, 0.42, 0.95, 0, 0.46, -0.1, amberAccentMat);
      addBox(g, 0.96, 0.42, 0.95, 0, 0.88, -0.1, parkGrassMat);
      // Bridge tower with illuminated windows & radar mast
      addBox(g, 1.04, 1.1, 0.72, 0, 0.46, -1.42, shipCabinMat);
      addBox(g, 1.26, 0.22, 0.34, 0, 1.32, -1.3, glassCyanMat);
      addCyl(g, 0.05, 0.07, 0.75, 0, 1.56, -1.45, steelMat);
      // Port/starboard navigation lights + stern wake
      addBox(g, 0.1, 0.1, 0.1, -0.62, 1.38, -1.25, taillightMat, false);
      addBox(g, 0.1, 0.1, 0.1, 0.62, 1.38, -1.25, navGreenMat, false);
      addBox(g, 1.0, 0.03, 2.2, 0, 0.03, -3.0, wakeMat, false);
    } else if (kind === 'cruise') {
      // Sleek white luxury ocean liner with glowing cabin decks & twin blue funnels
      addBox(g, 1.32, 0.52, 4.4, 0, 0.0, 0, whiteMat);
      addBox(g, 1.35, 0.14, 4.45, 0, 0.02, 0, blueAccentMat);
      const bow = new THREE.Mesh(coneGeo, whiteMat);
      bow.scale.set(1.0, 1.25, 1.0);
      bow.rotation.x = Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.position.set(0, 0.26, 2.75);
      g.add(bow);
      // Illuminated multi-story cabin superstructure
      addBox(g, 1.16, 0.75, 3.25, 0, 0.52, -0.15, shipCabinMat);
      addBox(g, 0.94, 0.42, 2.35, 0, 1.27, -0.25, shipCabinMat);
      // Observation bridge & twin funnels
      addBox(g, 1.05, 0.2, 0.5, 0, 1.22, 1.38, glassCyanMat);
      addCyl(g, 0.17, 0.22, 0.62, 0, 1.69, -0.25, blueAccentMat);
      addCyl(g, 0.17, 0.22, 0.52, 0, 1.69, -0.95, amberAccentMat);
      addBox(g, 0.1, 0.1, 0.1, -0.58, 1.34, 1.35, taillightMat, false);
      addBox(g, 0.1, 0.1, 0.1, 0.58, 1.34, 1.35, navGreenMat, false);
      addBox(g, 1.1, 0.03, 2.5, 0, 0.03, -3.2, wakeMat, false);
    } else if (kind === 'ferry') {
      // Double-ended harbor passenger & car ferry
      addBox(g, 1.02, 0.34, 2.75, 0, 0.0, 0, blueAccentMat);
      addBox(g, 0.94, 0.52, 2.05, 0, 0.34, 0, shipCabinMat);
      addBox(g, 0.68, 0.24, 0.85, 0, 0.86, 0, whiteMat);
      addBox(g, 0.72, 0.14, 0.78, 0, 0.92, 0, glassCyanMat);
      addCyl(g, 0.04, 0.05, 0.55, 0, 1.1, 0, steelMat);
      addBox(g, 0.09, 0.09, 0.09, 0, 1.65, 0, streetLampGlowMat, false);
      addBox(g, 0.82, 0.03, 1.5, 0, 0.03, -2.05, wakeMat, false);
    } else {
      // Coastal fishing trawler / harbor boat
      addBox(g, 0.68, 0.28, 1.65, 0, 0.0, 0, redAccentMat);
      addBox(g, 0.72, 0.08, 1.7, 0, 0.24, 0, whiteMat);
      addBox(g, 0.54, 0.44, 0.62, 0, 0.32, 0.18, shipCabinMat);
      addBox(g, 0.56, 0.14, 0.48, 0, 0.52, 0.26, glassCyanMat);
      addCyl(g, 0.03, 0.04, 0.75, 0, 0.76, 0.15, steelMat);
      addBox(g, 0.08, 0.08, 0.08, 0, 1.48, 0.15, streetLampGlowMat, false);
      addBox(g, 0.52, 0.03, 1.1, 0, 0.03, -1.3, wakeMat, false);
    }
    return g;
  }

  function createAirplaneMesh(): THREE.Group {
    const g = new THREE.Group();
    // Fuselage
    const fuse = new THREE.Mesh(cylGeo, whiteMat);
    fuse.scale.set(0.32, 2.3, 0.32);
    fuse.rotation.x = Math.PI / 2;
    fuse.castShadow = true;
    g.add(fuse);
    // Swept main wings
    addBox(g, 2.6, 0.06, 0.52, 0, -0.02, 0.1, steelMat, false);
    // Tailplane + vertical stabilizer
    addBox(g, 0.92, 0.05, 0.28, 0, 0.02, -0.95, steelMat, false);
    addBox(g, 0.06, 0.46, 0.38, 0, 0.1, -0.95, blueAccentMat, false);
    // Twin underwing engines + wingtip lights
    addCyl(g, 0.08, 0.08, 0.34, -0.58, -0.12, 0.18, darkRoofMat);
    addCyl(g, 0.08, 0.08, 0.34, 0.58, -0.12, 0.18, darkRoofMat);
    addBox(g, 0.1, 0.08, 0.1, -1.28, 0.02, 0.1, redAccentMat, false);
    addBox(g, 0.1, 0.08, 0.1, 1.28, 0.02, 0.1, runwayLightMat, false);
    return g;
  }

  function createBridgeMesh(
    style: BridgeStyle,
    horiz: boolean,
    yDeck: number,
    waterLevel: number
  ): THREE.Group {
    return createBridgeStructure(expansionCtx, style, horiz, yDeck, waterLevel);
  }

  function createExpandedVehicleMesh(category: VehicleCategory, colorHex: number): THREE.Group {
    return buildExpandedVehicleMesh(expansionCtx, category, colorHex);
  }

  function createCitizenMesh(shirtHex: number): THREE.Group {
    return buildCitizenMesh(expansionCtx, shirtHex);
  }

  function createTrafficLightMesh(): THREE.Group {
    return buildTrafficLightMesh(expansionCtx);
  }

  function createCityEntranceArch(
    style: 'standard' | 'grand_arch' | 'futuristic',
    accentHex: string
  ): THREE.Group {
    const g = new THREE.Group();
    if (style === 'standard') return g;
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: style === 'futuristic' ? 0.8 : 0.2,
      roughness: 0.3,
      metalness: 0.5,
    });
    if (style === 'grand_arch') {
      addBox(g, 0.48, 2.4, 0.48, -1.2, 0, 0, policeStoneMat);
      addBox(g, 0.48, 2.4, 0.48, 1.2, 0, 0, policeStoneMat);
      addBox(g, 3.0, 0.48, 0.56, 0, 2.35, 0, policeStoneMat);
      addBox(g, 2.5, 0.14, 0.62, 0, 2.52, 0, accentMat, false);
    } else {
      addBox(g, 0.28, 3.1, 0.35, -1.25, 0, 0, steelMat);
      addBox(g, 0.28, 3.1, 0.35, 1.25, 0, 0, steelMat);
      addBox(g, 3.1, 0.26, 0.38, 0, 2.95, 0, animusCyanGlowMat, false);
      addBox(g, 2.2, 0.18, 0.44, 0, 3.22, 0, accentMat, false);
    }
    return g;
  }

  function createPassengerTrainMesh(): THREE.Group {
    return buildPassengerTrainMesh(expansionCtx);
  }

  function createCargoTrainMesh(type: CargoTrainCategory): THREE.Group {
    return buildCargoTrainMesh(expansionCtx, type);
  }

  function createAircraftMesh(category: AircraftCategory): THREE.Group {
    return buildAircraftMesh(expansionCtx, airportRailTextures, category);
  }

  function createAirportGroundVehicleMesh(kind: AirportGroundVehicleKind): THREE.Group {
    return buildAirportGroundVehicleMesh(expansionCtx, airportRailTextures, kind);
  }

  function createPropMesh(propId: string): THREE.Group {
    const item = PROPS_BY_ID[propId];
    if (!item) return new THREE.Group();
    return buildPropMesh(expansionCtx, item);
  }

  function setNightFactor(nightFactor: number): void {
    const n = Math.max(0, Math.min(1, nightFactor));
    const winIntensity = 0.04 + n * 1.45;
    for (const m of windowEmissiveMats) {
      m.emissiveIntensity = winIntensity;
    }
    streetLampGlowMat.emissiveIntensity = 0.08 + n * 2.2;
    headlightMat.emissiveIntensity = 0.1 + n * 2.4;
    taillightMat.emissiveIntensity = 0.25 + n * 1.6;
    runwayLightMat.emissiveIntensity = 0.45 + n * 1.9;
    airportRailTextures.runwayLightMat.emissiveIntensity = 0.65 + n * 2.2;
    airportRailTextures.greenThreshMat.emissiveIntensity = 0.75 + n * 2.0;
    airportRailTextures.redBeaconMat.emissiveIntensity = 0.9 + n * 2.1;
    airportRailTextures.yellowHoldMat.emissiveIntensity = 0.55 + n * 1.6;
    animusCyanGlowMat.emissiveIntensity = 0.75 + n * 2.1;
    animusGoldMat.emissiveIntensity = 0.2 + n * 1.1;
  }

  function dispose(): void {
    disposableTextures.forEach((t) => t.dispose());
    disposableGeos.forEach((g) => g.dispose());
    disposableMats.forEach((m) => m.dispose());
    airportRailTextures.dispose();
  }

  return {
    windowEmissiveMats,
    streetLampGlowMat,
    headlightMat,
    taillightMat,
    runwayLightMat,
    airportRailTextures,
    roadTextures,
    getRoadTexture,
    createBuildingMesh,
    createBridgeMesh,
    createPowerPylonMesh,
    powerCableMat,
    createVehicleMesh,
    createExpandedVehicleMesh,
    createCitizenMesh,
    createTrafficLightMesh,
    createCityEntranceArch,
    createTrainMesh,
    createPassengerTrainMesh,
    createCargoTrainMesh,
    createShipMesh,
    createAirplaneMesh,
    createAircraftMesh,
    createAirportGroundVehicleMesh,
    createPropMesh,
    setNightFactor,
    dispose,
  };
}
