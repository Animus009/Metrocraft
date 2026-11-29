export type PropCategory =
  | 'road'
  | 'decoration'
  | 'park'
  | 'airport'
  | 'railway'
  | 'commercial'
  | 'industrial'
  | 'waterfront';

export type PropArchetype =
  // Road & Traffic
  | 'traffic_light'
  | 'sign_post'
  | 'road_barrier'
  | 'traffic_cone'
  | 'divider'
  | 'speed_breaker'
  | 'bus_shelter'
  | 'bench'
  | 'parking_meter'
  | 'billboard'
  | 'bike_rack'
  | 'bollard'
  | 'planter'
  | 'street_lamp'
  // Decoration
  | 'fountain'
  | 'sculpture'
  | 'monument'
  | 'pillar'
  | 'clock_tower'
  | 'banner_pole'
  | 'welcome_arch'
  | 'pergola'
  | 'decorative_wall'
  | 'water_feature'
  // Park
  | 'slide'
  | 'swing'
  | 'climber'
  | 'picnic_table'
  | 'gazebo'
  | 'kiosk_hut'
  | 'drinking_fountain'
  | 'flower_bed'
  | 'fence'
  | 'dog_agility'
  | 'gym_rack'
  | 'trash_bin'
  // Airport
  | 'airport_sign'
  | 'info_display'
  | 'checkin_desk'
  | 'baggage_carousel'
  | 'luggage_cart'
  | 'boarding_gate'
  | 'security_scanner'
  | 'gpu_cart'
  | 'runway_light'
  | 'fuel_hydrant'
  | 'windsock'
  | 'radar_dish'
  // Railway
  | 'rail_signal'
  | 'crossing_gate'
  | 'station_clock'
  | 'ticket_kiosk'
  | 'track_cabinet'
  | 'freight_container'
  | 'gantry_crane'
  | 'rail_cart'
  | 'buffer_stop'
  // Commercial
  | 'shop_sign'
  | 'cafe_set'
  | 'food_cart'
  | 'vending_machine'
  | 'market_stall'
  | 'umbrella_table'
  | 'shopping_cart_bay'
  | 'delivery_crates'
  | 'atm_booth'
  | 'menu_board'
  // Industrial
  | 'storage_tank'
  | 'pipe_rack'
  | 'generator'
  | 'machinery'
  | 'pallet_stack'
  | 'conveyor'
  | 'cargo_rack'
  | 'hvac_unit'
  | 'transformer'
  | 'loading_dock'
  // Waterfront
  | 'boat_dock'
  | 'cleat_mooring'
  | 'buoy'
  | 'lifeguard_tower'
  | 'beach_umbrella'
  | 'lounge_chair'
  | 'fishing_rack'
  | 'harbor_crane'
  | 'lifebuoy_post'
  | 'lighthouse_mini';

export interface PropCatalogItem {
  id: string;
  name: string;
  category: PropCategory;
  archetype: PropArchetype;
  cost: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  scale: number;
  description: string;
}

export const PROP_CATEGORIES: Array<{ id: PropCategory; label: string; shortLabel: string }> = [
  { id: 'road', label: 'Road & Traffic', shortLabel: 'Road' },
  { id: 'decoration', label: 'City Decor', shortLabel: 'Decor' },
  { id: 'park', label: 'Parks & Play', shortLabel: 'Parks' },
  { id: 'airport', label: 'Airport Airside', shortLabel: 'Airport' },
  { id: 'railway', label: 'Railway & Freight', shortLabel: 'Rail' },
  { id: 'commercial', label: 'Shops & Cafes', shortLabel: 'Shops' },
  { id: 'industrial', label: 'Industrial Yard', shortLabel: 'Industry' },
  { id: 'waterfront', label: 'Waterfront & Pier', shortLabel: 'Water' },
];

type PropSeed = [
  id: string,
  name: string,
  category: PropCategory,
  archetype: PropArchetype,
  cost: number,
  primaryColor: number,
  secondaryColor: number,
  accentColor: number,
  scale: number,
  description: string
];

const RAW_PROPS: PropSeed[] = [
  // =========================================================================
  // 1. ROAD & TRAFFIC PROPS (20 unique)
  // =========================================================================
  ['road_traffic_light', 'Smart Traffic Signal', 'road', 'traffic_light', 60, 0x334155, 0x1e293b, 0x22c55e, 1.0, 'Cantilever LED intersection traffic signal'],
  ['road_ped_signal', 'Crosswalk Signal Post', 'road', 'traffic_light', 45, 0x475569, 0x0f172a, 0x38bdf8, 0.85, 'Pedestrian crossing countdown signal'],
  ['road_stop_sign', 'Octagonal Stop Sign', 'road', 'sign_post', 25, 0xdc2626, 0x94a3b8, 0xf8fafc, 1.0, 'High-visibility street intersection stop sign'],
  ['road_speed_sign', 'Speed Limit Sign', 'road', 'sign_post', 25, 0xf8fafc, 0x64748b, 0x0f172a, 0.96, 'Posted speed limit regulatory sign'],
  ['road_street_name', 'Street Name Board', 'road', 'sign_post', 30, 0x15803d, 0x94a3b8, 0xffffff, 1.05, 'Classic green municipal street blade sign'],
  ['road_highway_gantry', 'Highway Guide Sign', 'road', 'billboard', 110, 0x166534, 0x64748b, 0xf8fafc, 1.05, 'Overhead directional exit board'],
  ['road_jersey_barrier', 'Concrete Jersey Barrier', 'road', 'road_barrier', 30, 0x9ca3af, 0x64748b, 0xf59e0b, 1.0, 'Heavy road safety separation barrier'],
  ['road_steel_guardrail', 'Steel Safety Guardrail', 'road', 'road_barrier', 35, 0x94a3b8, 0x475569, 0xfacc15, 0.95, 'Galvanized roadway edge guardrail'],
  ['road_work_barricade', 'Roadwork Barricade', 'road', 'road_barrier', 25, 0xf97316, 0xf8fafc, 0xfacc15, 0.92, 'Striped construction detour barrier'],
  ['road_cone_cluster', 'Traffic Cone Cluster', 'road', 'traffic_cone', 15, 0xf97316, 0xf8fafc, 0x1e293b, 1.0, 'Reflective orange lane guidance cones'],
  ['road_median_divider', 'Reflective Road Divider', 'road', 'divider', 40, 0x64748b, 0xe2e8f0, 0xf59e0b, 1.0, 'Raised median strip with yellow studs'],
  ['road_speed_breaker', 'Rubber Speed Breaker', 'road', 'speed_breaker', 30, 0x1e293b, 0xfacc15, 0x334155, 1.0, 'Traffic-calming striped speed hump'],
  ['road_bus_shelter', 'Glass Bus Stop Shelter', 'road', 'bus_shelter', 95, 0x0284c7, 0x94a3b8, 0x38bdf8, 1.0, 'Covered commuter shelter with transit map'],
  ['road_tram_shelter', 'Modern Tram Stop Canopy', 'road', 'bus_shelter', 115, 0x0f172a, 0xcbd5e1, 0xf59e0b, 1.08, 'Sleek steel-and-glass rapid transit stop'],
  ['road_sidewalk_bench', 'Steel Sidewalk Bench', 'road', 'bench', 35, 0x475569, 0x8b5a2b, 0x94a3b8, 1.0, 'Urban roadside resting bench'],
  ['road_parking_meter', 'Digital Parking Meter', 'road', 'parking_meter', 30, 0x334155, 0x94a3b8, 0x22c55e, 1.0, 'Solar-powered curbside parking kiosk'],
  ['road_ev_charger', 'Curbside EV Charger', 'road', 'parking_meter', 80, 0x0f172a, 0x10b981, 0x38bdf8, 1.15, 'Fast electric vehicle charging bollard'],
  ['road_billboard_city', 'Roadside Digital Billboard', 'road', 'billboard', 140, 0x1e293b, 0x0ea5e9, 0xf59e0b, 1.15, 'Illuminated metropolitan highway display'],
  ['road_bike_rack', 'Public Bike Rack', 'road', 'bike_rack', 40, 0x64748b, 0x10b981, 0x38bdf8, 1.0, 'Curbside bicycle parking loops'],
  ['road_street_lamp', 'Cobra-Head Streetlight', 'road', 'street_lamp', 50, 0x475569, 0x94a3b8, 0xfde68a, 1.05, 'Tall arterial LED street lamp'],

  // =========================================================================
  // 2. CITY DECORATION PROPS (20 unique)
  // =========================================================================
  ['decor_marble_fountain', 'Tiered Marble Fountain', 'decoration', 'fountain', 160, 0xe2e8f0, 0x38bdf8, 0xcbd5e1, 1.05, 'Classic two-tier plaza water fountain'],
  ['decor_modern_fountain', 'Minimalist Jet Fountain', 'decoration', 'fountain', 180, 0x475569, 0x0ea5e9, 0x7dd3fc, 1.0, 'Sleek granite reflecting jet basin'],
  ['decor_bronze_statue', 'Civic Bronze Sculpture', 'decoration', 'sculpture', 140, 0x785a3a, 0xcbd5e1, 0xd97706, 1.0, 'Heroic abstract bronze plaza statue'],
  ['decor_kinetic_art', 'Kinetic Steel Sculpture', 'decoration', 'sculpture', 155, 0x0284c7, 0xe2e8f0, 0xf59e0b, 1.08, 'Contemporary twisting chrome civic artwork'],
  ['decor_crystal_spire', 'Glass Prism Sculpture', 'decoration', 'sculpture', 175, 0x38bdf8, 0x1e293b, 0x7dd3fc, 1.1, 'Illuminated geometric glass public art'],
  ['decor_obelisk_mini', 'Plaza Obelisk Monument', 'decoration', 'monument', 190, 0xd6d3d1, 0x94a3b8, 0xfbbf24, 1.0, 'Stone commemorative civic obelisk'],
  ['decor_victory_plinth', 'Heritage Memorial Plinth', 'decoration', 'monument', 165, 0xa8a29e, 0x78716c, 0xf59e0b, 0.95, 'Stepped stone landmark pedestal'],
  ['decor_ionic_pillar', 'Classical Stone Pillar', 'decoration', 'pillar', 85, 0xe7e5e4, 0xd6d3d1, 0xcbd5e1, 1.0, 'Fluted marble colonnade column'],
  ['decor_neon_pylon', 'Futuristic Light Pylon', 'decoration', 'pillar', 110, 0x1e293b, 0x0ea5e9, 0x38bdf8, 1.08, 'Glowing cyan architectural accent column'],
  ['decor_clock_tower', 'Town Square Clock', 'decoration', 'clock_tower', 135, 0x334155, 0xf8fafc, 0xfbbf24, 1.0, 'Four-faced heritage cast-iron street clock'],
  ['decor_flower_urn', 'Terracotta Flower Urn', 'decoration', 'planter', 40, 0xb45309, 0x22c55e, 0xf43f5e, 0.95, 'Ornate plaza urn filled with blooms'],
  ['decor_concrete_planter', 'Boxwood Concrete Planter', 'decoration', 'planter', 45, 0x94a3b8, 0x15803d, 0x4ade80, 1.05, 'Modern rectangular urban greenery box'],
  ['decor_city_banner', 'Boulevard Banner Pole', 'decoration', 'banner_pole', 50, 0x475569, 0x0284c7, 0xf59e0b, 1.0, 'Tall civic mast with twin festive pennants'],
  ['decor_flag_trio', 'Ceremonial Flagpole', 'decoration', 'banner_pole', 65, 0x94a3b8, 0x2563eb, 0xfacc15, 1.15, 'Civic flagpole with fluttering colors'],
  ['decor_welcome_sign', 'City Welcome Archway', 'decoration', 'welcome_arch', 220, 0x334155, 0x0284c7, 0xfbbf24, 1.05, 'Illuminated district entrance arch'],
  ['decor_flower_arch', 'Floral Garden Arch', 'decoration', 'welcome_arch', 120, 0xf1f5f9, 0x22c55e, 0xec4899, 0.92, 'Trellis archway draped in blossoms'],
  ['decor_timber_pergola', 'Shaded Timber Pergola', 'decoration', 'pergola', 130, 0x854d0e, 0x64748b, 0x4ade80, 1.0, 'Architectural wooden walkway canopy'],
  ['decor_stone_wall', 'Decorative Parapet Wall', 'decoration', 'decorative_wall', 55, 0xd6d3d1, 0x78716c, 0xfef3c7, 1.0, 'Low masonry plaza wall with capstones'],
  ['decor_garden_bollard', 'Garden Lantern Bollard', 'decoration', 'bollard', 35, 0x334155, 0xfef08a, 0xf59e0b, 0.95, 'Warm low-glare pathway light bollard'],
  ['decor_cascade_pool', 'Tiered Cascade Water Wall', 'decoration', 'water_feature', 195, 0x475569, 0x0ea5e9, 0xbae6fd, 1.05, 'Architectural stone waterfall basin'],

  // =========================================================================
  // 3. PARK PROPS (20 unique)
  // =========================================================================
  ['park_wood_bench', 'Classic Timber Park Bench', 'park', 'bench', 30, 0x7c4a26, 0x1e293b, 0x92400e, 1.0, 'Cast-iron and cedar slat park bench'],
  ['park_curved_bench', 'Modern Concrete Seating', 'park', 'bench', 45, 0xcbd5e1, 0x64748b, 0x94a3b8, 1.1, 'Sculpted minimalist park seat'],
  ['park_slide_classic', 'Playground Spiral Slide', 'park', 'slide', 85, 0xeab308, 0x2563eb, 0xef4444, 1.0, 'Colorful children playground slide'],
  ['park_slide_double', 'Twin Racing Slides', 'park', 'slide', 105, 0xef4444, 0x0ea5e9, 0xfacc15, 1.12, 'Double chute kids play structure'],
  ['park_swing_set', 'Twin Swing Set', 'park', 'swing', 90, 0x0284c7, 0xf59e0b, 0x475569, 1.0, 'A-frame steel playground swings'],
  ['park_climber_dome', 'Climbing Jungle Dome', 'park', 'climber', 95, 0x16a34a, 0xf59e0b, 0xef4444, 1.0, 'Geometric geodesic climbing frame'],
  ['park_rope_tower', 'Adventure Rope Tower', 'park', 'climber', 115, 0xd97706, 0x0284c7, 0xfef08a, 1.15, 'Tall pyramid climbing structure'],
  ['park_picnic_wood', 'Cedar Picnic Table', 'park', 'picnic_table', 45, 0x92400e, 0x78350f, 0xd97706, 1.0, 'Family park picnic table & benches'],
  ['park_picnic_shaded', 'Shaded Picnic Pavilion', 'park', 'picnic_table', 80, 0x78350f, 0x15803d, 0xf8fafc, 1.12, 'Covered picnic table for sunny days'],
  ['park_gazebo_white', 'Victorian White Gazebo', 'park', 'gazebo', 170, 0xf8fafc, 0x334155, 0x16a34a, 1.05, 'Octagonal garden bandstand gazebo'],
  ['park_pagoda_shelter', 'Japanese Garden Pavilion', 'park', 'gazebo', 190, 0x991b1b, 0x1e293b, 0xf59e0b, 1.08, 'Zen crimson-pillar timber shelter'],
  ['park_rain_shelter', 'Trailhead Rain Shelter', 'park', 'kiosk_hut', 95, 0x78350f, 0x475569, 0x22c55e, 1.0, 'Wooden trail map kiosk & rain cover'],
  ['park_restroom_cabin', 'Park Restroom Cabin', 'park', 'kiosk_hut', 130, 0xd6d3d1, 0x15803d, 0x0284c7, 1.12, 'Clean public park amenity building'],
  ['park_drink_fountain', 'Drinking Water Fountain', 'park', 'drinking_fountain', 35, 0x64748b, 0x38bdf8, 0xe2e8f0, 1.0, 'Stainless steel park hydration station'],
  ['park_rose_bed', 'Crimson Rose Flower Bed', 'park', 'flower_bed', 40, 0x15803d, 0xe11d48, 0xfb7185, 1.0, 'Curbed garden bed of blooming roses'],
  ['park_tulip_bed', 'Golden Tulip Garden Bed', 'park', 'flower_bed', 40, 0x16a34a, 0xfacc15, 0xf97316, 1.05, 'Vibrant spring tulip planter'],
  ['park_picket_fence', 'Timber Park Fence', 'park', 'fence', 25, 0x92400e, 0x78350f, 0xd6d3d1, 1.0, 'Low split-rail park border fencing'],
  ['park_dog_agility', 'Dog Park Agility Ramp', 'park', 'dog_agility', 75, 0x0284c7, 0xfacc15, 0x22c55e, 1.0, 'Pet play A-frame ramp and hoop'],
  ['park_outdoor_gym', 'Calisthenics Fitness Rig', 'park', 'gym_rack', 110, 0x334155, 0xf97316, 0x94a3b8, 1.05, 'Pull-up bars and outdoor gym station'],
  ['park_recycling_bin', 'Tri-Stream Recycling Bin', 'park', 'trash_bin', 25, 0x15803d, 0x2563eb, 0xf59e0b, 1.0, 'Sorted park waste and recycling station'],

  // =========================================================================
  // 4. AIRPORT PROPS (20 unique)
  // =========================================================================
  ['air_terminal_sign', 'Terminal Direction Sign', 'airport', 'airport_sign', 55, 0x0f172a, 0xfacc15, 0xf8fafc, 1.0, 'Illuminated Departures / Arrivals pylon'],
  ['air_taxiway_sign', 'Taxiway Guidance Sign', 'airport', 'airport_sign', 50, 0xfacc15, 0x0f172a, 0xef4444, 0.85, 'ICAO yellow/black runway hold-short sign'],
  ['air_flight_board', 'Flight Status Info Board', 'airport', 'info_display', 85, 0x0f172a, 0x38bdf8, 0xfacc15, 1.0, 'Live terminal arrivals & departures kiosk'],
  ['air_checkin_desk', 'Terminal Check-In Counter', 'airport', 'checkin_desk', 95, 0xf8fafc, 0x0284c7, 0x38bdf8, 1.0, 'Airline passenger ticketing counter'],
  ['air_baggage_belt', 'Baggage Claim Carousel', 'airport', 'baggage_carousel', 120, 0x334155, 0x94a3b8, 0xf59e0b, 1.05, 'Looping luggage conveyor belt'],
  ['air_gate_seating', 'Terminal Gate Seating Row', 'airport', 'bench', 50, 0x1e293b, 0x0284c7, 0x94a3b8, 1.15, 'Linked steel airport lounge seats'],
  ['air_luggage_cart', 'Baggage Trolley Cluster', 'airport', 'luggage_cart', 40, 0x94a3b8, 0x0284c7, 0xf59e0b, 1.0, 'Nested passenger luggage carts'],
  ['air_boarding_gate', 'Jetway Boarding Gate', 'airport', 'boarding_gate', 160, 0xe2e8f0, 0x0284c7, 0x38bdf8, 1.05, 'Telescoping glass passenger boarding bridge'],
  ['air_security_arch', 'Security X-Ray Checkpoint', 'airport', 'security_scanner', 110, 0x475569, 0x38bdf8, 0xef4444, 1.0, 'Walk-through detector & baggage scanner'],
  ['air_queue_barrier', 'Stanchion Queue Barrier', 'airport', 'fence', 30, 0x1e293b, 0x0284c7, 0xcbd5e1, 0.9, 'Retractable belt passenger queue divider'],
  ['air_gpu_unit', 'Ground Power Unit (GPU)', 'airport', 'gpu_cart', 95, 0xfacc15, 0x334155, 0xef4444, 1.0, 'Mobile aircraft ramp generator cart'],
  ['air_airstart_unit', 'Jet Air-Start Cart', 'airport', 'gpu_cart', 105, 0xf97316, 0x1e293b, 0xe2e8f0, 1.05, 'High-pressure turbine starter unit'],
  ['air_runway_edge_light', 'Runway Edge Beacon', 'airport', 'runway_light', 45, 0x1e293b, 0x38bdf8, 0xfef08a, 1.0, 'High-intensity runway perimeter lamp'],
  ['air_papi_lights', 'PAPI Approach Light Bar', 'airport', 'runway_light', 95, 0x334155, 0xef4444, 0xf8fafc, 1.25, 'Precision approach path indicator array'],
  ['air_fuel_hydrant', 'Apron Jet-A Fuel Hydrant', 'airport', 'fuel_hydrant', 80, 0xf59e0b, 0x475569, 0xef4444, 1.0, 'Underground aviation fuel pit & manifold'],
  ['air_windsock', 'Illuminated Airfield Windsock', 'airport', 'windsock', 65, 0xf97316, 0xf8fafc, 0x94a3b8, 1.05, 'Orange-and-white runway wind indicator'],
  ['air_radar_dome', 'Airfield Surface Radar', 'airport', 'radar_dish', 180, 0xf8fafc, 0x475569, 0x38bdf8, 1.1, 'Geodesic ground-movement radar dome'],
  ['air_stand_marker', 'Aircraft Stand Bay Board', 'airport', 'airport_sign', 55, 0x1e293b, 0x38bdf8, 0x22c55e, 1.05, 'Visual docking guidance display'],
  ['air_hangar_tools', 'Aircraft Maintenance Rig', 'airport', 'machinery', 90, 0xef4444, 0x64748b, 0xfacc15, 0.95, 'Rolling hangar hydraulic tool stand'],
  ['air_perimeter_fence', 'Airfield Security Fence', 'airport', 'fence', 40, 0x64748b, 0x94a3b8, 0xf59e0b, 1.15, 'High-security perimeter chain-link barrier'],

  // =========================================================================
  // 5. RAILWAY PROPS (20 unique)
  // =========================================================================
  ['rail_block_signal', 'Automated Rail Block Signal', 'railway', 'rail_signal', 65, 0x334155, 0x22c55e, 0xef4444, 1.0, 'Trackside multi-aspect LED railway signal'],
  ['rail_gantry_signal', 'Dual-Track Signal Gantry', 'railway', 'rail_signal', 95, 0x475569, 0x38bdf8, 0xf59e0b, 1.2, 'Overhead bridge signal for mainlines'],
  ['rail_crossing_gate', 'Automated Crossing Barrier', 'railway', 'crossing_gate', 85, 0xef4444, 0xf8fafc, 0xfacc15, 1.0, 'Flashing red-and-white level crossing boom'],
  ['rail_platform_bench', 'Station Platform Bench', 'railway', 'bench', 40, 0x1e293b, 0x0284c7, 0xcbd5e1, 1.05, 'Durable steel rail passenger seating'],
  ['rail_station_sign', 'Station Name Signboard', 'railway', 'airport_sign', 45, 0x1d4ed8, 0xf8fafc, 0x38bdf8, 1.0, 'Illuminated commuter platform nameplate'],
  ['rail_station_clock', 'Grand Station Clock', 'railway', 'station_clock', 75, 0x0f172a, 0xf8fafc, 0xef4444, 1.0, 'Precision double-sided railway clock'],
  ['rail_ticket_kiosk', 'Automated Ticket Machine', 'railway', 'ticket_kiosk', 60, 0x0284c7, 0xe2e8f0, 0x38bdf8, 1.0, 'Touchscreen rail fare & pass kiosk'],
  ['rail_platform_shelter', 'Commuter Platform Canopy', 'railway', 'bus_shelter', 110, 0x334155, 0x0284c7, 0x94a3b8, 1.1, 'Weatherproof steel station waiting canopy'],
  ['rail_relay_cabinet', 'Trackside Relay Cabinet', 'railway', 'track_cabinet', 55, 0x94a3b8, 0x475569, 0xf59e0b, 1.0, 'Signaling power & switch control box'],
  ['rail_catenary_mast', 'Electrified Catenary Pole', 'railway', 'street_lamp', 70, 0x64748b, 0x94a3b8, 0x38bdf8, 1.15, 'High-voltage overhead rail power pylon'],
  ['rail_platform_fence', 'Track Safety Guard Fence', 'railway', 'fence', 35, 0x475569, 0xfacc15, 0x94a3b8, 1.0, 'Yellow-topped railway corridor barrier'],
  ['rail_container_blue', '40ft Intermodal Container (Blue)', 'railway', 'freight_container', 70, 0x1d4ed8, 0x1e3a8a, 0xf8fafc, 1.0, 'Corrugated ocean-to-rail shipping container'],
  ['rail_container_orange', '40ft Freight Container (Amber)', 'railway', 'freight_container', 70, 0xd97706, 0x92400e, 0xfef08a, 1.0, 'Heavy industrial cargo rail container'],
  ['rail_container_stack', 'Double-Stack Containers', 'railway', 'freight_container', 120, 0x15803d, 0xb91c1c, 0xf8fafc, 1.25, 'Stacked dual-color intermodal yard containers'],
  ['rail_gantry_crane', 'Intermodal Rail Gantry Crane', 'railway', 'gantry_crane', 210, 0xd97706, 0x334155, 0xfacc15, 1.05, 'Rail-mounted container transfer crane'],
  ['rail_cargo_loader', 'Freight Forklift & Loader', 'railway', 'rail_cart', 85, 0xf59e0b, 0x1e293b, 0x94a3b8, 1.0, 'Heavy freight platform reach-loader'],
  ['rail_maint_cart', 'Track Maintenance Draisine', 'railway', 'rail_cart', 80, 0xeab308, 0x334155, 0xef4444, 0.95, 'Yellow railway inspection trolley'],
  ['rail_buffer_stop', 'Heavy Steel Buffer Stop', 'railway', 'buffer_stop', 55, 0x475569, 0xef4444, 0xfacc15, 1.0, 'End-of-line hydraulic rail bumper'],
  ['rail_platform_lamp', 'Heritage Station Lamp', 'railway', 'street_lamp', 50, 0x1e293b, 0xfef08a, 0xf59e0b, 0.95, 'Warm twin-globe platform lantern'],
  ['rail_departure_board', 'Rail Timetable Display', 'railway', 'info_display', 80, 0x1e293b, 0xf59e0b, 0xf8fafc, 1.0, 'LED next-train platform schedule screen'],

  // =========================================================================
  // 6. COMMERCIAL PROPS (20 unique)
  // =========================================================================
  ['com_neon_sign', 'Boutique Neon Signboard', 'commercial', 'shop_sign', 55, 0xec4899, 0x1e293b, 0x38bdf8, 1.0, 'Glowing vertical retail storefront sign'],
  ['com_coffee_sign', 'Artisan Cafe Signpost', 'commercial', 'shop_sign', 45, 0x78350f, 0xfef3c7, 0xd97706, 0.95, 'Warm timber coffee house blade sign'],
  ['com_cafe_bistro', 'Sidewalk Bistro Set', 'commercial', 'cafe_set', 55, 0x1e293b, 0xf8fafc, 0xd97706, 1.0, 'Round bistro table with twin chairs'],
  ['com_cafe_terrace', 'Umbrella Cafe Terrace', 'commercial', 'umbrella_table', 75, 0x15803d, 0xf8fafc, 0x92400e, 1.05, 'Shaded outdoor coffee dining set'],
  ['com_hotdog_cart', 'Street Food Cart', 'commercial', 'food_cart', 65, 0xef4444, 0xfacc15, 0xe2e8f0, 1.0, 'Striped awning gourmet street cart'],
  ['com_coffee_cart', 'Mobile Espresso Cart', 'commercial', 'food_cart', 70, 0x78350f, 0x38bdf8, 0xf8fafc, 1.02, 'Artisanal sidewalk coffee kiosk cart'],
  ['com_news_kiosk', 'Corner Newsstand Kiosk', 'commercial', 'kiosk_hut', 95, 0x1d4ed8, 0xf8fafc, 0xf59e0b, 0.95, 'Classic urban magazine & snack booth'],
  ['com_flower_kiosk', 'Florist Street Stall', 'commercial', 'market_stall', 80, 0x16a34a, 0xec4899, 0xfacc15, 1.0, 'Canopied fresh bouquet market stand'],
  ['com_soda_vending', 'Beverage Vending Machine', 'commercial', 'vending_machine', 40, 0xdc2626, 0xe2e8f0, 0x38bdf8, 1.0, 'Illuminated cold drink vending cabinet'],
  ['com_snack_vending', 'Smart Parcel & Snack Kiosk', 'commercial', 'vending_machine', 50, 0x0284c7, 0xf8fafc, 0xf59e0b, 1.05, 'Modern 24/7 automated retail locker'],
  ['com_farmers_stall', 'Farmers Market Stall', 'commercial', 'market_stall', 75, 0xd97706, 0x22c55e, 0xfef3c7, 1.05, 'Striped awning produce stand with crates'],
  ['com_craft_stall', 'Artisan Craft Tent', 'commercial', 'market_stall', 80, 0x7c3aed, 0xf8fafc, 0xf59e0b, 1.02, 'Festival pop-up boutique pavilion'],
  ['com_ad_totem', 'Illuminated Citylight Totem', 'commercial', 'info_display', 70, 0x1e293b, 0x38bdf8, 0xf43f5e, 0.95, 'Double-sided sidewalk advertising panel'],
  ['com_patio_umbrella', 'Designer Patio Parasol', 'commercial', 'umbrella_table', 60, 0x0284c7, 0xf8fafc, 0x64748b, 1.0, 'Large commercial courtyard sun umbrella'],
  ['com_cart_corral', 'Shopping Cart Corral', 'commercial', 'shopping_cart_bay', 55, 0x64748b, 0x0284c7, 0xe2e8f0, 1.0, 'Covered supermarket trolley return bay'],
  ['com_delivery_crates', 'Storefront Delivery Stack', 'commercial', 'delivery_crates', 30, 0xb45309, 0x2563eb, 0xd97706, 1.0, 'Stacked commercial supply boxes & handtruck'],
  ['com_menu_easel', 'Sidewalk Chalkboard Menu', 'commercial', 'menu_board', 25, 0x1e293b, 0x92400e, 0xfef08a, 1.0, 'A-frame cafe specials sandwich board'],
  ['com_atm_kiosk', 'Express Bank ATM Booth', 'commercial', 'atm_booth', 85, 0x0f172a, 0x0ea5e9, 0x22c55e, 1.0, 'Walk-up illuminated cash dispenser booth'],
  ['com_display_window', 'Retail Showcase Vitrine', 'commercial', 'info_display', 75, 0xf8fafc, 0x38bdf8, 0xf59e0b, 1.05, 'Freestanding glass plaza display case'],
  ['com_outdoor_dining', 'Plaza Long Dining Table', 'commercial', 'picnic_table', 65, 0x334155, 0x92400e, 0xfef3c7, 1.05, 'Communal food-court timber table'],

  // =========================================================================
  // 7. INDUSTRIAL PROPS (20 unique)
  // =========================================================================
  ['ind_fuel_tank', 'Horizontal Fuel Storage Tank', 'industrial', 'storage_tank', 95, 0xe2e8f0, 0x475569, 0xef4444, 1.0, 'Pressurized steel industrial fuel tank'],
  ['ind_chem_silo', 'Vertical Chemical Silo', 'industrial', 'storage_tank', 110, 0xcbd5e1, 0x0284c7, 0xf59e0b, 1.15, 'Tall cylindrical refinery storage silo'],
  ['ind_pipe_rack', 'Overhead Steel Pipe Rack', 'industrial', 'pipe_rack', 85, 0x64748b, 0xf59e0b, 0x94a3b8, 1.0, 'Industrial conduit & pressurized pipeline bridge'],
  ['ind_valve_manifold', 'Pipeline Valve Manifold', 'industrial', 'pipe_rack', 70, 0x475569, 0xef4444, 0xfacc15, 0.88, 'High-pressure junction & shutoff wheels'],
  ['ind_diesel_gen', 'Backup Diesel Generator', 'industrial', 'generator', 100, 0xd97706, 0x1e293b, 0x94a3b8, 1.0, 'Acoustic-enclosed factory power unit'],
  ['ind_turbine_unit', 'Industrial Compressor Skid', 'industrial', 'generator', 115, 0x0369a1, 0x334155, 0x38bdf8, 1.08, 'Heavy rotary air compression machinery'],
  ['ind_cnc_press', 'Heavy Hydraulic Press', 'industrial', 'machinery', 105, 0x475569, 0xf97316, 0x94a3b8, 1.05, 'Factory yard steel fabrication rig'],
  ['ind_pallet_wood', 'Stacked Timber Pallets', 'industrial', 'pallet_stack', 30, 0xa16207, 0xca8a04, 0x78350f, 1.0, 'Wrapped warehouse shipping pallets'],
  ['ind_drum_pallet', 'Steel Oil Drum Pallet', 'industrial', 'pallet_stack', 40, 0x1d4ed8, 0xef4444, 0xfacc15, 0.95, 'Hazard-labeled 55-gallon industrial barrels'],
  ['ind_yard_container', 'Industrial Storage Container', 'industrial', 'freight_container', 75, 0x475569, 0x334155, 0xf59e0b, 0.95, 'Weatherproof steel equipment container'],
  ['ind_jib_crane', 'Factory Yard Jib Crane', 'industrial', 'gantry_crane', 145, 0xeab308, 0x1e293b, 0xef4444, 0.85, 'Rotating yellow steel cargo hoist'],
  ['ind_belt_conveyor', 'Bulk Material Conveyor', 'industrial', 'conveyor', 95, 0x64748b, 0x1e293b, 0xf59e0b, 1.0, 'Inclined ore & aggregate belt conveyor'],
  ['ind_steel_rack', 'Heavy Cantilever Steel Rack', 'industrial', 'cargo_rack', 70, 0x0284c7, 0xf97316, 0x94a3b8, 1.0, 'Outdoor stacked steel beam storage rack'],
  ['ind_hvac_chiller', 'Industrial HVAC Chiller', 'industrial', 'hvac_unit', 80, 0x94a3b8, 0x334155, 0x38bdf8, 1.0, 'Twin-fan rooftop & yard cooling unit'],
  ['ind_water_tank', 'Elevated Factory Water Tank', 'industrial', 'storage_tank', 95, 0x64748b, 0x0ea5e9, 0xcbd5e1, 1.08, 'Cylindrical steel fire-reserve cistern'],
  ['ind_transformer', 'High-Voltage Transformer', 'industrial', 'transformer', 110, 0x475569, 0x38bdf8, 0xfacc15, 1.0, 'Substation finned oil transformer & bushings'],
  ['ind_hazard_sign', 'Industrial Safety Sign', 'industrial', 'sign_post', 25, 0xfacc15, 0x1e293b, 0xef4444, 0.95, 'High-voltage & hard-hat zone notice'],
  ['ind_tool_shed', 'Maintenance Workshop Booth', 'industrial', 'kiosk_hut', 85, 0x475569, 0xf97316, 0x94a3b8, 0.95, 'Corrugated steel yard equipment shack'],
  ['ind_loading_dock', 'Hydraulic Loading Ramp', 'industrial', 'loading_dock', 90, 0x64748b, 0xfacc15, 0x1e293b, 1.0, 'Mobile freight truck dock leveler'],
  ['ind_floodlight_tower', 'Yard Work Floodlight Mast', 'industrial', 'street_lamp', 75, 0x334155, 0xfef9c3, 0xf59e0b, 1.2, 'Tall four-lamp industrial work light'],

  // =========================================================================
  // 8. WATERFRONT PROPS (20 unique)
  // =========================================================================
  ['water_timber_dock', 'Timber Floating Boat Dock', 'waterfront', 'boat_dock', 95, 0x854d0e, 0x5c4033, 0xe2e8f0, 1.0, 'Modular wooden marina finger pier'],
  ['water_kayak_launch', 'Kayak & Paddleboard Launch', 'waterfront', 'boat_dock', 85, 0x0284c7, 0xf59e0b, 0x92400e, 0.92, 'Low-freeboard recreational water dock'],
  ['water_mooring_bollard', 'Cast-Iron Mooring Bollard', 'waterfront', 'cleat_mooring', 30, 0x1e293b, 0xfacc15, 0x64748b, 1.0, 'Heavy harbor ship tie-down post'],
  ['water_timber_piling', 'Clustered Harbor Pilings', 'waterfront', 'cleat_mooring', 40, 0x6b4423, 0x4a2f18, 0xd6d3d1, 1.15, 'Rope-bound weathered marine timber posts'],
  ['water_channel_buoy', 'Red Navigation Buoy', 'waterfront', 'buoy', 45, 0xdc2626, 0xf8fafc, 0xfef08a, 1.0, 'Glowing harbor channel marker buoy'],
  ['water_green_buoy', 'Starboard Channel Buoy', 'waterfront', 'buoy', 45, 0x16a34a, 0xf8fafc, 0x4ade80, 1.0, 'Floating green fairway marker'],
  ['water_lifeguard_tower', 'Coastal Lifeguard Tower', 'waterfront', 'lifeguard_tower', 110, 0xf8fafc, 0xef4444, 0x0284c7, 1.0, 'Elevated timber beach rescue station'],
  ['water_beach_umbrella', 'Striped Beach Umbrella', 'waterfront', 'beach_umbrella', 35, 0x0284c7, 0xf8fafc, 0xf59e0b, 1.0, 'Sunshade parasol for sandy shores'],
  ['water_coral_umbrella', 'Tropical Coral Parasol', 'waterfront', 'beach_umbrella', 35, 0xf43f5e, 0xfef3c7, 0x92400e, 1.02, 'Resort-style beach shade umbrella'],
  ['water_sun_lounger', 'Resort Sun Lounger Pair', 'waterfront', 'lounge_chair', 45, 0xf8fafc, 0x0ea5e9, 0x92400e, 1.0, 'Reclining teak & canvas beach chairs'],
  ['water_pier_lamp', 'Nautical Pier Lantern', 'waterfront', 'street_lamp', 55, 0x1e293b, 0xfef08a, 0x0284c7, 0.95, 'Weatherproof coastal promenade lamp'],
  ['water_fishing_rack', 'Angler Rod & Crate Rack', 'waterfront', 'fishing_rack', 45, 0x78350f, 0x0284c7, 0xf59e0b, 1.0, 'Harbor fisherman net & tackle stand'],
  ['water_harbor_crane', 'Quayside Cargo Hoist', 'waterfront', 'harbor_crane', 175, 0x0284c7, 0xf59e0b, 0x334155, 1.05, 'Marine dockside container derrick'],
  ['water_ship_container', 'Quay Reefers Container', 'waterfront', 'freight_container', 75, 0xf8fafc, 0x0284c7, 0x38bdf8, 0.95, 'Refrigerated maritime shipping box'],
  ['water_quay_bench', 'Teak Waterfront Bench', 'waterfront', 'bench', 40, 0x92400e, 0x334155, 0x0284c7, 1.05, 'Salt-resistant boardwalk viewing bench'],
  ['water_boardwalk_rail', 'Nautical Rope Rail Fence', 'waterfront', 'fence', 35, 0x78350f, 0xd6d3d1, 0x92400e, 0.95, 'Timber posts strung with marine rope'],
  ['water_ferry_sign', 'Ferry Boarding Signpost', 'waterfront', 'airport_sign', 50, 0x0369a1, 0xf8fafc, 0x38bdf8, 1.0, 'Harbor ferry timetable & pier marker'],
  ['water_lifebuoy_ring', 'Emergency Lifebuoy Post', 'waterfront', 'lifebuoy_post', 30, 0xef4444, 0xf8fafc, 0x475569, 1.0, 'Quayside orange rescue ring station'],
  ['water_beacon_tower', 'Harbor Breakwater Beacon', 'waterfront', 'lighthouse_mini', 135, 0xf8fafc, 0xdc2626, 0xfef08a, 1.05, 'Striped mini lighthouse pier beacon'],
  ['water_telescope', 'Scenic Coin Telescope', 'waterfront', 'parking_meter', 50, 0x64748b, 0xfbbf24, 0x0f172a, 1.0, 'Promenade harbor viewing binoculars'],
];

export const PROPS_CATALOG: PropCatalogItem[] = RAW_PROPS.map(
  ([id, name, category, archetype, cost, primaryColor, secondaryColor, accentColor, scale, description]) => ({
    id,
    name,
    category,
    archetype,
    cost,
    primaryColor,
    secondaryColor,
    accentColor,
    scale,
    description,
  })
);

export const PROPS_BY_ID: Record<string, PropCatalogItem> = Object.fromEntries(
  PROPS_CATALOG.map((p) => [p.id, p])
);

export function getPropsByCategory(category: PropCategory): PropCatalogItem[] {
  return PROPS_CATALOG.filter((p) => p.category === category);
}
