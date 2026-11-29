import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BUILDING_CATALOG, EVENT_CATALOG, POWER_LINE_COST, ROAD_CATALOG, ZONE_CATALOG } from './catalog';
import {
  getExternalCargoRailCells,
  getExternalHighwayCells,
  getExternalPassengerRailCells,
  getMapById,
  sampleNaturalElevation,
} from './maps';
import { PROPS_BY_ID } from './propsCatalog';
import { createProceduralAssetLibrary, ProceduralAssetLibrary } from './proceduralModels';
import { cellKey, cellToTile, CitySimulation } from './simulation';
import { soundEngine } from './audio';
import {
  ActiveTool,
  AircraftCategory,
  AirportGroundVehicleKind,
  CargoTrainCategory,
  CELL_WORLD_SIZE,
  GraphicsQuality,
  GRID_SIZE,
  HALF_WORLD,
  MapDefinition,
  OverlayType,
  SelectedInspection,
  TILE_CELLS,
  TILES_PER_SIDE,
  VehicleCategory,
} from './types';

interface MovingVehicle {
  mesh: THREE.Group;
  kind: 'external' | 'city_car' | 'bus' | 'train' | 'cargo_train' | 'external_pass_train' | 'external_cargo_train';
  category?: VehicleCategory;
  cargoType?: CargoTrainCategory;
  cx: number;
  cz: number;
  nextCx: number;
  nextCz: number;
  prevCx: number;
  prevCz: number;
  t: number;
  speed: number;
  currentSpeed: number;
  laneSign: number;
  isEmergency?: boolean;
}

interface MovingCitizen {
  mesh: THREE.Group;
  cx: number;
  cz: number;
  angle: number;
  radius: number;
  speed: number;
  bobPhase: number;
}

interface MovingShip {
  mesh: THREE.Group;
  kind: 'cargo' | 'cruise' | 'ferry' | 'fishing';
  cx: number;
  cz: number;
  nextCx: number;
  nextCz: number;
  prevCx: number;
  prevCz: number;
  t: number;
  speed: number;
  phase: number;
  currentYaw: number;
}

type FlightPhase =
  | 'approach'
  | 'landing_roll'
  | 'taxi_in'
  | 'parked'
  | 'pushback'
  | 'taxi_out'
  | 'takeoff_roll';

interface FlightActor {
  mesh: THREE.Group;
  category: AircraftCategory;
  runwayId: string;
  runwayCx: number;
  runwayCz: number;
  runwayY: number;
  heading: number; // radians (direction along runway)
  runwayHalfLen: number;
  gateX: number;
  gateZ: number;
  phase: FlightPhase;
  phaseT: number;
  parkDuration: number;
  holdingRunway: boolean;
}

interface AirportGroundActor {
  mesh: THREE.Group;
  kind: AirportGroundVehicleKind;
  waypoints: Array<{ x: number; z: number; y: number }>;
  wpIdx: number;
  t: number;
  speed: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface CityEngineCallbacks {
  onInspect: (inspection: SelectedInspection | null) => void;
  onActionError: (message: string) => void;
  onHudUpdate: () => void;
  onAutoSave: () => void;
  onCostPreview?: (preview: { label: string; cost: number; valid: boolean; reason?: string } | null) => void;
}

const SCENIC_SIZE = 260;
const SCENIC_SEGS = 130; // 2 units per vertex -> aligns with playable grid!

const _v3 = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _skyDay = new THREE.Color('#8bc4e8');
const _skyDawn = new THREE.Color('#e89a6b');
const _skyNight = new THREE.Color('#0c1626');
const _skyRain = new THREE.Color('#5a6b7c');
const _sunDay = new THREE.Color('#fff5e0');
const _sunDawn = new THREE.Color('#ff9d5c');
const _sunNight = new THREE.Color('#6f8fc2');
const _tmpSky = new THREE.Color();
const _tmpSun = new THREE.Color();

export class CityEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private assets: ProceduralAssetLibrary;

  private sim: CitySimulation;
  private callbacks: CityEngineCallbacks;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;

  private terrainMesh: THREE.Mesh | null = null;
  private waterMesh: THREE.Mesh | null = null;
  private treeTrunkInst: THREE.InstancedMesh | null = null;
  private treeCrownInst: THREE.InstancedMesh | null = null;
  private externalHighwayGroup = new THREE.Group();
  private roadsGroup = new THREE.Group();
  private powerLinesGroup = new THREE.Group();
  private streetLampsGroup = new THREE.Group();
  private buildingsGroup = new THREE.Group();
  private propsGroup = new THREE.Group();
  private zonesOverlayMesh: THREE.InstancedMesh | null = null;
  private dataOverlayMesh: THREE.InstancedMesh | null = null;
  private landGridGroup = new THREE.Group();
  private ghostGroup = new THREE.Group();
  private vehiclesGroup = new THREE.Group();
  private weatherPoints: THREE.Points | null = null;

  private buildingMeshes = new Map<string, { group: THREE.Group; scaleProgress: number }>();
  private vehicles: MovingVehicle[] = [];
  private citizens: MovingCitizen[] = [];
  private ships: MovingShip[] = [];
  private flights: FlightActor[] = [];
  private airportGround: AirportGroundActor[] = [];
  private occupiedRunways = new Set<string>();
  private particles: BurstParticle[] = [];
  private particleGroup = new THREE.Group();

  private activeTool: ActiveTool = { kind: 'select' };
  private activeOverlay: OverlayType = 'none';
  private buildRotation = 0;
  private titleOrbitMode = true;
  private graphicsQuality: GraphicsQuality = 'high';
  private fireworkAccum = 0;

  // Input state
  private keys = new Set<string>();
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private hoveredCell: { x: number; z: number } | null = null;
  private isPointerDown = false;
  private pointerDownPos = { x: 0, y: 0 };
  private dragStartCell: { x: number; z: number } | null = null;
  private lastAppliedKey = '';
  private lastRaycastMs = 0;

  // Loop timers
  private frameId = 0;
  private lastTimeMs = 0;
  private simTickAccum = 0;
  private hudSyncAccum = 0;
  private autoSaveAccum = 0;
  private disposed = false;

  // Bound handlers
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleBlurBound: () => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleContextMenuBound: (e: MouseEvent) => void;

  constructor(container: HTMLElement, sim: CitySimulation, callbacks: CityEngineCallbacks) {
    this.container = container;
    this.sim = sim;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0xb9d5e8, 0.0042);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x8bc4e8);

    // Mandatory studio environment map via RoomEnvironment on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.5, 480);
    this.camera.position.set(22, 34, 62);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 128;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.panSpeed = 1.1;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 1.05;
    this.controls.target.set(0, 2.5, 22);
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.ROTATE,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    this.controls.touches = {
      ONE: THREE.TOUCH.PAN,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };

    // Warm/cool outdoor daylight rig (<= 1 shadow caster)
    this.hemiLight = new THREE.HemisphereLight(0xbbe0ff, 0x5c6b4f, 0.75);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4de, 1.85);
    this.sunLight.position.set(55, 78, 42);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 230;
    const d = 68;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.assets = createProceduralAssetLibrary(maxAniso);

    this.scene.add(this.externalHighwayGroup);
    this.scene.add(this.roadsGroup);
    this.scene.add(this.powerLinesGroup);
    this.scene.add(this.streetLampsGroup);
    this.scene.add(this.buildingsGroup);
    this.scene.add(this.propsGroup);
    this.scene.add(this.landGridGroup);
    this.scene.add(this.ghostGroup);
    this.scene.add(this.vehiclesGroup);
    this.scene.add(this.particleGroup);

    this.initWeatherParticles();
    this.rebuildWorld();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.handleResizeBound = this.onResize.bind(this);
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handleBlurBound = () => this.keys.clear();
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);
    this.handleContextMenuBound = (e) => e.preventDefault();

    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    window.addEventListener('blur', this.handleBlurBound);
    dom.addEventListener('pointerdown', this.handlePointerDownBound);
    dom.addEventListener('pointermove', this.handlePointerMoveBound);
    window.addEventListener('pointerup', this.handlePointerUpBound);
    dom.addEventListener('contextmenu', this.handleContextMenuBound);

    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  private resetTransitActors(): void {
    this.clearGroup(this.vehiclesGroup);
    this.vehicles = [];
    this.citizens = [];
    this.ships = [];
    this.flights = [];
    this.airportGround = [];
    this.occupiedRunways.clear();
  }

  public setSimulation(sim: CitySimulation, focusStart = true): void {
    this.sim = sim;
    this.resetTransitActors();
    this.rebuildWorld();
    if (focusStart) {
      this.focusOnStartTile();
    }
  }

  public previewMapInTitle(mapId: string): void {
    const previewMap = getMapById(mapId);
    this.sim.map = previewMap;
    this.sim.state.mapId = mapId;
    this.sim.state.ownedTiles = [`${previewMap.startTile[0]},${previewMap.startTile[1]}`];
    this.sim.state.roads = {};
    this.sim.state.bridges = {};
    this.sim.state.powerLines = {};
    this.sim.state.zones = {};
    this.sim.state.buildings = [];
    this.sim.state.props = [];
    this.sim.state.terrainDeltas = {};
    this.sim.state.treeOverrides = {};
    this.sim.rebuildGridFromState();
    this.sim.recomputeNetworksAndMetrics();
    this.resetTransitActors();
    this.rebuildWorld();
    this.focusOnStartTile();
  }

  public setTitleOrbitMode(active: boolean): void {
    this.titleOrbitMode = active;
    this.controls.enabled = !active;
    if (!active) {
      this.focusOnStartTile();
    }
  }

  public setActiveTool(tool: ActiveTool): void {
    this.activeTool = tool;
    this.clearGhost();
    this.callbacks.onCostPreview?.(null);
    this.controls.mouseButtons.LEFT =
      tool.kind === 'select' || tool.kind === 'land' ? THREE.MOUSE.PAN : (null as unknown as THREE.MOUSE);
    this.controls.touches.ONE =
      tool.kind === 'select' || tool.kind === 'land' ? THREE.TOUCH.PAN : (null as unknown as THREE.TOUCH);
    this.rebuildLandBorders();
  }

  public setOverlay(overlay: OverlayType): void {
    this.activeOverlay = overlay;
    this.rebuildDataOverlay();
  }

  public rotatePlacement(): void {
    this.buildRotation = (this.buildRotation + 1) % 4;
    if (this.hoveredCell) {
      this.updateGhost(this.hoveredCell.x, this.hoveredCell.z);
    }
  }

  public setBuildRotation(rot: number): void {
    this.buildRotation = ((rot % 4) + 4) % 4;
  }

  public setGraphicsQuality(q: GraphicsQuality): void {
    this.graphicsQuality = q;
    if (this.isSoftwareGl) return;
    if (q === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      this.renderer.toneMappingExposure = 1.04;
    } else if (q === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.renderer.toneMappingExposure = 1.06;
    } else if (q === 'high') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.renderer.toneMappingExposure = 1.08;
    } else {
      // Ultra preset
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.renderer.toneMappingExposure = 1.12;
    }
  }

  public zoomBy(factor: number): void {
    const offset = _v3.copy(this.camera.position).sub(this.controls.target);
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    offset.setLength(nextLen);
    this.camera.position.copy(this.controls.target).add(offset);
  }

  public rotateBy(rad: number): void {
    const offset = _v3.copy(this.camera.position).sub(this.controls.target);
    offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, rad);
    this.camera.position.copy(this.controls.target).add(offset);
  }

  public focusOnStartTile(): void {
    const [tx, tz] = this.sim.map.startTile;
    const cx = (tx + 0.5) * TILE_CELLS * CELL_WORLD_SIZE - HALF_WORLD;
    const cz = (tz + 0.5) * TILE_CELLS * CELL_WORLD_SIZE - HALF_WORLD;
    this.controls.target.set(cx, 2.6, cz + 2);
    this.camera.position.set(cx + 22, 32, cz + 36);
    this.controls.update();
  }

  public getWorldHeight(wx: number, wz: number): number {
    const gx = Math.floor((wx + HALF_WORLD) / CELL_WORLD_SIZE);
    const gz = Math.floor((wz + HALF_WORLD) / CELL_WORLD_SIZE);
    if (gx >= 0 && gz >= 0 && gx < GRID_SIZE && gz < GRID_SIZE) {
      return this.sim.grid[gz][gx].elevation;
    }
    return sampleNaturalElevation(this.sim.map, wx, wz);
  }

  public cellToWorld(x: number, z: number): { wx: number; wz: number; wy: number } {
    const wx = (x + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
    const wz = (z + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
    const c = this.sim.getCell(x, z);
    const wy = c ? Math.max(c.elevation, this.sim.map.waterLevel) : 2.5;
    return { wx, wz, wy };
  }

  public rebuildWorld(): void {
    this.rebuildTerrainAndWater();
    this.rebuildExternalHighway();
    this.rebuildTrees();
    this.rebuildRoadsAndLamps();
    this.rebuildPowerLines();
    this.rebuildZonesOverlay();
    this.rebuildBuildings();
    this.rebuildProps();
    this.rebuildLandBorders();
    this.rebuildDataOverlay();
    this.syncTransitActors();
  }

  public rebuildTerrainAndWater(): void {
    const map: MapDefinition = this.sim.map;

    if (this.terrainMesh) {
      this.scene.remove(this.terrainMesh);
      this.terrainMesh.geometry.dispose();
      (this.terrainMesh.material as THREE.Material).dispose();
    }

    const geo = new THREE.PlaneGeometry(SCENIC_SIZE, SCENIC_SIZE, SCENIC_SEGS, SCENIC_SEGS);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cDeep = new THREE.Color(map.colors.deepWater);
    const cSand = new THREE.Color(map.colors.sand);
    const cGrassLow = new THREE.Color(map.colors.grassLow);
    const cGrassHigh = new THREE.Color(map.colors.grassHigh);
    const cRock = new THREE.Color(map.colors.rock);
    const cPeak = new THREE.Color(map.colors.peak);

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i);
      let h = sampleNaturalElevation(map, wx, wz);

      // Apply user terrain deltas cleanly inside playable grid
      const gx = Math.round((wx + HALF_WORLD) / CELL_WORLD_SIZE - 0.5);
      const gz = Math.round((wz + HALF_WORLD) / CELL_WORLD_SIZE - 0.5);
      if (gx >= 0 && gz >= 0 && gx < GRID_SIZE && gz < GRID_SIZE) {
        const delta = this.sim.state.terrainDeltas[cellKey(gx, gz)];
        if (delta) h = Math.max(0.1, h + delta);
      }

      pos.setY(i, h);

      // Biome vertex coloring
      const wl = map.waterLevel;
      if (h < wl - 0.35) {
        _color.copy(cDeep);
      } else if (h < wl + 0.32) {
        const t = THREE.MathUtils.clamp((h - (wl - 0.35)) / 0.67, 0, 1);
        _color.copy(cDeep).lerp(cSand, t);
      } else if (h < wl + 2.6) {
        const t = THREE.MathUtils.clamp((h - (wl + 0.32)) / 2.28, 0, 1);
        _color.copy(cSand).lerp(cGrassLow, Math.min(1, t * 2.5)).lerp(cGrassHigh, Math.max(0, t - 0.35));
      } else if (h < wl + 5.8) {
        const t = THREE.MathUtils.clamp((h - (wl + 2.6)) / 3.2, 0, 1);
        _color.copy(cGrassHigh).lerp(cRock, t);
      } else {
        const t = THREE.MathUtils.clamp((h - (wl + 5.8)) / 3.2, 0, 1);
        _color.copy(cRock).lerp(cPeak, t);
      }

      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
      flatShading: false,
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);

    // Water surface plane
    if (this.waterMesh) {
      this.scene.remove(this.waterMesh);
      this.waterMesh.geometry.dispose();
      (this.waterMesh.material as THREE.Material).dispose();
    }
    const wGeo = new THREE.PlaneGeometry(SCENIC_SIZE, SCENIC_SIZE, 1, 1);
    wGeo.rotateX(-Math.PI / 2);
    const wMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(map.colors.shallowWater),
      roughness: 0.16,
      metalness: 0.25,
      transparent: true,
      opacity: 0.84,
    });
    this.waterMesh = new THREE.Mesh(wGeo, wMat);
    this.waterMesh.position.y = map.waterLevel;
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);
  }

  private rebuildExternalHighway(): void {
    this.clearGroup(this.externalHighwayGroup);
    const map = this.sim.map;
    const hwyCells = getExternalHighwayCells(map);
    if (hwyCells.length === 0) return;

    const hwyX = hwyCells[0].x;
    const wx = (hwyX + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
    const startCellZ = hwyCells[hwyCells.length - 1].z; // z = 47 (south edge of start tile)
    const startWz = (startCellZ + 0.5) * CELL_WORLD_SIZE - HALF_WORLD; // +35
    const outerWz = SCENIC_SIZE / 2; // +130

    const segLen = outerWz - (startWz - CELL_WORLD_SIZE * 0.5);
    const midWz = (startWz - CELL_WORLD_SIZE * 0.5 + outerWz) * 0.5;
    const roadY = Math.max(this.getWorldHeight(wx, startWz), map.waterLevel + 0.65) + 0.08;

    const hwyTex = this.assets.roadTextures.highway.clone();
    hwyTex.needsUpdate = true;
    hwyTex.repeat.set(1, Math.max(1, Math.round(segLen / 3.5)));

    const deckGeo = new THREE.BoxGeometry(CELL_WORLD_SIZE * 1.15, 0.22, segLen);
    const deckMat = new THREE.MeshStandardMaterial({
      map: hwyTex,
      roughness: 0.78,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.set(wx, roadY, midWz);
    deck.receiveShadow = true;
    this.externalHighwayGroup.add(deck);

    // Support piers along highway outside map or over water
    const pierGeo = new THREE.BoxGeometry(0.42, 4.5, 0.42);
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x8d96a0, roughness: 0.88 });
    for (let z = startWz + 3; z < outerWz - 4; z += 10) {
      const groundH = sampleNaturalElevation(map, wx, z);
      if (groundH < roadY - 0.35) {
        const pL = new THREE.Mesh(pierGeo, pierMat);
        pL.position.set(wx - 0.75, roadY - 2.3, z);
        const pR = new THREE.Mesh(pierGeo, pierMat);
        pR.position.set(wx + 0.75, roadY - 2.3, z);
        this.externalHighwayGroup.add(pL, pR);
      }
    }

    // Overhead Highway Entry Gantry Sign near map entry!
    const gantryZ = startWz + 6.5;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x7b8590, roughness: 0.38, metalness: 0.72 });
    const signMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.55, metalness: 0.1 });
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8);
    const p1 = new THREE.Mesh(poleGeo, poleMat);
    p1.position.set(wx - 1.35, roadY + 1.6, gantryZ);
    const p2 = new THREE.Mesh(poleGeo, poleMat);
    p2.position.set(wx + 1.35, roadY + 1.6, gantryZ);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 0.14), poleMat);
    beam.position.set(wx, roadY + 3.05, gantryZ);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 0.1), signMat);
    signBoard.position.set(wx, roadY + 2.9, gantryZ - 0.08);
    this.externalHighwayGroup.add(p1, p2, beam, signBoard);

    // Tall highway light poles along external corridor
    const lampPoleGeo = new THREE.CylinderGeometry(0.04, 0.06, 2.5, 6);
    const lampHeadGeo = new THREE.BoxGeometry(0.28, 0.08, 0.14);
    for (let z = startWz + 1; z < outerWz - 12; z += 12) {
      const pole = new THREE.Mesh(lampPoleGeo, poleMat);
      pole.position.set(wx, roadY + 1.25, z);
      const headL = new THREE.Mesh(lampHeadGeo, this.assets.streetLampGlowMat);
      headL.position.set(wx - 0.32, roadY + 2.48, z);
      const headR = new THREE.Mesh(lampHeadGeo, this.assets.streetLampGlowMat);
      headR.position.set(wx + 0.32, roadY + 2.48, z);
      this.externalHighwayGroup.add(pole, headL, headR);
    }

    // Subtle connection beacon arrow right at the highway terminus stub so player sees where to connect first road!
    const stubRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.85, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      })
    );
    stubRing.rotation.x = -Math.PI / 2;
    stubRing.position.set(wx, roadY + 0.15, startWz - CELL_WORLD_SIZE);
    stubRing.userData.isStubBeacon = true;
    this.externalHighwayGroup.add(stubRing);

    // =========================================================================
    // EXTERNAL RAILWAY LINE 1 — PASSENGER RAILWAY (West flank of external highway)
    // =========================================================================
    const passRailCells = getExternalPassengerRailCells(map);
    if (passRailCells.length > 0) {
      const passX = passRailCells[0].x;
      const passWx = (passX + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
      const passStartWz = (passRailCells[passRailCells.length - 1].z + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
      const passSegLen = outerWz - (passStartWz - CELL_WORLD_SIZE * 0.5);
      const passMidWz = (passStartWz - CELL_WORLD_SIZE * 0.5 + outerWz) * 0.5;
      const passY = Math.max(this.getWorldHeight(passWx, passStartWz), map.waterLevel + 0.65) + 0.08;

      const passTex = this.assets.roadTextures.rail.clone();
      passTex.needsUpdate = true;
      passTex.repeat.set(1, Math.max(1, Math.round(passSegLen / 2.2)));
      const passDeck = new THREE.Mesh(
        new THREE.BoxGeometry(CELL_WORLD_SIZE * 0.94, 0.2, passSegLen),
        new THREE.MeshStandardMaterial({
          map: passTex,
          roughness: 0.76,
          metalness: 0.16,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      passDeck.position.set(passWx, passY, passMidWz);
      passDeck.receiveShadow = true;
      this.externalHighwayGroup.add(passDeck);

      // Electrified catenary gantries & cyan passenger signal lights along Line 1
      const catMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.78 });
      const sigCyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const catPostGeo = new THREE.CylinderGeometry(0.04, 0.05, 1.85, 6);
      const catBeamGeo = new THREE.BoxGeometry(1.72, 0.07, 0.07);
      for (let z = passStartWz + 2; z < outerWz - 8; z += 14) {
        const pL = new THREE.Mesh(catPostGeo, catMat);
        pL.position.set(passWx - 0.82, passY + 0.96, z);
        const pR = new THREE.Mesh(catPostGeo, catMat);
        pR.position.set(passWx + 0.82, passY + 0.96, z);
        const bm = new THREE.Mesh(catBeamGeo, catMat);
        bm.position.set(passWx, passY + 1.82, z);
        const sig = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.12), sigCyan);
        sig.position.set(passWx - 0.75, passY + 1.55, z - 0.08);
        this.externalHighwayGroup.add(pL, pR, bm, sig);
        const groundH = sampleNaturalElevation(map, passWx, z);
        if (groundH < passY - 0.35) {
          const pier = new THREE.Mesh(pierGeo, pierMat);
          pier.position.set(passWx, passY - 2.3, z);
          this.externalHighwayGroup.add(pier);
        }
      }

      // Cyan Passenger Rail connection ring at map entry stub
      const passRing = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.78, 24),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.76,
        })
      );
      passRing.rotation.x = -Math.PI / 2;
      passRing.position.set(passWx, passY + 0.14, passStartWz - CELL_WORLD_SIZE);
      passRing.userData.isPassRailBeacon = true;
      this.externalHighwayGroup.add(passRing);
    }

    // =========================================================================
    // EXTERNAL RAILWAY LINE 2 — CARGO FREIGHT RAILWAY (East flank of external highway)
    // =========================================================================
    const cargoRailCells = getExternalCargoRailCells(map);
    if (cargoRailCells.length > 0) {
      const cargoX = cargoRailCells[0].x;
      const cargoWx = (cargoX + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
      const cargoStartWz = (cargoRailCells[cargoRailCells.length - 1].z + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
      const cargoSegLen = outerWz - (cargoStartWz - CELL_WORLD_SIZE * 0.5);
      const cargoMidWz = (cargoStartWz - CELL_WORLD_SIZE * 0.5 + outerWz) * 0.5;
      const cargoY = Math.max(this.getWorldHeight(cargoWx, cargoStartWz), map.waterLevel + 0.65) + 0.08;

      const cargoTex = this.assets.roadTextures.railCargo.clone();
      cargoTex.needsUpdate = true;
      cargoTex.repeat.set(1, Math.max(1, Math.round(cargoSegLen / 2.2)));
      const cargoDeck = new THREE.Mesh(
        new THREE.BoxGeometry(CELL_WORLD_SIZE * 0.96, 0.22, cargoSegLen),
        new THREE.MeshStandardMaterial({
          map: cargoTex,
          roughness: 0.84,
          metalness: 0.12,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      cargoDeck.position.set(cargoWx, cargoY, cargoMidWz);
      cargoDeck.receiveShadow = true;
      this.externalHighwayGroup.add(cargoDeck);

      // Heavy steel freight signal masts & amber beacons along Line 2
      const freightMastMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.7 });
      const sigAmber = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const mastGeo = new THREE.CylinderGeometry(0.05, 0.06, 1.95, 6);
      for (let z = cargoStartWz + 3; z < outerWz - 8; z += 16) {
        const mast = new THREE.Mesh(mastGeo, freightMastMat);
        mast.position.set(cargoWx + 0.86, cargoY + 1.0, z);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.14), freightMastMat);
        head.position.set(cargoWx + 0.78, cargoY + 1.82, z);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), sigAmber);
        lamp.position.set(cargoWx + 0.78, cargoY + 1.88, z - 0.04);
        this.externalHighwayGroup.add(mast, head, lamp);
        const groundH = sampleNaturalElevation(map, cargoWx, z);
        if (groundH < cargoY - 0.35) {
          const pier = new THREE.Mesh(pierGeo, pierMat);
          pier.position.set(cargoWx, cargoY - 2.3, z);
          this.externalHighwayGroup.add(pier);
        }
      }

      // Amber Cargo Rail connection ring at map entry stub
      const cargoRing = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.78, 24),
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
        })
      );
      cargoRing.rotation.x = -Math.PI / 2;
      cargoRing.position.set(cargoWx, cargoY + 0.14, cargoStartWz - CELL_WORLD_SIZE);
      cargoRing.userData.isCargoRailBeacon = true;
      this.externalHighwayGroup.add(cargoRing);
    }
  }

  public rebuildTrees(): void {
    if (this.treeTrunkInst) {
      this.scene.remove(this.treeTrunkInst);
      this.treeTrunkInst.geometry.dispose();
      (this.treeTrunkInst.material as THREE.Material).dispose();
      this.treeTrunkInst = null;
    }
    if (this.treeCrownInst) {
      this.scene.remove(this.treeCrownInst);
      this.treeCrownInst.geometry.dispose();
      (this.treeCrownInst.material as THREE.Material).dispose();
      this.treeCrownInst = null;
    }

    const map = this.sim.map;
    const spots: Array<{ x: number; y: number; z: number; scale: number; tint: number }> = [];

    // Inside playable grid
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const c = this.sim.grid[z][x];
        if (!c.hasTree || c.isWater || c.road || c.buildingId) continue;
        const wx = (x + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
        const wz = (z + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
        const jx = (((x * 73 + z * 19) % 10) / 10 - 0.5) * 0.7;
        const jz = (((x * 31 + z * 83) % 10) / 10 - 0.5) * 0.7;
        spots.push({
          x: wx + jx,
          y: c.elevation,
          z: wz + jz,
          scale: 0.82 + ((x * 13 + z * 29) % 10) * 0.045,
          tint: ((x * 17 + z * 41) % 10) / 10,
        });
      }
    }

    // Scenic outer forests around the playable perimeter so the landscape feels boundless
    for (let wz = -114; wz <= 114; wz += 4.5) {
      for (let wx = -114; wx <= 114; wx += 4.5) {
        if (Math.abs(wx) < HALF_WORLD + 2 && Math.abs(wz) < HALF_WORLD + 2) continue;
        if (Math.abs(wx) < 6 && wz > 20) continue; // keep highway corridor clear
        const h = sampleNaturalElevation(map, wx, wz);
        if (h < map.waterLevel + 0.5 || h > 7.5) continue;
        const hash = Math.abs(Math.sin(wx * 12.9898 + wz * 78.233 + map.seed) * 43758.5453) % 1;
        if (hash > 0.2 + map.resources.forest * 0.08) continue;
        spots.push({
          x: wx + (hash - 0.5) * 2.2,
          y: h,
          z: wz + (((hash * 7) % 1) - 0.5) * 2.2,
          scale: 0.9 + hash * 0.65,
          tint: hash,
        });
      }
    }

    if (spots.length === 0) return;

    const trunkGeo = new THREE.CylinderGeometry(0.08, 0.13, 0.65, 6);
    trunkGeo.translate(0, 0.32, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422f, roughness: 0.92 });

    const crownGeo =
      map.biome === 'desert'
        ? new THREE.DodecahedronGeometry(0.45, 0)
        : new THREE.ConeGeometry(0.62, 1.55, 7);
    crownGeo.translate(0, 1.25, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.02,
    });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, spots.length);
    crowns.castShadow = !this.isSoftwareGl;
    crowns.receiveShadow = true;

    const cPrimary = new THREE.Color(map.colors.treePrimary);
    const cSecondary = new THREE.Color(map.colors.treeSecondary);

    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      _dummy.position.set(s.x, s.y - 0.05, s.z);
      _dummy.rotation.set(0, s.tint * Math.PI * 2, 0);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      trunks.setMatrixAt(i, _dummy.matrix);
      crowns.setMatrixAt(i, _dummy.matrix);
      _color.copy(cPrimary).lerp(cSecondary, s.tint);
      crowns.setColorAt(i, _color);
    }

    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();

    this.treeTrunkInst = trunks;
    this.treeCrownInst = crowns;
    this.scene.add(trunks);
    this.scene.add(crowns);
  }

  public rebuildRoadsAndLamps(): void {
    this.clearGroup(this.roadsGroup);
    this.clearGroup(this.streetLampsGroup);

    const poleGeo = new THREE.CylinderGeometry(0.03, 0.04, 1.55, 6);
    const lampHeadGeo = new THREE.BoxGeometry(0.18, 0.07, 0.12);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x67727d, roughness: 0.42, metalness: 0.72 });
    const pierGeo = new THREE.BoxGeometry(0.36, 2.2, 0.36);
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x89939e, roughness: 0.88 });
    const treeTrunkGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.45, 6);
    const treeCrownGeo = new THREE.SphereGeometry(0.28, 8, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7a3e, roughness: 0.85 });
    const shelterGeo = new THREE.BoxGeometry(0.22, 0.44, 0.62);
    const shelterMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.3 });
    const tunnelArchGeo = new THREE.BoxGeometry(1.98, 1.05, 0.42);
    const tunnelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const coneGeo = new THREE.ConeGeometry(0.12, 0.28, 6);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
    const tileGeo = new THREE.BoxGeometry(CELL_WORLD_SIZE, 0.16, CELL_WORLD_SIZE);

    const matCache = new Map<string, THREE.MeshStandardMaterial>();
    const getRoadMat = (tex: THREE.CanvasTexture, key: string) => {
      let m = matCache.get(key);
      if (!m) {
        m = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.82,
          metalness: 0.06,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        matCache.set(key, m);
      }
      return m;
    };

    // Hide external stub beacons once player connects Highway, Passenger Rail Line 1, or Cargo Rail Line 2!
    this.externalHighwayGroup.traverse((obj) => {
      if (obj.userData.isStubBeacon) {
        obj.visible = !this.sim.highwayConnected;
      } else if (obj.userData.isPassRailBeacon) {
        obj.visible = !this.sim.railCargoStats.passengerConnected;
      } else if (obj.userData.isCargoRailBeacon) {
        obj.visible = !this.sim.railCargoStats.cargoConnected;
      }
    });

    // City Entrance Arch at highway entry if customized!
    const custom = this.sim.state.customization;
    if (custom && custom.entranceStyle !== 'standard') {
      const hwyCells = getExternalHighwayCells(this.sim.map);
      if (hwyCells.length > 0) {
        const entry = hwyCells[hwyCells.length - 1];
        const { wx, wz, wy } = this.cellToWorld(entry.x, entry.z);
        const arch = this.assets.createCityEntranceArch(custom.entranceStyle, custom.accentColor);
        arch.position.set(wx, Math.max(wy, this.sim.map.waterLevel + 0.65) + 0.08, wz + 0.5);
        this.roadsGroup.add(arch);
      }
    }

    const surfaceStyle = custom?.roadSurface ?? 'asphalt';
    const trafficLightsOn = this.sim.state.trafficSettings?.trafficLights ?? true;
    const closures = this.sim.state.trafficSettings?.roadClosures ?? {};

    const entries = Object.entries(this.sim.state.roads);
    for (const [key, rType] of entries) {
      const [x, z] = key.split(',').map(Number);
      const cell = this.sim.getCell(x, z);
      if (!cell) continue;
      const rDef = ROAD_CATALOG.find((r) => r.type === rType);

      const hasN = !!this.sim.getCell(x, z - 1)?.road;
      const hasS = !!this.sim.getCell(x, z + 1)?.road;
      const hasE = !!this.sim.getCell(x + 1, z)?.road;
      const hasW = !!this.sim.getCell(x - 1, z)?.road;
      const horiz = hasE || hasW;
      const vert = hasN || hasS;
      const deg = (hasN ? 1 : 0) + (hasS ? 1 : 0) + (hasE ? 1 : 0) + (hasW ? 1 : 0);
      const isIntersection = horiz && vert && rType !== 'rail' && rType !== 'rail_cargo' && rType !== 'road_roundabout';

      const tex = this.assets.getRoadTexture(rType, surfaceStyle, isIntersection);
      const { wx, wz, wy } = this.cellToWorld(x, z);
      const isBridge = !!(cell.bridgeStyle || cell.isWater);
      const isElevated = !!rDef?.isElevated;
      const yPos = isElevated
        ? Math.max(wy, this.sim.map.waterLevel) + 1.45
        : cell.isWater
        ? this.sim.map.waterLevel + 0.68
        : cell.bridgeStyle
        ? wy + 0.72
        : wy + 0.06;

      const mesh = new THREE.Mesh(tileGeo, getRoadMat(tex, `${rType}_${surfaceStyle}_${isIntersection ? 1 : 0}`));
      mesh.position.set(wx, yPos, wz);
      if (horiz && !vert) {
        mesh.rotation.y = Math.PI / 2;
      }
      mesh.receiveShadow = true;
      this.roadsGroup.add(mesh);

      // 8 Realistic Bridge Superstructures over rivers, lakes & valleys
      if (isBridge && !rDef?.isUnderground) {
        const bStyle = cell.bridgeStyle ?? (rType === 'rail' || rType === 'rail_cargo' ? 'railway_bridge' : 'beam');
        const bridge = this.assets.createBridgeMesh(
          bStyle,
          horiz && !vert,
          yPos + 0.06,
          this.sim.map.waterLevel
        );
        bridge.position.set(wx, 0, wz);
        this.roadsGroup.add(bridge);
      } else if (isElevated) {
        // Elevated viaduct concrete piers
        const pier = new THREE.Mesh(pierGeo, pierMat);
        pier.position.set(wx, yPos - 1.15, wz);
        this.roadsGroup.add(pier);
      }

      // Underground / Tunnel portal arches on tunnel segments
      if (rDef?.isUnderground && (x + z) % 2 === 0) {
        const portal = new THREE.Mesh(tunnelArchGeo, tunnelMat);
        portal.position.set(wx, yPos + 0.56, wz);
        if (horiz && !vert) portal.rotation.y = Math.PI / 2;
        this.roadsGroup.add(portal);
      }

      // Roundabout landscaped central tree
      if (rType === 'road_roundabout') {
        const tr = new THREE.Mesh(treeTrunkGeo, trunkMat);
        tr.position.set(wx, yPos + 0.28, wz);
        const cr = new THREE.Mesh(treeCrownGeo, leafMat);
        cr.position.set(wx, yPos + 0.65, wz);
        this.roadsGroup.add(tr, cr);
      }

      // Roadside ornamental trees on boulevards & decorative roads
      if (rDef?.hasTrees && !isIntersection && !isBridge && (x + z) % 2 === 1) {
        const ox = horiz && !vert ? 0 : -0.84;
        const oz = horiz && !vert ? -0.84 : 0;
        const tr = new THREE.Mesh(treeTrunkGeo, trunkMat);
        tr.position.set(wx + ox, yPos + 0.28, wz + oz);
        const cr = new THREE.Mesh(treeCrownGeo, leafMat);
        cr.position.set(wx + ox, yPos + 0.65, wz + oz);
        this.roadsGroup.add(tr, cr);
      }

      // Bus stop glass shelters along bus lanes & 4-lane avenues
      if ((rType === 'road_bus' || rType === 'road_4lane') && !isIntersection && !isBridge && (x + z) % 5 === 0) {
        const ox = horiz && !vert ? 0 : 0.85;
        const oz = horiz && !vert ? 0.85 : 0;
        const shelter = new THREE.Mesh(shelterGeo, shelterMat);
        shelter.position.set(wx + ox, yPos + 0.28, wz + oz);
        if (horiz && !vert) shelter.rotation.y = Math.PI / 2;
        this.roadsGroup.add(shelter);
      }

      // Traffic lights at 3- or 4-way intersections
      if (
        trafficLightsOn &&
        deg >= 3 &&
        rType !== 'rail' &&
        rType !== 'rail_cargo' &&
        rType !== 'road_roundabout' &&
        rType !== 'road_pedestrian'
      ) {
        const tl = this.assets.createTrafficLightMesh();
        tl.position.set(wx + 0.82, yPos + 0.08, wz + 0.82);
        this.streetLampsGroup.add(tl);
      }

      // Road closure orange safety cones
      if (closures[key]) {
        for (const ox of [-0.4, 0, 0.4]) {
          const cone = new THREE.Mesh(coneGeo, coneMat);
          cone.position.set(wx + ox, yPos + 0.2, wz);
          this.roadsGroup.add(cone);
        }
      }

      // Automatic streetlighting every 2nd road tile (not on rail tracks)
      if (rType !== 'rail' && rType !== 'rail_cargo' && (x + z) % 2 === 0 && !isIntersection) {
        const offsetX = horiz && !vert ? 0 : 0.86;
        const offsetZ = horiz && !vert ? 0.86 : 0;
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(wx + offsetX, yPos + 0.78, wz + offsetZ);
        const head = new THREE.Mesh(lampHeadGeo, this.assets.streetLampGlowMat);
        head.position.set(wx + offsetX * 0.82, yPos + 1.54, wz + offsetZ * 0.82);
        this.streetLampsGroup.add(pole, head);
      }
    }
  }

  public rebuildPowerLines(): void {
    this.clearGroup(this.powerLinesGroup);
    const lines = this.sim.state.powerLines;
    if (!lines) return;

    const entries = Object.keys(lines);
    if (entries.length === 0) return;

    const addSaggingCable = (pA: THREE.Vector3, pB: THREE.Vector3, sag = 0.24) => {
      const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      mid.y -= sag;
      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      const tubeGeo = new THREE.TubeGeometry(curve, 6, 0.022, 4, false);
      const wire = new THREE.Mesh(tubeGeo, this.assets.powerCableMat);
      this.powerLinesGroup.add(wire);
    };

    for (const key of entries) {
      const [x, z] = key.split(',').map(Number);
      const cell = this.sim.getCell(x, z);
      if (!cell || !cell.hasPowerLine) continue;

      const { wx, wz, wy } = this.cellToWorld(x, z);
      const baseY = cell.isWater ? this.sim.map.waterLevel + 0.55 : wy + 0.04;

      const hasN = !!this.sim.getCell(x, z - 1)?.hasPowerLine;
      const hasS = !!this.sim.getCell(x, z + 1)?.hasPowerLine;
      const hasE = !!this.sim.getCell(x + 1, z)?.hasPowerLine;
      const hasW = !!this.sim.getCell(x - 1, z)?.hasPowerLine;
      const runEW = (hasE || hasW) && !(hasN || hasS);

      const pylon = this.assets.createPowerPylonMesh(cell.hasPower, cell.isWater);
      pylon.position.set(wx, baseY, wz);
      pylon.rotation.y = runEW ? Math.PI / 2 : 0;
      this.powerLinesGroup.add(pylon);

      // Connect sagging high-voltage cables to East and South neighbors to avoid duplicate spans
      const connectTo = (nx: number, nz: number, isEast: boolean) => {
        const nb = this.sim.getCell(nx, nz);
        if (!nb || !nb.hasPowerLine) return;
        const np = this.cellToWorld(nx, nz);
        const nbBaseY = nb.isWater ? this.sim.map.waterLevel + 0.55 : np.wy + 0.04;

        // Twin side conductors + top ground wire
        const offsets = isEast
          ? [
              [0, 2.15, -0.58],
              [0, 2.15, 0.58],
              [0, 2.7, -0.42],
              [0, 2.7, 0.42],
            ]
          : [
              [-0.58, 2.15, 0],
              [0.58, 2.15, 0],
              [-0.42, 2.7, 0],
              [0.42, 2.7, 0],
            ];
        for (const [ox, oy, oz] of offsets) {
          addSaggingCable(
            new THREE.Vector3(wx + ox, baseY + oy, wz + oz),
            new THREE.Vector3(np.wx + ox, nbBaseY + oy, np.wz + oz)
          );
        }
      };

      connectTo(x + 1, z, true);
      connectTo(x, z + 1, false);
    }
  }

  public rebuildZonesOverlay(): void {
    if (this.zonesOverlayMesh) {
      this.scene.remove(this.zonesOverlayMesh);
      this.zonesOverlayMesh.geometry.dispose();
      (this.zonesOverlayMesh.material as THREE.Material).dispose();
      this.zonesOverlayMesh = null;
    }

    const entries = Object.entries(this.sim.state.zones).filter(([k]) => {
      const [x, z] = k.split(',').map(Number);
      const c = this.sim.getCell(x, z);
      return c && !c.buildingId;
    });
    if (entries.length === 0) return;

    const geo = new THREE.PlaneGeometry(CELL_WORLD_SIZE * 0.9, CELL_WORLD_SIZE * 0.9);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    const inst = new THREE.InstancedMesh(geo, mat, entries.length);
    for (let i = 0; i < entries.length; i++) {
      const [key, zType] = entries[i];
      const [x, z] = key.split(',').map(Number);
      const { wx, wz, wy } = this.cellToWorld(x, z);
      _dummy.position.set(wx, wy + 0.08, wz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
      const zDef = ZONE_CATALOG.find((item) => item.type === zType);
      _color.set(zDef?.color ?? '#22c55e');
      inst.setColorAt(i, _color);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();

    this.zonesOverlayMesh = inst;
    this.scene.add(inst);
  }

  public rebuildBuildings(): void {
    const aliveIds = new Set(this.sim.state.buildings.map((b) => b.id));

    // Remove demolished buildings
    for (const [id, entry] of this.buildingMeshes.entries()) {
      if (!aliveIds.has(id)) {
        this.buildingsGroup.remove(entry.group);
        this.buildingMeshes.delete(id);
      }
    }

    // Add or update buildings (recreate if level, fire state, or park props changed)
    for (const b of this.sim.state.buildings) {
      const existing = this.buildingMeshes.get(b.id);
      const propsSig = b.parkProps ? b.parkProps.join(',') : '';
      const sig = `${b.type}_${b.level}_${b.onFire ? 1 : 0}_${b.damaged ? 1 : 0}_${propsSig}`;
      if (existing && existing.group.userData.sig === sig) {
        continue;
      }
      if (existing) {
        this.buildingsGroup.remove(existing.group);
      }
      const meshGroup = this.assets.createBuildingMesh(b);
      meshGroup.userData.buildingId = b.id;
      meshGroup.userData.sig = sig;

      const centerX = (b.x + b.sizeX * 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
      const centerZ = (b.z + b.sizeZ * 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
      const cell = this.sim.getCell(b.x, b.z);
      const y = cell ? Math.max(cell.elevation, this.sim.map.waterLevel) : 2.5;
      meshGroup.position.set(centerX, y, centerZ);
      meshGroup.scale.set(1, 0.05, 1);

      this.buildingsGroup.add(meshGroup);
      this.buildingMeshes.set(b.id, { group: meshGroup, scaleProgress: existing ? 0.5 : 0 });
    }
  }

  public rebuildProps(): void {
    this.clearGroup(this.propsGroup);
    const placed = this.sim.state.props ?? [];
    for (const p of placed) {
      const mesh = this.assets.createPropMesh(p.propId);
      const { wx, wz, wy } = this.cellToWorld(p.x, p.z);
      const cell = this.sim.getCell(p.x, p.z);
      const baseY = cell?.road ? wy + 0.16 : wy + 0.02;
      mesh.position.set(wx + (p.offsetX ?? 0), baseY, wz + (p.offsetZ ?? 0));
      mesh.rotation.y = p.rotation * (Math.PI / 4);
      mesh.userData.propInstanceId = p.id;
      this.propsGroup.add(mesh);
    }
  }

  public rebuildLandBorders(): void {
    this.clearGroup(this.landGridGroup);
    const showAllTiles = this.activeTool.kind === 'land';

    for (let tz = 0; tz < TILES_PER_SIDE; tz++) {
      for (let tx = 0; tx < TILES_PER_SIDE; tx++) {
        const owned = this.sim.isTileOwned(tx, tz);
        const avail = this.sim.canPurchaseTile(tx, tz);
        if (!showAllTiles && !owned) continue;

        const minX = tx * TILE_CELLS * CELL_WORLD_SIZE - HALF_WORLD;
        const maxX = (tx + 1) * TILE_CELLS * CELL_WORLD_SIZE - HALF_WORLD;
        const minZ = tz * TILE_CELLS * CELL_WORLD_SIZE - HALF_WORLD;
        const maxZ = (tz + 1) * TILE_CELLS * CELL_WORLD_SIZE - HALF_WORLD;

        const pts: THREE.Vector3[] = [];
        const sampleEdge = (x1: number, z1: number, x2: number, z2: number) => {
          const steps = 6;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const wx = x1 + (x2 - x1) * t;
            const wz = z1 + (z2 - z1) * t;
            const wy = Math.max(this.getWorldHeight(wx, wz), this.sim.map.waterLevel) + 0.18;
            pts.push(new THREE.Vector3(wx, wy, wz));
          }
        };
        sampleEdge(minX, minZ, maxX, minZ);
        sampleEdge(maxX, minZ, maxX, maxZ);
        sampleEdge(maxX, maxZ, minX, maxZ);
        sampleEdge(minX, maxZ, minX, minZ);

        const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const lineColor = owned ? 0x34d399 : avail ? 0xf59e0b : 0x64748b;
        const lineMat = new THREE.LineBasicMaterial({
          color: lineColor,
          transparent: true,
          opacity: showAllTiles ? (owned ? 0.85 : avail ? 0.9 : 0.35) : 0.36,
        });
        this.landGridGroup.add(new THREE.Line(lineGeo, lineMat));

        // Translucent selectable sector fill when in Land Purchase mode
        if (showAllTiles && (avail || owned)) {
          const cx = (minX + maxX) * 0.5;
          const cz = (minZ + maxZ) * 0.5;
          const cy = Math.max(this.getWorldHeight(cx, cz), this.sim.map.waterLevel) + 0.14;
          const pad = new THREE.Mesh(
            new THREE.PlaneGeometry(TILE_CELLS * CELL_WORLD_SIZE - 0.6, TILE_CELLS * CELL_WORLD_SIZE - 0.6),
            new THREE.MeshBasicMaterial({
              color: owned ? 0x10b981 : 0xf59e0b,
              transparent: true,
              opacity: owned ? 0.08 : 0.16,
              depthWrite: false,
            })
          );
          pad.rotation.x = -Math.PI / 2;
          pad.position.set(cx, cy, cz);
          this.landGridGroup.add(pad);
        }
      }
    }
  }

  public rebuildDataOverlay(): void {
    if (this.dataOverlayMesh) {
      this.scene.remove(this.dataOverlayMesh);
      this.dataOverlayMesh.geometry.dispose();
      (this.dataOverlayMesh.material as THREE.Material).dispose();
      this.dataOverlayMesh = null;
    }
    if (this.activeOverlay === 'none') return;

    const cells: Array<{ x: number; z: number; color: number }> = [];
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (!this.sim.isCellOwned(x, z)) continue;
        const c = this.sim.grid[z][x];
        if (c.isWater && !(this.activeOverlay === 'power' && c.hasPowerLine)) continue;

        if (this.activeOverlay === 'power') {
          const hex = c.hasPowerLine
            ? c.hasPower
              ? 0x38bdf8
              : 0xf97316
            : c.hasPower
            ? 0xfacc15
            : 0x334155;
          cells.push({ x, z, color: hex });
        } else if (this.activeOverlay === 'water') {
          cells.push({ x, z, color: c.hasWater ? 0x38bdf8 : 0x334155 });
        } else if (this.activeOverlay === 'landValue') {
          const hex = c.landValue > 75 ? 0x10b981 : c.landValue > 55 ? 0x84cc16 : 0xf59e0b;
          cells.push({ x, z, color: hex });
        } else if (this.activeOverlay === 'pollution') {
          if (c.pollution > 4) {
            const hex = c.pollution > 40 ? 0xef4444 : c.pollution > 18 ? 0xf97316 : 0xa16207;
            cells.push({ x, z, color: hex });
          }
        } else if (this.activeOverlay === 'traffic') {
          if (c.road) {
            const hex = c.traffic > 65 ? 0xef4444 : c.traffic > 35 ? 0xf59e0b : 0x22c55e;
            cells.push({ x, z, color: hex });
          }
        } else if (this.activeOverlay === 'services') {
          if (c.serviceScore > 5) {
            const hex = c.serviceScore > 65 ? 0x38bdf8 : c.serviceScore > 30 ? 0x22c55e : 0x64748b;
            cells.push({ x, z, color: hex });
          }
        } else if (this.activeOverlay === 'zoning') {
          if (c.zone) {
            const zDef = ZONE_CATALOG.find((item) => item.type === c.zone);
            cells.push({ x, z, color: new THREE.Color(zDef?.color ?? '#22c55e').getHex() });
          }
        }
      }
    }

    if (cells.length === 0) return;

    const geo = new THREE.PlaneGeometry(CELL_WORLD_SIZE * 0.92, CELL_WORLD_SIZE * 0.92);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const inst = new THREE.InstancedMesh(geo, mat, cells.length);
    for (let i = 0; i < cells.length; i++) {
      const { wx, wz, wy } = this.cellToWorld(cells[i].x, cells[i].z);
      _dummy.position.set(wx, wy + 0.16, wz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
      _color.setHex(cells[i].color);
      inst.setColorAt(i, _color);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    this.dataOverlayMesh = inst;
    this.scene.add(inst);
  }

  public syncTransitActors(): void {
    const qualityActorMult =
      this.graphicsQuality === 'low' ? 0.55 : this.graphicsQuality === 'medium' ? 0.8 : this.graphicsQuality === 'ultra' ? 1.35 : 1.0;

    // 1. Always maintain 6 external highway vehicles passing along the outside highway corridor
    const externalCount = this.vehicles.filter((v) => v.kind === 'external').length;
    const hwyCells = getExternalHighwayCells(this.sim.map);
    const hwyX = hwyCells[0]?.x ?? 30;
    const carPalette = [0xd9e2ec, 0xc83e3b, 0x2a69b5, 0xe8a838, 0x3b4856, 0x2d8a68, 0x6366f1];

    if (externalCount < 6) {
      for (let i = externalCount; i < 6; i++) {
        const cat: VehicleCategory = i % 3 === 0 ? 'truck' : i % 4 === 0 ? 'van' : 'car';
        const mesh = this.assets.createExpandedVehicleMesh(cat, carPalette[i % carPalette.length]);
        this.vehiclesGroup.add(mesh);
        const spd = cat === 'truck' ? 7.5 : 10.5;
        this.vehicles.push({
          mesh,
          kind: 'external',
          category: cat,
          cx: hwyX,
          cz: 48 + i * 2,
          nextCx: hwyX,
          nextCz: 48 + i * 2,
          prevCx: hwyX,
          prevCz: 48 + i * 2,
          t: Math.random(),
          speed: spd,
          currentSpeed: spd,
          laneSign: i % 2 === 0 ? 1 : -1,
        });
      }
    }

    // 2. City road vehicles across all 11 realistic vehicle categories!
    const playerRoads = Object.entries(this.sim.state.roads)
      .filter(([, type]) => type !== 'rail' && type !== 'rail_cargo' && type !== 'road_pedestrian' && type !== 'road_bicycle')
      .map(([k]) => {
        const [x, z] = k.split(',').map(Number);
        return { x, z };
      });
    const hasPolice = this.sim.state.buildings.some((b) => b.type === 'police_station');
    const hasFire = this.sim.state.buildings.some((b) => b.type === 'fire_station');
    const hasHospital = this.sim.state.buildings.some((b) => b.type === 'clinic' || b.type === 'hospital');
    const hasGarbage = this.sim.state.buildings.some((b) => b.type === 'recycling_center');
    const hasBus = this.sim.state.buildings.some((b) => b.type === 'bus_depot') || Object.values(this.sim.state.roads).includes('road_bus');

    const desiredCityVehicles = Math.min(Math.round(36 * qualityActorMult), Math.floor(playerRoads.length * 0.52));
    const currentCityVehicles = this.vehicles.filter((v) => v.kind === 'city_car' || v.kind === 'bus').length;
    if (playerRoads.length >= 2 && currentCityVehicles < desiredCityVehicles) {
      const categoryPool: VehicleCategory[] = ['car', 'car', 'car', 'motorcycle', 'taxi', 'van', 'truck', 'construction'];
      if (hasPolice) categoryPool.push('police');
      if (hasFire) categoryPool.push('fire');
      if (hasHospital) categoryPool.push('ambulance');
      if (hasGarbage) categoryPool.push('garbage');
      if (hasBus) categoryPool.push('bus', 'bus');

      for (let i = currentCityVehicles; i < desiredCityVehicles; i++) {
        const pick = playerRoads[Math.floor(Math.random() * playerRoads.length)];
        const cat = categoryPool[i % categoryPool.length];
        const isEmergency = cat === 'police' || cat === 'ambulance' || cat === 'fire';
        const mesh = this.assets.createExpandedVehicleMesh(cat, carPalette[Math.floor(Math.random() * carPalette.length)]);
        this.vehiclesGroup.add(mesh);
        const baseSpd =
          cat === 'motorcycle'
            ? 3.8
            : isEmergency
            ? 3.7
            : cat === 'truck' || cat === 'garbage' || cat === 'construction'
            ? 2.2
            : cat === 'bus'
            ? 2.5
            : 3.1;
        this.vehicles.push({
          mesh,
          kind: cat === 'bus' ? 'bus' : 'city_car',
          category: cat,
          cx: pick.x,
          cz: pick.z,
          nextCx: pick.x,
          nextCz: pick.z,
          prevCx: pick.x,
          prevCz: pick.z,
          t: 1,
          speed: baseSpd,
          currentSpeed: baseSpd * 0.5,
          laneSign: 1,
          isEmergency,
        });
      }
    }

    // 3a. External Line 1 Passenger Express Trains (always running beside the highway from Day 1!)
    const passCells = getExternalPassengerRailCells(this.sim.map);
    const passX = passCells[0]?.x ?? hwyX - 2;
    const extPassCount = this.vehicles.filter((v) => v.kind === 'external_pass_train').length;
    if (extPassCount < 2) {
      for (let i = extPassCount; i < 2; i++) {
        const mesh = this.assets.createPassengerTrainMesh();
        this.vehiclesGroup.add(mesh);
        this.vehicles.push({
          mesh,
          kind: 'external_pass_train',
          cx: passX,
          cz: 48,
          nextCx: passX,
          nextCz: 48,
          prevCx: passX,
          prevCz: 48,
          t: i * 0.48,
          speed: 12.5,
          currentSpeed: 12.5,
          laneSign: i % 2 === 0 ? 1 : -1,
        });
      }
    }

    // 3b. External Line 2 Cargo Freight Trains (always running beside the highway from Day 1 across all 9 cargo types!)
    const ALL_CARGO_TYPES: CargoTrainCategory[] = [
      'container',
      'oil_tanker',
      'coal',
      'industrial',
      'construction',
      'agricultural',
      'long_freight',
      'short_freight',
      'mixed_freight',
    ];
    const cargoExtCells = getExternalCargoRailCells(this.sim.map);
    const cargoX = cargoExtCells[0]?.x ?? hwyX + 2;
    const extCargoCount = this.vehicles.filter((v) => v.kind === 'external_cargo_train').length;
    if (extCargoCount < 3) {
      for (let i = extCargoCount; i < 3; i++) {
        const cType = ALL_CARGO_TYPES[i % ALL_CARGO_TYPES.length];
        const mesh = this.assets.createCargoTrainMesh(cType);
        this.vehiclesGroup.add(mesh);
        this.vehicles.push({
          mesh,
          kind: 'external_cargo_train',
          cargoType: cType,
          cx: cargoX,
          cz: 48,
          nextCx: cargoX,
          nextCz: 48,
          prevCx: cargoX,
          prevCz: 48,
          t: i * 0.33,
          speed: 7.4 + (i % 2) * 1.1,
          currentSpeed: 7.4,
          laneSign: i % 2 === 0 ? 1 : -1,
        });
      }
    }

    // 3c. Internal Passenger Trains & Trams on player 'rail' / 'road_tram'
    const railCells = Object.entries(this.sim.state.roads)
      .filter(([, type]) => type === 'rail' || type === 'road_tram')
      .map(([k]) => {
        const [x, z] = k.split(',').map(Number);
        return { x, z };
      });
    const currentTrains = this.vehicles.filter((v) => v.kind === 'train').length;
    const desiredPassTrains = Math.min(4, Math.floor(railCells.length / 4));
    if (railCells.length >= 4 && currentTrains < desiredPassTrains) {
      for (let i = currentTrains; i < desiredPassTrains; i++) {
        const pick = railCells[(i * 3) % railCells.length];
        const mesh = this.assets.createPassengerTrainMesh();
        this.vehiclesGroup.add(mesh);
        this.vehicles.push({
          mesh,
          kind: 'train',
          cx: pick.x,
          cz: pick.z,
          nextCx: pick.x,
          nextCz: pick.z,
          prevCx: pick.x,
          prevCz: pick.z,
          t: 1,
          speed: 4.4,
          currentSpeed: 4.4,
          laneSign: 1,
        });
      }
    }

    // 3d. Internal Cargo Freight Trains strictly on player 'rail_cargo' tracks across all 9 distinct cargo train types!
    const cargoRailCells = Object.entries(this.sim.state.roads)
      .filter(([, type]) => type === 'rail_cargo')
      .map(([k]) => {
        const [x, z] = k.split(',').map(Number);
        return { x, z };
      });
    const currentCargoTrains = this.vehicles.filter((v) => v.kind === 'cargo_train').length;
    const desiredCargoTrains = Math.min(9, Math.max(cargoRailCells.length >= 4 ? 2 : 0, Math.floor(cargoRailCells.length / 4)));
    if (cargoRailCells.length >= 4 && currentCargoTrains < desiredCargoTrains) {
      for (let i = currentCargoTrains; i < desiredCargoTrains; i++) {
        const pick = cargoRailCells[(i * 3) % cargoRailCells.length];
        const cType = ALL_CARGO_TYPES[i % ALL_CARGO_TYPES.length];
        const mesh = this.assets.createCargoTrainMesh(cType);
        this.vehiclesGroup.add(mesh);
        this.vehicles.push({
          mesh,
          kind: 'cargo_train',
          cargoType: cType,
          cx: pick.x,
          cz: pick.z,
          nextCx: pick.x,
          nextCz: pick.z,
          prevCx: pick.x,
          prevCz: pick.z,
          t: 1,
          speed: cType === 'long_freight' || cType === 'coal' ? 2.5 : 3.1,
          currentSpeed: 2.8,
          laneSign: 1,
        });
      }
    }

    // 4. Strolling 3D Citizens in parks, pedestrian streets, waterfronts & landmark plazas
    const citizenSpots: Array<{ x: number; z: number }> = [];
    for (const b of this.sim.state.buildings) {
      const def = BUILDING_CATALOG[b.type];
      if (def && (def.category === 'parks' || def.category === 'landmarks' || def.category === 'waterfront')) {
        citizenSpots.push({ x: b.x + Math.floor(b.sizeX / 2), z: b.z + Math.floor(b.sizeZ / 2) });
      }
    }
    for (const [k, rt] of Object.entries(this.sim.state.roads)) {
      if (rt === 'road_pedestrian' || rt === 'road_decorative') {
        const [x, z] = k.split(',').map(Number);
        citizenSpots.push({ x, z });
      }
    }
    const desiredCitizens = Math.min(Math.round(28 * qualityActorMult), citizenSpots.length * 3);
    const shirtPalette = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xec4899, 0x8b5cf6, 0xf8fafc];
    while (this.citizens.length < desiredCitizens && citizenSpots.length > 0) {
      const spot = citizenSpots[this.citizens.length % citizenSpots.length];
      const mesh = this.assets.createCitizenMesh(shirtPalette[this.citizens.length % shirtPalette.length]);
      this.vehiclesGroup.add(mesh);
      this.citizens.push({
        mesh,
        cx: spot.x,
        cz: spot.z,
        angle: Math.random() * Math.PI * 2,
        radius: 0.45 + Math.random() * 0.75,
        speed: 0.55 + Math.random() * 0.55,
        bobPhase: Math.random() * Math.PI * 2,
      });
    }

    // 5. Maritime ships navigating connected water channels (boosted by waterfront buildings!)
    const cardinals: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const navigableWater: Array<{ x: number; z: number; degree: number }> = [];
    for (let z = 1; z < GRID_SIZE - 1; z++) {
      for (let x = 1; x < GRID_SIZE - 1; x++) {
        const cell = this.sim.grid[z][x];
        if (!cell.isWater || cell.buildingId) continue;
        let deg = 0;
        for (const [dx, dz] of cardinals) {
          const nb = this.sim.getCell(x + dx, z + dz);
          if (nb && nb.isWater && !nb.buildingId) deg++;
        }
        if (deg >= 1) {
          navigableWater.push({ x, z, degree: deg });
        }
      }
    }

    if (navigableWater.length >= 6) {
      const wideWater = navigableWater.filter((w) => w.degree >= 3);
      const hasFerryPier = this.sim.state.buildings.some((b) => b.type === 'ferry_terminal');
      const hasCargoPort = this.sim.state.buildings.some((b) => b.type === 'cargo_port');
      const hasSeaport = this.sim.state.buildings.some((b) => b.type === 'seaport');
      const hasCruiseTerm = this.sim.state.buildings.some((b) => b.type === 'cruise_terminal');
      const hasFishingHarbor = this.sim.state.buildings.some((b) => b.type === 'fishing_harbor');
      const hasMarina = this.sim.state.buildings.some((b) => b.type === 'marina' || b.type === 'yacht_club');

      const targets: Array<{ kind: 'cargo' | 'cruise' | 'ferry' | 'fishing'; desired: number; speed: number; preferWide: boolean }> = [
        { kind: 'fishing', desired: hasFishingHarbor || hasMarina ? 4 : navigableWater.length >= 16 ? 2 : 1, speed: 0.72, preferWide: false },
        { kind: 'ferry', desired: hasFerryPier || hasMarina ? 3 : 1, speed: 0.95, preferWide: false },
        {
          kind: 'cargo',
          desired: hasSeaport || hasCargoPort ? 2 : wideWater.length >= 45 ? 1 : 0,
          speed: 0.56,
          preferWide: true,
        },
        { kind: 'cruise', desired: hasCruiseTerm ? 2 : hasSeaport ? 1 : 0, speed: 0.62, preferWide: true },
      ];

      for (const spec of targets) {
        let count = this.ships.filter((s) => s.kind === spec.kind).length;
        const pool = spec.preferWide && wideWater.length >= 6 ? wideWater : navigableWater;
        while (count < spec.desired && pool.length > 0) {
          const pick = pool[Math.floor(Math.random() * pool.length)];
          const nbs: Array<[number, number]> = [];
          for (const [dx, dz] of cardinals) {
            const nb = this.sim.getCell(pick.x + dx, pick.z + dz);
            if (nb && nb.isWater && !nb.buildingId) nbs.push([pick.x + dx, pick.z + dz]);
          }
          if (nbs.length === 0) break;
          const [nx, nz] = nbs[Math.floor(Math.random() * nbs.length)];
          const mesh = this.assets.createShipMesh(spec.kind);
          const initYaw = Math.atan2(nx - pick.x, nz - pick.z);
          const wp = this.cellToWorld(pick.x, pick.z);
          mesh.position.set(wp.wx, this.sim.map.waterLevel + 0.03, wp.wz);
          mesh.rotation.y = initYaw;
          this.vehiclesGroup.add(mesh);
          this.ships.push({
            mesh,
            kind: spec.kind,
            cx: pick.x,
            cz: pick.z,
            nextCx: nx,
            nextCz: nz,
            prevCx: pick.x,
            prevCz: pick.z,
            t: Math.random() * 0.5,
            speed: spec.speed + Math.random() * 0.14,
            phase: Math.random() * Math.PI * 2,
            currentYaw: initYaw,
          });
          count++;
        }
      }
    }

    // 6. Realistic Runway-Aligned Aircraft Operations across all 7 Aircraft Categories!
    const runways = this.sim.state.buildings.filter(
      (b) => b.type === 'runway_short' || b.type === 'runway_medium' || b.type === 'runway_long' || b.type === 'airport'
    );
    const terminalsAndStands = this.sim.state.buildings.filter(
      (b) =>
        b.type === 'intl_airport_hub' ||
        b.type === 'domestic_terminal' ||
        b.type === 'airport_taxiway' ||
        b.type === 'aircraft_hangar' ||
        b.type === 'airport_cargo_terminal' ||
        b.type === 'airport'
    );

    // Prune flights whose runway was demolished
    const runwayIds = new Set(runways.map((r) => r.id));
    for (let i = this.flights.length - 1; i >= 0; i--) {
      if (!runwayIds.has(this.flights[i].runwayId)) {
        if (this.flights[i].holdingRunway) this.occupiedRunways.delete(this.flights[i].runwayId);
        this.vehiclesGroup.remove(this.flights[i].mesh);
        this.flights.splice(i, 1);
      }
    }

    const hasCargoTerm = this.sim.state.buildings.some((b) => b.type === 'airport_cargo_terminal');
    const hasFirePolice = this.sim.state.buildings.some((b) => b.type === 'airport_fire_police');
    const desiredFlights = Math.min(10, runways.length * 2);

    if (runways.length > 0 && this.flights.length < desiredFlights) {
      for (let i = this.flights.length; i < desiredFlights; i++) {
        const rw = runways[i % runways.length];
        const rwCx = (rw.x + rw.sizeX * 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
        const rwCz = (rw.z + rw.sizeZ * 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
        const rwCell = this.sim.getCell(rw.x, rw.z);
        const rwY = (rwCell ? Math.max(rwCell.elevation, this.sim.map.waterLevel) : 2.6) + 0.24;
        // Runways are long along X when rotation is even, Z when rotation is odd
        const heading = rw.rotation * (Math.PI / 2);
        const rwHalfLen = Math.max(rw.sizeX, rw.sizeZ) * CELL_WORLD_SIZE * 0.44;

        // Find nearest terminal/apron gate for taxiing & parking
        let gateX = rwCx + Math.sin(heading + Math.PI / 2) * 4.5;
        let gateZ = rwCz + Math.cos(heading + Math.PI / 2) * 4.5;
        let bestDist = Infinity;
        for (const t of terminalsAndStands) {
          if (t.id === rw.id) continue;
          const tx = (t.x + t.sizeX * 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
          const tz = (t.z + t.sizeZ * 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
          const d = Math.hypot(tx - rwCx, tz - rwCz);
          if (d < bestDist && d < 32) {
            bestDist = d;
            gateX = tx + ((i % 3) - 1) * 1.4;
            gateZ = tz + (((i + 1) % 3) - 1) * 1.2;
          }
        }

        // Choose realistic aircraft category matching runway length
        let pool: AircraftCategory[];
        if (rw.type === 'runway_short') {
          pool = hasFirePolice ? ['private', 'regional', 'emergency'] : ['private', 'regional'];
        } else if (rw.type === 'runway_medium' || rw.type === 'airport') {
          pool = hasCargoTerm ? ['regional', 'medium', 'cargo', 'private'] : ['regional', 'medium', 'private'];
          if (hasFirePolice) pool.push('emergency');
        } else {
          pool = ['international', 'long_haul', 'medium', 'cargo'];
          if (hasFirePolice) pool.push('emergency');
        }
        const cat = pool[i % pool.length];
        const mesh = this.assets.createAircraftMesh(cat);
        this.vehiclesGroup.add(mesh);

        const initialPhases: FlightPhase[] = ['approach', 'parked', 'taxi_out', 'taxi_in'];
        const startPhase = initialPhases[i % initialPhases.length];
        this.flights.push({
          mesh,
          category: cat,
          runwayId: rw.id,
          runwayCx: rwCx,
          runwayCz: rwCz,
          runwayY: rwY,
          heading,
          runwayHalfLen: rwHalfLen,
          gateX,
          gateZ,
          phase: startPhase,
          phaseT: (i * 0.27) % 0.85,
          parkDuration: 4.5 + (i % 3) * 1.5,
          holdingRunway: false,
        });
      }
    }

    // 7. Airport Ground Support Vehicles (7 distinct operational kinds cruising between airport buildings!)
    const airportBuildings = this.sim.state.buildings.filter((b) => BUILDING_CATALOG[b.type]?.category === 'airport');
    const desiredGround = airportBuildings.length >= 2 ? Math.min(7, airportBuildings.length + 1) : 0;
    if (desiredGround === 0 && this.airportGround.length > 0) {
      for (const ag of this.airportGround) this.vehiclesGroup.remove(ag.mesh);
      this.airportGround = [];
    } else if (desiredGround > this.airportGround.length) {
      const groundKinds: AirportGroundVehicleKind[] = [
        'shuttle_bus',
        'baggage_cart',
        'fuel_truck',
        'catering_truck',
        'pushback_tug',
        'airport_fire',
        'airport_security',
      ];
      const wps = airportBuildings.map((b) => {
        const wx = (b.x + b.sizeX * 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
        const wz = (b.z + b.sizeZ * 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
        const c = this.sim.getCell(b.x, b.z);
        const wy = (c ? Math.max(c.elevation, this.sim.map.waterLevel) : 2.6) + 0.18;
        return { x: wx, z: wz, y: wy };
      });
      for (let i = this.airportGround.length; i < desiredGround; i++) {
        const kind = groundKinds[i % groundKinds.length];
        const mesh = this.assets.createAirportGroundVehicleMesh(kind);
        this.vehiclesGroup.add(mesh);
        this.airportGround.push({
          mesh,
          kind,
          waypoints: wps,
          wpIdx: i % wps.length,
          t: Math.random(),
          speed: kind === 'airport_fire' || kind === 'airport_security' ? 0.52 : 0.32 + (i % 3) * 0.06,
        });
      }
    }
  }

  private initWeatherParticles(): void {
    const count = 420;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 120;
      positions[i * 3 + 1] = Math.random() * 44;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xdbeafe,
      size: 0.32,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(geo, mat);
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);
  }

  public spawnBurst(wx: number, wy: number, wz: number, colorHex = 0xd6cfc2, count = 10): void {
    const geo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(wx + (Math.random() - 0.5) * 0.9, wy + 0.3, wz + (Math.random() - 0.5) * 0.9);
      this.particleGroup.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 3.5,
        vy: 2.2 + Math.random() * 2.8,
        vz: (Math.random() - 0.5) * 3.5,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
      });
    }
  }

  private clearGhost(): void {
    this.clearGroup(this.ghostGroup);
  }

  private updateGhost(cx: number, cz: number, dragEnd?: { x: number; z: number }): void {
    this.clearGhost();
    const tool = this.activeTool;
    if (tool.kind === 'select' || tool.kind === 'land') return;

    const addCellHighlight = (x: number, z: number, valid: boolean, wCells = 1, dCells = 1) => {
      const centerX = (x + wCells * 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
      const centerZ = (z + dCells * 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
      const c = this.sim.getCell(x, z);
      const y = c ? Math.max(c.elevation, this.sim.map.waterLevel) + 0.22 : 2.8;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(wCells * CELL_WORLD_SIZE * 0.96, 0.16, dCells * CELL_WORLD_SIZE * 0.96),
        new THREE.MeshBasicMaterial({
          color: valid ? 0x22c55e : 0xef4444,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        })
      );
      box.position.set(centerX, y, centerZ);
      this.ghostGroup.add(box);
    };

    if ((tool.kind === 'road' || tool.kind === 'power_line') && dragEnd && this.dragStartCell) {
      const isGridMode = tool.kind === 'road' && tool.buildMode === 'grid';
      const line =
        tool.kind === 'road'
          ? this.getRoadDragPoints(
              this.dragStartCell.x,
              this.dragStartCell.z,
              dragEnd.x,
              dragEnd.z,
              tool.buildMode,
              tool.gridSpacingX,
              tool.gridSpacingZ
            )
          : this.computeRoadLine(this.dragStartCell.x, this.dragStartCell.z, dragEnd.x, dragEnd.z);
      let totalCost = 0;
      let anyValid = false;
      let bridgeCells = 0;
      let firstErr: string | undefined;
      for (const p of line) {
        if (tool.kind === 'road') {
          const est = this.sim.estimateRoadCellCost(p.x, p.z, tool.roadType, tool.bridgeStyle);
          addCellHighlight(p.x, p.z, est.valid);
          if (est.valid) {
            totalCost += est.cost;
            anyValid = true;
            if (est.usesBridge) bridgeCells++;
          } else if (!firstErr && est.reason) {
            firstErr = est.reason;
          }
        } else {
          const cell = this.sim.getCell(p.x, p.z);
          const valid = this.sim.isCellOwned(p.x, p.z) && !!cell && !cell.buildingId && !cell.isExternalHighway;
          addCellHighlight(p.x, p.z, valid);
          if (valid && cell) {
            totalCost += this.sim.isSandbox() ? 0 : cell.isWater ? Math.round(POWER_LINE_COST * 1.6) : POWER_LINE_COST;
            anyValid = true;
          }
        }
      }
      const spanW = Math.abs(dragEnd.x - this.dragStartCell.x) + 1;
      const spanD = Math.abs(dragEnd.z - this.dragStartCell.z) + 1;
      this.callbacks.onCostPreview?.({
        label:
          tool.kind === 'road'
            ? isGridMode && spanW >= 3 && spanD >= 3
              ? `Road Grid ${spanW}×${spanD} (${line.length} segs${bridgeCells > 0 ? `, ${bridgeCells} bridge` : ''})`
              : `${line.length} seg${line.length > 1 ? 's' : ''}${bridgeCells > 0 ? ` (${bridgeCells} bridge)` : ''}`
            : `${line.length} pylon${line.length > 1 ? 's' : ''}`,
        cost: totalCost,
        valid: anyValid,
        reason: anyValid ? undefined : firstErr,
      });
      return;
    }

    if (tool.kind === 'road') {
      const est = this.sim.estimateRoadCellCost(cx, cz, tool.roadType, tool.bridgeStyle);
      addCellHighlight(cx, cz, est.valid);
      const spX = tool.gridSpacingX ?? 4;
      const spZ = tool.gridSpacingZ ?? 4;
      this.callbacks.onCostPreview?.({
        label:
          tool.buildMode === 'grid'
            ? `Road Grid (${spX}×${spZ}) · Drag area`
            : est.usesBridge
            ? `Bridge (${est.resolvedBridge?.replace('_', ' ')})`
            : 'Road Segment',
        cost: est.cost,
        valid: est.valid,
        reason: est.reason,
      });
      return;
    }

    if (tool.kind === 'building') {
      const def = BUILDING_CATALOG[tool.buildingType];
      const check = this.sim.canPlaceBuilding(cx, cz, tool.buildingType);
      addCellHighlight(cx, cz, check.ok, def.sizeX, def.sizeZ);
      this.callbacks.onCostPreview?.({
        label: def.name,
        cost: this.sim.isSandbox() ? 0 : def.cost,
        valid: check.ok,
        reason: check.reason,
      });
      return;
    }

    if (tool.kind === 'prop') {
      const pDef = PROPS_BY_ID[tool.propId];
      const check = this.sim.canPlaceProp(cx, cz, tool.propId);
      addCellHighlight(cx, cz, check.ok, 1, 1);
      if (pDef) {
        const previewMesh = this.assets.createPropMesh(tool.propId);
        const { wx, wz, wy } = this.cellToWorld(cx, cz);
        const cell = this.sim.getCell(cx, cz);
        previewMesh.position.set(wx, (cell?.road ? wy + 0.16 : wy + 0.04) + 0.04, wz);
        previewMesh.rotation.y = this.buildRotation * (Math.PI / 4);
        this.ghostGroup.add(previewMesh);
      }
      this.callbacks.onCostPreview?.({
        label: pDef ? `${pDef.name} (R to Rotate)` : '3D Prop',
        cost: this.sim.isSandbox() ? 0 : pDef?.cost ?? 0,
        valid: check.ok,
        reason: check.reason,
      });
      return;
    }

    if (tool.kind === 'terrain') {
      const r = tool.size;
      for (let dz = -r + 1; dz <= r - 1; dz++) {
        for (let dx = -r + 1; dx <= r - 1; dx++) {
          if (Math.hypot(dx, dz) > r - 0.35) continue;
          const tx = cx + dx;
          const tz = cz + dz;
          addCellHighlight(tx, tz, this.sim.isCellOwned(tx, tz));
        }
      }
      this.callbacks.onCostPreview?.({
        label: `Terrain Brush (${tool.brush.replace('_', ' ')})`,
        cost: this.sim.isSandbox() ? 0 : 45,
        valid: this.sim.isCellOwned(cx, cz),
      });
      return;
    }

    if (tool.kind === 'bulldoze') {
      const owned = this.sim.isCellOwned(cx, cz);
      const centerX = (cx + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
      const centerZ = (cz + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
      const c = this.sim.getCell(cx, cz);
      const y = c ? Math.max(c.elevation, this.sim.map.waterLevel) + 0.24 : 2.8;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(CELL_WORLD_SIZE * 0.96, 0.22, CELL_WORLD_SIZE * 0.96),
        new THREE.MeshBasicMaterial({
          color: owned ? 0xf97316 : 0x64748b,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        })
      );
      box.position.set(centerX, y, centerZ);
      this.ghostGroup.add(box);
      this.callbacks.onCostPreview?.({
        label: 'Bulldoze (45% Refund)',
        cost: 0,
        valid: owned,
      });
      return;
    }

    addCellHighlight(cx, cz, this.sim.isCellOwned(cx, cz));
  }

  private computeRoadLine(x0: number, z0: number, x1: number, z1: number): Array<{ x: number; z: number }> {
    const pts: Array<{ x: number; z: number }> = [];
    // Snap to crisp orthogonal L-segment (horizontal first if |dx| >= |dz|, else vertical first)
    const dx = Math.abs(x1 - x0);
    const dz = Math.abs(z1 - z0);
    if (dx >= dz) {
      const stepX = x1 >= x0 ? 1 : -1;
      for (let x = x0; x !== x1 + stepX; x += stepX) pts.push({ x, z: z0 });
      if (z1 !== z0) {
        const stepZ = z1 >= z0 ? 1 : -1;
        for (let z = z0 + stepZ; z !== z1 + stepZ; z += stepZ) pts.push({ x: x1, z });
      }
    } else {
      const stepZ = z1 >= z0 ? 1 : -1;
      for (let z = z0; z !== z1 + stepZ; z += stepZ) pts.push({ x: x0, z });
      if (x1 !== x0) {
        const stepX = x1 >= x0 ? 1 : -1;
        for (let x = x0 + stepX; x !== x1 + stepX; x += stepX) pts.push({ x, z: z1 });
      }
    }
    return pts;
  }

  private computeRoadGrid(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    spacingX = 4,
    spacingZ = 4
  ): Array<{ x: number; z: number }> {
    const dx = Math.abs(x1 - x0);
    const dz = Math.abs(z1 - z0);
    if (dx < 2 || dz < 2) {
      return this.computeRoadLine(x0, z0, x1, z1);
    }

    const buildAxisLines = (start: number, end: number, spacing: number): number[] => {
      const step = end >= start ? 1 : -1;
      const dist = Math.abs(end - start);
      const sp = Math.max(2, Math.min(10, Math.round(spacing)));
      const lines: number[] = [start];
      for (let d = sp; d < dist; d += sp) {
        if (dist - d >= 2) {
          lines.push(start + step * d);
        }
      }
      if (lines[lines.length - 1] !== end) {
        lines.push(end);
      }
      return lines;
    };

    const xLines = buildAxisLines(x0, x1, spacingX);
    const zLines = buildAxisLines(z0, z1, spacingZ);
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const minZ = Math.min(z0, z1);
    const maxZ = Math.max(z0, z1);

    const seen = new Set<string>();
    const pts: Array<{ x: number; z: number }> = [];
    const pushUnique = (x: number, z: number) => {
      const k = `${x},${z}`;
      if (seen.has(k)) return;
      seen.add(k);
      pts.push({ x, z });
    };

    for (const vx of xLines) {
      for (let z = minZ; z <= maxZ; z++) {
        pushUnique(vx, z);
      }
    }
    for (const hz of zLines) {
      for (let x = minX; x <= maxX; x++) {
        pushUnique(x, hz);
      }
    }
    return pts;
  }

  private getRoadDragPoints(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    buildMode?: 'line' | 'grid',
    gridSpacingX?: number,
    gridSpacingZ?: number
  ): Array<{ x: number; z: number }> {
    if (buildMode === 'grid') {
      return this.computeRoadGrid(x0, z0, x1, z1, gridSpacingX ?? 4, gridSpacingZ ?? 4);
    }
    return this.computeRoadLine(x0, z0, x1, z1);
  }

  private pickGridCell(clientX: number, clientY: number): { x: number; z: number } | null {
    if (!this.terrainMesh) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const targets: THREE.Object3D[] = [this.terrainMesh];
    if (this.waterMesh) targets.push(this.waterMesh);
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return null;

    const pt = hits[0].point;
    const gx = Math.floor((pt.x + HALF_WORLD) / CELL_WORLD_SIZE);
    const gz = Math.floor((pt.z + HALF_WORLD) / CELL_WORLD_SIZE);
    if (gx < 0 || gz < 0 || gx >= GRID_SIZE || gz >= GRID_SIZE) return null;
    return { x: gx, z: gz };
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.titleOrbitMode || e.button !== 0) return;
    this.isPointerDown = true;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastAppliedKey = '';

    const cell = this.pickGridCell(e.clientX, e.clientY);
    if (!cell) return;
    this.hoveredCell = cell;

    if (this.activeTool.kind === 'road' || this.activeTool.kind === 'power_line') {
      this.dragStartCell = cell;
      this.updateGhost(cell.x, cell.z, cell);
    } else if (this.activeTool.kind === 'zone' || this.activeTool.kind === 'bulldoze' || this.activeTool.kind === 'terrain') {
      this.applyContinuousTool(cell.x, cell.z);
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.titleOrbitMode) return;
    const now = performance.now();
    if (now - this.lastRaycastMs < 24) return;
    this.lastRaycastMs = now;

    const cell = this.pickGridCell(e.clientX, e.clientY);
    if (!cell) {
      this.hoveredCell = null;
      this.clearGhost();
      return;
    }
    this.hoveredCell = cell;

    if (
      this.isPointerDown &&
      (this.activeTool.kind === 'road' || this.activeTool.kind === 'power_line') &&
      this.dragStartCell
    ) {
      this.updateGhost(this.dragStartCell.x, this.dragStartCell.z, cell);
    } else if (
      this.isPointerDown &&
      (this.activeTool.kind === 'zone' || this.activeTool.kind === 'bulldoze' || this.activeTool.kind === 'terrain')
    ) {
      this.applyContinuousTool(cell.x, cell.z);
      this.updateGhost(cell.x, cell.z);
    } else {
      this.updateGhost(cell.x, cell.z);
    }
  }

  private onPointerUp(e: PointerEvent): void {
    if (this.titleOrbitMode || !this.isPointerDown) return;
    this.isPointerDown = false;

    const movedDist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    const cell = this.pickGridCell(e.clientX, e.clientY) ?? this.hoveredCell;

    if (this.activeTool.kind === 'power_line' && this.dragStartCell && cell) {
      const pts = this.computeRoadLine(this.dragStartCell.x, this.dragStartCell.z, cell.x, cell.z);
      let builtAny = false;
      let lastErr: string | undefined;
      this.sim.pushUndoCheckpoint();
      for (const p of pts) {
        const res = this.sim.placePowerLine(p.x, p.z, false);
        if (res.ok) {
          builtAny = true;
          const { wx, wz, wy } = this.cellToWorld(p.x, p.z);
          this.spawnBurst(wx, wy + 0.5, wz, 0x38bdf8, 4);
        } else if (res.reason) {
          lastErr = res.reason;
        }
      }
      if (builtAny) {
        soundEngine.buildRoad();
        this.rebuildPowerLines();
        this.rebuildTrees();
        this.rebuildDataOverlay();
        this.callbacks.onHudUpdate();
      } else if (lastErr) {
        soundEngine.error();
        this.callbacks.onActionError(lastErr);
      }
      this.dragStartCell = null;
      this.clearGhost();
      this.callbacks.onCostPreview?.(null);
      return;
    }

    if (this.activeTool.kind === 'road' && this.dragStartCell && cell) {
      const pts = this.getRoadDragPoints(
        this.dragStartCell.x,
        this.dragStartCell.z,
        cell.x,
        cell.z,
        this.activeTool.buildMode,
        this.activeTool.gridSpacingX,
        this.activeTool.gridSpacingZ
      );
      let builtAny = false;
      let lastErr: string | undefined;
      this.sim.pushUndoCheckpoint();
      for (const p of pts) {
        const res = this.sim.placeRoad(p.x, p.z, this.activeTool.roadType, this.activeTool.bridgeStyle, false);
        if (res.ok) {
          builtAny = true;
          const { wx, wz, wy } = this.cellToWorld(p.x, p.z);
          this.spawnBurst(wx, wy, wz, 0x9aa3ad, 4);
        } else if (res.reason) {
          lastErr = res.reason;
        }
      }
      if (builtAny) {
        soundEngine.buildRoad();
        this.rebuildRoadsAndLamps();
        this.rebuildPowerLines();
        this.rebuildTrees();
        this.rebuildZonesOverlay();
        this.rebuildDataOverlay();
        this.syncTransitActors();
        this.callbacks.onHudUpdate();
      } else if (lastErr) {
        soundEngine.error();
        this.callbacks.onActionError(lastErr);
      }
      this.dragStartCell = null;
      this.clearGhost();
      this.callbacks.onCostPreview?.(null);
      return;
    }

    if (this.activeTool.kind === 'building' && cell && movedDist < 12) {
      const res = this.sim.placeBuilding(cell.x, cell.z, this.activeTool.buildingType, this.buildRotation);
      if (res.ok) {
        soundEngine.placeBuilding();
        const { wx, wz, wy } = this.cellToWorld(cell.x, cell.z);
        this.spawnBurst(wx, wy, wz, 0xf59e0b, 12);
        this.rebuildBuildings();
        this.rebuildPowerLines();
        this.rebuildTrees();
        this.rebuildZonesOverlay();
        this.rebuildDataOverlay();
        this.syncTransitActors();
        this.callbacks.onHudUpdate();
      } else if (res.reason) {
        soundEngine.error();
        this.callbacks.onActionError(res.reason);
      }
      return;
    }

    if (this.activeTool.kind === 'prop' && cell && movedDist < 12) {
      const res = this.sim.placeProp(cell.x, cell.z, this.activeTool.propId, this.buildRotation);
      if (res.ok) {
        soundEngine.placeBuilding();
        const { wx, wz, wy } = this.cellToWorld(cell.x, cell.z);
        this.spawnBurst(wx, wy + 0.3, wz, 0x38bdf8, 7);
        this.rebuildProps();
        this.rebuildTrees();
        this.callbacks.onHudUpdate();
      } else if (res.reason) {
        soundEngine.error();
        this.callbacks.onActionError(res.reason);
      }
      return;
    }

    if (this.activeTool.kind === 'land' && cell && movedDist < 10) {
      const [tx, tz] = cellToTile(cell.x, cell.z);
      const tile = this.sim.getTileInfo(tx, tz);
      if (tile) {
        soundEngine.click();
        this.callbacks.onInspect({
          kind: 'tile',
          tile,
          canPurchaseTile: this.sim.canPurchaseTile(tx, tz),
        });
      }
      return;
    }

    if (this.activeTool.kind === 'select' && cell && movedDist < 10) {
      const c = this.sim.getCell(cell.x, cell.z);
      if (c && c.buildingId) {
        const b = this.sim.getBuildingById(c.buildingId);
        if (b) {
          soundEngine.click();
          this.callbacks.onInspect({ kind: 'building', building: b });
          return;
        }
      }
      const propAtCell = this.sim.getPropAtCell(cell.x, cell.z);
      if (propAtCell) {
        soundEngine.click();
        this.callbacks.onInspect({ kind: 'prop', prop: propAtCell });
        return;
      }
      if (c && c.road && !c.isExternalHighway) {
        soundEngine.click();
        const closed = !!this.sim.state.trafficSettings?.roadClosures?.[cellKey(cell.x, cell.z)];
        this.callbacks.onInspect({
          kind: 'road',
          roadCell: {
            x: cell.x,
            z: cell.z,
            roadType: c.road,
            bridgeStyle: c.bridgeStyle,
            traffic: c.traffic,
            closed,
          },
        });
        return;
      }
      this.callbacks.onInspect(null);
    }
  }

  private applyContinuousTool(x: number, z: number): void {
    const key = cellKey(x, z);
    if (key === this.lastAppliedKey) return;
    this.lastAppliedKey = key;

    if (this.activeTool.kind === 'zone') {
      const res = this.sim.paintZone(x, z, this.activeTool.zoneType);
      if (res.ok) {
        soundEngine.paintZone();
        this.rebuildZonesOverlay();
        this.rebuildTrees();
        this.rebuildDataOverlay();
        this.callbacks.onHudUpdate();
      } else if (res.reason) {
        this.callbacks.onActionError(res.reason);
      }
    } else if (this.activeTool.kind === 'bulldoze') {
      const res = this.sim.bulldozeCell(x, z);
      if (res.ok) {
        soundEngine.bulldoze();
        const { wx, wz, wy } = this.cellToWorld(x, z);
        this.spawnBurst(wx, wy, wz, 0xb8a99a, 10);
        this.rebuildRoadsAndLamps();
        this.rebuildPowerLines();
        this.rebuildBuildings();
        this.rebuildProps();
        this.rebuildZonesOverlay();
        this.rebuildTrees();
        this.rebuildDataOverlay();
        this.callbacks.onHudUpdate();
      }
    } else if (this.activeTool.kind === 'terrain') {
      const ok = this.sim.applyTerrainBrush(x, z, this.activeTool.brush, this.activeTool.size);
      if (ok) {
        soundEngine.terrainEdit();
        if (this.activeTool.brush === 'plant_trees' || this.activeTool.brush === 'clear_trees') {
          this.rebuildTrees();
        } else {
          this.rebuildTerrainAndWater();
          this.rebuildTrees();
          this.rebuildLandBorders();
        }
        this.callbacks.onHudUpdate();
      }
    }
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys.add(e.code);
    if (e.code === 'KeyR' && (this.activeTool.kind === 'building' || this.activeTool.kind === 'prop')) {
      this.rotatePlacement();
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private onResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private updateCameraKeyboard(dt: number): void {
    if (this.titleOrbitMode) {
      const angle = dt * 0.085;
      const offset = _v3.copy(this.camera.position).sub(this.controls.target);
      offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle);
      this.camera.position.copy(this.controls.target).add(offset);
      this.camera.lookAt(this.controls.target);
      return;
    }

    const panSpeed = 34 * dt;
    const forward = _v3.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    forward.y = 0;
    forward.normalize();
    const right = _v3b.crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();

    let moved = false;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) {
      this.camera.position.addScaledVector(forward, panSpeed);
      this.controls.target.addScaledVector(forward, panSpeed);
      moved = true;
    }
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
      this.camera.position.addScaledVector(forward, -panSpeed);
      this.controls.target.addScaledVector(forward, -panSpeed);
      moved = true;
    }
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) {
      this.camera.position.addScaledVector(right, -panSpeed);
      this.controls.target.addScaledVector(right, -panSpeed);
      moved = true;
    }
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) {
      this.camera.position.addScaledVector(right, panSpeed);
      this.controls.target.addScaledVector(right, panSpeed);
      moved = true;
    }
    if (this.keys.has('KeyQ')) {
      this.rotateBy(dt * 1.15);
    }
    if (this.keys.has('KeyE')) {
      this.rotateBy(-dt * 1.15);
    }

    if (moved) {
      this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -HALF_WORLD, HALF_WORLD);
      this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -HALF_WORLD, HALF_WORLD);
    }
    this.controls.update();
  }

  private updateDayNightAndWeather(dt: number): void {
    const h = this.sim.state.timeOfDay; // 0..24
    // Sun elevation angle: rises at 6:00, peaks at 12:00, sets at 18:00
    const sunAngle = ((h - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const sunX = Math.cos(sunAngle);

    const daylight = THREE.MathUtils.clamp((sunY + 0.12) / 0.52, 0, 1);
    const dawnFactor = Math.max(0, 1 - Math.abs(sunY) * 4.2);
    const nightFactor = 1 - daylight;

    this.sunLight.position.set(sunX * 85, Math.max(16, Math.abs(sunY) * 85), 42);
    const weatherDim =
      this.sim.state.weather === 'storm'
        ? 0.55
        : this.sim.state.weather === 'rain'
        ? 0.7
        : this.sim.state.weather === 'cloudy'
        ? 0.82
        : 1.0;

    this.sunLight.intensity = (0.35 + daylight * 1.65) * weatherDim;
    this.hemiLight.intensity = (0.28 + daylight * 0.55) * weatherDim;

    _tmpSun.copy(_sunNight).lerp(_sunDay, daylight).lerp(_sunDawn, dawnFactor * 0.65);
    this.sunLight.color.copy(_tmpSun);

    _tmpSky.copy(_skyNight).lerp(_skyDay, daylight).lerp(_skyDawn, dawnFactor * 0.55);
    if (this.sim.state.weather === 'rain' || this.sim.state.weather === 'storm') {
      _tmpSky.lerp(_skyRain, 0.55);
    }
    this.scene.background = _tmpSky;
    this.fog.color.copy(_tmpSky);
    this.fog.density =
      this.sim.state.weather === 'storm'
        ? 0.0068
        : this.sim.state.weather === 'rain' || this.sim.state.weather === 'snow'
        ? 0.0056
        : 0.0038;

    this.assets.setNightFactor(nightFactor);

    // Weather particles (Rain / Storm / Snow)
    if (this.weatherPoints) {
      const w = this.sim.state.weather;
      const active = w === 'rain' || w === 'storm' || w === 'snow';
      this.weatherPoints.visible = active;
      if (active) {
        const mat = this.weatherPoints.material as THREE.PointsMaterial;
        mat.color.setHex(w === 'snow' ? 0xf8fafc : 0xbae6fd);
        mat.size = w === 'snow' ? 0.42 : 0.26;
        const fallSpeed = w === 'snow' ? 5.5 : w === 'storm' ? 32 : 22;
        const pos = this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          let py = pos.getY(i) - fallSpeed * dt;
          if (py < 0) py = 42;
          pos.setY(i, py);
          if (w === 'snow') {
            pos.setX(i, pos.getX(i) + Math.sin(py + i) * 0.5 * dt);
          }
        }
        pos.needsUpdate = true;
        this.weatherPoints.position.set(this.controls.target.x, 0, this.controls.target.z);
      }
    }
  }

  private updateActorsAndAnimations(dt: number): void {
    const simScale =
      this.sim.state.simSpeed === 0
        ? 0
        : this.sim.state.simSpeed === 1
        ? 1
        : this.sim.state.simSpeed === 2
        ? 1.7
        : 2.5;
    const vdt = dt * simScale;

    // 1. Building construction pop-in spring, spinning turbines/mine wheels & rocking oil pumpjacks
    const animNow = performance.now() * 0.001;
    for (const entry of this.buildingMeshes.values()) {
      if (entry.scaleProgress < 1) {
        entry.scaleProgress = Math.min(1, entry.scaleProgress + dt * 3.8);
        const s = 1 - Math.pow(1 - entry.scaleProgress, 3);
        entry.group.scale.set(1, Math.max(0.05, s), 1);
      }
      entry.group.traverse((child) => {
        if (child.userData.spinZ) {
          child.rotation.z -= child.userData.spinZ * dt * (simScale || 0.3);
        } else if (child.userData.pumpOsc) {
          child.rotation.z = Math.sin(animNow * 2.4 * (simScale > 0 ? 1 : 0.2)) * 0.24;
        }
      });
    }

    // 2. Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particleGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 9.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const sc = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.01, sc));
    }

    if (vdt <= 0) return;

    // 3. Road / External Highway / Dual External Railways / City Rail & Cargo Trains
    const hwyCells = getExternalHighwayCells(this.sim.map);
    const hwyX = hwyCells[0]?.x ?? 30;
    const hwyWx = (hwyX + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
    const hwyStartWz = ((hwyCells[hwyCells.length - 1]?.z ?? 47) + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
    const hwyY = Math.max(this.getWorldHeight(hwyWx, hwyStartWz), this.sim.map.waterLevel + 0.65) + 0.2;

    const extPassCells = getExternalPassengerRailCells(this.sim.map);
    const passWx = ((extPassCells[0]?.x ?? hwyX - 2) + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
    const extCargoCells = getExternalCargoRailCells(this.sim.map);
    const cargoWx = ((extCargoCells[0]?.x ?? hwyX + 2) + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;

    // Gentle distance LOD on 3D props group for smooth FPS when zoomed far out
    const camDist = this.camera.position.distanceTo(this.controls.target);
    this.propsGroup.visible = camDist < 108;

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const tSet = this.sim.state.trafficSettings;
    const speedPolicyMult =
      tSet?.speedLimit === 'fast' ? 1.28 : tSet?.speedLimit === 'slow' ? 0.72 : 1.0;
    const closures = tSet?.roadClosures ?? {};
    const signalPhaseNS = Math.floor(animNow / 4.5) % 2 === 0;

    for (const v of this.vehicles) {
      if (v.kind === 'external') {
        v.t = (v.t + (vdt * v.speed) / 92) % 1;
        const zSpan = 88;
        const wz = v.laneSign > 0 ? hwyStartWz + (1 - v.t) * zSpan : hwyStartWz + v.t * zSpan;
        v.mesh.position.set(hwyWx + v.laneSign * 0.44, hwyY, wz);
        v.mesh.rotation.y = v.laneSign > 0 ? Math.PI : 0;
        continue;
      }

      if (v.kind === 'external_pass_train') {
        v.t = (v.t + (vdt * v.speed) / 96) % 1;
        const zSpan = 92;
        const wz = v.laneSign > 0 ? hwyStartWz + (1 - v.t) * zSpan : hwyStartWz + v.t * zSpan;
        v.mesh.position.set(passWx + v.laneSign * 0.24, hwyY + 0.02, wz);
        v.mesh.rotation.y = v.laneSign > 0 ? Math.PI : 0;
        continue;
      }

      if (v.kind === 'external_cargo_train') {
        v.t = (v.t + (vdt * v.speed) / 96) % 1;
        const zSpan = 92;
        const wz = v.laneSign > 0 ? hwyStartWz + (1 - v.t) * zSpan : hwyStartWz + v.t * zSpan;
        v.mesh.position.set(cargoWx, hwyY + 0.02, wz);
        v.mesh.rotation.y = v.laneSign > 0 ? Math.PI : 0;
        continue;
      }

      const curCell = this.sim.getCell(v.cx, v.cz);
      const rDef = curCell?.road ? ROAD_CATALOG.find((r) => r.type === curCell.road) : undefined;
      const roadSpeedMult = rDef?.speedMult ?? 1.0;
      const congestionBrake = curCell ? Math.max(0.28, 1 - curCell.traffic * 0.0065) : 1.0;

      // Intersection traffic-light braking (bypassed by trains & emergency priority!)
      let redLightStop = false;
      const isAnyTrain = v.kind === 'train' || v.kind === 'cargo_train';
      if (
        !isAnyTrain &&
        tSet?.trafficLights &&
        !(v.isEmergency && tSet.emergencyPriority) &&
        v.t > 0.72 &&
        v.t < 0.94
      ) {
        const movingNS = Math.abs(v.nextCz - v.cz) > 0;
        const nextC = this.sim.getCell(v.nextCx, v.nextCz);
        if (nextC?.road && nextC.road !== 'road_roundabout') {
          let nextDeg = 0;
          for (const [dx, dz] of dirs) {
            if (this.sim.getCell(v.nextCx + dx, v.nextCz + dz)?.road) nextDeg++;
          }
          if (nextDeg >= 3 && ((movingNS && !signalPhaseNS) || (!movingNS && signalPhaseNS))) {
            redLightStop = true;
          }
        }
      }

      const targetSpeed = redLightStop
        ? 0
        : v.speed * speedPolicyMult * roadSpeedMult * congestionBrake;
      const accelRate = redLightStop ? 7.5 : 3.2;
      v.currentSpeed += (targetSpeed - v.currentSpeed) * Math.min(1, dt * accelRate);

      v.t += vdt * v.currentSpeed;
      if (v.t >= 1) {
        v.t = 0;
        v.prevCx = v.cx;
        v.prevCz = v.cz;
        v.cx = v.nextCx;
        v.cz = v.nextCz;

        const isPassRail = v.kind === 'train';
        const isCargoRail = v.kind === 'cargo_train';
        const candidates: Array<[number, number]> = [];
        for (const [dx, dz] of dirs) {
          const nx = v.cx + dx;
          const nz = v.cz + dz;
          const c = this.sim.getCell(nx, nz);
          if (!c || !c.road) continue;
          if (closures[cellKey(nx, nz)]) continue;
          if (isPassRail && c.road !== 'rail' && c.road !== 'road_tram') continue;
          if (isCargoRail && c.road !== 'rail_cargo') continue;
          if (
            !isPassRail &&
            !isCargoRail &&
            (c.road === 'rail' || c.road === 'rail_cargo' || c.road === 'road_pedestrian' || c.road === 'road_bicycle')
          ) {
            continue;
          }
          candidates.push([nx, nz]);
        }
        const nonBack = candidates.filter(([nx, nz]) => !(nx === v.prevCx && nz === v.prevCz));
        const pool = nonBack.length > 0 ? nonBack : candidates;
        if (pool.length > 0) {
          const [nx, nz] = pool[Math.floor(Math.random() * pool.length)];
          v.nextCx = nx;
          v.nextCz = nz;
        }
      }

      const p0 = this.cellToWorld(v.cx, v.cz);
      const p1 = this.cellToWorld(v.nextCx, v.nextCz);
      const c0 = this.sim.getCell(v.cx, v.cz);
      const c1 = this.sim.getCell(v.nextCx, v.nextCz);
      const y0 = c0?.road === 'road_elevated' ? p0.wy + 1.56 : c0?.isWater ? this.sim.map.waterLevel + 0.8 : c0?.bridgeStyle ? p0.wy + 0.84 : p0.wy + 0.16;
      const y1 = c1?.road === 'road_elevated' ? p1.wy + 1.56 : c1?.isWater ? this.sim.map.waterLevel + 0.8 : c1?.bridgeStyle ? p1.wy + 0.84 : p1.wy + 0.16;
      const wx = THREE.MathUtils.lerp(p0.wx, p1.wx, v.t);
      const wz = THREE.MathUtils.lerp(p0.wz, p1.wz, v.t);
      const wy = THREE.MathUtils.lerp(y0, y1, v.t);

      const ddx = p1.wx - p0.wx;
      const ddz = p1.wz - p0.wz;
      if (Math.abs(ddx) > 0.01 || Math.abs(ddz) > 0.01) {
        const ang = Math.atan2(ddx, ddz);
        v.mesh.rotation.y = ang;
        const laneOff = isAnyTrain ? 0 : 0.28;
        const perpX = Math.cos(ang) * laneOff;
        const perpZ = -Math.sin(ang) * laneOff;
        v.mesh.position.set(wx + perpX, wy, wz + perpZ);
      } else {
        v.mesh.position.set(wx, wy, wz);
      }
    }

    // 3b. Strolling 3D Citizens in parks, pedestrian streets & landmark plazas (reduced in rain/snow/storm)
    const pedMult = this.sim.weatherImpact?.pedestrianMult ?? 1;
    const activeCitizenLimit = Math.max(
      0,
      Math.round(this.citizens.length * Math.min(1, pedMult))
    );
    const citizenPace = pedMult < 0.7 ? 0.78 : 1.0;
    for (let i = 0; i < this.citizens.length; i++) {
      const c = this.citizens[i];
      const outdoors = i < activeCitizenLimit;
      c.mesh.visible = outdoors;
      if (!outdoors) continue;
      c.angle += c.speed * citizenPace * vdt;
      const base = this.cellToWorld(c.cx, c.cz);
      const px = base.wx + Math.cos(c.angle) * c.radius;
      const pz = base.wz + Math.sin(c.angle) * c.radius;
      const bob = Math.abs(Math.sin(animNow * 5.5 + c.bobPhase)) * 0.06;
      c.mesh.position.set(px, base.wy + 0.2 + bob, pz);
      c.mesh.rotation.y = -c.angle;
    }

    // 3c. Celebratory 3D Fireworks bursts above active fireworks/anniversary/seasonal event venues!
    const activeFireworks = (this.sim.state.activeEvents ?? []).filter((e) => {
      if (!e.active) return false;
      const def = EVENT_CATALOG.find((x) => x.type === e.type);
      return !!def?.hasFireworks;
    });
    if (activeFireworks.length > 0) {
      this.fireworkAccum += dt;
      if (this.fireworkAccum >= 1.15) {
        this.fireworkAccum = 0;
        const evt = activeFireworks[Math.floor(Math.random() * activeFireworks.length)];
        const pos = this.cellToWorld(evt.venueX, evt.venueZ);
        const fwPalette = [0xf43f5e, 0x38bdf8, 0xfacc15, 0xa855f7, 0x34d399];
        const col = fwPalette[Math.floor(Math.random() * fwPalette.length)];
        this.spawnBurst(
          pos.wx + (Math.random() - 0.5) * 4,
          pos.wy + 8 + Math.random() * 4,
          pos.wz + (Math.random() - 0.5) * 4,
          col,
          14
        );
      }
    }

    // 4. Ships gliding along connected water lanes with wave bobbing & smooth turns
    const waveNow = performance.now() * 0.001;
    for (const s of this.ships) {
      s.t += vdt * s.speed;
      if (s.t >= 1) {
        s.t -= 1;
        const dirX = s.nextCx - s.cx;
        const dirZ = s.nextCz - s.cz;
        s.prevCx = s.cx;
        s.prevCz = s.cz;
        s.cx = s.nextCx;
        s.cz = s.nextCz;

        const candidates: Array<{ x: number; z: number; weight: number }> = [];
        for (const [dx, dz] of dirs) {
          const nx = s.cx + dx;
          const nz = s.cz + dz;
          const c = this.sim.getCell(nx, nz);
          if (!c || !c.isWater || c.buildingId) continue;
          const isBack = nx === s.prevCx && nz === s.prevCz;
          if (isBack) continue;
          let deg = 0;
          for (const [bx, bz] of dirs) {
            const nb = this.sim.getCell(nx + bx, nz + bz);
            if (nb && nb.isWater && !nb.buildingId) deg++;
          }
          // Prefer sailing straight and staying in deeper water for big ships
          let weight = dx === dirX && dz === dirZ ? 5.5 : 1.0;
          if ((s.kind === 'cargo' || s.kind === 'cruise') && deg >= 3) {
            weight *= 2.8;
          }
          candidates.push({ x: nx, z: nz, weight });
        }

        if (candidates.length > 0) {
          const totalW = candidates.reduce((acc, item) => acc + item.weight, 0);
          let r = Math.random() * totalW;
          let chosen = candidates[0];
          for (const item of candidates) {
            r -= item.weight;
            if (r <= 0) {
              chosen = item;
              break;
            }
          }
          s.nextCx = chosen.x;
          s.nextCz = chosen.z;
        } else {
          // Reverse at dead-end cove
          s.nextCx = s.prevCx;
          s.nextCz = s.prevCz;
        }
      }

      const p0 = this.cellToWorld(s.cx, s.cz);
      const p1 = this.cellToWorld(s.nextCx, s.nextCz);
      const sx = THREE.MathUtils.lerp(p0.wx, p1.wx, Math.min(1, s.t));
      const sz = THREE.MathUtils.lerp(p0.wz, p1.wz, Math.min(1, s.t));
      const heave = Math.sin(waveNow * 2.1 + s.phase) * 0.045;
      s.mesh.position.set(sx, this.sim.map.waterLevel + 0.03 + heave, sz);

      const ddx = p1.wx - p0.wx;
      const ddz = p1.wz - p0.wz;
      if (Math.abs(ddx) > 0.01 || Math.abs(ddz) > 0.01) {
        const targetYaw = Math.atan2(ddx, ddz);
        const deltaYaw = ((targetYaw - s.currentYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        s.currentYaw += deltaYaw * Math.min(1, dt * 3.8);
      }
      s.mesh.rotation.y = s.currentYaw;
      s.mesh.rotation.z = Math.sin(waveNow * 1.6 + s.phase) * 0.032;
    }

    // 5. Realistic Runway-Aligned Aircraft Operations (Approach -> Landing Roll -> Taxi In -> Park -> Pushback -> Taxi Out -> Take-off)
    for (const f of this.flights) {
      const dirX = Math.cos(f.heading);
      const dirZ = -Math.sin(f.heading);
      const yawAlongRunway = Math.atan2(dirX, dirZ);
      const entryX = f.runwayCx - dirX * f.runwayHalfLen;
      const entryZ = f.runwayCz - dirZ * f.runwayHalfLen;
      const exitX = f.runwayCx + dirX * f.runwayHalfLen;
      const exitZ = f.runwayCz + dirZ * f.runwayHalfLen;
      const holdX = entryX + (f.gateX - f.runwayCx) * 0.35;
      const holdZ = entryZ + (f.gateZ - f.runwayCz) * 0.35;

      if (f.phase === 'approach') {
        // Reserve runway before final flare so two aircraft never land simultaneously
        if (f.phaseT > 0.58 && !f.holdingRunway) {
          if (this.occupiedRunways.has(f.runwayId)) {
            // Orbit holding pattern above approach fix until runway clears
            const orbitAng = animNow * 0.75;
            const px = entryX - dirX * 16 + Math.cos(orbitAng) * 5;
            const pz = entryZ - dirZ * 16 + Math.sin(orbitAng) * 5;
            f.mesh.position.set(px, f.runwayY + 9.5, pz);
            f.mesh.rotation.set(0, Math.atan2(-Math.sin(orbitAng), Math.cos(orbitAng)), 0.18);
            continue;
          }
          this.occupiedRunways.add(f.runwayId);
          f.holdingRunway = true;
        }
        f.phaseT += vdt * 0.16;
        const t = Math.min(1, f.phaseT);
        const distBack = (1 - t) * 32;
        const alt = Math.pow(1 - t, 1.45) * 14.5;
        f.mesh.position.set(entryX - dirX * distBack, f.runwayY + alt, entryZ - dirZ * distBack);
        f.mesh.rotation.set(0.08 * (1 - t), yawAlongRunway, 0);
        if (f.phaseT >= 1) {
          f.phase = 'landing_roll';
          f.phaseT = 0;
        }
      } else if (f.phase === 'landing_roll') {
        f.phaseT += vdt * 0.32;
        // Deceleration ease-out curve
        const t = 1 - Math.pow(1 - Math.min(1, f.phaseT), 2);
        const px = THREE.MathUtils.lerp(entryX, exitX, t);
        const pz = THREE.MathUtils.lerp(entryZ, exitZ, t);
        f.mesh.position.set(px, f.runwayY, pz);
        f.mesh.rotation.set(0, yawAlongRunway, 0);
        if (f.phaseT >= 1) {
          if (f.holdingRunway) {
            this.occupiedRunways.delete(f.runwayId);
            f.holdingRunway = false;
          }
          f.phase = 'taxi_in';
          f.phaseT = 0;
        }
      } else if (f.phase === 'taxi_in') {
        f.phaseT += vdt * 0.28;
        const t = Math.min(1, f.phaseT);
        const px = THREE.MathUtils.lerp(exitX, f.gateX, t);
        const pz = THREE.MathUtils.lerp(exitZ, f.gateZ, t);
        f.mesh.position.set(px, f.runwayY, pz);
        f.mesh.rotation.set(0, Math.atan2(f.gateX - exitX, f.gateZ - exitZ), 0);
        if (f.phaseT >= 1) {
          f.phase = 'parked';
          f.phaseT = 0;
        }
      } else if (f.phase === 'parked') {
        f.phaseT += vdt;
        f.mesh.position.set(f.gateX, f.runwayY, f.gateZ);
        if (f.phaseT >= f.parkDuration) {
          f.phase = 'pushback';
          f.phaseT = 0;
        }
      } else if (f.phase === 'pushback') {
        f.phaseT += vdt * 0.45;
        const t = Math.min(1, f.phaseT);
        const px = THREE.MathUtils.lerp(f.gateX, holdX, t * 0.35);
        const pz = THREE.MathUtils.lerp(f.gateZ, holdZ, t * 0.35);
        f.mesh.position.set(px, f.runwayY, pz);
        // Face gate while reversing during pushback
        f.mesh.rotation.set(0, Math.atan2(f.gateX - holdX, f.gateZ - holdZ), 0);
        if (f.phaseT >= 1) {
          f.phase = 'taxi_out';
          f.phaseT = 0;
        }
      } else if (f.phase === 'taxi_out') {
        const startX = THREE.MathUtils.lerp(f.gateX, holdX, 0.35);
        const startZ = THREE.MathUtils.lerp(f.gateZ, holdZ, 0.35);
        if (f.phaseT < 0.85) {
          f.phaseT += vdt * 0.28;
        } else {
          // Wait at runway holding point if runway is occupied
          if (!f.holdingRunway) {
            if (this.occupiedRunways.has(f.runwayId)) {
              f.mesh.position.set(THREE.MathUtils.lerp(startX, entryX, 0.85), f.runwayY, THREE.MathUtils.lerp(startZ, entryZ, 0.85));
              f.mesh.rotation.set(0, yawAlongRunway, 0);
              continue;
            }
            this.occupiedRunways.add(f.runwayId);
            f.holdingRunway = true;
          }
          f.phaseT += vdt * 0.3;
        }
        const t = Math.min(1, f.phaseT);
        const px = THREE.MathUtils.lerp(startX, entryX, t);
        const pz = THREE.MathUtils.lerp(startZ, entryZ, t);
        f.mesh.position.set(px, f.runwayY, pz);
        f.mesh.rotation.set(0, Math.atan2(entryX - startX, entryZ - startZ), 0);
        if (f.phaseT >= 1) {
          f.phase = 'takeoff_roll';
          f.phaseT = 0;
        }
      } else if (f.phase === 'takeoff_roll') {
        f.phaseT += vdt * 0.24;
        const t = Math.min(1, f.phaseT);
        // Accelerate down runway (0..0.42) then rotate & climb out (0.42..1.0)
        const distAlong = t < 0.42 ? Math.pow(t / 0.42, 2) * (f.runwayHalfLen * 2) : f.runwayHalfLen * 2 + (t - 0.42) * 58;
        const alt = t < 0.38 ? 0 : Math.pow((t - 0.38) / 0.62, 1.35) * 18;
        const pitch = t < 0.35 ? 0 : -0.18 * Math.min(1, (t - 0.35) * 4);
        f.mesh.position.set(entryX + dirX * distAlong, f.runwayY + alt, entryZ + dirZ * distAlong);
        f.mesh.rotation.set(pitch, yawAlongRunway, 0);
        if (t > 0.5 && f.holdingRunway) {
          this.occupiedRunways.delete(f.runwayId);
          f.holdingRunway = false;
        }
        if (f.phaseT >= 1) {
          f.phase = 'approach';
          f.phaseT = 0;
        }
      }
    }

    // 6. Airport Ground Support Vehicles cruising smoothly between terminals, hangars & aprons
    for (const ag of this.airportGround) {
      if (ag.waypoints.length < 2) continue;
      ag.t += vdt * ag.speed;
      if (ag.t >= 1) {
        ag.t -= 1;
        ag.wpIdx = (ag.wpIdx + 1) % ag.waypoints.length;
      }
      const pA = ag.waypoints[ag.wpIdx];
      const pB = ag.waypoints[(ag.wpIdx + 1) % ag.waypoints.length];
      const px = THREE.MathUtils.lerp(pA.x, pB.x, ag.t);
      const pz = THREE.MathUtils.lerp(pA.z, pB.z, ag.t);
      const py = THREE.MathUtils.lerp(pA.y, pB.y, ag.t);
      ag.mesh.position.set(px, py, pz);
      if (Math.abs(pB.x - pA.x) > 0.01 || Math.abs(pB.z - pA.z) > 0.01) {
        ag.mesh.rotation.y = Math.atan2(pB.x - pA.x, pB.z - pA.z);
      }
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(rawDt, 0.05);

    this.updateCameraKeyboard(dt);

    if (!this.titleOrbitMode) {
      this.sim.advanceTime(dt);
      const speedMult =
        this.sim.state.simSpeed === 0
          ? 0
          : this.sim.state.simSpeed === 1
          ? 1
          : this.sim.state.simSpeed === 2
          ? 2.2
          : 4.0;
      this.simTickAccum += dt * speedMult;
      if (this.simTickAccum >= 2.4) {
        this.simTickAccum = 0;
        const res = this.sim.runSimulationTick();
        if (res.structureChanged) {
          soundEngine.buildingGrow();
          this.rebuildBuildings();
          this.rebuildZonesOverlay();
          this.rebuildDataOverlay();
          this.syncTransitActors();
        }
        if (res.milestoneUnlocked) {
          soundEngine.milestone();
          this.callbacks.onAutoSave();
        }
        this.callbacks.onHudUpdate();
      }

      this.hudSyncAccum += dt;
      if (this.hudSyncAccum >= 0.45) {
        this.hudSyncAccum = 0;
        this.callbacks.onHudUpdate();
      }

      this.autoSaveAccum += dt;
      if (this.autoSaveAccum >= 45) {
        this.autoSaveAccum = 0;
        this.callbacks.onAutoSave();
      }
    }

    this.updateDayNightAndWeather(dt);
    this.updateActorsAndAnimations(dt);

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      g.remove(g.children[0]);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('blur', this.handleBlurBound);
    dom.removeEventListener('pointerdown', this.handlePointerDownBound);
    dom.removeEventListener('pointermove', this.handlePointerMoveBound);
    window.removeEventListener('pointerup', this.handlePointerUpBound);
    dom.removeEventListener('contextmenu', this.handleContextMenuBound);
    this.controls.dispose();
    this.assets.dispose();
    this.renderer.dispose();
  }
}
