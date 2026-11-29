import {
  ACHIEVEMENT_CATALOG,
  AIRPORT_UPGRADE_CONFIG,
  BRIDGE_CATALOG,
  BUILDING_CATALOG,
  DIFFICULTY_PRESETS,
  EVENT_CATALOG,
  MILESTONES,
  PARK_PROPS_CATALOG,
  POLICIES,
  POWER_LINE_COST,
  POWER_LINE_UPKEEP,
  ROAD_CATALOG,
  ZONE_CATALOG,
} from './catalog';
import { PROPS_BY_ID } from './propsCatalog';
import {
  computeLandTiles,
  getExternalCargoRailCells,
  getExternalHighwayCells,
  getExternalPassengerRailCells,
  getMapById,
  sampleNaturalElevation,
  sampleNaturalTree,
} from './maps';
import {
  AircraftCategory,
  AirportStats,
  AirportUpgradeState,
  BridgeStyle,
  BuildingType,
  CargoTrainCategory,
  CELL_WORLD_SIZE,
  CitizenActivityStats,
  CityBuilding,
  CityCustomization,
  CityDistrict,
  CityEvent,
  CityEventType,
  CityNotification,
  CityState,
  Difficulty,
  DisasterRiskLevel,
  GRID_SIZE,
  GridCell,
  HALF_WORLD,
  HistoryPoint,
  HudSnapshot,
  LandTileInfo,
  MapDefinition,
  ParkPropType,
  PlacedProp,
  PolicyState,
  PrestigeBreakdown,
  RailCargoStats,
  RoadType,
  SeasonType,
  TILE_CELLS,
  TILES_PER_SIDE,
  TrafficSettings,
  TrafficStats,
  VehicleCategory,
  WeatherForecastEntry,
  WeatherImpact,
  WeatherType,
  ZoneType,
} from './types';

export function cellKey(x: number, z: number): string {
  return `${x},${z}`;
}

export function tileKey(tx: number, tz: number): string {
  return `${tx},${tz}`;
}

export function cellToTile(x: number, z: number): [number, number] {
  return [Math.floor(x / TILE_CELLS), Math.floor(z / TILE_CELLS)];
}

export function defaultTrafficSettings(): TrafficSettings {
  return {
    speedLimit: 'normal',
    trafficLights: true,
    tollRoads: false,
    busPriority: false,
    parkingRestrictions: false,
    emergencyPriority: true,
    roadClosures: {},
  };
}

export function defaultCustomization(): CityCustomization {
  return {
    primaryColor: '#0284c7',
    accentColor: '#f59e0b',
    motto: 'Building Tomorrow Together',
    roadSurface: 'asphalt',
    streetSignStyle: 'modern',
    entranceStyle: 'standard',
  };
}

function emptyVehicleCounts(): Record<VehicleCategory, number> {
  return {
    car: 0,
    motorcycle: 0,
    bus: 0,
    taxi: 0,
    van: 0,
    truck: 0,
    garbage: 0,
    police: 0,
    ambulance: 0,
    fire: 0,
    construction: 0,
  };
}

function defaultTrafficStats(): TrafficStats {
  return {
    congestionPct: 0,
    avgTravelTimeMin: 6,
    trafficVolume: 0,
    accidentCount: 0,
    accidentCoords: [],
    publicTransportUsagePct: 0,
    rushHourActive: false,
    vehicleCounts: emptyVehicleCounts(),
    roadUsageByType: {},
  };
}

function defaultPrestige(): PrestigeBreakdown {
  return {
    total: 0,
    tier: 'Emerging Settlement',
    population: 0,
    economy: 0,
    happiness: 0,
    education: 0,
    health: 0,
    tourism: 0,
    transit: 0,
    environment: 0,
    safety: 0,
    infrastructure: 0,
    landmarks: 0,
  };
}

function defaultCitizenActivities(): CitizenActivityStats {
  return {
    working: 0,
    shopping: 0,
    inParks: 0,
    atSchool: 0,
    atHospital: 0,
    atWaterfront: 0,
    atLandmarks: 0,
    atEvents: 0,
    usingTransit: 0,
    recreationScore: 0,
  };
}

export function defaultAirportUpgrades(): AirportUpgradeState {
  return {
    terminalLevel: 1,
    runwayLevel: 1,
    gatesLevel: 1,
    parkingLevel: 1,
    cargoLevel: 1,
  };
}

function emptyAircraftCounts(): Record<AircraftCategory, number> {
  return {
    private: 0,
    regional: 0,
    medium: 0,
    international: 0,
    long_haul: 0,
    cargo: 0,
    emergency: 0,
  };
}

function emptyCargoTrainCounts(): Record<CargoTrainCategory, number> {
  return {
    short_freight: 0,
    long_freight: 0,
    container: 0,
    oil_tanker: 0,
    coal: 0,
    industrial: 0,
    construction: 0,
    agricultural: 0,
    mixed_freight: 0,
  };
}

function defaultAirportStats(): AirportStats {
  return {
    active: false,
    passengers: 0,
    aircraftMovements: 0,
    arrivals: 0,
    departures: 0,
    runwayCount: 0,
    runwayUsagePct: 0,
    terminalCount: 0,
    gateCount: 0,
    cargoVolume: 0,
    income: 0,
    expenses: 0,
    airportCapacity: 0,
    terminalCapacity: 0,
    parkingCapacity: 0,
    parkingOccupancyPct: 0,
    rating: 0,
    activeAircraftByType: emptyAircraftCounts(),
  };
}

function defaultRailCargoStats(): RailCargoStats {
  return {
    passengerConnected: false,
    cargoConnected: false,
    externalPassengerActive: true,
    externalCargoActive: true,
    passengerVolume: 0,
    cargoVolume: 0,
    trainFrequency: 0,
    freightCapacity: 0,
    income: 0,
    expenses: 0,
    freightFacilities: 0,
    activeCargoByType: emptyCargoTrainCounts(),
  };
}

interface ConstructionUndoSnapshot {
  roads: Record<string, RoadType>;
  bridges: Record<string, BridgeStyle>;
  zones: Record<string, ZoneType>;
  powerLines: Record<string, boolean>;
  buildings: CityBuilding[];
  props: PlacedProp[];
  terrainDeltas: Record<string, number>;
  treeOverrides: Record<string, boolean>;
  money: number;
}

export function createEmptyCityState(params: {
  name: string;
  mapId: string;
  difficulty: Difficulty;
  customBudget?: number;
  disastersEnabled: boolean;
  unlockAllTiles?: boolean;
}): CityState {
  const map = getMapById(params.mapId);
  const preset = DIFFICULTY_PRESETS[params.difficulty];
  const startingMoney =
    params.difficulty === 'sandbox'
      ? preset.startingMoney
      : params.customBudget && params.customBudget >= 10000
      ? params.customBudget
      : preset.startingMoney;

  const initialWeather: WeatherType =
    map.biome === 'snow' ? 'snow' : map.biome === 'desert' ? 'sunny' : 'sunny';
  const initialSeason: SeasonType = map.biome === 'snow' ? 'Winter' : 'Spring';

  const ownedTiles: string[] = [];
  if (params.difficulty === 'sandbox' && params.unlockAllTiles) {
    for (let tz = 0; tz < TILES_PER_SIDE; tz++) {
      for (let tx = 0; tx < TILES_PER_SIDE; tx++) {
        ownedTiles.push(tileKey(tx, tz));
      }
    }
  } else {
    ownedTiles.push(tileKey(map.startTile[0], map.startTile[1]));
  }

  // STRICT EMPTY MAP START:
  // Zero internal roads, zero zones, zero buildings!
  return {
    version: 2,
    id: `city_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: params.name.trim() || 'New Metropolis',
    mapId: map.id,
    difficulty: params.difficulty,
    disastersEnabled: params.disastersEnabled,
    createdAt: Date.now(),
    lastSavedAt: Date.now(),
    dayCount: 1,
    timeOfDay: 9.25,
    weather: initialWeather,
    autoWeather: true,
    season: initialSeason,
    simSpeed: 1,
    ownedTiles,
    terrainDeltas: {},
    treeOverrides: {},
    roads: {},
    bridges: {},
    roadSurfaces: {},
    powerLines: {},
    zones: {},
    buildings: [],
    economy: {
      money: startingMoney,
      taxRes: 9,
      taxCom: 9,
      taxInd: 9,
      taxOff: 9,
      loanBalance: 0,
      lastIncome: 0,
      lastExpenses: 0,
      lastNet: 0,
      breakdown: {
        resTax: 0,
        comTax: 0,
        indTax: 0,
        offTax: 0,
        resourceRevenue: 0,
        waterfrontRevenue: 0,
        eventRevenue: 0,
        tollRevenue: 0,
        transitRevenue: 0,
        tourismRevenue: 0,
        roadUpkeep: 0,
        buildingUpkeep: 0,
        policyUpkeep: 0,
        loanInterest: 0,
      },
    },
    policies: {
      freePublicTransit: false,
      cleanEnergyAct: false,
      recyclingDrive: false,
      educationBoost: false,
      tourismCampaign: false,
      industrialFilter: false,
    },
    stats: {
      population: 0,
      jobs: 0,
      employed: 0,
      unemploymentRate: 0,
      happiness: 75,
      health: 75,
      education: 40,
      safety: 75,
      environment: 95,
      trafficFlow: 100,
      tourists: 0,
      powerProduced: 0,
      powerConsumed: 0,
      waterProduced: 0,
      waterConsumed: 0,
      sewageCapacity: 0,
      sewageProduced: 0,
      garbageCapacity: 0,
      garbageProduced: 0,
      demandR: 65,
      demandC: 25,
      demandI: 45,
      milestoneIndex: params.difficulty === 'sandbox' ? MILESTONES.length - 1 : 0,
      avgLandValue: 50,
      prestige: 0,
      recreation: 0,
    },
    unlockedMilestone: params.difficulty === 'sandbox' ? MILESTONES.length - 1 : 0,
    trafficSettings: defaultTrafficSettings(),
    activeEvents: [],
    achievements: [],
    districts: [],
    customization: defaultCustomization(),
    history: [],
    tickCount: 0,
    props: [],
    airportUpgrades: defaultAirportUpgrades(),
  };
}

export class CitySimulation {
  public state: CityState;
  public map: MapDefinition;
  public grid: GridCell[][] = [];
  public tiles: LandTileInfo[] = [];
  public highwayConnected = false;

  public trafficStats: TrafficStats = defaultTrafficStats();
  public prestige: PrestigeBreakdown = defaultPrestige();
  public citizenActivities: CitizenActivityStats = defaultCitizenActivities();
  public airportStats: AirportStats = defaultAirportStats();
  public railCargoStats: RailCargoStats = defaultRailCargoStats();
  public weatherImpact: WeatherImpact = {
    tempC: 20,
    isColdWeather: false,
    electricityMult: 1,
    electricityDemandPct: 100,
    pedestrianMult: 1,
    pedestrianTrafficPct: 100,
    roadFlowMult: 1,
    solarPct: 100,
    windPct: 100,
    disasterRiskMult: 1,
    disasterRiskPct: 18,
    disasterRiskLevel: 'Low',
    disasterHazardLabel: 'Nominal Conditions',
    summary: 'Clear skies: optimal solar output and lively outdoor pedestrian activity.',
  };

  private externalHighwaySet = new Set<string>();
  private externalHighwayCells: Array<{ x: number; z: number }> = [];
  private externalPassRailSet = new Set<string>();
  private externalPassRailCells: Array<{ x: number; z: number }> = [];
  private externalCargoRailSet = new Set<string>();
  private externalCargoRailCells: Array<{ x: number; z: number }> = [];
  private buildingMap = new Map<string, CityBuilding>();
  private onNotify?: (n: CityNotification) => void;
  private onMilestone?: (milestoneIndex: number) => void;
  private onStructureChange?: () => void;
  private onTerrainChange?: () => void;

  private undoStack: ConstructionUndoSnapshot[] = [];
  private redoStack: ConstructionUndoSnapshot[] = [];
  private suppressUndoPush = false;

  constructor(
    state: CityState,
    callbacks?: {
      onNotify?: (n: CityNotification) => void;
      onMilestone?: (milestoneIndex: number) => void;
      onStructureChange?: () => void;
      onTerrainChange?: () => void;
    }
  ) {
    this.state = state;
    this.map = getMapById(state.mapId);
    this.hydrateV2Defaults();
    this.onNotify = callbacks?.onNotify;
    this.onMilestone = callbacks?.onMilestone;
    this.onStructureChange = callbacks?.onStructureChange;
    this.onTerrainChange = callbacks?.onTerrainChange;
    this.rebuildGridFromState();
    this.recomputeNetworksAndMetrics();
  }

  /**
   * Ensures legacy v1 saves hydrate all v2.1 expansion structures seamlessly without data loss.
   */
  private hydrateV2Defaults(): void {
    if (!this.state.bridges) this.state.bridges = {};
    if (!this.state.roadSurfaces) this.state.roadSurfaces = {};
    if (!this.state.powerLines) this.state.powerLines = {};
    if (!this.state.trafficSettings) {
      this.state.trafficSettings = defaultTrafficSettings();
    } else if (!this.state.trafficSettings.roadClosures) {
      this.state.trafficSettings.roadClosures = {};
    }
    if (!this.state.activeEvents) this.state.activeEvents = [];
    if (!this.state.achievements) this.state.achievements = [];
    if (!this.state.districts) this.state.districts = [];
    if (!this.state.customization) {
      this.state.customization = defaultCustomization();
    }
    if (!this.state.history) this.state.history = [];
    if (this.state.tickCount === undefined) this.state.tickCount = this.state.history.length;
    this.ensureWeatherForecast();
    if (this.state.economy.breakdown.waterfrontRevenue === undefined) {
      this.state.economy.breakdown.waterfrontRevenue = 0;
    }
    if (this.state.economy.breakdown.eventRevenue === undefined) {
      this.state.economy.breakdown.eventRevenue = 0;
    }
    if (this.state.economy.breakdown.tollRevenue === undefined) {
      this.state.economy.breakdown.tollRevenue = 0;
    }
    if (this.state.economy.breakdown.airportRevenue === undefined) {
      this.state.economy.breakdown.airportRevenue = 0;
    }
    if (this.state.economy.breakdown.railCargoRevenue === undefined) {
      this.state.economy.breakdown.railCargoRevenue = 0;
    }
    if (!this.state.props) this.state.props = [];
    if (!this.state.airportUpgrades) {
      this.state.airportUpgrades = defaultAirportUpgrades();
    }
  }

  private notify(title: string, message: string, kind: CityNotification['kind'] = 'info') {
    this.onNotify?.({
      id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      message,
      kind,
      timestamp: Date.now(),
    });
  }

  private captureUndoSnapshot(): ConstructionUndoSnapshot {
    return {
      roads: { ...this.state.roads },
      bridges: { ...(this.state.bridges ?? {}) },
      zones: { ...this.state.zones },
      powerLines: { ...(this.state.powerLines ?? {}) },
      buildings: this.state.buildings.map((b) => ({
        ...b,
        parkProps: b.parkProps ? [...b.parkProps] : undefined,
      })),
      props: (this.state.props ?? []).map((p) => ({ ...p })),
      terrainDeltas: { ...this.state.terrainDeltas },
      treeOverrides: { ...this.state.treeOverrides },
      money: this.state.economy.money,
    };
  }

  public pushUndoCheckpoint(): void {
    if (this.suppressUndoPush) return;
    if (this.undoStack.length >= 25) this.undoStack.shift();
    this.undoStack.push(this.captureUndoSnapshot());
    this.redoStack = [];
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public undo(): boolean {
    const prev = this.undoStack.pop();
    if (!prev) return false;
    this.redoStack.push(this.captureUndoSnapshot());
    this.applySnapshot(prev);
    return true;
  }

  public redo(): boolean {
    const next = this.redoStack.pop();
    if (!next) return false;
    this.undoStack.push(this.captureUndoSnapshot());
    this.applySnapshot(next);
    return true;
  }

  private applySnapshot(snap: ConstructionUndoSnapshot): void {
    this.state.roads = { ...snap.roads };
    this.state.bridges = { ...snap.bridges };
    this.state.zones = { ...snap.zones };
    this.state.powerLines = { ...snap.powerLines };
    this.state.buildings = snap.buildings.map((b) => ({
      ...b,
      parkProps: b.parkProps ? [...b.parkProps] : undefined,
    }));
    this.state.props = snap.props.map((p) => ({ ...p }));
    this.state.terrainDeltas = { ...snap.terrainDeltas };
    this.state.treeOverrides = { ...snap.treeOverrides };
    if (!this.isSandbox()) {
      this.state.economy.money = snap.money;
    }
    this.rebuildGridFromState();
    this.recomputeNetworksAndMetrics();
    this.onTerrainChange?.();
    this.onStructureChange?.();
  }

  public isSandbox(): boolean {
    return this.state.difficulty === 'sandbox';
  }

  public isUnlocked(requiredMilestone: number): boolean {
    return this.isSandbox() || this.state.unlockedMilestone >= requiredMilestone;
  }

  public isTileOwned(tx: number, tz: number): boolean {
    return this.state.ownedTiles.includes(tileKey(tx, tz));
  }

  public isCellOwned(x: number, z: number): boolean {
    if (x < 0 || z < 0 || x >= GRID_SIZE || z >= GRID_SIZE) return false;
    const [tx, tz] = cellToTile(x, z);
    return this.isTileOwned(tx, tz);
  }

  public getDistrictForCell(x: number, z: number): CityDistrict | undefined {
    const [tx, tz] = cellToTile(x, z);
    const tk = tileKey(tx, tz);
    return (this.state.districts ?? []).find((d) => d.tiles.includes(tk));
  }

  public canPurchaseTile(tx: number, tz: number): boolean {
    if (tx < 0 || tz < 0 || tx >= TILES_PER_SIDE || tz >= TILES_PER_SIDE) return false;
    if (this.isTileOwned(tx, tz)) return false;
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    return dirs.some(([dx, dz]) => this.isTileOwned(tx + dx, tz + dz));
  }

  public getTileInfo(tx: number, tz: number): LandTileInfo | undefined {
    return this.tiles.find((t) => t.tx === tx && t.tz === tz);
  }

  public purchaseTile(tx: number, tz: number): { ok: boolean; reason?: string } {
    const info = this.getTileInfo(tx, tz);
    if (!info) return { ok: false, reason: 'Invalid land tile.' };
    if (info.owned) return { ok: false, reason: 'You already own this tile.' };
    if (!this.canPurchaseTile(tx, tz)) {
      return { ok: false, reason: 'Tile must border your owned city territory.' };
    }
    if (!this.isSandbox() && this.state.economy.money < info.price) {
      return { ok: false, reason: `Requires $${info.price.toLocaleString()}.` };
    }
    if (!this.isSandbox()) {
      this.state.economy.money -= info.price;
    }
    this.state.ownedTiles.push(tileKey(tx, tz));
    this.tiles = computeLandTiles(this.map, new Set(this.state.ownedTiles));
    this.notify(
      'Territory Expanded',
      `Purchased land sector (${tx + 1}, ${tz + 1}) for $${info.price.toLocaleString()}.`,
      'success'
    );
    this.onStructureChange?.();
    return { ok: true };
  }

  public rebuildGridFromState(): void {
    this.externalHighwayCells = getExternalHighwayCells(this.map);
    this.externalHighwaySet = new Set(this.externalHighwayCells.map((c) => cellKey(c.x, c.z)));
    this.externalPassRailCells = getExternalPassengerRailCells(this.map);
    this.externalPassRailSet = new Set(this.externalPassRailCells.map((c) => cellKey(c.x, c.z)));
    this.externalCargoRailCells = getExternalCargoRailCells(this.map);
    this.externalCargoRailSet = new Set(this.externalCargoRailCells.map((c) => cellKey(c.x, c.z)));

    this.buildingMap.clear();
    for (const b of this.state.buildings) {
      this.buildingMap.set(b.id, b);
    }

    this.grid = [];
    for (let z = 0; z < GRID_SIZE; z++) {
      const row: GridCell[] = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        const key = cellKey(x, z);
        const wx = (x + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
        const wz = (z + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
        const delta = this.state.terrainDeltas[key] ?? 0;
        const elev = Math.max(0.1, sampleNaturalElevation(this.map, wx, wz) + delta);
        const isWater = elev < this.map.waterLevel;
        const isExtHwy = this.externalHighwaySet.has(key);
        const isExtPassRail = this.externalPassRailSet.has(key);
        const isExtCargoRail = this.externalCargoRailSet.has(key);
        const isExtCorridor = isExtHwy || isExtPassRail || isExtCargoRail;
        const road: RoadType | null = isExtHwy
          ? 'highway'
          : isExtPassRail
          ? 'rail'
          : isExtCargoRail
          ? 'rail_cargo'
          : this.state.roads[key] ?? null;
        const bridgeStyle = this.state.bridges?.[key] ?? (road && isWater ? (road === 'rail' || road === 'rail_cargo' ? 'railway_bridge' : 'beam') : null);
        const hasPowerLine = !!(this.state.powerLines && this.state.powerLines[key]);
        const zone = this.state.zones[key] ?? null;
        const naturalTree = sampleNaturalTree(this.map, x, z, elev);
        const hasTree =
          road || zone || isWater || hasPowerLine
            ? false
            : this.state.treeOverrides[key] !== undefined
            ? this.state.treeOverrides[key]
            : naturalTree;

        row.push({
          x,
          z,
          elevation: elev,
          isWater,
          hasTree,
          road,
          bridgeStyle,
          hasPowerLine,
          isExternalHighway: isExtCorridor,
          zone,
          buildingId: null,
          connectedToHighway: isExtHwy,
          hasPower: false,
          hasWater: false,
          landValue: 50,
          pollution: 0,
          traffic: 0,
          serviceScore: 0,
        });
      }
      this.grid.push(row);
    }

    for (const b of this.state.buildings) {
      for (let dz = 0; dz < b.sizeZ; dz++) {
        for (let dx = 0; dx < b.sizeX; dx++) {
          const cx = b.x + dx;
          const cz = b.z + dz;
          if (cx >= 0 && cz >= 0 && cx < GRID_SIZE && cz < GRID_SIZE) {
            this.grid[cz][cx].buildingId = b.id;
            this.grid[cz][cx].hasTree = false;
          }
        }
      }
    }

    this.tiles = computeLandTiles(this.map, new Set(this.state.ownedTiles));
  }

  public getCell(x: number, z: number): GridCell | null {
    if (x < 0 || z < 0 || x >= GRID_SIZE || z >= GRID_SIZE) return null;
    return this.grid[z][x];
  }

  public getBuildingById(id: string | null): CityBuilding | undefined {
    if (!id) return undefined;
    return this.buildingMap.get(id);
  }

  public isValleyCell(x: number, z: number): boolean {
    const c = this.getCell(x, z);
    if (!c || c.isWater) return false;
    const n1 = this.getCell(x - 1, z);
    const n2 = this.getCell(x + 1, z);
    const n3 = this.getCell(x, z - 1);
    const n4 = this.getCell(x, z + 1);
    const avgAround =
      ((n1?.elevation ?? c.elevation) +
        (n2?.elevation ?? c.elevation) +
        (n3?.elevation ?? c.elevation) +
        (n4?.elevation ?? c.elevation)) /
      4;
    return avgAround - c.elevation > 0.75;
  }

  public hasAdjacentRoad(x: number, z: number, sizeX = 1, sizeZ = 1): boolean {
    for (let dz = 0; dz < sizeZ; dz++) {
      for (let dx = 0; dx < sizeX; dx++) {
        const cx = x + dx;
        const cz = z + dz;
        const neighbors = [
          [cx + 1, cz],
          [cx - 1, cz],
          [cx, cz + 1],
          [cx, cz - 1],
        ];
        for (const [nx, nz] of neighbors) {
          const c = this.getCell(nx, nz);
          if (c && c.road && c.road !== 'rail' && c.road !== 'rail_cargo') return true;
        }
      }
    }
    return false;
  }

  public hasAdjacentWater(x: number, z: number, sizeX = 1, sizeZ = 1): boolean {
    for (let dz = -1; dz <= sizeZ; dz++) {
      for (let dx = -1; dx <= sizeX; dx++) {
        const c = this.getCell(x + dx, z + dz);
        if (c && c.isWater) return true;
      }
    }
    return false;
  }

  private resolveBridgeStyle(
    roadType: RoadType,
    requested?: BridgeStyle
  ): { style: BridgeStyle; error?: string } {
    if (roadType === 'rail' || roadType === 'rail_cargo') {
      return { style: 'railway_bridge' };
    }
    if (roadType === 'road_pedestrian' || roadType === 'road_bicycle') {
      if (requested && requested !== 'pedestrian_bridge' && requested !== 'arch' && requested !== 'beam') {
        return { style: 'pedestrian_bridge' };
      }
      return { style: requested ?? 'pedestrian_bridge' };
    }
    const chosen = requested ?? (roadType === 'highway' ? 'highway_bridge' : 'beam');
    const bDef = BRIDGE_CATALOG.find((b) => b.style === chosen);
    if (!bDef) return { style: 'beam' };
    if (bDef.railOnly) {
      return { style: 'beam', error: 'Railway Truss Bridge is for railway tracks only.' };
    }
    if (bDef.pedestrianOnly) {
      return { style: 'beam', error: 'Pedestrian Footbridge is for pedestrian/bicycle streets only.' };
    }
    if (!this.isUnlocked(bDef.unlockMilestone)) {
      return {
        style: 'beam',
        error: `${bDef.name} unlocks at ${MILESTONES[bDef.unlockMilestone].name}.`,
      };
    }
    return { style: chosen };
  }

  public estimateRoadCellCost(
    x: number,
    z: number,
    roadType: RoadType,
    bridgeStyle?: BridgeStyle
  ): { cost: number; valid: boolean; reason?: string; usesBridge: boolean; resolvedBridge: BridgeStyle | null } {
    const cell = this.getCell(x, z);
    if (!cell) return { cost: 0, valid: false, reason: 'Out of bounds.', usesBridge: false, resolvedBridge: null };
    if (cell.isExternalHighway) return { cost: 0, valid: false, reason: 'External highway.', usesBridge: false, resolvedBridge: null };
    if (!this.isCellOwned(x, z)) return { cost: 0, valid: false, reason: 'Outside owned land.', usesBridge: false, resolvedBridge: null };
    if (cell.buildingId) return { cost: 0, valid: false, reason: 'Building in the way.', usesBridge: false, resolvedBridge: null };

    const catalog = ROAD_CATALOG.find((r) => r.type === roadType);
    if (!catalog) return { cost: 0, valid: false, usesBridge: false, resolvedBridge: null };
    if (!this.isUnlocked(catalog.unlockMilestone)) {
      return {
        cost: 0,
        valid: false,
        reason: `Unlocks at ${MILESTONES[catalog.unlockMilestone].name}.`,
        usesBridge: false,
        resolvedBridge: null,
      };
    }

    // Prevent steep cliff collisions for non-tunnel/non-elevated roads
    if (!catalog.isUnderground && !catalog.isElevated && cell.elevation > 9.4) {
      return { cost: 0, valid: false, reason: 'Terrain too steep — use Tunnel or flatten.', usesBridge: false, resolvedBridge: null };
    }

    const needsBridge = (cell.isWater || this.isValleyCell(x, z)) && !catalog.isUnderground;
    let resolvedBridge: BridgeStyle | null = null;
    let bridgeMult = 1.0;

    if (needsBridge) {
      const br = this.resolveBridgeStyle(roadType, bridgeStyle);
      if (br.error) {
        return { cost: 0, valid: false, reason: br.error, usesBridge: true, resolvedBridge: null };
      }
      resolvedBridge = br.style;
      const bDef = BRIDGE_CATALOG.find((b) => b.style === resolvedBridge);
      bridgeMult = bDef?.costMultiplier ?? 2.2;
    }

    if (cell.road === roadType && cell.bridgeStyle === resolvedBridge) {
      return { cost: 0, valid: false, usesBridge: needsBridge, resolvedBridge };
    }

    let rawCost = Math.round(catalog.cost * bridgeMult);
    // Road upgrade/replacement discount if replacing an existing road
    if (cell.road) {
      const oldDef = ROAD_CATALOG.find((r) => r.type === cell.road);
      const credit = Math.round((oldDef?.cost ?? 0) * 0.55);
      rawCost = Math.max(20, rawCost - credit);
    }

    return {
      cost: this.isSandbox() ? 0 : rawCost,
      valid: true,
      usesBridge: needsBridge,
      resolvedBridge,
    };
  }

  public placeRoad(
    x: number,
    z: number,
    roadType: RoadType,
    bridgeStyle?: BridgeStyle,
    recordUndo = true
  ): { ok: boolean; reason?: string } {
    const est = this.estimateRoadCellCost(x, z, roadType, bridgeStyle);
    if (!est.valid) return { ok: false, reason: est.reason };
    const cell = this.getCell(x, z)!;

    if (!this.isSandbox() && this.state.economy.money < est.cost) {
      return { ok: false, reason: `Need $${est.cost.toLocaleString()}.` };
    }
    if (recordUndo) this.pushUndoCheckpoint();
    if (!this.isSandbox()) {
      this.state.economy.money -= est.cost;
    }

    const key = cellKey(x, z);
    this.state.roads[key] = roadType;
    if (!this.state.bridges) this.state.bridges = {};
    if (est.usesBridge && est.resolvedBridge) {
      this.state.bridges[key] = est.resolvedBridge;
    } else {
      delete this.state.bridges[key];
    }
    delete this.state.zones[key];
    this.state.treeOverrides[key] = false;
    cell.road = roadType;
    cell.bridgeStyle = est.usesBridge ? est.resolvedBridge : null;
    cell.zone = null;
    cell.hasTree = false;

    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true };
  }

  public upgradeRoadAt(x: number, z: number): { ok: boolean; reason?: string } {
    const cell = this.getCell(x, z);
    if (!cell || !cell.road) return { ok: false, reason: 'No road at this location.' };
    const rDef = ROAD_CATALOG.find((r) => r.type === cell.road);
    if (!rDef?.upgradeTo) return { ok: false, reason: 'Road is already at its top tier.' };
    return this.placeRoad(x, z, rDef.upgradeTo, cell.bridgeStyle ?? undefined, true);
  }

  public toggleRoadClosure(x: number, z: number): { ok: boolean; closed: boolean } {
    const cell = this.getCell(x, z);
    if (!cell || !cell.road || cell.isExternalHighway) return { ok: false, closed: false };
    if (!this.state.trafficSettings) this.state.trafficSettings = defaultTrafficSettings();
    const key = cellKey(x, z);
    const next = !this.state.trafficSettings.roadClosures[key];
    if (next) this.state.trafficSettings.roadClosures[key] = true;
    else delete this.state.trafficSettings.roadClosures[key];
    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true, closed: next };
  }

  public placePowerLine(x: number, z: number, recordUndo = true): { ok: boolean; reason?: string } {
    const cell = this.getCell(x, z);
    if (!cell) return { ok: false, reason: 'Out of bounds.' };
    if (cell.isExternalHighway) return { ok: false, reason: 'Cannot build pylon on external highway.' };
    if (!this.isCellOwned(x, z)) return { ok: false, reason: 'Purchase this land tile first.' };
    if (cell.buildingId) return { ok: false, reason: 'Cannot place pylon directly on a building.' };
    if (cell.hasPowerLine) return { ok: false };

    const cost = cell.isWater ? Math.round(POWER_LINE_COST * 1.6) : POWER_LINE_COST;
    if (!this.isSandbox() && this.state.economy.money < cost) {
      return { ok: false, reason: `Need $${cost}.` };
    }
    if (recordUndo) this.pushUndoCheckpoint();
    if (!this.isSandbox()) {
      this.state.economy.money -= cost;
    }

    if (!this.state.powerLines) this.state.powerLines = {};
    const key = cellKey(x, z);
    this.state.powerLines[key] = true;
    this.state.treeOverrides[key] = false;
    cell.hasPowerLine = true;
    cell.hasTree = false;

    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true };
  }

  public paintZone(x: number, z: number, zoneType: ZoneType | 'dezone', recordUndo = true): { ok: boolean; reason?: string } {
    const cell = this.getCell(x, z);
    if (!cell) return { ok: false };
    if (!this.isCellOwned(x, z)) return { ok: false, reason: 'Purchase this land tile first.' };
    if (cell.road || cell.isWater) return { ok: false };

    const key = cellKey(x, z);
    if (zoneType === 'dezone') {
      if (!cell.zone) return { ok: false };
      if (recordUndo) this.pushUndoCheckpoint();
      delete this.state.zones[key];
      cell.zone = null;
      this.onStructureChange?.();
      return { ok: true };
    }

    const zDef = ZONE_CATALOG.find((zItem) => zItem.type === zoneType);
    if (!zDef) return { ok: false };
    if (!this.isUnlocked(zDef.unlockMilestone)) {
      return { ok: false, reason: `Unlocks at ${MILESTONES[zDef.unlockMilestone].name}.` };
    }

    if (cell.buildingId) {
      const existing = this.getBuildingById(cell.buildingId);
      if (existing && !existing.type.startsWith('zoned_')) {
        return { ok: false };
      }
    }
    if (cell.zone === zoneType) return { ok: false };

    if (!this.isSandbox() && this.state.economy.money < zDef.cost) {
      return { ok: false, reason: `Need $${zDef.cost}.` };
    }
    if (recordUndo) this.pushUndoCheckpoint();
    if (!this.isSandbox()) {
      this.state.economy.money -= zDef.cost;
    }

    this.state.zones[key] = zoneType;
    this.state.treeOverrides[key] = false;
    cell.zone = zoneType;
    cell.hasTree = false;
    this.onStructureChange?.();
    return { ok: true };
  }

  public canPlaceBuilding(x: number, z: number, type: BuildingType): { ok: boolean; reason?: string } {
    const def = BUILDING_CATALOG[type];
    if (!def) return { ok: false, reason: 'Unknown building.' };
    if (!this.isUnlocked(def.unlockMilestone)) {
      return { ok: false, reason: `Unlocks at ${MILESTONES[def.unlockMilestone].name}.` };
    }
    if (!this.isSandbox() && this.state.economy.money < def.cost) {
      return { ok: false, reason: `Requires $${def.cost.toLocaleString()}.` };
    }
    for (let dz = 0; dz < def.sizeZ; dz++) {
      for (let dx = 0; dx < def.sizeX; dx++) {
        const cx = x + dx;
        const cz = z + dz;
        const c = this.getCell(cx, cz);
        if (!c) return { ok: false, reason: 'Out of map bounds.' };
        if (!this.isCellOwned(cx, cz)) return { ok: false, reason: 'Outside owned territory.' };
        if (c.isWater) return { ok: false, reason: 'Cannot build directly on deep water.' };
        if (c.road) return { ok: false, reason: 'Clear road first.' };
        if (c.buildingId) return { ok: false, reason: 'Space already occupied.' };
      }
    }
    if (def.requiresWaterfront && !this.hasAdjacentWater(x, z, def.sizeX, def.sizeZ)) {
      return { ok: false, reason: 'Must be placed next to water (river, lake, or coast).' };
    }
    if (def.requiresRoad && !this.hasAdjacentRoad(x, z, def.sizeX, def.sizeZ)) {
      return { ok: false, reason: 'Must be placed beside a road.' };
    }
    return { ok: true };
  }

  public placeBuilding(x: number, z: number, type: BuildingType, rotation = 0): { ok: boolean; reason?: string } {
    const check = this.canPlaceBuilding(x, z, type);
    if (!check.ok) return check;
    const def = BUILDING_CATALOG[type];

    this.pushUndoCheckpoint();
    if (!this.isSandbox()) {
      this.state.economy.money -= def.cost;
    }

    const building: CityBuilding = {
      id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      x,
      z,
      sizeX: def.sizeX,
      sizeZ: def.sizeZ,
      level: 1,
      rotation: rotation % 4,
      variant: Math.floor(Math.random() * 1000),
      residents: 0,
      jobs:
        def.jobs ??
        (def.category === 'services' || def.category === 'transit'
          ? 14
          : def.category === 'utilities'
          ? 8
          : 4),
      happiness: 85,
      powered: true,
      watered: true,
      onFire: false,
      damaged: false,
      createdAt: Date.now(),
      parkProps: def.category === 'parks' ? [] : undefined,
      visitors: 0,
    };

    this.state.buildings.push(building);
    this.buildingMap.set(building.id, building);
    for (let dz = 0; dz < def.sizeZ; dz++) {
      for (let dx = 0; dx < def.sizeX; dx++) {
        const cx = x + dx;
        const cz = z + dz;
        const key = cellKey(cx, cz);
        delete this.state.zones[key];
        if (this.state.powerLines) delete this.state.powerLines[key];
        this.state.treeOverrides[key] = false;
        this.grid[cz][cx].zone = null;
        this.grid[cz][cx].hasPowerLine = false;
        this.grid[cz][cx].hasTree = false;
        this.grid[cz][cx].buildingId = building.id;
      }
    }

    if (type === 'animus_tower') {
      this.notify(
        'ANIMUS TOWER Completed!',
        'The futuristic megastructure now crowns your skyline — boosting prestige, jobs & global tourism!',
        'success'
      );
    }

    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true };
  }

  public toggleParkProp(buildingId: string, prop: ParkPropType): { ok: boolean; reason?: string } {
    const b = this.getBuildingById(buildingId);
    if (!b) return { ok: false, reason: 'Park not found.' };
    const def = BUILDING_CATALOG[b.type];
    if (!def || def.category !== 'parks') {
      return { ok: false, reason: 'Only parks and green spaces can be customized.' };
    }
    const pDef = PARK_PROPS_CATALOG.find((p) => p.type === prop);
    if (!pDef) return { ok: false, reason: 'Unknown park feature.' };

    if (!b.parkProps) b.parkProps = [];
    const existsIdx = b.parkProps.indexOf(prop);
    if (existsIdx >= 0) {
      this.pushUndoCheckpoint();
      b.parkProps.splice(existsIdx, 1);
      if (!this.isSandbox()) {
        this.state.economy.money += Math.round(pDef.cost * 0.45);
      }
      this.recomputeNetworksAndMetrics();
      this.onStructureChange?.();
      return { ok: true };
    }

    if (!this.isSandbox() && this.state.economy.money < pDef.cost) {
      return { ok: false, reason: `Needs $${pDef.cost.toLocaleString()}.` };
    }
    this.pushUndoCheckpoint();
    if (!this.isSandbox()) {
      this.state.economy.money -= pDef.cost;
    }
    b.parkProps.push(prop);
    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true };
  }

  // =========================================================================
  // 160-PROP PLACEABLE 3D PROPS SYSTEM & AIRPORT FACILITY UPGRADES
  // =========================================================================

  public canPlaceProp(x: number, z: number, propId: string): { ok: boolean; reason?: string } {
    const def = PROPS_BY_ID[propId];
    if (!def) return { ok: false, reason: 'Unknown prop.' };
    const c = this.getCell(x, z);
    if (!c) return { ok: false, reason: 'Out of map bounds.' };
    if (!this.isCellOwned(x, z)) return { ok: false, reason: 'Purchase this land tile first.' };
    if (c.isExternalHighway) return { ok: false, reason: 'Cannot block external corridors.' };
    if (c.road) return { ok: false, reason: 'Cannot block active road or railway lanes.' };
    if (c.buildingId) {
      const b = this.getBuildingById(c.buildingId);
      const bDef = b ? BUILDING_CATALOG[b.type] : undefined;
      // Prevent placing props on runways or solid structures; allow decorating parks/taxiways/plazas!
      const allowOnBuilding =
        b?.type === 'airport_taxiway' ||
        bDef?.category === 'parks' ||
        b?.type === 'waterfront_promenade' ||
        b?.type === 'boardwalk' ||
        b?.type === 'beachfront';
      if (!allowOnBuilding) {
        return { ok: false, reason: 'Cannot obstruct building or runway footprint.' };
      }
    }
    if (c.isWater && def.category !== 'waterfront') {
      return { ok: false, reason: 'Only waterfront & marina props can be placed on water.' };
    }
    if (!this.isSandbox() && this.state.economy.money < def.cost) {
      return { ok: false, reason: `Needs $${def.cost}.` };
    }
    const existingHere = (this.state.props ?? []).filter((p) => p.x === x && p.z === z).length;
    if (existingHere >= 3) {
      return { ok: false, reason: 'Cell already has maximum props (3).' };
    }
    return { ok: true };
  }

  public placeProp(
    x: number,
    z: number,
    propId: string,
    rotation = 0
  ): { ok: boolean; reason?: string; prop?: PlacedProp } {
    const check = this.canPlaceProp(x, z, propId);
    if (!check.ok) return check;
    const def = PROPS_BY_ID[propId]!;

    this.pushUndoCheckpoint();
    if (!this.isSandbox()) {
      this.state.economy.money -= def.cost;
    }
    if (!this.state.props) this.state.props = [];
    const existingHere = this.state.props.filter((p) => p.x === x && p.z === z).length;
    const offsets: Array<[number, number]> = [
      [0, 0],
      [-0.42, -0.35],
      [0.42, 0.35],
    ];
    const [ox, oz] = offsets[existingHere % offsets.length];
    const prop: PlacedProp = {
      id: `pr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      propId,
      x,
      z,
      offsetX: ox,
      offsetZ: oz,
      rotation: ((rotation % 8) + 8) % 8,
    };
    this.state.props.push(prop);
    const cell = this.getCell(x, z);
    if (cell && cell.hasTree) {
      cell.hasTree = false;
      this.state.treeOverrides[cellKey(x, z)] = false;
    }
    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true, prop };
  }

  public rotateProp(propId: string): boolean {
    const p = (this.state.props ?? []).find((item) => item.id === propId);
    if (!p) return false;
    p.rotation = (p.rotation + 1) % 8;
    this.onStructureChange?.();
    return true;
  }

  public removeProp(propId: string): { ok: boolean; refund: number } {
    if (!this.state.props) return { ok: false, refund: 0 };
    const idx = this.state.props.findIndex((p) => p.id === propId);
    if (idx < 0) return { ok: false, refund: 0 };
    this.pushUndoCheckpoint();
    const removed = this.state.props.splice(idx, 1)[0];
    const def = PROPS_BY_ID[removed.propId];
    const refund = Math.round((def?.cost ?? 30) * 0.5);
    if (!this.isSandbox()) {
      this.state.economy.money += refund;
    }
    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true, refund };
  }

  public getPropAtCell(x: number, z: number): PlacedProp | undefined {
    const list = (this.state.props ?? []).filter((p) => p.x === x && p.z === z);
    return list[list.length - 1];
  }

  public upgradeAirportFacility(
    key: keyof AirportUpgradeState
  ): { ok: boolean; reason?: string } {
    if (!this.state.airportUpgrades) {
      this.state.airportUpgrades = defaultAirportUpgrades();
    }
    const current = this.state.airportUpgrades[key];
    if (current >= 5) return { ok: false, reason: 'Already upgraded to Level 5 (Maximum).' };
    const cfg = AIRPORT_UPGRADE_CONFIG.find((c) => c.key === key);
    if (!cfg) return { ok: false, reason: 'Unknown upgrade.' };
    const cost = cfg.baseCost * current;
    if (!this.isSandbox() && this.state.economy.money < cost) {
      return { ok: false, reason: `Needs $${cost.toLocaleString()}.` };
    }
    if (!this.isSandbox()) {
      this.state.economy.money -= cost;
    }
    this.state.airportUpgrades[key] = current + 1;
    this.notify(
      'Airport Upgraded',
      `${cfg.name} upgraded to Level ${current + 1}!`,
      'success'
    );
    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true };
  }

  public bulldozeCell(x: number, z: number, recordUndo = true): { ok: boolean; refund: number } {
    const cell = this.getCell(x, z);
    if (!cell || !this.isCellOwned(x, z)) return { ok: false, refund: 0 };
    if (cell.isExternalHighway) return { ok: false, refund: 0 };

    const propsHere = (this.state.props ?? []).filter((p) => p.x === x && p.z === z);
    const hasTarget = !!(
      cell.buildingId ||
      cell.hasPowerLine ||
      cell.road ||
      cell.zone ||
      cell.hasTree ||
      propsHere.length > 0
    );
    if (!hasTarget) return { ok: false, refund: 0 };
    if (recordUndo) this.pushUndoCheckpoint();

    let refund = 0;
    if (propsHere.length > 0 && !cell.buildingId && !cell.road) {
      for (const p of propsHere) {
        const pDef = PROPS_BY_ID[p.propId];
        refund += Math.round((pDef?.cost ?? 30) * 0.5);
      }
      this.state.props = (this.state.props ?? []).filter((p) => !(p.x === x && p.z === z));
    } else if (cell.buildingId) {
      const b = this.getBuildingById(cell.buildingId);
      if (b) {
        const def = BUILDING_CATALOG[b.type];
        refund = Math.round((def?.cost ?? 0) * 0.45);
        for (let dz = 0; dz < b.sizeZ; dz++) {
          for (let dx = 0; dx < b.sizeX; dx++) {
            const c2 = this.getCell(b.x + dx, b.z + dz);
            if (c2) c2.buildingId = null;
          }
        }
        this.state.buildings = this.state.buildings.filter((item) => item.id !== b.id);
        this.buildingMap.delete(b.id);
      }
    } else if (cell.hasPowerLine) {
      refund = Math.round(POWER_LINE_COST * 0.4);
      if (this.state.powerLines) delete this.state.powerLines[cellKey(x, z)];
      cell.hasPowerLine = false;
    } else if (cell.road) {
      const rDef = ROAD_CATALOG.find((r) => r.type === cell.road);
      refund = Math.round((rDef?.cost ?? 20) * 0.4);
      const k = cellKey(x, z);
      delete this.state.roads[k];
      if (this.state.bridges) delete this.state.bridges[k];
      if (this.state.trafficSettings?.roadClosures) delete this.state.trafficSettings.roadClosures[k];
      cell.road = null;
      cell.bridgeStyle = null;
    } else if (cell.zone) {
      delete this.state.zones[cellKey(x, z)];
      cell.zone = null;
    } else if (cell.hasTree) {
      this.state.treeOverrides[cellKey(x, z)] = false;
      cell.hasTree = false;
    }

    if (!this.isSandbox() && refund > 0) {
      this.state.economy.money += refund;
    }

    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true, refund };
  }

  public upgradeBuilding(buildingId: string): { ok: boolean; reason?: string } {
    const b = this.getBuildingById(buildingId);
    if (!b) return { ok: false, reason: 'Building not found.' };
    if (b.damaged || b.onFire) {
      const repairCost = 600;
      if (!this.isSandbox() && this.state.economy.money < repairCost) {
        return { ok: false, reason: `Repair needs $${repairCost}.` };
      }
      if (!this.isSandbox()) this.state.economy.money -= repairCost;
      b.damaged = false;
      b.onFire = false;
      this.onStructureChange?.();
      return { ok: true };
    }
    if (b.level >= 3) return { ok: false, reason: 'Already at maximum architectural level.' };
    const cost = b.level === 1 ? 1500 : 4000;
    if (!this.isSandbox() && this.state.economy.money < cost) {
      return { ok: false, reason: `Upgrade requires $${cost.toLocaleString()}.` };
    }
    this.pushUndoCheckpoint();
    if (!this.isSandbox()) this.state.economy.money -= cost;

    b.level = (b.level + 1) as 2 | 3;
    if (b.type.startsWith('zoned_res_')) {
      b.type = `zoned_res_${b.level}` as BuildingType;
      b.residents = b.level === 2 ? 28 : 72;
    } else if (b.type.startsWith('zoned_com_')) {
      b.type = `zoned_com_${b.level}` as BuildingType;
      b.jobs = b.level === 2 ? 24 : 60;
    } else if (b.type.startsWith('zoned_ind_')) {
      b.type = `zoned_ind_${b.level}` as BuildingType;
      b.jobs = b.level === 2 ? 28 : 64;
    } else if (b.type.startsWith('zoned_off_')) {
      b.type = `zoned_off_${b.level}` as BuildingType;
      b.jobs = b.level === 2 ? 32 : 84;
    } else {
      b.jobs = Math.round(b.jobs * 1.35);
    }

    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true };
  }

  public applyTerrainBrush(
    cx: number,
    cz: number,
    brush: 'raise' | 'lower' | 'flatten' | 'plant_trees' | 'clear_trees',
    radius: number,
    recordUndo = true
  ): boolean {
    const center = this.getCell(cx, cz);
    if (!center || !this.isCellOwned(cx, cz)) return false;

    if (recordUndo) {
      this.pushUndoCheckpoint();
    }

    let changed = false;
    const targetElev = center.elevation;
    for (let dz = -radius + 1; dz <= radius - 1; dz++) {
      for (let dx = -radius + 1; dx <= radius - 1; dx++) {
        const dist = Math.hypot(dx, dz);
        if (dist > radius - 0.35) continue;
        const x = cx + dx;
        const z = cz + dz;
        const c = this.getCell(x, z);
        if (!c || !this.isCellOwned(x, z) || c.isExternalHighway) continue;
        const key = cellKey(x, z);

        if (brush === 'plant_trees') {
          if (!c.isWater && !c.road && !c.buildingId && !c.zone && !c.hasTree) {
            c.hasTree = true;
            this.state.treeOverrides[key] = true;
            changed = true;
          }
        } else if (brush === 'clear_trees') {
          if (c.hasTree) {
            c.hasTree = false;
            this.state.treeOverrides[key] = false;
            changed = true;
          }
        } else {
          if (c.buildingId || c.road) continue;
          const falloff = Math.max(0.25, 1 - dist / Math.max(1, radius));
          const wx = (x + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
          const wz = (z + 0.5) * CELL_WORLD_SIZE - HALF_WORLD;
          const base = sampleNaturalElevation(this.map, wx, wz);
          const curDelta = this.state.terrainDeltas[key] ?? 0;
          let nextElev = base + curDelta;
          if (brush === 'raise') nextElev = Math.min(11, nextElev + 0.55 * falloff);
          else if (brush === 'lower') nextElev = Math.max(0.2, nextElev - 0.55 * falloff);
          else if (brush === 'flatten') nextElev = nextElev + (targetElev - nextElev) * 0.65 * falloff;

          this.state.terrainDeltas[key] = +(nextElev - base).toFixed(2);
          c.elevation = nextElev;
          c.isWater = nextElev < this.map.waterLevel;
          if (c.isWater) {
            c.hasTree = false;
            this.state.treeOverrides[key] = false;
          }
          changed = true;
        }
      }
    }

    if (changed) {
      if (!this.isSandbox()) {
        this.state.economy.money = Math.max(0, this.state.economy.money - 45);
      }
      this.onTerrainChange?.();
      this.onStructureChange?.();
    }
    return changed;
  }

  public undoTerrain(): boolean {
    return this.undo();
  }

  public takeLoan(amount: number): boolean {
    if (this.isSandbox()) return false;
    if (this.state.economy.loanBalance + amount > 250000) return false;
    this.state.economy.loanBalance += amount;
    this.state.economy.money += amount;
    this.notify('Municipal Bond Issued', `Received $${amount.toLocaleString()} in city treasury funds.`, 'info');
    return true;
  }

  public repayLoan(amount: number): boolean {
    const pay = Math.min(amount, this.state.economy.loanBalance);
    if (pay <= 0 || this.state.economy.money < pay) return false;
    this.state.economy.loanBalance -= pay;
    this.state.economy.money -= pay;
    this.notify('Debt Reduced', `Repaid $${pay.toLocaleString()} of municipal debt.`, 'success');
    return true;
  }

  public togglePolicy(key: keyof PolicyState): void {
    this.state.policies[key] = !this.state.policies[key];
    this.recomputeNetworksAndMetrics();
  }

  public setTaxRate(zone: 'res' | 'com' | 'ind' | 'off', value: number): void {
    const clamped = Math.max(5, Math.min(20, Math.round(value)));
    if (zone === 'res') this.state.economy.taxRes = clamped;
    if (zone === 'com') this.state.economy.taxCom = clamped;
    if (zone === 'ind') this.state.economy.taxInd = clamped;
    if (zone === 'off') this.state.economy.taxOff = clamped;
  }

  public updateTrafficSettings(patch: Partial<TrafficSettings>): void {
    if (!this.state.trafficSettings) this.state.trafficSettings = defaultTrafficSettings();
    this.state.trafficSettings = {
      ...this.state.trafficSettings,
      ...patch,
      roadClosures: patch.roadClosures ?? this.state.trafficSettings.roadClosures,
    };
    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
  }

  public updateCustomization(patch: Partial<CityCustomization>): void {
    if (!this.state.customization) this.state.customization = defaultCustomization();
    this.state.customization = {
      ...this.state.customization,
      ...patch,
    };
    this.onStructureChange?.();
  }

  public setCityName(name: string): void {
    const clean = name.trim();
    if (clean.length > 0) {
      this.state.name = clean.slice(0, 32);
    }
  }

  public createDistrict(
    name: string,
    color: string,
    specialty: CityDistrict['specialty']
  ): CityDistrict {
    if (!this.state.districts) this.state.districts = [];
    const district: CityDistrict = {
      id: `dist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim().slice(0, 26) || 'New District',
      color,
      specialty,
      tiles: [],
    };
    this.state.districts.push(district);
    this.recomputeNetworksAndMetrics();
    return district;
  }

  public toggleTileInDistrict(districtId: string, tileKeyStr: string): void {
    if (!this.state.districts) return;
    if (!this.state.ownedTiles.includes(tileKeyStr)) return;
    const target = this.state.districts.find((d) => d.id === districtId);
    if (!target) return;
    if (target.tiles.includes(tileKeyStr)) {
      target.tiles = target.tiles.filter((t) => t !== tileKeyStr);
    } else {
      // Remove from any other district first
      for (const d of this.state.districts) {
        d.tiles = d.tiles.filter((t) => t !== tileKeyStr);
      }
      target.tiles.push(tileKeyStr);
    }
    this.recomputeNetworksAndMetrics();
  }

  public deleteDistrict(districtId: string): void {
    if (!this.state.districts) return;
    this.state.districts = this.state.districts.filter((d) => d.id !== districtId);
    this.recomputeNetworksAndMetrics();
  }

  public launchEvent(params: {
    type: CityEventType;
    venueBuildingId: string | null;
    ticketPrice: number;
    securityLevel: 'standard' | 'high';
    transitBoost: boolean;
  }): { ok: boolean; reason?: string } {
    const def = EVENT_CATALOG.find((e) => e.type === params.type);
    if (!def) return { ok: false, reason: 'Unknown event type.' };
    if (!this.state.activeEvents) this.state.activeEvents = [];
    if (this.state.activeEvents.filter((e) => e.active).length >= 3) {
      return { ok: false, reason: 'Maximum 3 concurrent city events allowed.' };
    }

    const securityCost = params.securityLevel === 'high' ? 850 : 0;
    const transitCost = params.transitBoost ? 650 : 0;
    const totalCost = def.baseCost + securityCost + transitCost;
    if (!this.isSandbox() && this.state.economy.money < totalCost) {
      return { ok: false, reason: `Needs $${totalCost.toLocaleString()} to host.` };
    }

    let venueName = 'City Central District';
    let venueX = this.map.startTile[0] * TILE_CELLS + 6;
    let venueZ = this.map.startTile[1] * TILE_CELLS + 6;
    let capacity = def.baseCapacity;

    if (params.venueBuildingId) {
      const vb = this.getBuildingById(params.venueBuildingId);
      if (vb) {
        const bDef = BUILDING_CATALOG[vb.type];
        venueName = bDef?.name ?? venueName;
        venueX = vb.x + Math.floor(vb.sizeX / 2);
        venueZ = vb.z + Math.floor(vb.sizeZ / 2);
        capacity = Math.max(def.baseCapacity, bDef?.visitorCapacity ?? def.baseCapacity);
      }
    }

    if (!this.isSandbox()) {
      this.state.economy.money -= totalCost;
    }

    const evt: CityEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: params.type,
      name: def.name,
      venueBuildingId: params.venueBuildingId,
      venueName,
      venueX,
      venueZ,
      ticketPrice: Math.max(0, Math.min(250, Math.round(params.ticketPrice))),
      capacity,
      securityLevel: params.securityLevel,
      transitBoost: params.transitBoost,
      ticksRemaining: def.durationTicks,
      totalTicks: def.durationTicks,
      visitors: 0,
      revenueEarned: 0,
      active: true,
    };

    this.state.activeEvents.push(evt);
    this.notify(
      `Event Launched: ${def.name}`,
      `Hosting at ${venueName} for ${def.durationTicks} cycles! Expect boosted tourism & visitors.`,
      'success'
    );
    this.recomputeNetworksAndMetrics();
    this.onStructureChange?.();
    return { ok: true };
  }

  public triggerDisaster(kind: 'fire' | 'storm' | 'quake'): void {
    if (kind === 'storm') {
      this.state.weather = 'storm';
      this.recomputeNetworksAndMetrics();
      this.notify(
        'Severe Thunderstorm',
        `Heavy winds and lightning sweep across the city! Disaster risk surged to ${this.weatherImpact.disasterRiskLevel} (${this.weatherImpact.disasterRiskMult.toFixed(1)}x).`,
        'warning'
      );
      return;
    }
    const candidates = this.state.buildings.filter((b) => !b.onFire && !b.damaged);
    if (candidates.length === 0) {
      this.notify('No Targets', 'Build structures before testing disaster response.', 'info');
      return;
    }
    const count = kind === 'quake' ? Math.min(4, candidates.length) : 1;
    for (let i = 0; i < count; i++) {
      const target = candidates[Math.floor(Math.random() * candidates.length)];
      if (kind === 'fire') target.onFire = true;
      else target.damaged = true;
    }
    this.notify(
      kind === 'fire' ? 'Urban Fire Outbreak' : 'Seismic Tremor',
      kind === 'fire'
        ? 'A structure has caught fire! Fire stations will work to contain it, or click it to repair.'
        : `${count} structure(s) suffered tremor damage. Select damaged buildings to repair.`,
      'danger'
    );
    this.onStructureChange?.();
  }

  private unlockAchievement(id: string): void {
    if (!this.state.achievements) this.state.achievements = [];
    if (this.state.achievements.includes(id)) return;
    const def = ACHIEVEMENT_CATALOG.find((a) => a.id === id);
    if (!def) return;
    this.state.achievements.push(id);
    this.notify(
      `Achievement Unlocked: ${def.name}`,
      `${def.description} (+${def.prestigeReward} City Prestige)`,
      'success'
    );
  }

  /**
   * Computes highway connectivity, power/water grids, pollution, land value, services,
   * traffic intelligence, prestige pillars, citizen activities, and achievements.
   */
  public recomputeNetworksAndMetrics(): void {
    const tSet = this.state.trafficSettings ?? defaultTrafficSettings();
    const closures = tSet.roadClosures ?? {};

    // 1. Reset computed per-cell metrics
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const c = this.grid[z][x];
        c.connectedToHighway = !!c.isExternalHighway;
        c.hasPower = false;
        c.hasWater = false;
        c.pollution = 0;
        c.serviceScore = 0;
        c.traffic = 0;
        c.landValue = c.isWater ? 55 : 46;
      }
    }

    // 2. BFS from external highway cells through all open non-rail road cells
    const queue: Array<[number, number]> = [];
    const visited = new Set<string>();
    for (const h of this.externalHighwayCells) {
      queue.push([h.x, h.z]);
      visited.add(cellKey(h.x, h.z));
    }
    let internalConnectedRoads = 0;
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let head = 0;
    while (head < queue.length) {
      const [cx, cz] = queue[head++];
      for (const [dx, dz] of dirs) {
        const nx = cx + dx;
        const nz = cz + dz;
        const n = this.getCell(nx, nz);
        if (!n || !n.road || n.road === 'rail') continue;
        const k = cellKey(nx, nz);
        if (closures[k]) continue;
        if (visited.has(k)) continue;
        visited.add(k);
        n.connectedToHighway = true;
        if (!n.isExternalHighway) internalConnectedRoads++;
        queue.push([nx, nz]);
      }
    }
    this.highwayConnected = internalConnectedRoads > 0;

    for (const k of visited) {
      const [rx, rz] = k.split(',').map(Number);
      for (const [dx, dz] of dirs) {
        const adj = this.getCell(rx + dx, rz + dz);
        if (adj) adj.connectedToHighway = true;
      }
    }

    // 3. Aggregate utilities, services, pollution, land value, parks & landmarks
    this.weatherImpact = this.computeWeatherImpact(this.state.weather, this.state.season);
    const weatherPowerFactor = this.weatherImpact.solarPct / 100;
    const windPowerFactor = this.weatherImpact.windPct / 100;
    const coldElectricityMult = this.weatherImpact.electricityMult;
    const weatherPedestrianMult = this.weatherImpact.pedestrianMult;
    const weatherRoadFlowMult = this.weatherImpact.roadFlowMult;

    let powerProduced = 0;
    let powerConsumed = 0;
    let waterProduced = 0;
    let waterConsumed = 0;
    let sewageCapacity = 0;
    let garbageCapacity = 0;
    let tourismBonusTotal = 0;
    let landmarkPrestigeTotal = 0;
    let recreationPoints = 0;

    let healthCoverage = 0;
    let eduCoverage = 0;
    let policeCoverage = 0;
    let fireCoverage = 0;
    let parkCoverage = 0;
    let transitCoverage = 0;

    let schoolCount = 0;
    let hospitalCount = 0;
    let policeCount = 0;
    let fireCount = 0;
    let garbageFacCount = 0;
    let transitHubCount = 0;
    let waterfrontCount = 0;
    let landmarkCount = 0;
    let parkCount = 0;
    let industrySpecCount = 0;
    let hasAnimus = false;
    let hasAirport = false;

    const powerSources: Array<[number, number, number]> = [];
    const waterSources: Array<[number, number, number]> = [];

    for (const b of this.state.buildings) {
      const def = BUILDING_CATALOG[b.type];
      if (!def || b.damaged) continue;
      const levelMult = 1 + (b.level - 1) * 0.35;
      const cx = b.x + b.sizeX * 0.5;
      const cz = b.z + b.sizeZ * 0.5;
      const district = this.getDistrictForCell(b.x, b.z);

      if (b.type === 'school' || b.type === 'university') schoolCount++;
      if (b.type === 'clinic' || b.type === 'hospital') hospitalCount++;
      if (b.type === 'police_station') policeCount++;
      if (b.type === 'fire_station') fireCount++;
      if (b.type === 'recycling_center') garbageFacCount++;
      if (def.category === 'transit') transitHubCount++;
      if (def.category === 'waterfront') waterfrontCount++;
      if (def.category === 'landmarks') landmarkCount++;
      if (def.category === 'parks') parkCount++;
      if (def.category === 'industry') industrySpecCount++;
      if (b.type === 'animus_tower') hasAnimus = true;
      if (b.type === 'airport') hasAirport = true;

      if (def.powerProduce) {
        let p = def.powerProduce * levelMult;
        if (b.type === 'solar_farm') p *= weatherPowerFactor;
        if (b.type === 'wind_turbine') p *= windPowerFactor;
        powerProduced += p;
        powerSources.push([cx, cz, (def.serviceRadius ?? 14) + 2]);
      }
      if (def.waterProduce) {
        waterProduced += def.waterProduce * levelMult;
        waterSources.push([cx, cz, (def.serviceRadius ?? 16) + 2]);
      }
      if (def.sewageCapacity) sewageCapacity += def.sewageCapacity * levelMult;
      if (def.garbageCapacity) garbageCapacity += def.garbageCapacity * levelMult;

      let localTourism = (def.tourismBonus ?? 0) * levelMult;
      if (district?.specialty === 'tourism' || district?.specialty === 'historic') {
        localTourism *= 1.25;
      }
      let localRecreation = (def.recreationBonus ?? 0) * levelMult;
      let extraParkHappiness = 0;
      let extraParkLandVal = 0;
      let extraParkPollRed = 0;

      if (b.parkProps && b.parkProps.length > 0) {
        for (const prop of b.parkProps) {
          const pDef = PARK_PROPS_CATALOG.find((p) => p.type === prop);
          if (!pDef) continue;
          extraParkHappiness += pDef.happinessBonus;
          extraParkLandVal += pDef.landValueBonus;
          localTourism += pDef.tourismBonus;
          localRecreation += pDef.recreationBonus;
          extraParkPollRed += pDef.pollutionReduction;
        }
      }

      tourismBonusTotal += localTourism;
      recreationPoints += localRecreation;
      if (def.prestigeBonus) {
        landmarkPrestigeTotal += def.prestigeBonus * levelMult;
      }

      const cleanEnergyMod = this.state.policies.cleanEnergyAct ? 0.82 : 1.0;
      const ecoDistMod = district?.specialty === 'eco' ? 0.85 : 1.0;
      if (def.powerConsume) {
        powerConsumed += def.powerConsume * cleanEnergyMod * ecoDistMod * coldElectricityMult;
      }
      if (def.waterConsume) waterConsumed += def.waterConsume;

      // Apply service radii & pollution radii
      const rad = def.serviceRadius ?? 0;
      if (rad > 0 && def.serviceType) {
        const effStrength = (def.serviceStrength ?? 50) + extraParkHappiness * 1.4;
        if (def.serviceType === 'health') healthCoverage += effStrength;
        if (def.serviceType === 'education') eduCoverage += effStrength;
        if (def.serviceType === 'police') policeCoverage += effStrength;
        if (def.serviceType === 'fire') fireCoverage += effStrength;
        if (def.serviceType === 'park') parkCoverage += effStrength;
        if (def.serviceType === 'transit') transitCoverage += effStrength;

        const rInt = Math.ceil(rad);
        for (let dz = -rInt; dz <= rInt; dz++) {
          for (let dx = -rInt; dx <= rInt; dx++) {
            const tx = Math.floor(cx) + dx;
            const tz = Math.floor(cz) + dz;
            const c = this.getCell(tx, tz);
            if (!c) continue;
            const d = Math.hypot(dx, dz);
            if (d > rad) continue;
            const falloff = 1 - d / rad;
            c.serviceScore = Math.min(100, c.serviceScore + falloff * effStrength * 0.45);
            if (def.serviceType === 'park' || def.serviceType === 'transit' || def.serviceType === 'education') {
              const lvBoost = def.isPremiumLandmark ? 42 : def.isLandmark ? 30 : 24 + extraParkLandVal * 0.45;
              c.landValue = Math.min(100, c.landValue + falloff * lvBoost);
            } else {
              c.landValue = Math.min(100, c.landValue + falloff * 12);
            }
          }
        }
      }

      const rawPoll = (def.pollution ?? 0) - extraParkPollRed * 0.6;
      if (rawPoll !== 0) {
        const filterMod = rawPoll > 0 && this.state.policies.industrialFilter ? 0.65 : 1.0;
        const cleanMod = rawPoll > 0 && this.state.policies.cleanEnergyAct ? 0.85 : 1.0;
        const distPollMod = rawPoll > 0 && district?.specialty === 'eco' ? 0.72 : 1.0;
        const pVal = rawPoll * filterMod * cleanMod * distPollMod;
        const pRad = rawPoll > 0 ? 7 : 6;
        for (let dz = -pRad; dz <= pRad; dz++) {
          for (let dx = -pRad; dx <= pRad; dx++) {
            const c = this.getCell(Math.floor(cx) + dx, Math.floor(cz) + dz);
            if (!c) continue;
            const d = Math.hypot(dx, dz);
            if (d > pRad) continue;
            const falloff = 1 - d / pRad;
            c.pollution = Math.max(0, Math.min(100, c.pollution + pVal * falloff));
            if (pVal > 0) c.landValue = Math.max(5, c.landValue - pVal * falloff * 0.45);
          }
        }
      }
    }

    // Active Events contribute real tourism & prestige boosts
    const activeEvts = (this.state.activeEvents ?? []).filter((e) => e.active);
    let eventTourismBoost = 0;
    let eventPrestigeBoost = 0;
    for (const evt of activeEvts) {
      const eDef = EVENT_CATALOG.find((e) => e.type === evt.type);
      if (eDef) {
        eventTourismBoost += eDef.tourismBoost;
        eventPrestigeBoost += eDef.prestigeBoost;
      }
    }

    // 4. Propagate power (generators + Power Lines + roads/buildings) and water
    const spreadPower = (sources: Array<[number, number, number]>) => {
      const conductors: Array<[number, number]> = [];
      const seen = new Set<string>();
      const enqueue = (x: number, z: number) => {
        const k = cellKey(x, z);
        if (!seen.has(k)) {
          seen.add(k);
          conductors.push([x, z]);
        }
      };

      for (const [sx, sz, rad] of sources) {
        const rInt = Math.ceil(rad);
        for (let dz = -rInt; dz <= rInt; dz++) {
          for (let dx = -rInt; dx <= rInt; dx++) {
            const tx = Math.floor(sx) + dx;
            const tz = Math.floor(sz) + dz;
            const c = this.getCell(tx, tz);
            if (!c) continue;
            if (Math.hypot(dx, dz) <= rad) {
              c.hasPower = true;
              if (c.hasPowerLine || c.road || c.buildingId) enqueue(tx, tz);
            }
          }
        }
      }

      let idx = 0;
      while (idx < conductors.length) {
        const [rx, rz] = conductors[idx++];
        const curr = this.getCell(rx, rz);
        if (!curr) continue;
        if (curr.hasPowerLine) {
          for (let dz = -2; dz <= 2; dz++) {
            for (let dx = -2; dx <= 2; dx++) {
              const adj = this.getCell(rx + dx, rz + dz);
              if (!adj) continue;
              adj.hasPower = true;
              if (adj.hasPowerLine || adj.road || adj.buildingId) enqueue(adj.x, adj.z);
            }
          }
        } else {
          for (const [dx, dz] of dirs) {
            const adj = this.getCell(rx + dx, rz + dz);
            if (!adj) continue;
            adj.hasPower = true;
            if (adj.road || adj.buildingId || adj.hasPowerLine) enqueue(adj.x, adj.z);
          }
          if (curr.road) {
            for (let dz = -2; dz <= 2; dz++) {
              for (let dx = -2; dx <= 2; dx++) {
                const adj = this.getCell(rx + dx, rz + dz);
                if (!adj) continue;
                adj.hasPower = true;
                if (adj.hasPowerLine || adj.buildingId) enqueue(adj.x, adj.z);
              }
            }
          }
        }
      }
    };

    const spreadWater = (sources: Array<[number, number, number]>) => {
      const roadSeeds: Array<[number, number]> = [];
      const seenRoad = new Set<string>();
      for (const [sx, sz, rad] of sources) {
        const rInt = Math.ceil(rad);
        for (let dz = -rInt; dz <= rInt; dz++) {
          for (let dx = -rInt; dx <= rInt; dx++) {
            const tx = Math.floor(sx) + dx;
            const tz = Math.floor(sz) + dz;
            const c = this.getCell(tx, tz);
            if (!c) continue;
            if (Math.hypot(dx, dz) <= rad) {
              c.hasWater = true;
              if (c.road) {
                const k = cellKey(tx, tz);
                if (!seenRoad.has(k)) {
                  seenRoad.add(k);
                  roadSeeds.push([tx, tz]);
                }
              }
            }
          }
        }
      }
      let idx = 0;
      while (idx < roadSeeds.length) {
        const [rx, rz] = roadSeeds[idx++];
        for (const [dx, dz] of dirs) {
          const nx = rx + dx;
          const nz = rz + dz;
          const c = this.getCell(nx, nz);
          if (!c) continue;
          c.hasWater = true;
          if (c.road) {
            const k = cellKey(nx, nz);
            if (!seenRoad.has(k)) {
              seenRoad.add(k);
              roadSeeds.push([nx, nz]);
            }
          }
        }
      }
      for (const k of seenRoad) {
        const [rx, rz] = k.split(',').map(Number);
        for (let dz = -2; dz <= 2; dz++) {
          for (let dx = -2; dx <= 2; dx++) {
            const adj = this.getCell(rx + dx, rz + dz);
            if (adj) adj.hasWater = true;
          }
        }
      }
    };

    if (powerProduced >= powerConsumed * 0.9 || powerProduced > 0) spreadPower(powerSources);
    if (waterProduced >= waterConsumed * 0.9 || waterProduced > 0) spreadWater(waterSources);

    // Count specialized transit roads (bus, tram, bicycle, pedestrian) for transit bonus
    let specialTransitRoads = 0;
    for (const rType of Object.values(this.state.roads)) {
      if (rType === 'road_bus' || rType === 'road_tram' || rType === 'road_bicycle' || rType === 'road_pedestrian') {
        specialTransitRoads++;
      }
    }
    transitCoverage += Math.min(80, specialTransitRoads * 2.5);

    // Rush hour detection (7:00-9:30 and 17:00-19:30)
    const hr = this.state.timeOfDay;
    const rushHourActive = (hr >= 7 && hr <= 9.5) || (hr >= 17 && hr <= 19.5);
    const rushMult = rushHourActive ? 1.28 : 1.0;
    const speedTrafficMod = tSet.speedLimit === 'fast' ? 0.92 : tSet.speedLimit === 'slow' ? 1.12 : 1.0;
    const lightFlowMod = tSet.trafficLights ? 0.9 : 1.06;
    const busLaneMod = tSet.busPriority ? 0.88 : 1.0;
    const parkRestrictMod = tSet.parkingRestrictions ? 0.92 : 1.0;
    const tollMod = tSet.tollRoads ? 0.94 : 1.0;

    // Waterfront & scenic road land value bonus + realistic traffic simulation
    let landValSum = 0;
    let ownedCellCount = 0;
    const roadUsageByType: Record<string, number> = {};
    const accidentCoords: Array<{ x: number; z: number }> = [];
    let trafficSum = 0;
    let playerRoadCount = 0;
    let totalTrafficVolume = 0;

    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const c = this.grid[z][x];
        if (!c.isWater && this.hasAdjacentWater(x, z, 1, 1)) {
          c.landValue = Math.min(100, c.landValue + 16);
        }
        if (c.road) {
          const rDef = ROAD_CATALOG.find((r) => r.type === c.road);
          if (rDef?.landValueBonus) {
            for (const [dx, dz] of dirs) {
              const adj = this.getCell(x + dx, z + dz);
              if (adj && !adj.isWater) {
                adj.landValue = Math.min(100, adj.landValue + rDef.landValueBonus);
              }
            }
          }

          let nearbyDensity = 0;
          for (let dz = -2; dz <= 2; dz++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nb = this.getCell(x + dx, z + dz);
              if (nb && nb.buildingId) nearbyDensity += 7;
            }
          }
          // Temporary traffic spike around active event venues
          for (const evt of activeEvts) {
            const dist = Math.hypot(x - evt.venueX, z - evt.venueZ);
            if (dist < 6) {
              const eDef = EVENT_CATALOG.find((e) => e.type === evt.type);
              nearbyDensity += (eDef?.trafficImpact ?? 10) * (evt.transitBoost ? 0.55 : 1.0) * (1 - dist / 6);
            }
          }

          const cap = rDef?.capacity ?? 50;
          const transitMod = this.state.policies.freePublicTransit ? 0.78 : 1.0;
          const transitReduction = Math.max(0.5, 1 - transitCoverage * 0.0024);
          const closedKey = cellKey(x, z);
          if (closures[closedKey]) {
            c.traffic = 0;
          } else {
            const isPedestrianWay = c.road === 'road_pedestrian' || c.road === 'road_bicycle';
            const weatherTrafficMod = isPedestrianWay ? weatherPedestrianMult : weatherRoadFlowMult;
            const rawLoad =
              nearbyDensity *
              rushMult *
              speedTrafficMod *
              lightFlowMod *
              busLaneMod *
              parkRestrictMod *
              tollMod *
              transitMod *
              transitReduction *
              weatherTrafficMod;
            c.traffic = Math.min(100, Math.round((rawLoad / cap) * 100));
            totalTrafficVolume += Math.round(rawLoad * 1.8);
          }

          if (!c.isExternalHighway) {
            trafficSum += c.traffic;
            playerRoadCount++;
            const label = rDef?.shortName ?? c.road;
            roadUsageByType[label] = (roadUsageByType[label] ?? 0) + 1;

            // Realistic accident detection on severely congested fast/unsignalized roads (slicker in storm/snow/rain)
            const weatherAccidentPenalty =
              this.state.weather === 'storm' || this.state.weather === 'snow'
                ? 6
                : this.state.weather === 'rain'
                ? 3
                : 0;
            const accidentThreshold =
              (!tSet.trafficLights ? 68 : tSet.speedLimit === 'fast' ? 76 : 86) - weatherAccidentPenalty;
            if (c.traffic >= accidentThreshold && accidentCoords.length < 6 && (x * 7 + z * 13) % 5 === 0) {
              accidentCoords.push({ x, z });
            }
          }
        }
        if (this.isCellOwned(x, z) && !c.isWater) {
          landValSum += c.landValue;
          ownedCellCount++;
        }
      }
    }

    // 5. Tally population, jobs, happiness & visitor counts
    let pop = 0;
    let jobs = 0;
    let totalPollution = 0;
    let buildingHappinessSum = 0;
    let zonedCount = 0;
    let comJobs = 0;
    let indJobs = 0;

    for (const b of this.state.buildings) {
      const c = this.getCell(b.x, b.z);
      let anyFootprintPower = false;
      let anyFootprintWater = false;
      for (let dz = 0; dz < b.sizeZ; dz++) {
        for (let dx = 0; dx < b.sizeX; dx++) {
          const fc = this.getCell(b.x + dx, b.z + dz);
          if (fc?.hasPower) anyFootprintPower = true;
          if (fc?.hasWater) anyFootprintWater = true;
        }
      }
      b.powered = anyFootprintPower && powerProduced >= powerConsumed * 0.75;
      b.watered = anyFootprintWater && waterProduced >= waterConsumed * 0.75;

      const taxOff = this.state.economy.taxOff ?? 9;
      const avgTax =
        (this.state.economy.taxRes + this.state.economy.taxCom + this.state.economy.taxInd + taxOff) / 4;
      let h = 68;
      if (b.powered) h += 10;
      else h -= 22;
      if (b.watered) h += 10;
      else h -= 22;
      if (c) {
        h += c.serviceScore * 0.16;
        h -= c.pollution * 0.35;
      }
      h -= (avgTax - 9) * 2.4;
      if (this.state.policies.freePublicTransit) h += 6;
      if (tSet.tollRoads) h -= 2;
      if (activeEvts.length > 0) h += Math.min(8, activeEvts.length * 4);
      if (b.onFire || b.damaged) h -= 40;
      b.happiness = Math.max(10, Math.min(100, Math.round(h)));

      if (b.type.startsWith('zoned_')) {
        zonedCount++;
        buildingHappinessSum += b.happiness;
        if (b.type.startsWith('zoned_com_')) comJobs += b.jobs;
        if (b.type.startsWith('zoned_ind_')) indJobs += b.jobs;
      }
      pop += b.residents;
      jobs += b.jobs;
      if (c) totalPollution += c.pollution;
    }

    const employed = Math.min(pop, Math.round(jobs * 0.95));
    const unemploymentRate = pop > 0 ? Math.max(0, Math.round(((pop - employed) / pop) * 100)) : 0;

    const sewageProduced = Math.round(waterConsumed * 0.85);
    const garbageProduced = Math.round(
      pop * 0.25 + jobs * 0.15 * (this.state.policies.recyclingDrive ? 0.75 : 1)
    );

    const health = Math.min(
      100,
      Math.max(
        20,
        Math.round(52 + Math.min(40, healthCoverage * 0.32) - (sewageProduced > sewageCapacity + 30 ? 18 : 0))
      )
    );
    const education = Math.min(
      100,
      Math.max(
        15,
        Math.round(28 + Math.min(58, eduCoverage * 0.42) + (this.state.policies.educationBoost ? 15 : 0))
      )
    );
    const safety = Math.min(
      100,
      Math.max(
        25,
        Math.round(
          50 +
            Math.min(46, (policeCoverage + fireCoverage) * 0.22) +
            (tSet.emergencyPriority ? 4 : 0) -
            accidentCoords.length * 2
        )
      )
    );
    const avgPoll = this.state.buildings.length > 0 ? totalPollution / this.state.buildings.length : 0;
    const environment = Math.min(
      100,
      Math.max(
        10,
        Math.round(
          94 -
            avgPoll * 0.9 +
            Math.min(10, parkCount * 1.2) +
            (this.state.policies.recyclingDrive ? 5 : 0) -
            (garbageProduced > garbageCapacity + 40 ? 14 : 0)
        )
      )
    );

    const avgTraffic = playerRoadCount > 0 ? trafficSum / playerRoadCount : 0;
    const congestionPct = Math.min(100, Math.round(avgTraffic));
    const trafficFlow = Math.max(15, Math.min(100, Math.round(100 - avgTraffic * 0.72)));

    const recreation = Math.min(
      100,
      Math.round(recreationPoints * 0.6 + parkCount * 5 + waterfrontCount * 6 + activeEvts.length * 10)
    );

    const happiness =
      zonedCount > 0
        ? Math.round(
            (buildingHappinessSum / zonedCount) * 0.56 +
              ((health + safety + environment + trafficFlow + Math.max(40, recreation)) / 5) * 0.44
          )
        : 75;

    const tourists = Math.round(
      (tourismBonusTotal + eventTourismBoost + parkCoverage * 0.22 + (this.highwayConnected ? 8 : 0)) *
        (this.state.policies.tourismCampaign ? 1.45 : 1.0) *
        Math.max(0.5, happiness / 75) *
        (0.45 + 0.55 * weatherPedestrianMult)
    );

    // Update live visitor counts on landmarks, parks, waterfront structures (modulated by outdoor pedestrian weather)
    let landmarkVisitorsTotal = 0;
    let parkVisitorsTotal = 0;
    let waterfrontVisitorsTotal = 0;
    for (const b of this.state.buildings) {
      const def = BUILDING_CATALOG[b.type];
      if (!def) continue;
      if (def.visitorCapacity && !b.damaged) {
        const attractionRatio = Math.min(
          1,
          (pop * 0.14 + tourists * 0.45 + (b.parkProps?.length ?? 0) * 18 + (b.type === 'animus_tower' ? 140 : 0)) /
            Math.max(40, def.visitorCapacity)
        );
        // Parks & waterfront are mostly open-air; landmarks have partial indoor shelter
        const venueWeatherFactor =
          def.category === 'landmarks' ? 0.55 + 0.45 * weatherPedestrianMult : weatherPedestrianMult;
        const vis = Math.round(def.visitorCapacity * Math.max(0.05, attractionRatio) * venueWeatherFactor);
        b.visitors = vis;
        if (def.category === 'landmarks') landmarkVisitorsTotal += vis;
        else if (def.category === 'parks') parkVisitorsTotal += vis;
        else if (def.category === 'waterfront') waterfrontVisitorsTotal += vis;
      }
    }

    // Traffic Intelligence real dashboard metrics
    const publicTransportUsagePct =
      pop + tourists > 0
        ? Math.min(
            82,
            Math.round(
              (transitCoverage * 0.34 +
                (this.state.policies.freePublicTransit ? 16 : 0) +
                (tSet.busPriority ? 9 : 0)) *
                (transitHubCount > 0 || specialTransitRoads > 0 ? 1 : 0.12)
            )
          )
        : 0;

    const vehicleCounts = emptyVehicleCounts();
    if (playerRoadCount > 0) {
      const baseActivity = Math.max(1, Math.round((pop + jobs + tourists) / 28));
      vehicleCounts.car = Math.round(baseActivity * (rushHourActive ? 1.4 : 1.0) * (1 - publicTransportUsagePct / 150));
      vehicleCounts.motorcycle = Math.max(0, Math.round(vehicleCounts.car * 0.22));
      vehicleCounts.taxi = Math.round((comJobs + tourists) * 0.08);
      vehicleCounts.bus = transitHubCount * 4 + (tSet.busPriority ? 4 : 0) + Math.floor(specialTransitRoads / 4);
      vehicleCounts.van = Math.round(comJobs * 0.12);
      vehicleCounts.truck = Math.round((indJobs + industrySpecCount * 18) * 0.14);
      vehicleCounts.garbage = garbageFacCount * 3 + Math.floor(pop / 220);
      vehicleCounts.police = policeCount * 3;
      vehicleCounts.ambulance = hospitalCount * 2;
      vehicleCounts.fire = fireCount * 2;
      vehicleCounts.construction = Math.min(8, Math.floor(this.state.buildings.length / 8));
    }

    const speedBaseMin = tSet.speedLimit === 'fast' ? 6.5 : tSet.speedLimit === 'slow' ? 11.0 : 8.5;
    const avgTravelTimeMin = +(
      speedBaseMin +
      congestionPct * 0.24 +
      accidentCoords.length * 1.4 -
      publicTransportUsagePct * 0.04
    ).toFixed(1);

    this.trafficStats = {
      congestionPct,
      avgTravelTimeMin: Math.max(4, avgTravelTimeMin),
      trafficVolume: totalTrafficVolume,
      accidentCount: accidentCoords.length,
      accidentCoords,
      publicTransportUsagePct,
      rushHourActive,
      vehicleCounts,
      roadUsageByType,
    };

    // Real Citizen Activity breakdown (rain/snow/storm suppresses outdoor strolling & boosts sheltered transit use)
    const eventVisitorsTotal = activeEvts.reduce((acc, e) => acc + e.visitors, 0);
    const wetTransitShift = weatherPedestrianMult < 0.85 ? 1.12 : 1.0;
    this.citizenActivities = {
      working: employed,
      shopping: Math.round(
        (pop * 0.16 + Math.min(pop * 0.2, comJobs * 0.45)) * (0.72 + 0.28 * weatherPedestrianMult)
      ),
      inParks: Math.min(
        pop + tourists,
        parkVisitorsTotal + Math.round(parkCount * 12 * weatherPedestrianMult)
      ),
      atSchool: schoolCount > 0 ? Math.min(Math.round(pop * 0.22), schoolCount * 140) : 0,
      atHospital: hospitalCount > 0 ? Math.min(Math.round(pop * 0.06), hospitalCount * 45) : 0,
      atWaterfront: waterfrontVisitorsTotal,
      atLandmarks: landmarkVisitorsTotal,
      atEvents: eventVisitorsTotal,
      usingTransit: Math.min(
        pop + tourists,
        Math.round((((pop + tourists) * publicTransportUsagePct) / 100) * wetTransitShift)
      ),
      recreationScore: recreation,
    };

    // Refresh weatherImpact with up-to-date city safety mitigation for disaster risk display
    this.weatherImpact = this.computeWeatherImpact(this.state.weather, this.state.season, safety);

    // 11-Pillar City Prestige Calculation
    const achievementBonus = (this.state.achievements ?? []).reduce((sum, id) => {
      const a = ACHIEVEMENT_CATALOG.find((x) => x.id === id);
      return sum + (a?.prestigeReward ?? 0);
    }, 0);

    const pPop = Math.min(180, Math.round(Math.sqrt(pop) * 2.2));
    const pEcon = Math.min(120, Math.round(Math.max(0, this.state.economy.lastNet / 45) + (this.state.economy.money > 100000 ? 25 : 0)));
    const pHappy = Math.round(happiness * 0.85);
    const pEdu = Math.round(education * 0.75);
    const pHealth = Math.round(health * 0.7);
    const pTour = Math.min(150, Math.round(tourists * 0.28));
    const pTransit = Math.min(90, Math.round(publicTransportUsagePct * 1.1 + transitHubCount * 8));
    const pEnv = Math.round(environment * 0.75);
    const pSafe = Math.round(safety * 0.7);
    const pInfra = Math.min(110, Math.round(playerRoadCount * 0.45 + Object.keys(this.state.bridges ?? {}).length * 6 + this.state.ownedTiles.length * 4));
    const pLandmarks = Math.round(landmarkPrestigeTotal + eventPrestigeBoost + achievementBonus * 0.35);

    const totalPrestige = pPop + pEcon + pHappy + pEdu + pHealth + pTour + pTransit + pEnv + pSafe + pInfra + pLandmarks;
    const tier =
      totalPrestige >= 1200
        ? 'World Capital'
        : totalPrestige >= 850
        ? 'Global Megacity'
        : totalPrestige >= 580
        ? 'Premier Metropolis'
        : totalPrestige >= 360
        ? 'Regional Powerhouse'
        : totalPrestige >= 180
        ? 'Rising City'
        : 'Emerging Settlement';

    this.prestige = {
      total: totalPrestige,
      tier,
      population: pPop,
      economy: pEcon,
      happiness: pHappy,
      education: pEdu,
      health: pHealth,
      tourism: pTour,
      transit: pTransit,
      environment: pEnv,
      safety: pSafe,
      infrastructure: pInfra,
      landmarks: pLandmarks,
    };

    // RCI Demand computation
    const taxPenaltyR = (this.state.economy.taxRes - 9) * 7;
    const taxPenaltyC = (this.state.economy.taxCom - 9) * 7;
    const taxPenaltyI = (this.state.economy.taxInd - 9) * 7;

    let demandR = 68 - taxPenaltyR + (jobs - pop * 0.65) * 0.6 + (happiness - 65) * 0.8;
    let demandC = 28 - taxPenaltyC + (pop * 0.45 - jobs * 0.4) * 0.8 + tourists * 0.15;
    let demandI = 48 - taxPenaltyI + (pop * 0.42 - jobs * 0.48) * 0.85;

    if (!this.highwayConnected) {
      demandR = Math.min(demandR, 20);
      demandC = Math.min(demandC, 10);
      demandI = Math.min(demandI, 15);
    }

    this.state.stats = {
      population: Math.round(pop),
      jobs: Math.round(jobs),
      employed,
      unemploymentRate,
      happiness: Math.max(0, Math.min(100, happiness)),
      health,
      education,
      safety,
      environment,
      trafficFlow,
      tourists,
      powerProduced: Math.round(powerProduced),
      powerConsumed: Math.round(powerConsumed),
      waterProduced: Math.round(waterProduced),
      waterConsumed: Math.round(waterConsumed),
      sewageCapacity: Math.round(sewageCapacity),
      sewageProduced,
      garbageCapacity: Math.round(garbageCapacity),
      garbageProduced,
      demandR: Math.max(-100, Math.min(100, Math.round(demandR))),
      demandC: Math.max(-100, Math.min(100, Math.round(demandC))),
      demandI: Math.max(-100, Math.min(100, Math.round(demandI))),
      milestoneIndex: this.state.unlockedMilestone,
      avgLandValue: ownedCellCount > 0 ? Math.round(landValSum / ownedCellCount) : 50,
      prestige: totalPrestige,
      recreation,
    };

    // =========================================================================
    // MASSIVE INTERNATIONAL AIRPORT & DUAL RAILWAY OPERATIONS COMPUTATION
    // =========================================================================
    const upg = this.state.airportUpgrades ?? defaultAirportUpgrades();
    let rwShort = 0;
    let rwMed = 0;
    let rwLong = 0;
    let legacyAirports = 0;
    let intlTerminals = 0;
    let domTerminals = 0;
    let atcTowers = 0;
    let taxiStands = 0;
    let hangars = 0;
    let cargoTerms = 0;
    let cargoWarehouses = 0;
    let parkingDecks = 0;
    let airportHotels = 0;
    let airportFireSec = 0;
    let airportRailHubs = 0;
    let freightRailStations = 0;
    let containerYards = 0;
    let railDepots = 0;
    let passengerStations = 0;
    let airportUpkeep = 0;
    let railUpkeep = 0;

    for (const b of this.state.buildings) {
      const def = BUILDING_CATALOG[b.type];
      if (def?.category === 'airport' || b.type === 'airport') {
        airportUpkeep += def?.upkeep ?? 0;
      }
      switch (b.type) {
        case 'airport': legacyAirports++; break;
        case 'intl_airport_hub': intlTerminals++; break;
        case 'domestic_terminal': domTerminals++; break;
        case 'airport_control_tower': atcTowers++; break;
        case 'runway_short': rwShort++; break;
        case 'runway_medium': rwMed++; break;
        case 'runway_long': rwLong++; break;
        case 'airport_taxiway': taxiStands++; break;
        case 'aircraft_hangar': hangars++; break;
        case 'airport_cargo_terminal': cargoTerms++; break;
        case 'airport_cargo_warehouse': cargoWarehouses++; break;
        case 'airport_parking_deck': parkingDecks++; break;
        case 'airport_hotel': airportHotels++; break;
        case 'airport_fire_police': airportFireSec++; break;
        case 'airport_rail_hub': airportRailHubs++; break;
        case 'freight_rail_station': freightRailStations++; railUpkeep += def?.upkeep ?? 0; break;
        case 'container_rail_yard': containerYards++; railUpkeep += def?.upkeep ?? 0; break;
        case 'rail_depot': railDepots++; railUpkeep += def?.upkeep ?? 0; break;
        case 'train_station': passengerStations++; railUpkeep += def?.upkeep ?? 0; break;
      }
    }

    const totalRunways = rwShort + rwMed + rwLong + legacyAirports;
    const totalTerminals = intlTerminals + domTerminals + legacyAirports;
    const hasAnyAirportInfra = totalRunways > 0 || totalTerminals > 0 || cargoTerms > 0;
    const gateCount =
      intlTerminals * 8 + domTerminals * 4 + legacyAirports * 3 + taxiStands * 2 + (upg.gatesLevel - 1) * 3;
    const terminalCapacity = Math.round(
      (intlTerminals * 2200 + domTerminals * 950 + legacyAirports * 750) *
        (1 + (upg.terminalLevel - 1) * 0.3)
    );
    const runwayCapacityMovements = Math.round(
      (rwShort * 28 + rwMed * 58 + rwLong * 95 + legacyAirports * 42) *
        (1 + (upg.runwayLevel - 1) * 0.25) *
        (1 + Math.min(0.4, atcTowers * 0.2))
    );
    const airportCapacity = Math.max(terminalCapacity, runwayCapacityMovements * 24);
    const parkingCapacity = Math.round(
      (parkingDecks * 650 + intlTerminals * 320 + domTerminals * 150 + legacyAirports * 120) *
        (1 + (upg.parkingLevel - 1) * 0.35)
    );

    const activeAircraftByType = emptyAircraftCounts();
    let airPassengers = 0;
    let aircraftMovements = 0;
    let airCargoVol = 0;
    let airportIncome = 0;

    if (hasAnyAirportInfra && totalRunways > 0) {
      const demandScale = Math.max(0.28, Math.min(1.0, (pop * 0.45 + tourists * 1.4 + jobs * 0.3 + 220) / Math.max(600, airportCapacity)));
      airPassengers = Math.min(
        Math.max(120, terminalCapacity + 180),
        Math.round(airportCapacity * demandScale * (1 + airportRailHubs * 0.14 + airportHotels * 0.08))
      );
      aircraftMovements = Math.min(
        runwayCapacityMovements,
        Math.max(6, Math.round(runwayCapacityMovements * Math.max(0.32, demandScale)))
      );
      airCargoVol = Math.round(
        (cargoTerms * 260 + cargoWarehouses * 145 + (rwLong + rwMed) * 35 + industrySpecCount * 22) *
          (1 + (upg.cargoLevel - 1) * 0.3) *
          (cargoTerms > 0 || cargoWarehouses > 0 ? 1 : 0.25)
      );

      // Populate live breakdown of all 7 aircraft types based on placed runway classes
      activeAircraftByType.private = Math.max(1, rwShort + Math.ceil(totalRunways * 0.5));
      activeAircraftByType.regional = Math.max(1, rwShort + rwMed + domTerminals);
      activeAircraftByType.emergency = Math.max(1, airportFireSec + (totalRunways > 0 ? 1 : 0));
      if (rwMed > 0 || rwLong > 0 || legacyAirports > 0) {
        activeAircraftByType.medium = Math.max(1, rwMed * 2 + legacyAirports + domTerminals);
      }
      if (rwLong > 0 || intlTerminals > 0) {
        activeAircraftByType.international = Math.max(1, rwLong * 2 + intlTerminals * 2);
        activeAircraftByType.long_haul = Math.max(1, rwLong + intlTerminals);
      }
      if (cargoTerms > 0 || cargoWarehouses > 0 || rwLong > 0 || rwMed > 0) {
        activeAircraftByType.cargo = Math.max(1, cargoTerms * 2 + cargoWarehouses + (rwLong > 0 ? 1 : 0));
      }

      airportIncome = Math.round(
        airPassengers * 1.15 +
          aircraftMovements * 14 +
          airCargoVol * 1.85 +
          airportHotels * 260 +
          parkingDecks * 110
      );
    }

    const arrivals = Math.ceil(aircraftMovements / 2);
    const departures = Math.floor(aircraftMovements / 2);
    const runwayUsagePct =
      runwayCapacityMovements > 0
        ? Math.min(100, Math.round((aircraftMovements / runwayCapacityMovements) * 100))
        : 0;
    const parkingOccupancyPct =
      parkingCapacity > 0
        ? Math.min(100, Math.round((airPassengers * 0.38) / Math.max(1, parkingCapacity) * 100))
        : 0;

    const airportRating = hasAnyAirportInfra
      ? Math.min(
          100,
          Math.round(
            26 +
              Math.min(20, totalRunways * 8) +
              Math.min(18, totalTerminals * 9) +
              (atcTowers > 0 ? 10 : 0) +
              (airportFireSec > 0 ? 8 : 0) +
              (airportRailHubs > 0 ? 8 : 0) +
              (parkingDecks > 0 ? 5 : 0) +
              (hangars > 0 ? 5 : 0) +
              Math.min(10, (upg.terminalLevel + upg.runwayLevel + upg.gatesLevel - 3) * 1.5)
          )
        )
      : 0;

    this.airportStats = {
      active: hasAnyAirportInfra,
      passengers: airPassengers,
      aircraftMovements,
      arrivals,
      departures,
      runwayCount: totalRunways,
      runwayUsagePct,
      terminalCount: totalTerminals,
      gateCount,
      cargoVolume: airCargoVol,
      income: airportIncome,
      expenses: Math.round(airportUpkeep * DIFFICULTY_PRESETS[this.state.difficulty].upkeepMultiplier),
      airportCapacity,
      terminalCapacity,
      parkingCapacity,
      parkingOccupancyPct,
      rating: airportRating,
      activeAircraftByType,
    };

    // Dual External Railway Connectivity (Line 1: Passenger Rail, Line 2: Cargo Freight Rail)
    let internalPassRailCells = 0;
    let internalCargoRailCells = 0;
    let passengerRailConnected = false;
    let cargoRailConnected = false;

    const passStubTop = this.externalPassRailCells[this.externalPassRailCells.length - 1];
    const cargoStubTop = this.externalCargoRailCells[this.externalCargoRailCells.length - 1];

    for (const [k, rType] of Object.entries(this.state.roads)) {
      if (rType === 'rail') {
        internalPassRailCells++;
        if (passStubTop) {
          const [rx, rz] = k.split(',').map(Number);
          if (Math.abs(rx - passStubTop.x) + Math.abs(rz - passStubTop.z) <= 1) {
            passengerRailConnected = true;
          }
        }
      } else if (rType === 'rail_cargo') {
        internalCargoRailCells++;
        if (cargoStubTop) {
          const [rx, rz] = k.split(',').map(Number);
          if (Math.abs(rx - cargoStubTop.x) + Math.abs(rz - cargoStubTop.z) <= 1) {
            cargoRailConnected = true;
          }
        }
      }
    }

    const freightFacilities = freightRailStations + containerYards + railDepots;
    const freightCapacity =
      320 + freightFacilities * 420 + (cargoRailConnected ? 280 : 0) + internalCargoRailCells * 14;
    const railCargoVol = Math.min(
      freightCapacity,
      Math.round(
        140 +
          industrySpecCount * 68 +
          indJobs * 1.4 +
          freightFacilities * 165 +
          (cargoRailConnected ? 190 : 0)
      )
    );
    const railPassengerVol = Math.round(
      110 +
        (passengerRailConnected ? 180 : 0) +
        (passengerStations + airportRailHubs) * 210 +
        pop * 0.14 +
        tourists * 0.25
    );
    const trainFrequency = Math.round(
      8 +
        (passengerRailConnected ? 6 : 0) +
        (cargoRailConnected ? 8 : 0) +
        freightFacilities * 5 +
        passengerStations * 4
    );
    const railCargoIncome = Math.round(
      (cargoRailConnected || freightFacilities > 0 ? railCargoVol * 1.35 : 0) +
        (passengerRailConnected || passengerStations > 0 ? railPassengerVol * 0.55 : 0)
    );

    const activeCargoByType = emptyCargoTrainCounts();
    activeCargoByType.short_freight = 1 + (cargoRailConnected ? 1 : 0);
    activeCargoByType.long_freight = 1 + freightRailStations;
    activeCargoByType.container = 1 + containerYards * 2;
    activeCargoByType.oil_tanker = Math.max(1, this.state.buildings.filter((b) => b.type === 'oil_rig').length);
    activeCargoByType.coal = Math.max(1, this.state.buildings.filter((b) => b.type === 'coal_mine' || b.type === 'coal_plant').length);
    activeCargoByType.industrial = 1 + Math.floor(indJobs / 45);
    activeCargoByType.construction = 1 + Math.floor(this.state.buildings.length / 24);
    activeCargoByType.agricultural = Math.max(1, this.state.buildings.filter((b) => b.type === 'farm_estate').length);
    activeCargoByType.mixed_freight = 1 + railDepots;

    this.railCargoStats = {
      passengerConnected: passengerRailConnected,
      cargoConnected: cargoRailConnected,
      externalPassengerActive: true,
      externalCargoActive: true,
      passengerVolume: railPassengerVol,
      cargoVolume: railCargoVol,
      trainFrequency,
      freightCapacity,
      income: railCargoIncome,
      expenses: Math.round(railUpkeep * DIFFICULTY_PRESETS[this.state.difficulty].upkeepMultiplier),
      freightFacilities,
      activeCargoByType,
    };

    // Evaluate City Achievements
    if (pop >= 100) this.unlockAchievement('first_100');
    if (pop >= 1000) this.unlockAchievement('first_1000');
    if (pop >= 10000) this.unlockAchievement('first_10000');
    if (this.state.economy.lastNet > 0 && pop > 0) this.unlockAchievement('first_profit');
    if (industrySpecCount > 0) this.unlockAchievement('first_industry');
    if (transitHubCount > 0) this.unlockAchievement('first_transit');
    if (waterfrontCount > 0) this.unlockAchievement('first_waterfront');
    if (hasAirport || hasAnyAirportInfra) this.unlockAchievement('first_airport');
    if (landmarkCount > 0) this.unlockAchievement('first_landmark');
    if (hasAnimus) this.unlockAchievement('first_animus');
    if (tourists >= 300) this.unlockAchievement('first_tourist_hub');
    if ((this.state.activeEvents ?? []).length > 0) this.unlockAchievement('first_event');
  }

  public advanceTime(realDeltaSec: number): boolean {
    if (this.state.simSpeed === 0) return false;
    const speedFactor = this.state.simSpeed === 1 ? 1 : this.state.simSpeed === 2 ? 2.6 : 5.5;
    const hoursDelta = realDeltaSec * 0.25 * speedFactor;
    const prevHour = this.state.timeOfDay;
    this.state.timeOfDay = (this.state.timeOfDay + hoursDelta) % 24;
    if (this.state.timeOfDay < prevHour) {
      this.state.dayCount += 1;
      this.onNewDay();
      return true;
    }
    return false;
  }

  private rollNextWeather(season: SeasonType, prevWeather: WeatherType): WeatherType {
    // 55% persistence chance for natural multi-day fronts, 45% shift weighted by biome & season
    if (Math.random() < 0.45) {
      return prevWeather;
    }
    if (this.map.biome === 'desert') {
      return Math.random() < 0.84 ? 'sunny' : 'cloudy';
    }
    if (this.map.biome === 'snow' || season === 'Winter') {
      const r = Math.random();
      return r < 0.46 ? 'snow' : r < 0.78 ? 'cloudy' : 'sunny';
    }
    if (this.map.biome === 'tropical') {
      const r = Math.random();
      return r < 0.48 ? 'sunny' : r < 0.68 ? 'cloudy' : r < 0.88 ? 'rain' : 'storm';
    }
    const r = Math.random();
    return r < 0.5 ? 'sunny' : r < 0.74 ? 'cloudy' : r < 0.91 ? 'rain' : 'storm';
  }

  public computeWeatherImpact(
    weather: WeatherType,
    season: SeasonType,
    safetyOverride?: number
  ): WeatherImpact {
    const baseSeasonTemp =
      this.map.biome === 'desert'
        ? 33
        : this.map.biome === 'snow'
        ? -4
        : this.map.biome === 'tropical'
        ? 29
        : season === 'Summer'
        ? 27
        : season === 'Spring'
        ? 19
        : season === 'Autumn'
        ? 14
        : 2;
    const weatherTempAdj =
      weather === 'sunny' ? 3 : weather === 'cloudy' ? 0 : weather === 'rain' ? -3 : weather === 'storm' ? -5 : -6;
    const tempC = baseSeasonTemp + weatherTempAdj;

    const isColdWeather =
      tempC <= 6 || weather === 'snow' || season === 'Winter' || this.map.biome === 'snow';

    // 1. Electricity consumption modifier (cold weather heating demand surge)
    let electricityMult = 1.0;
    if (weather === 'snow') electricityMult += 0.20;
    if (season === 'Winter') electricityMult += 0.10;
    if (this.map.biome === 'snow') electricityMult += 0.06;
    if (tempC <= -4) electricityMult += 0.04;
    if (weather === 'storm') electricityMult = Math.max(electricityMult, 1.08); // storm backup & drainage load
    if (!isColdWeather && weather === 'sunny' && tempC >= 30) {
      electricityMult = Math.max(electricityMult, 1.08); // extreme heat AC demand
    }
    electricityMult = +Math.min(1.36, electricityMult).toFixed(2);
    const electricityDemandPct = Math.round(electricityMult * 100);

    // 2. Pedestrian traffic modifier (rain/snow/storm keep citizens indoors)
    let pedestrianMult =
      weather === 'sunny'
        ? 1.10
        : weather === 'cloudy'
        ? 1.00
        : weather === 'rain'
        ? 0.62
        : weather === 'snow'
        ? 0.50
        : 0.34; // storm
    if (weather === 'sunny' && tempC <= 0) pedestrianMult = 0.92;
    if (weather === 'cloudy' && tempC <= 0) pedestrianMult = 0.86;
    pedestrianMult = +pedestrianMult.toFixed(2);
    const pedestrianTrafficPct = Math.round(pedestrianMult * 100);

    // 3. Renewable generation & road congestion pressure
    const solarPct =
      weather === 'rain' || weather === 'storm'
        ? 55
        : weather === 'cloudy'
        ? 82
        : weather === 'snow'
        ? 75
        : 100;
    const windPct =
      weather === 'storm' ? 135 : weather === 'rain' ? 115 : weather === 'snow' ? 110 : 100;
    const roadFlowMult =
      weather === 'storm' ? 1.16 : weather === 'snow' ? 1.12 : weather === 'rain' ? 1.07 : 1.0;

    // 4. Disaster risk modifier (weather-driven probability multiplier + city safety mitigation)
    const citySafety = safetyOverride ?? this.state.stats?.safety ?? 65;
    const safetyMitigation = Math.max(0.55, Math.min(1.2, 1.2 - citySafety / 145));

    let disasterRiskMult = 1.0;
    let disasterRiskLevel: DisasterRiskLevel = 'Low';
    let disasterHazardLabel = 'Nominal Conditions';

    if (!this.state.disastersEnabled) {
      disasterRiskMult = 0;
      disasterRiskLevel = 'Low';
      disasterHazardLabel = 'Disasters Disabled';
    } else if (weather === 'storm') {
      disasterRiskMult = +(2.6 * safetyMitigation).toFixed(2);
      disasterRiskLevel = citySafety >= 85 ? 'High' : 'Severe';
      disasterHazardLabel = 'Lightning & Gale Damage';
    } else if (weather === 'snow') {
      disasterRiskMult = +(1.65 * safetyMitigation).toFixed(2);
      disasterRiskLevel = tempC <= -6 ? 'High' : 'Elevated';
      disasterHazardLabel = 'Blizzard & Heating Fires';
    } else if (weather === 'rain') {
      disasterRiskMult = +(1.22 * safetyMitigation).toFixed(2);
      disasterRiskLevel = 'Moderate';
      disasterHazardLabel = 'Flash Flood & Slick Roads';
    } else if (weather === 'sunny' && tempC >= 30) {
      disasterRiskMult = +(1.4 * safetyMitigation).toFixed(2);
      disasterRiskLevel = 'Elevated';
      disasterHazardLabel = 'Dry Heat Wildfire Risk';
    } else if (isColdWeather) {
      disasterRiskMult = +(1.2 * safetyMitigation).toFixed(2);
      disasterRiskLevel = 'Moderate';
      disasterHazardLabel = 'Cold Snap Grid & Fire Watch';
    } else {
      disasterRiskMult = +(0.95 * safetyMitigation).toFixed(2);
      disasterRiskLevel = 'Low';
      disasterHazardLabel = 'Nominal Conditions';
    }

    const disasterRiskPct = !this.state.disastersEnabled
      ? 0
      : Math.min(98, Math.max(6, Math.round(disasterRiskMult * 32)));

    // 5. Concise live impact summary
    const summaryParts: string[] = [];
    if (electricityDemandPct > 100) {
      summaryParts.push(
        isColdWeather
          ? `Cold heating surge +${electricityDemandPct - 100}% power`
          : `Peak grid load +${electricityDemandPct - 100}% power`
      );
    }
    if (pedestrianTrafficPct < 100) {
      summaryParts.push(`Foot traffic ${pedestrianTrafficPct - 100}% outdoors`);
    } else if (pedestrianTrafficPct > 100) {
      summaryParts.push(`Outdoor foot traffic +${pedestrianTrafficPct - 100}%`);
    }
    if (this.state.disastersEnabled && disasterRiskMult >= 1.35) {
      summaryParts.push(`${disasterHazardLabel} (${disasterRiskMult.toFixed(1)}x risk)`);
    } else if (solarPct < 80) {
      summaryParts.push(`Solar ${solarPct}%, Wind ${windPct}%`);
    }
    const summary =
      summaryParts.length > 0
        ? `${summaryParts.join(' · ')}.`
        : 'Balanced weather: normal grid demand, lively streets, and low hazard risk.';

    return {
      tempC,
      isColdWeather,
      electricityMult,
      electricityDemandPct,
      pedestrianMult,
      pedestrianTrafficPct,
      roadFlowMult,
      solarPct,
      windPct,
      disasterRiskMult,
      disasterRiskPct,
      disasterRiskLevel,
      disasterHazardLabel,
      summary,
    };
  }

  private buildForecastEntry(
    dayOffset: number,
    dayNumber: number,
    season: SeasonType,
    weather: WeatherType
  ): WeatherForecastEntry {
    const impact = this.computeWeatherImpact(weather, season);

    const trafficImpact =
      weather === 'storm'
        ? `Heavy slowdowns · Ped ${impact.pedestrianTrafficPct}%`
        : weather === 'snow'
        ? `Icy roads · Ped ${impact.pedestrianTrafficPct}%`
        : weather === 'rain'
        ? `Wet roads · Ped ${impact.pedestrianTrafficPct}%`
        : `Normal roads · Ped ${impact.pedestrianTrafficPct}%`;

    const tourismImpact =
      impact.disasterRiskLevel === 'Severe' || impact.disasterRiskLevel === 'High'
        ? `${impact.disasterHazardLabel}`
        : weather === 'sunny'
        ? 'Peak outdoor tourism'
        : weather === 'cloudy'
        ? 'Steady visitor flow'
        : weather === 'rain'
        ? 'Indoor venues favored'
        : 'Winter scenic travel';

    const alert =
      weather === 'storm'
        ? `Storm Front: ${impact.disasterRiskMult.toFixed(1)}x Disaster Risk, Ped ${impact.pedestrianTrafficPct}%, Wind ${impact.windPct}%`
        : weather === 'snow' || impact.electricityDemandPct >= 115
        ? `Cold Snap: +${impact.electricityDemandPct - 100}% Power Load, Ped ${impact.pedestrianTrafficPct}%`
        : weather === 'rain'
        ? `Rain System: Ped ${impact.pedestrianTrafficPct}%, Solar ${impact.solarPct}%`
        : undefined;

    return {
      dayOffset,
      dayNumber,
      season,
      weather,
      confidence: Math.max(66, 96 - dayOffset * 7),
      tempC: impact.tempC,
      solarPct: impact.solarPct,
      windPct: impact.windPct,
      powerDemandPct: impact.electricityDemandPct,
      pedestrianPct: impact.pedestrianTrafficPct,
      disasterRiskLevel: impact.disasterRiskLevel,
      disasterRiskMult: impact.disasterRiskMult,
      trafficImpact,
      tourismImpact,
      alert,
    };
  }

  public ensureWeatherForecast(): void {
    const seasons: SeasonType[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
    if (!this.state.weatherForecast) this.state.weatherForecast = [];

    // Rebuild or top up to 4 upcoming days
    const nextList: WeatherForecastEntry[] = [];
    let prevWeather = this.state.weather;
    for (let i = 1; i <= 4; i++) {
      const targetDay = this.state.dayCount + i;
      const targetSeason =
        this.map.biome === 'snow' || this.map.biome === 'desert'
          ? this.state.season
          : seasons[Math.floor((targetDay / 6) % 4)];
      const existing = this.state.weatherForecast[i - 1];
      const weather = existing ? existing.weather : this.rollNextWeather(targetSeason, prevWeather);
      nextList.push(this.buildForecastEntry(i, targetDay, targetSeason, weather));
      prevWeather = weather;
    }
    this.state.weatherForecast = nextList;
  }

  private onNewDay(): void {
    const seasons: SeasonType[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
    if (this.map.biome !== 'snow' && this.map.biome !== 'desert') {
      this.state.season = seasons[Math.floor((this.state.dayCount / 6) % 4)];
    }

    this.ensureWeatherForecast();
    const queue = this.state.weatherForecast ?? [];
    if (this.state.autoWeather && queue.length > 0) {
      const arriving = queue.shift()!;
      this.state.weather = arriving.weather;
      this.weatherImpact = this.computeWeatherImpact(this.state.weather, this.state.season);
      if (arriving.weather === 'storm') {
        this.notify(
          'Storm Front Warning',
          `Thunderstorm arrived: ${this.weatherImpact.disasterRiskMult.toFixed(1)}x disaster risk, outdoor pedestrians down to ${this.weatherImpact.pedestrianTrafficPct}%, wind turbines +35%.`,
          'warning'
        );
      } else if (arriving.weather === 'snow') {
        this.notify(
          'Cold Weather Advisory',
          `Snowfall arrived (${this.weatherImpact.tempC}°C): heating raised electricity demand to ${this.weatherImpact.electricityDemandPct}% and reduced pedestrian activity to ${this.weatherImpact.pedestrianTrafficPct}%.`,
          'warning'
        );
      }
      this.state.weatherForecast = queue;
    }
    this.ensureWeatherForecast();
  }

  public runSimulationTick(): { structureChanged: boolean; milestoneUnlocked: boolean } {
    if (this.state.simSpeed === 0) {
      return { structureChanged: false, milestoneUnlocked: false };
    }

    let structureChanged = false;
    let milestoneUnlocked = false;

    // 1. Develop empty zoned cells
    const zonedCandidates: GridCell[] = [];
    for (const key of Object.keys(this.state.zones)) {
      const [x, z] = key.split(',').map(Number);
      const c = this.getCell(x, z);
      if (!c || c.buildingId || c.road || c.isWater || !c.zone) continue;
      if (!this.hasAdjacentRoad(x, z, 1, 1)) continue;
      zonedCandidates.push(c);
    }

    for (let i = zonedCandidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [zonedCandidates[i], zonedCandidates[j]] = [zonedCandidates[j], zonedCandidates[i]];
    }

    let spawnedThisTick = 0;
    const maxSpawns = 3;

    for (const c of zonedCandidates) {
      if (spawnedThisTick >= maxSpawns) break;
      if (!c.connectedToHighway) continue;

      const zt = c.zone!;
      const isRes = zt === 'res_low' || zt === 'res_high';
      const isCom = zt === 'com_low' || zt === 'com_high';
      const isInd = zt === 'ind_gen';
      const isOff = zt === 'office_low' || zt === 'office_high';

      const demand = isRes
        ? this.state.stats.demandR
        : isCom
        ? this.state.stats.demandC
        : isOff
        ? Math.max(this.state.stats.demandI, this.state.stats.demandC) + (this.state.stats.education - 40) * 0.4
        : this.state.stats.demandI;
      if (demand < 10) continue;

      const hasStarterGrace = this.state.buildings.length < 4;
      if (!hasStarterGrace && (!c.hasPower || !c.hasWater)) continue;

      const startLevel: 1 | 2 =
        (zt === 'res_high' || zt === 'com_high' || zt === 'office_high') && c.landValue >= 52 ? 2 : 1;
      const bType: BuildingType = isRes
        ? (`zoned_res_${startLevel}` as BuildingType)
        : isCom
        ? (`zoned_com_${startLevel}` as BuildingType)
        : isOff
        ? (`zoned_off_${startLevel}` as BuildingType)
        : (`zoned_ind_${startLevel}` as BuildingType);

      let rot = 0;
      if (this.getCell(c.x, c.z + 1)?.road) rot = 0;
      else if (this.getCell(c.x + 1, c.z)?.road) rot = 1;
      else if (this.getCell(c.x, c.z - 1)?.road) rot = 2;
      else if (this.getCell(c.x - 1, c.z)?.road) rot = 3;

      const b: CityBuilding = {
        id: `zb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: bType,
        x: c.x,
        z: c.z,
        sizeX: 1,
        sizeZ: 1,
        level: startLevel,
        rotation: rot,
        variant: Math.floor(Math.random() * 1000),
        residents: isRes ? (startLevel === 2 ? 26 : 10) : 0,
        jobs: isCom
          ? startLevel === 2
            ? 22
            : 9
          : isOff
          ? startLevel === 2
            ? 32
            : 15
          : isInd
          ? 14
          : 0,
        happiness: 78,
        powered: c.hasPower,
        watered: c.hasWater,
        onFire: false,
        damaged: false,
        createdAt: Date.now(),
      };
      this.state.buildings.push(b);
      this.buildingMap.set(b.id, b);
      c.buildingId = b.id;
      spawnedThisTick++;
      structureChanged = true;
    }

    // 2. Organic building upgrades & fire extinguishing
    for (const b of this.state.buildings) {
      const c = this.getCell(b.x, b.z);
      if (!c) continue;

      if (b.onFire && this.state.stats.safety >= 65 && Math.random() < 0.42) {
        b.onFire = false;
        structureChanged = true;
      }

      if (!b.type.startsWith('zoned_') || b.level >= 3 || b.onFire || b.damaged) continue;
      if (!b.powered || !b.watered || b.happiness < 72) continue;

      const zone = c.zone;
      const canReachSkyscraper =
        zone === 'res_high' ||
        zone === 'com_high' ||
        zone === 'office_high' ||
        zone === 'ind_gen' ||
        b.level === 1;
      if (!canReachSkyscraper) continue;

      const district = this.getDistrictForCell(b.x, b.z);
      const distUpgradeBonus = district?.specialty === 'tech' ? 10 : 0;
      const upgradeThreshold = b.level === 1 ? 56 : 70;
      const eduBonus = this.state.stats.education * 0.22 + distUpgradeBonus;
      if (c.landValue + eduBonus >= upgradeThreshold && Math.random() < 0.14) {
        b.level = (b.level + 1) as 2 | 3;
        if (b.type.startsWith('zoned_res_')) {
          b.type = `zoned_res_${b.level}` as BuildingType;
          b.residents = b.level === 2 ? 28 : 74;
        } else if (b.type.startsWith('zoned_com_')) {
          b.type = `zoned_com_${b.level}` as BuildingType;
          b.jobs = b.level === 2 ? 24 : 62;
        } else if (b.type.startsWith('zoned_ind_')) {
          b.type = `zoned_ind_${b.level}` as BuildingType;
          b.jobs = b.level === 2 ? 28 : 66;
        } else if (b.type.startsWith('zoned_off_')) {
          b.type = `zoned_off_${b.level}` as BuildingType;
          b.jobs = b.level === 2 ? 34 : 86;
        }
        structureChanged = true;
        break;
      }
    }

    // 3. Advance active City Events & calculate real ticket revenue
    let eventRevenue = 0;
    if (this.state.activeEvents && this.state.activeEvents.length > 0) {
      for (const evt of this.state.activeEvents) {
        if (!evt.active) continue;
        const eDef = EVENT_CATALOG.find((e) => e.type === evt.type);
        const defaultPrice = eDef?.defaultTicketPrice ?? 30;
        // Price elasticity: fair ticket price maximizes turnout; overpriced tickets reduce turnout
        const priceFactor = Math.max(0.25, Math.min(1.3, 1.15 - (evt.ticketPrice - defaultPrice) / (defaultPrice * 2.2 + 20)));
        const transitFactor = evt.transitBoost ? 1.2 : 1.0;
        const eventWeatherFactor = 0.5 + 0.5 * this.weatherImpact.pedestrianMult;
        const demandPool = this.state.stats.population * 0.32 + this.state.stats.tourists * 0.9 + 95;
        evt.visitors = Math.min(
          evt.capacity,
          Math.round(demandPool * priceFactor * transitFactor * eventWeatherFactor)
        );
        const tickRev = Math.round(evt.visitors * evt.ticketPrice * 0.22);
        evt.revenueEarned += tickRev;
        eventRevenue += tickRev;
        evt.ticksRemaining -= 1;
        if (evt.ticksRemaining <= 0) {
          evt.active = false;
          this.notify(
            `Event Concluded: ${evt.name}`,
            `Earned $${evt.revenueEarned.toLocaleString()} total ticket revenue at ${evt.venueName}.`,
            'info'
          );
        }
      }
      // Keep last 6 completed events for reference
      const activeList = this.state.activeEvents.filter((e) => e.active);
      const pastList = this.state.activeEvents.filter((e) => !e.active).slice(-5);
      this.state.activeEvents = [...activeList, ...pastList];
    }

    // 4. Weather-modulated random disaster check
    const liveWeatherImpact = this.computeWeatherImpact(this.state.weather, this.state.season);
    this.weatherImpact = liveWeatherImpact;
    const baseDisasterChance = 0.008;
    const effectiveDisasterChance = baseDisasterChance * liveWeatherImpact.disasterRiskMult;
    if (
      this.state.disastersEnabled &&
      this.state.buildings.length > 14 &&
      effectiveDisasterChance > 0 &&
      Math.random() < effectiveDisasterChance
    ) {
      const candidates = this.state.buildings.filter((b) => !b.onFire && !b.damaged);
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        if (this.state.weather === 'storm' && Math.random() < 0.45) {
          pick.damaged = true;
          structureChanged = true;
          this.notify(
            'Severe Storm Damage',
            'High winds and lightning damaged a city structure! Inspect and repair the building.',
            'danger'
          );
        } else {
          pick.onFire = true;
          structureChanged = true;
          if (this.state.weather === 'storm') {
            this.notify(
              'Lightning Fire Strike',
              'A storm lightning bolt sparked a structure fire! Emergency crews dispatched.',
              'warning'
            );
          } else if (this.state.weather === 'snow' || liveWeatherImpact.isColdWeather) {
            this.notify(
              'Cold-Weather Heating Fire',
              'Heavy winter heating demand triggered a building fire. Keep Fire Stations nearby!',
              'warning'
            );
          } else if (this.state.weather === 'sunny' && liveWeatherImpact.tempC >= 30) {
            this.notify(
              'Dry-Heat Fire Alert',
              'High heat ignited a building fire! Fire units are responding.',
              'warning'
            );
          } else {
            this.notify(
              'Fire Reported',
              'Emergency services dispatched to a building fire. Keep Fire Stations nearby!',
              'warning'
            );
          }
        }
      }
    }

    // 5. Recompute city metrics
    this.recomputeNetworksAndMetrics();

    // 6. Economy financial cycle
    const preset = DIFFICULTY_PRESETS[this.state.difficulty];
    const taxOff = this.state.economy.taxOff ?? 9;
    let resTax = 0;
    let comTax = 0;
    let indTax = 0;
    let offTax = 0;
    let resourceRevenue = 0;
    let waterfrontRevenue = 0;
    let transitRevenue = 0;
    let buildingUpkeep = 0;

    const activePorts = this.state.buildings.filter(
      (b) => (b.type === 'cargo_port' || b.type === 'seaport' || b.type === 'cruise_terminal') && !b.damaged && b.powered
    ).length;
    const portExportBoost = 1 + Math.min(0.65, activePorts * 0.18);

    for (const b of this.state.buildings) {
      const def = BUILDING_CATALOG[b.type];
      if (!def) continue;
      const district = this.getDistrictForCell(b.x, b.z);
      const distMult =
        district?.specialty === 'tech' && b.type.startsWith('zoned_off_')
          ? 1.25
          : district?.specialty === 'industrial' && (b.type.startsWith('zoned_ind_') || def.category === 'industry')
          ? 1.22
          : district?.specialty === 'tourism' && (def.category === 'waterfront' || def.category === 'landmarks')
          ? 1.25
          : 1.0;

      if (b.type.startsWith('zoned_res_') && b.powered && b.watered) {
        resTax += b.residents * (this.state.economy.taxRes * 1.15);
      } else if (b.type.startsWith('zoned_com_') && b.powered && b.watered) {
        comTax += b.jobs * (this.state.economy.taxCom * 1.45);
      } else if (b.type.startsWith('zoned_ind_') && b.powered && b.watered) {
        indTax += b.jobs * (this.state.economy.taxInd * 1.35) * distMult;
      } else if (b.type.startsWith('zoned_off_') && b.powered && b.watered) {
        offTax += b.jobs * (taxOff * 1.65) * distMult;
      } else {
        buildingUpkeep += def.upkeep * preset.upkeepMultiplier;
        if (def.resourceRevenue && !b.damaged) {
          const mapRating =
            def.resourceType === 'fertile'
              ? this.map.resources.fertile
              : def.resourceType === 'forest'
              ? this.map.resources.forest
              : def.resourceType === 'water'
              ? this.map.resources.water
              : this.map.resources.minerals;
          const resourceMult = 0.72 + mapRating * 0.14;
          const levelMult = 1 + (b.level - 1) * 0.4;
          const powerMult = b.powered ? 1.0 : 0.2;
          const exportMult = b.type === 'cargo_port' ? 1.0 : portExportBoost;
          resourceRevenue += def.resourceRevenue * resourceMult * levelMult * powerMult * exportMult * distMult;
        }
        if (def.waterfrontRevenue && !b.damaged) {
          const levelMult = 1 + (b.level - 1) * 0.35;
          const touristBoost = 1 + Math.min(1.2, this.state.stats.tourists / 650);
          waterfrontRevenue += def.waterfrontRevenue * levelMult * touristBoost * distMult;
        }
        if (
          b.type === 'bus_depot' ||
          b.type === 'ferry_terminal' ||
          b.type === 'metro_station' ||
          b.type === 'train_station'
        ) {
          if (!this.state.policies.freePublicTransit) {
            transitRevenue += Math.min(520, 55 + this.state.stats.population * 0.28);
          }
        }
        if (b.type === 'seaport') transitRevenue += 520 + this.state.stats.jobs * 0.35;
        if (b.type === 'airport') transitRevenue += 980 + this.state.stats.tourists * 2.2;
      }
    }

    let roadUpkeep = 0;
    let tollEligibleCells = 0;
    for (const [key, rType] of Object.entries(this.state.roads)) {
      const rDef = ROAD_CATALOG.find((r) => r.type === rType);
      roadUpkeep += (rDef?.upkeep ?? 2) * preset.upkeepMultiplier;
      const bStyle = this.state.bridges?.[key];
      if (bStyle) {
        const bDef = BRIDGE_CATALOG.find((b) => b.style === bStyle);
        roadUpkeep += (bDef?.upkeepAdd ?? 4) * preset.upkeepMultiplier;
      }
      if (
        rType === 'highway' ||
        rType === 'road_8lane' ||
        rType === 'road_6lane' ||
        rType === 'road_elevated' ||
        rType === 'road_tunnel' ||
        bStyle
      ) {
        tollEligibleCells++;
      }
    }
    const powerLineCount = Object.keys(this.state.powerLines ?? {}).length;
    roadUpkeep += powerLineCount * POWER_LINE_UPKEEP * preset.upkeepMultiplier;

    const tollRevenue = this.state.trafficSettings?.tollRoads
      ? Math.round(tollEligibleCells * 12 + this.trafficStats.trafficVolume * 0.22)
      : 0;

    let policyUpkeep = 0;
    for (const p of POLICIES) {
      if (this.state.policies[p.key]) {
        policyUpkeep += p.costPerTick * preset.upkeepMultiplier;
      }
    }

    const tourismRevenue =
      this.state.stats.tourists * 3.8 * (this.state.policies.tourismCampaign ? 1.4 : 1.0);
    const loanInterest = Math.round(this.state.economy.loanBalance * 0.008);

    resTax = Math.round(resTax * preset.taxMultiplier);
    comTax = Math.round(comTax * preset.taxMultiplier);
    indTax = Math.round(indTax * preset.taxMultiplier);
    offTax = Math.round(offTax * preset.taxMultiplier);
    resourceRevenue = Math.round(resourceRevenue * preset.taxMultiplier);
    waterfrontRevenue = Math.round(waterfrontRevenue * preset.taxMultiplier);
    transitRevenue = Math.round(transitRevenue);
    const tourismRevRound = Math.round(tourismRevenue);
    roadUpkeep = Math.round(roadUpkeep);
    buildingUpkeep = Math.round(buildingUpkeep);
    policyUpkeep = Math.round(policyUpkeep);

    const airportRevenue = Math.round(this.airportStats.income * preset.taxMultiplier);
    const railCargoRevenue = Math.round(this.railCargoStats.income * preset.taxMultiplier);

    const totalIncome =
      resTax +
      comTax +
      indTax +
      offTax +
      resourceRevenue +
      waterfrontRevenue +
      airportRevenue +
      railCargoRevenue +
      eventRevenue +
      tollRevenue +
      transitRevenue +
      tourismRevRound;
    const totalExpenses = roadUpkeep + buildingUpkeep + policyUpkeep + loanInterest;
    const net = totalIncome - totalExpenses;

    this.state.economy.lastIncome = totalIncome;
    this.state.economy.lastExpenses = totalExpenses;
    this.state.economy.lastNet = net;
    this.state.economy.breakdown = {
      resTax,
      comTax,
      indTax,
      offTax,
      resourceRevenue,
      waterfrontRevenue,
      airportRevenue,
      railCargoRevenue,
      eventRevenue,
      tollRevenue,
      transitRevenue,
      tourismRevenue: tourismRevRound,
      roadUpkeep,
      buildingUpkeep,
      policyUpkeep,
      loanInterest,
    };

    if (!this.isSandbox()) {
      this.state.economy.money = Math.round(this.state.economy.money + net);
    }

    // 7. Record genuine simulation metrics to Historical Statistics log
    this.state.tickCount = (this.state.tickCount ?? 0) + 1;
    if (!this.state.history) this.state.history = [];
    const point: HistoryPoint = {
      tick: this.state.tickCount,
      day: this.state.dayCount,
      population: this.state.stats.population,
      money: Math.round(this.state.economy.money),
      income: totalIncome,
      expenses: totalExpenses,
      demandR: this.state.stats.demandR,
      demandC: this.state.stats.demandC,
      demandI: this.state.stats.demandI,
      happiness: this.state.stats.happiness,
      congestion: this.trafficStats.congestionPct,
      transitUsage: this.trafficStats.publicTransportUsagePct,
      tourism: this.state.stats.tourists,
      pollution: Math.max(0, 100 - this.state.stats.environment),
      powerConsumed: this.state.stats.powerConsumed,
      waterConsumed: this.state.stats.waterConsumed,
      prestige: this.prestige.total,
    };
    this.state.history.push(point);
    if (this.state.history.length > 120) {
      this.state.history.shift();
    }

    // 8. Progression Milestone check
    if (!this.isSandbox()) {
      const nextIdx = this.state.unlockedMilestone + 1;
      if (nextIdx < MILESTONES.length) {
        const nextMilestone = MILESTONES[nextIdx];
        if (this.state.stats.population >= nextMilestone.popRequired) {
          this.state.unlockedMilestone = nextIdx;
          this.state.stats.milestoneIndex = nextIdx;
          this.state.economy.money += nextMilestone.reward;
          milestoneUnlocked = true;
          this.notify(
            `Milestone Reached: ${nextMilestone.name}`,
            `+$${nextMilestone.reward.toLocaleString()} grant awarded! Unlocked: ${nextMilestone.unlockSummary}.`,
            'success'
          );
          this.onMilestone?.(nextIdx);
        }
      }
    }

    if (structureChanged) {
      this.onStructureChange?.();
    }

    return { structureChanged, milestoneUnlocked };
  }

  public getHudSnapshot(): HudSnapshot {
    return {
      cityName: this.state.name,
      mapName: this.map.name,
      difficulty: this.state.difficulty,
      dayCount: this.state.dayCount,
      timeOfDay: this.state.timeOfDay,
      weather: this.state.weather,
      autoWeather: this.state.autoWeather,
      season: this.state.season,
      simSpeed: this.state.simSpeed,
      economy: { ...this.state.economy, breakdown: { ...this.state.economy.breakdown } },
      policies: { ...this.state.policies },
      stats: { ...this.state.stats },
      ownedTileCount: this.state.ownedTiles.length,
      totalTiles: TILES_PER_SIDE * TILES_PER_SIDE,
      disastersEnabled: this.state.disastersEnabled,
      highwayConnected: this.highwayConnected,
      buildingCount: this.state.buildings.length,
      roadCount: Object.keys(this.state.roads).length,
      trafficSettings: {
        ...(this.state.trafficSettings ?? defaultTrafficSettings()),
        roadClosures: { ...(this.state.trafficSettings?.roadClosures ?? {}) },
      },
      trafficStats: {
        ...this.trafficStats,
        vehicleCounts: { ...this.trafficStats.vehicleCounts },
        roadUsageByType: { ...this.trafficStats.roadUsageByType },
      },
      activeEvents: (this.state.activeEvents ?? []).map((e) => ({ ...e })),
      prestige: { ...this.prestige },
      achievements: [...(this.state.achievements ?? [])],
      districts: (this.state.districts ?? []).map((d) => ({ ...d, tiles: [...d.tiles] })),
      customization: { ...(this.state.customization ?? defaultCustomization()) },
      citizenActivities: { ...this.citizenActivities },
      history: [...(this.state.history ?? [])],
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      buildings: this.state.buildings.map((b) => ({ ...b, parkProps: b.parkProps ? [...b.parkProps] : undefined })),
      ownedTiles: [...this.state.ownedTiles],
      weatherForecast: (this.state.weatherForecast ?? []).map((f) => ({ ...f })),
      weatherImpact: { ...this.weatherImpact },
      airportStats: {
        ...this.airportStats,
        activeAircraftByType: { ...this.airportStats.activeAircraftByType },
      },
      airportUpgrades: { ...(this.state.airportUpgrades ?? defaultAirportUpgrades()) },
      railCargoStats: {
        ...this.railCargoStats,
        activeCargoByType: { ...this.railCargoStats.activeCargoByType },
      },
      propCount: (this.state.props ?? []).length,
    };
  }
}
