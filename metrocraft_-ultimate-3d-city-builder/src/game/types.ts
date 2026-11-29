export type Difficulty = 'easy' | 'normal' | 'hard' | 'sandbox';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type WeatherType = 'sunny' | 'cloudy' | 'rain' | 'storm' | 'snow';

export type SeasonType = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export type DisasterRiskLevel = 'Low' | 'Moderate' | 'Elevated' | 'High' | 'Severe';

export interface WeatherImpact {
  tempC: number;
  isColdWeather: boolean;
  electricityMult: number; // e.g. 1.00 .. 1.35 (cold weather heating surge)
  electricityDemandPct: number; // e.g. 100 .. 135
  pedestrianMult: number; // e.g. 0.34 .. 1.10 (rain/snow/storm foot traffic drop)
  pedestrianTrafficPct: number; // e.g. 34 .. 110
  roadFlowMult: number; // e.g. 1.00 .. 1.16 (road congestion pressure)
  solarPct: number; // 55 .. 100
  windPct: number; // 100 .. 135
  disasterRiskMult: number; // 0 (disabled) or 0.9 .. 2.75
  disasterRiskPct: number; // 0 .. 100 normalized hazard index
  disasterRiskLevel: DisasterRiskLevel;
  disasterHazardLabel: string;
  summary: string;
}

export interface WeatherForecastEntry {
  dayOffset: number;
  dayNumber: number;
  season: SeasonType;
  weather: WeatherType;
  confidence: number; // 0..100
  tempC: number;
  solarPct: number;
  windPct: number;
  powerDemandPct: number;
  pedestrianPct?: number;
  disasterRiskLevel?: DisasterRiskLevel;
  disasterRiskMult?: number;
  trafficImpact: string;
  tourismImpact: string;
  alert?: string;
}

export type OverlayType =
  | 'none'
  | 'zoning'
  | 'power'
  | 'water'
  | 'landValue'
  | 'traffic'
  | 'pollution'
  | 'services';

export type RoadType =
  | 'road_residential'
  | 'road_2lane'
  | 'road_4lane'
  | 'road_6lane'
  | 'road_8lane'
  | 'road_oneway'
  | 'road_pedestrian'
  | 'road_bicycle'
  | 'road_bus'
  | 'road_tram'
  | 'highway'
  | 'road_elevated'
  | 'road_tunnel'
  | 'road_industrial'
  | 'road_decorative'
  | 'road_roundabout'
  | 'rail'
  | 'rail_cargo';

export type RoadSurfaceStyle = 'asphalt' | 'concrete' | 'brick' | 'slate';

export type BridgeStyle =
  | 'beam'
  | 'highway_bridge'
  | 'suspension'
  | 'cable_stayed'
  | 'arch'
  | 'railway_bridge'
  | 'pedestrian_bridge'
  | 'drawbridge';

export type ZoneType =
  | 'res_low'
  | 'res_high'
  | 'com_low'
  | 'com_high'
  | 'ind_gen'
  | 'office_low'
  | 'office_high';

export type ParkPropType =
  | 'trees'
  | 'flowers'
  | 'benches'
  | 'fountain'
  | 'statue'
  | 'playground'
  | 'pond'
  | 'lamps'
  | 'food_stall'
  | 'restroom'
  | 'cycle_path';

export type BuildingType =
  // Zoned auto-developed buildings
  | 'zoned_res_1'
  | 'zoned_res_2'
  | 'zoned_res_3'
  | 'zoned_com_1'
  | 'zoned_com_2'
  | 'zoned_com_3'
  | 'zoned_ind_1'
  | 'zoned_ind_2'
  | 'zoned_ind_3'
  | 'zoned_off_1'
  | 'zoned_off_2'
  | 'zoned_off_3'
  // Electricity
  | 'wind_turbine'
  | 'solar_farm'
  | 'coal_plant'
  | 'nuclear_plant'
  // Water & Sewage
  | 'water_pump'
  | 'water_tower'
  | 'sewage_plant'
  // Services
  | 'clinic'
  | 'hospital'
  | 'school'
  | 'university'
  | 'police_station'
  | 'fire_station'
  | 'recycling_center'
  // Transit
  | 'bus_depot'
  | 'ferry_terminal'
  | 'metro_station'
  | 'train_station'
  | 'seaport'
  | 'airport'
  // Starting Specialized Industries
  | 'farm_estate'
  | 'forestry_camp'
  | 'coal_mine'
  | 'ore_mine'
  | 'oil_rig'
  | 'cargo_port'
  // Waterfront Development
  | 'waterfront_promenade'
  | 'beachfront'
  | 'marina'
  | 'yacht_club'
  | 'cruise_terminal'
  | 'fishing_harbor'
  | 'waterfront_restaurant'
  | 'beach_resort'
  | 'boardwalk'
  | 'seaside_shopping'
  // Expanded Parks & Green Spaces
  | 'city_park'
  | 'neighborhood_park'
  | 'botanical_garden'
  | 'japanese_garden'
  | 'flower_garden'
  | 'lakeside_park'
  | 'waterfront_park'
  | 'central_plaza'
  | 'theme_park'
  | 'amusement_park'
  | 'nature_reserve'
  | 'forest_park'
  | 'sports_park'
  // Massive International Airport Expansion
  | 'intl_airport_hub'
  | 'domestic_terminal'
  | 'airport_control_tower'
  | 'runway_short'
  | 'runway_medium'
  | 'runway_long'
  | 'airport_taxiway'
  | 'aircraft_hangar'
  | 'airport_cargo_terminal'
  | 'airport_cargo_warehouse'
  | 'airport_parking_deck'
  | 'airport_hotel'
  | 'airport_fire_police'
  | 'airport_rail_hub'
  // Cargo Railway Facilities
  | 'freight_rail_station'
  | 'container_rail_yard'
  | 'rail_depot'
  // Landmarks & Megastructures
  | 'animus_tower'
  | 'observation_tower'
  | 'stadium'
  | 'monument'
  | 'luxury_hotel_tower'
  | 'business_tower'
  | 'city_museum'
  | 'broadcast_tower'
  | 'convention_center'
  | 'exhibition_center'
  | 'science_center'
  | 'cultural_center'
  | 'grand_mall';

export type ToolCategory =
  | 'select'
  | 'roads'
  | 'zones'
  | 'industry'
  | 'utilities'
  | 'services'
  | 'transit'
  | 'airport'
  | 'waterfront'
  | 'parks'
  | 'props'
  | 'landmarks'
  | 'terrain'
  | 'land'
  | 'bulldoze';

export type TerrainBrushType =
  | 'raise'
  | 'lower'
  | 'flatten'
  | 'plant_trees'
  | 'clear_trees';

export type RoadBuildMode = 'line' | 'grid';

export type ActiveTool =
  | { kind: 'select' }
  | { kind: 'bulldoze' }
  | { kind: 'land' }
  | {
      kind: 'road';
      roadType: RoadType;
      bridgeStyle?: BridgeStyle;
      buildMode?: RoadBuildMode;
      gridSpacingX?: number;
      gridSpacingZ?: number;
    }
  | { kind: 'power_line' }
  | { kind: 'zone'; zoneType: ZoneType | 'dezone' }
  | { kind: 'building'; buildingType: BuildingType }
  | { kind: 'prop'; propId: string }
  | { kind: 'terrain'; brush: TerrainBrushType; size: number };

export type AircraftCategory =
  | 'private'
  | 'regional'
  | 'medium'
  | 'international'
  | 'long_haul'
  | 'cargo'
  | 'emergency';

export type AirportGroundVehicleKind =
  | 'shuttle_bus'
  | 'baggage_cart'
  | 'fuel_truck'
  | 'catering_truck'
  | 'pushback_tug'
  | 'airport_fire'
  | 'airport_security';

export type CargoTrainCategory =
  | 'short_freight'
  | 'long_freight'
  | 'container'
  | 'oil_tanker'
  | 'coal'
  | 'industrial'
  | 'construction'
  | 'agricultural'
  | 'mixed_freight';

export interface PlacedProp {
  id: string;
  propId: string;
  x: number; // grid cell X
  z: number; // grid cell Z
  offsetX?: number; // sub-cell offset in world units (-0.5..0.5)
  offsetZ?: number;
  rotation: number; // 0..7 eighth-turns (45 deg steps)
}

export interface AirportUpgradeState {
  terminalLevel: number; // 1..5
  runwayLevel: number; // 1..5
  gatesLevel: number; // 1..5
  parkingLevel: number; // 1..5
  cargoLevel: number; // 1..5
}

export interface AirportStats {
  active: boolean;
  passengers: number;
  aircraftMovements: number;
  arrivals: number;
  departures: number;
  runwayCount: number;
  runwayUsagePct: number;
  terminalCount: number;
  gateCount: number;
  cargoVolume: number; // tons/day
  income: number;
  expenses: number;
  airportCapacity: number;
  terminalCapacity: number;
  parkingCapacity: number;
  parkingOccupancyPct: number;
  rating: number; // 0..100
  activeAircraftByType: Record<AircraftCategory, number>;
}

export interface RailCargoStats {
  passengerConnected: boolean;
  cargoConnected: boolean;
  externalPassengerActive: boolean;
  externalCargoActive: boolean;
  passengerVolume: number;
  cargoVolume: number; // tons/day
  trainFrequency: number; // trains/day
  freightCapacity: number;
  income: number;
  expenses: number;
  freightFacilities: number;
  activeCargoByType: Record<CargoTrainCategory, number>;
}

export type VehicleCategory =
  | 'car'
  | 'motorcycle'
  | 'bus'
  | 'taxi'
  | 'van'
  | 'truck'
  | 'garbage'
  | 'police'
  | 'ambulance'
  | 'fire'
  | 'construction';

export interface GridCell {
  x: number;
  z: number;
  elevation: number; // world Y height
  isWater: boolean;
  hasTree: boolean;
  road: RoadType | null;
  bridgeStyle: BridgeStyle | null;
  hasPowerLine: boolean;
  isExternalHighway?: boolean;
  zone: ZoneType | null;
  buildingId: string | null;
  // Computed simulation fields
  connectedToHighway: boolean;
  hasPower: boolean;
  hasWater: boolean;
  landValue: number; // 0-100
  pollution: number; // 0-100
  traffic: number; // 0-100
  serviceScore: number; // 0-100
}

export interface CityBuilding {
  id: string;
  type: BuildingType;
  x: number;
  z: number;
  sizeX: number; // cells
  sizeZ: number; // cells
  level: 1 | 2 | 3;
  rotation: number; // 0..3 quarter turns
  variant: number; // visual variation seed
  residents: number;
  jobs: number;
  happiness: number;
  powered: boolean;
  watered: boolean;
  onFire: boolean;
  damaged: boolean;
  createdAt: number;
  parkProps?: ParkPropType[];
  visitors?: number;
}

export interface LandTileInfo {
  tx: number; // 0..4
  tz: number; // 0..4
  owned: boolean;
  price: number;
  waterPercent: number;
  forestRating: number; // 0..100
  fertileRating: number; // 0..100
  oreRating: number; // 0..100
  oilRating: number; // 0..100
  avgElevation: number;
}

export interface PolicyState {
  freePublicTransit: boolean;
  cleanEnergyAct: boolean;
  recyclingDrive: boolean;
  educationBoost: boolean;
  tourismCampaign: boolean;
  industrialFilter: boolean;
}

export interface TrafficSettings {
  speedLimit: 'slow' | 'normal' | 'fast';
  trafficLights: boolean;
  tollRoads: boolean;
  busPriority: boolean;
  parkingRestrictions: boolean;
  emergencyPriority: boolean;
  roadClosures: Record<string, boolean>;
}

export interface TrafficStats {
  congestionPct: number;
  avgTravelTimeMin: number;
  trafficVolume: number;
  accidentCount: number;
  accidentCoords: Array<{ x: number; z: number }>;
  publicTransportUsagePct: number;
  rushHourActive: boolean;
  vehicleCounts: Record<VehicleCategory, number>;
  roadUsageByType: Record<string, number>;
}

export type CityEventType =
  | 'concert'
  | 'cultural_festival'
  | 'food_festival'
  | 'exhibition'
  | 'sports_tournament'
  | 'trade_fair'
  | 'fireworks'
  | 'seasonal_celebration'
  | 'anniversary'
  | 'international_convention';

export interface CityEvent {
  id: string;
  type: CityEventType;
  name: string;
  venueBuildingId: string | null;
  venueName: string;
  venueX: number;
  venueZ: number;
  ticketPrice: number;
  capacity: number;
  securityLevel: 'standard' | 'high';
  transitBoost: boolean;
  ticksRemaining: number;
  totalTicks: number;
  visitors: number;
  revenueEarned: number;
  active: boolean;
}

export interface PrestigeBreakdown {
  total: number; // 0..1000+
  tier: string;
  population: number;
  economy: number;
  happiness: number;
  education: number;
  health: number;
  tourism: number;
  transit: number;
  environment: number;
  safety: number;
  infrastructure: number;
  landmarks: number;
}

export interface CityDistrict {
  id: string;
  name: string;
  color: string;
  specialty: 'general' | 'historic' | 'tech' | 'tourism' | 'eco' | 'industrial';
  tiles: string[]; // "tx,tz"
}

export interface CityCustomization {
  primaryColor: string;
  accentColor: string;
  motto: string;
  roadSurface: RoadSurfaceStyle;
  streetSignStyle: 'classic' | 'modern' | 'heritage';
  entranceStyle: 'standard' | 'grand_arch' | 'futuristic';
}

export interface CitizenActivityStats {
  working: number;
  shopping: number;
  inParks: number;
  atSchool: number;
  atHospital: number;
  atWaterfront: number;
  atLandmarks: number;
  atEvents: number;
  usingTransit: number;
  recreationScore: number; // 0..100
}

export interface HistoryPoint {
  tick: number;
  day: number;
  population: number;
  money: number;
  income: number;
  expenses: number;
  demandR: number;
  demandC: number;
  demandI: number;
  happiness: number;
  congestion: number;
  transitUsage: number;
  tourism: number;
  pollution: number;
  powerConsumed: number;
  waterConsumed: number;
  prestige: number;
}

export interface EconomyState {
  money: number;
  taxRes: number; // 5..20
  taxCom: number; // 5..20
  taxInd: number; // 5..20
  taxOff?: number; // 5..20
  loanBalance: number;
  lastIncome: number;
  lastExpenses: number;
  lastNet: number;
  breakdown: {
    resTax: number;
    comTax: number;
    indTax: number;
    offTax?: number;
    resourceRevenue?: number;
    waterfrontRevenue?: number;
    airportRevenue?: number;
    railCargoRevenue?: number;
    eventRevenue?: number;
    tollRevenue?: number;
    transitRevenue: number;
    tourismRevenue: number;
    roadUpkeep: number;
    buildingUpkeep: number;
    policyUpkeep: number;
    loanInterest: number;
  };
}

export interface CityStats {
  population: number;
  jobs: number;
  employed: number;
  unemploymentRate: number;
  happiness: number; // 0..100
  health: number; // 0..100
  education: number; // 0..100
  safety: number; // 0..100
  environment: number; // 0..100
  trafficFlow: number; // 0..100
  tourists: number;
  powerProduced: number;
  powerConsumed: number;
  waterProduced: number;
  waterConsumed: number;
  sewageCapacity: number;
  sewageProduced: number;
  garbageCapacity: number;
  garbageProduced: number;
  demandR: number; // -100..100
  demandC: number;
  demandI: number;
  milestoneIndex: number;
  avgLandValue: number;
  prestige?: number;
  recreation?: number;
}

export interface MapDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  biome: 'temperate' | 'coastal' | 'desert' | 'alpine' | 'snow' | 'tropical' | 'industrial' | 'forest';
  waterLevel: number;
  baseLandPrice: number;
  resources: {
    water: number; // 1..5
    forest: number; // 1..5
    fertile: number; // 1..5
    minerals: number; // 1..5
  };
  startTile: [number, number]; // [tx, tz] in 0..4
  highwaySide: 'south' | 'north' | 'east' | 'west';
  seed: number;
  colors: {
    deepWater: string;
    shallowWater: string;
    sand: string;
    grassLow: string;
    grassHigh: string;
    rock: string;
    peak: string;
    treePrimary: string;
    treeSecondary: string;
    skyHorizon: string;
  };
}

export interface CityNotification {
  id: string;
  title: string;
  message: string;
  kind: 'info' | 'success' | 'warning' | 'danger';
  timestamp: number;
}

export interface CityState {
  version: number;
  id: string;
  name: string;
  mapId: string;
  difficulty: Difficulty;
  disastersEnabled: boolean;
  createdAt: number;
  lastSavedAt: number;
  dayCount: number;
  timeOfDay: number; // 0..24 hours
  weather: WeatherType;
  autoWeather: boolean;
  season: SeasonType;
  simSpeed: 0 | 1 | 2 | 3;
  ownedTiles: string[]; // "tx,tz"
  terrainDeltas: Record<string, number>; // "x,z" -> delta elevation
  treeOverrides: Record<string, boolean>; // "x,z" -> hasTree
  roads: Record<string, RoadType>; // "x,z" -> RoadType
  bridges?: Record<string, BridgeStyle>; // "x,z" -> BridgeStyle
  roadSurfaces?: Record<string, RoadSurfaceStyle>; // optional per-road surface override
  powerLines?: Record<string, boolean>; // "x,z" -> overhead transmission pylon
  zones: Record<string, ZoneType>; // "x,z" -> ZoneType
  buildings: CityBuilding[];
  economy: EconomyState;
  policies: PolicyState;
  stats: CityStats;
  unlockedMilestone: number;
  // v2.1 Expansion Persisted Systems (optional for full v1 save compatibility)
  trafficSettings?: TrafficSettings;
  activeEvents?: CityEvent[];
  achievements?: string[];
  districts?: CityDistrict[];
  customization?: CityCustomization;
  history?: HistoryPoint[];
  tickCount?: number;
  weatherForecast?: WeatherForecastEntry[];
  // v3.0 Massive Airport, Cargo Rail & 160-Prop Persisted Fields (optional for full save compatibility)
  props?: PlacedProp[];
  airportUpgrades?: AirportUpgradeState;
}

export interface SaveSlotSummary {
  id: string;
  name: string;
  mapId: string;
  difficulty: Difficulty;
  population: number;
  money: number;
  dayCount: number;
  milestoneIndex: number;
  prestige?: number;
  lastSavedAt: number;
}

export interface HudSnapshot {
  cityName: string;
  mapName: string;
  difficulty: Difficulty;
  dayCount: number;
  timeOfDay: number;
  weather: WeatherType;
  autoWeather: boolean;
  season: SeasonType;
  simSpeed: 0 | 1 | 2 | 3;
  economy: EconomyState;
  policies: PolicyState;
  stats: CityStats;
  ownedTileCount: number;
  totalTiles: number;
  disastersEnabled: boolean;
  highwayConnected: boolean;
  buildingCount: number;
  roadCount: number;
  // v2.1 Live Snapshots
  trafficSettings: TrafficSettings;
  trafficStats: TrafficStats;
  activeEvents: CityEvent[];
  prestige: PrestigeBreakdown;
  achievements: string[];
  districts: CityDistrict[];
  customization: CityCustomization;
  citizenActivities: CitizenActivityStats;
  history: HistoryPoint[];
  canUndo: boolean;
  canRedo: boolean;
  buildings: CityBuilding[];
  ownedTiles: string[];
  weatherForecast: WeatherForecastEntry[];
  weatherImpact: WeatherImpact;
  // v3.0 Massive Airport, Dual Railways & 160-Prop Snapshots
  airportStats: AirportStats;
  airportUpgrades: AirportUpgradeState;
  railCargoStats: RailCargoStats;
  propCount: number;
}

export interface SelectedInspection {
  kind: 'building' | 'tile' | 'road' | 'prop';
  building?: CityBuilding;
  tile?: LandTileInfo;
  canPurchaseTile?: boolean;
  prop?: PlacedProp;
  roadCell?: {
    x: number;
    z: number;
    roadType: RoadType;
    bridgeStyle: BridgeStyle | null;
    traffic: number;
    closed: boolean;
  };
}

export const GRID_SIZE = 60; // 60 x 60 cells
export const TILE_CELLS = 12; // 12 x 12 cells per purchasable tile -> 5 x 5 tiles
export const TILES_PER_SIDE = GRID_SIZE / TILE_CELLS; // 5
export const CELL_WORLD_SIZE = 2.0; // 2 world units per cell -> 120x120 playable world
export const HALF_WORLD = (GRID_SIZE * CELL_WORLD_SIZE) / 2; // 60
