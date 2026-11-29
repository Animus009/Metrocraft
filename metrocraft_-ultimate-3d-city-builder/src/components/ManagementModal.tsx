import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  BarChart3,
  Calendar,
  Car,
  Check,
  CloudLightning,
  CloudRain,
  Coins,
  Edit3,
  FileText,
  Flame,
  FolderOpen,
  Palette,
  Plane,
  Plus,
  Save,
  Sparkles,
  TrainFront,
  Trash2,
  TrendingUp,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENT_CATALOG,
  AIRCRAFT_LABELS,
  AIRPORT_UPGRADE_CONFIG,
  BUILDING_CATALOG,
  CARGO_TRAIN_LABELS,
  EVENT_CATALOG,
  MILESTONES,
  POLICIES,
  ROAD_CATALOG,
  ROAD_SURFACES,
} from '../game/catalog';
import { getMapById } from '../game/maps';
import {
  AircraftCategory,
  AirportUpgradeState,
  CargoTrainCategory,
  CityCustomization,
  CityDistrict,
  CityEventType,
  HudSnapshot,
  PolicyState,
  SaveSlotSummary,
  TrafficSettings,
  VehicleCategory,
  WeatherType,
} from '../game/types';
import { HistoryChartsTab } from './HistoryChartsTab';
import { MusicToggleButton } from './MusicToggleButton';

export type ManagementTab =
  | 'economy'
  | 'airport'
  | 'rail'
  | 'traffic'
  | 'events'
  | 'prestige'
  | 'history'
  | 'customize'
  | 'policies'
  | 'weather'
  | 'saves'
  | 'stats';

interface ManagementModalProps {
  initialTab: ManagementTab;
  hud: HudSnapshot;
  savedCities: SaveSlotSummary[];
  currentCityId: string;
  onClose: () => void;
  onSetTax: (zone: 'res' | 'com' | 'ind' | 'off', value: number) => void;
  onTakeLoan: (amount: number) => void;
  onRepayLoan: (amount: number) => void;
  onTogglePolicy: (key: keyof PolicyState) => void;
  onSetWeather: (weather: WeatherType) => void;
  onToggleAutoWeather: () => void;
  onSetTimeOfDay: (hour: number) => void;
  onTriggerDisaster: (kind: 'fire' | 'storm' | 'quake') => void;
  onManualSave: () => void;
  onLoadCity: (cityId: string) => void;
  onDeleteCity: (cityId: string) => void;
  onRenameCity: (cityId: string, newName: string) => void;
  onUpdateTrafficSettings: (patch: Partial<TrafficSettings>) => void;
  onLaunchEvent: (params: {
    type: CityEventType;
    venueBuildingId: string | null;
    ticketPrice: number;
    securityLevel: 'standard' | 'high';
    transitBoost: boolean;
  }) => void;
  onUpdateCustomization: (patch: Partial<CityCustomization>) => void;
  onSetCityName: (name: string) => void;
  onCreateDistrict: (name: string, color: string, specialty: CityDistrict['specialty']) => void;
  onToggleDistrictTile: (districtId: string, tileKeyStr: string) => void;
  onDeleteDistrict: (districtId: string) => void;
  onUpgradeAirport: (key: keyof AirportUpgradeState) => void;
}

const VEHICLE_LABELS: Record<VehicleCategory, string> = {
  car: 'Cars',
  motorcycle: 'Motorcycles',
  bus: 'City Buses',
  taxi: 'Taxis',
  van: 'Delivery Vans',
  truck: 'Freight Trucks',
  garbage: 'Garbage Trucks',
  police: 'Police Cruisers',
  ambulance: 'Ambulances',
  fire: 'Fire Engines',
  construction: 'Construction',
};

const COLOR_SWATCHES = [
  '#f59e0b',
  '#38bdf8',
  '#10b981',
  '#8b5cf6',
  '#f43f5e',
  '#06b6d4',
  '#eab308',
  '#ec4899',
];

const DISTRICT_SPECIALTIES: Array<{
  value: CityDistrict['specialty'];
  label: string;
  bonus: string;
}> = [
  { value: 'general', label: 'General Urban', bonus: 'Balanced growth' },
  { value: 'historic', label: 'Historic Quarter', bonus: '+Tourism & Land Value' },
  { value: 'tech', label: 'Tech Corridor', bonus: '+Office & Education' },
  { value: 'tourism', label: 'Tourism Zone', bonus: '+Visitors & Events' },
  { value: 'eco', label: 'Eco District', bonus: '-Pollution & +Happiness' },
  { value: 'industrial', label: 'Industrial Hub', bonus: '+Resource Output' },
];

export const ManagementModal: React.FC<ManagementModalProps> = ({
  initialTab,
  hud,
  savedCities,
  currentCityId,
  onClose,
  onSetTax,
  onTakeLoan,
  onRepayLoan,
  onTogglePolicy,
  onSetWeather,
  onToggleAutoWeather,
  onSetTimeOfDay,
  onTriggerDisaster,
  onManualSave,
  onLoadCity,
  onDeleteCity,
  onRenameCity,
  onUpdateTrafficSettings,
  onLaunchEvent,
  onUpdateCustomization,
  onSetCityName,
  onCreateDistrict,
  onToggleDistrictTile,
  onDeleteDistrict,
  onUpgradeAirport,
}) => {
  const normalizedInitial: ManagementTab = initialTab === 'stats' ? 'prestige' : initialTab;
  const [tab, setTab] = useState<ManagementTab>(normalizedInitial);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Event planner form state
  const [eventType, setEventType] = useState<CityEventType>('concert');
  const [venueId, setVenueId] = useState<string>('');
  const [ticketPrice, setTicketPrice] = useState<number>(EVENT_CATALOG[0].defaultTicketPrice);
  const [securityLevel, setSecurityLevel] = useState<'standard' | 'high'>('standard');
  const [transitBoost, setTransitBoost] = useState<boolean>(false);

  // City customization & district form state
  const [cityNameDraft, setCityNameDraft] = useState<string>(hud.cityName);
  const [mottoDraft, setMottoDraft] = useState<string>(hud.customization.motto);
  const [districtName, setDistrictName] = useState<string>('');
  const [districtColor, setDistrictColor] = useState<string>('#38bdf8');
  const [districtSpecialty, setDistrictSpecialty] = useState<CityDistrict['specialty']>('tech');

  const isSandbox = hud.difficulty === 'sandbox';
  const b = hud.economy.breakdown;
  const selectedEventDef = EVENT_CATALOG.find((e) => e.type === eventType) ?? EVENT_CATALOG[0];

  const eventVenues = useMemo(() => {
    return hud.buildings
      .filter((bld) => {
        const def = BUILDING_CATALOG[bld.type];
        return (
          def &&
          (def.category === 'parks' ||
            def.category === 'landmarks' ||
            def.category === 'waterfront')
        );
      })
      .map((bld) => ({
        id: bld.id,
        name: BUILDING_CATALOG[bld.type]?.name ?? bld.type,
        category: BUILDING_CATALOG[bld.type]?.category ?? 'parks',
        capacity: BUILDING_CATALOG[bld.type]?.visitorCapacity ?? 250,
      }));
  }, [hud.buildings]);

  const totalEventCost =
    selectedEventDef.baseCost +
    (securityLevel === 'high' ? 850 : 0) +
    (transitBoost ? 650 : 0);

  const tabs: Array<{
    id: ManagementTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'economy', label: 'Economy', icon: Coins },
    { id: 'airport', label: 'Airport Hub', icon: Plane },
    { id: 'rail', label: 'Rail & Cargo', icon: TrainFront },
    { id: 'traffic', label: 'Traffic', icon: Car },
    { id: 'events', label: 'Events', icon: Calendar },
    { id: 'prestige', label: 'Prestige', icon: Award },
    { id: 'history', label: 'History', icon: TrendingUp },
    { id: 'customize', label: 'Customize', icon: Palette },
    { id: 'policies', label: 'Policies', icon: FileText },
    { id: 'weather', label: 'Weather', icon: CloudRain },
    { id: 'saves', label: 'Saves', icon: FolderOpen },
  ];

  const roadUsageRows = useMemo(() => {
    const map = hud.trafficStats.roadUsageByType ?? {};
    return Object.entries(map)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [hud.trafficStats.roadUsageByType]);

  const prestigePillars = [
    { label: 'Population', value: hud.prestige.population, max: 120, color: 'bg-emerald-500' },
    { label: 'Economy', value: hud.prestige.economy, max: 100, color: 'bg-amber-400' },
    { label: 'Happiness', value: hud.prestige.happiness, max: 100, color: 'bg-teal-400' },
    { label: 'Education', value: hud.prestige.education, max: 90, color: 'bg-sky-400' },
    { label: 'Health', value: hud.prestige.health, max: 90, color: 'bg-rose-400' },
    { label: 'Tourism', value: hud.prestige.tourism, max: 110, color: 'bg-violet-400' },
    { label: 'Public Transit', value: hud.prestige.transit, max: 90, color: 'bg-cyan-400' },
    { label: 'Environment', value: hud.prestige.environment, max: 90, color: 'bg-lime-400' },
    { label: 'Safety', value: hud.prestige.safety, max: 80, color: 'bg-blue-400' },
    { label: 'Infrastructure', value: hud.prestige.infrastructure, max: 90, color: 'bg-slate-300' },
    { label: 'Landmarks & Icons', value: hud.prestige.landmarks, max: 180, color: 'bg-amber-300' },
  ];

  return (
    <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-xl bg-[#0e1520] border border-white/14 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <MusicToggleButton compact />
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* ECONOMY */}
          {tab === 'economy' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div className="space-y-5">
                <div>
                  <h3 className="font-display font-semibold text-white mb-3">Municipal Tax Rates</h3>
                  <div className="space-y-3.5 bg-[#131c29] p-4 rounded-lg border border-white/8">
                    {(
                      [
                        { key: 'res', label: 'Residential Tax', val: hud.economy.taxRes, color: 'accent-emerald-500' },
                        { key: 'com', label: 'Commercial Tax', val: hud.economy.taxCom, color: 'accent-sky-500' },
                        { key: 'ind', label: 'Industrial Tax', val: hud.economy.taxInd, color: 'accent-amber-500' },
                        { key: 'off', label: 'Office Tax', val: hud.economy.taxOff ?? 9, color: 'accent-cyan-500' },
                      ] as const
                    ).map((row) => (
                      <div key={row.key}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-300">{row.label}</span>
                          <span className="font-mono-num font-semibold text-white">{row.val}%</span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={20}
                          value={row.val}
                          onChange={(e) => onSetTax(row.key, Number(e.target.value))}
                          className={`w-full ${row.color}`}
                        />
                      </div>
                    ))}
                    <p className="text-[11px] text-slate-400">
                      Lower taxes boost RCI demand and happiness. Rates above 12% slow growth.
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="font-display font-semibold text-white mb-3">Municipal Bonds & Debt</h3>
                  <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Active Loan Balance</span>
                      <span className="font-mono-num font-semibold text-rose-300">
                        ${hud.economy.loanBalance.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={isSandbox || hud.economy.loanBalance >= 250000}
                        onClick={() => onTakeLoan(25000)}
                        className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold text-xs cursor-pointer"
                      >
                        Borrow $25,000
                      </button>
                      <button
                        disabled={isSandbox || hud.economy.loanBalance >= 200000}
                        onClick={() => onTakeLoan(50000)}
                        className="px-3 py-1.5 rounded bg-[#1b293d] hover:bg-[#243650] disabled:opacity-40 text-white border border-white/12 text-xs cursor-pointer"
                      >
                        Borrow $50,000
                      </button>
                      <button
                        disabled={isSandbox || hud.economy.loanBalance === 0 || hud.economy.money < 10000}
                        onClick={() => onRepayLoan(25000)}
                        className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs cursor-pointer"
                      >
                        Repay $25,000
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-display font-semibold text-white mb-3">Budget Breakdown (per tick)</h3>
                <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-2 text-xs font-mono-num">
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">Residential Taxes</span>
                    <span>+${b.resTax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">Commercial Taxes</span>
                    <span>+${b.comTax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">Industrial Taxes</span>
                    <span>+${b.indTax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">Office Taxes</span>
                    <span>+${(b.offTax ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">Resource & Industry Exports</span>
                    <span>+${(b.resourceRevenue ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">Waterfront Business</span>
                    <span>+${(b.waterfrontRevenue ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">City Events & Tickets</span>
                    <span>+${(b.eventRevenue ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">Road Tolls</span>
                    <span>+${(b.tollRevenue ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">Public Transit & Seaports</span>
                    <span>+${b.transitRevenue.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">International Airport & Air Cargo</span>
                    <span>+${(b.airportRevenue ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">Railways & Freight Logistics</span>
                    <span>+${(b.railCargoRevenue ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span className="font-sans text-slate-300">Tourism Revenue</span>
                    <span>+${b.tourismRevenue.toLocaleString()}</span>
                  </div>

                  <div className="border-t border-white/10 my-2 pt-2 space-y-2">
                    <div className="flex justify-between text-rose-300">
                      <span className="font-sans text-slate-300">Roads, Bridges & Rail Upkeep</span>
                      <span>-${b.roadUpkeep.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-rose-300">
                      <span className="font-sans text-slate-300">Utilities, Parks & Landmarks</span>
                      <span>-${b.buildingUpkeep.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-rose-300">
                      <span className="font-sans text-slate-300">City Policies</span>
                      <span>-${b.policyUpkeep.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-rose-300">
                      <span className="font-sans text-slate-300">Loan Interest</span>
                      <span>-${b.loanInterest.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="border-t border-white/14 pt-3 mt-2 flex justify-between text-sm font-semibold">
                    <span className="font-sans text-white">Net Cashflow</span>
                    <span className={hud.economy.lastNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      {hud.economy.lastNet >= 0 ? '+' : ''}${hud.economy.lastNet.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* INTERNATIONAL AIRPORT MANAGEMENT DASHBOARD */}
          {tab === 'airport' && (() => {
            const as = hud.airportStats;
            const totalFleet = Object.values(as.activeAircraftByType).reduce((sum, n) => sum + n, 0);
            const netAir = as.income - as.expenses;
            return (
            <div className="space-y-5 text-xs">
              {/* Top KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Daily Passengers</span>
                  <span className="font-mono-num text-base font-bold text-white mt-1 block">
                    {as.passengers.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono-num">
                    Cap {as.airportCapacity.toLocaleString()} · Term {as.terminalCapacity.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Flight Movements</span>
                  <span className="font-mono-num text-base font-bold text-sky-300 mt-1 block">
                    {as.aircraftMovements}/day
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono-num">
                    {as.arrivals} Arr · {as.departures} Dep
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Air Cargo Volume</span>
                  <span className="font-mono-num text-base font-bold text-amber-300 mt-1 block">
                    {as.cargoVolume.toLocaleString()} t
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono-num">
                    Runways {as.runwayCount} · Use {as.runwayUsagePct}%
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Airport Rating</span>
                  <span className="font-mono-num text-base font-bold text-emerald-400 mt-1 block">
                    {as.rating}/100
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono-num">
                    Parking {as.parkingOccupancyPct}% · {as.terminalCount} Terms · {as.gateCount} Gates
                  </span>
                </div>
              </div>

              {/* Financial Summary Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#131c29] p-3.5 rounded-lg border border-white/8 font-mono-num">
                <div>
                  <span className="text-slate-400 font-sans block">Airport Revenue</span>
                  <span className="text-emerald-400 font-bold text-sm">
                    +${as.income.toLocaleString()}/tick
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-sans block">Airport Operating Expenses</span>
                  <span className="text-rose-300 font-bold text-sm">
                    -${as.expenses.toLocaleString()}/tick
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-sans block">Net Aviation Profit</span>
                  <span
                    className={`font-bold text-sm ${
                      netAir >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {netAir >= 0 ? '+' : ''}${netAir.toLocaleString()}/tick
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* 7-Aircraft Fleet Breakdown */}
                <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-semibold text-sm text-white">
                      Active Aircraft Operations (7 Classes)
                    </h3>
                    <span className="text-[11px] text-sky-300 font-mono-num">
                      {totalFleet} active flights
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(Object.keys(AIRCRAFT_LABELS) as AircraftCategory[]).map((cat) => (
                      <div
                        key={cat}
                        className="flex items-center justify-between px-3 py-2 rounded bg-[#0c131d] border border-white/6"
                      >
                        <span className="text-slate-200">{AIRCRAFT_LABELS[cat]}</span>
                        <span className="font-mono-num font-bold text-sky-300">
                          {as.activeAircraftByType[cat] ?? 0}
                        </span>
                      </div>
                    ))}
                  </div>
                  {as.runwayCount === 0 && (
                    <p className="text-[11px] text-amber-300/90 pt-1">
                      Build Runways, Terminals, ATC Control Tower, Taxiways & Air Cargo Terminal from
                      the <strong>Airport</strong> dock category to launch live landing & take-off
                      operations.
                    </p>
                  )}
                </div>

                {/* Airport Facility Upgrades (Levels 1-5) */}
                <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-3">
                  <h3 className="font-display font-semibold text-sm text-white">
                    Airport Expansion & Upgrade Programs
                  </h3>
                  <div className="space-y-2">
                    {AIRPORT_UPGRADE_CONFIG.map((cfg) => {
                      const lvl = hud.airportUpgrades[cfg.key] ?? 1;
                      const maxLvl = 5;
                      const maxed = lvl >= maxLvl;
                      const cost = cfg.baseCost * lvl;
                      const canAfford = isSandbox || hud.economy.money >= cost;
                      return (
                        <div
                          key={cfg.key}
                          className="p-2.5 rounded-lg bg-[#0c131d] border border-white/8 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-white">{cfg.name}</span>
                              <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                                Lv {lvl}/{maxLvl}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              {cfg.description}
                            </p>
                          </div>
                          <button
                            disabled={maxed || !canAfford}
                            onClick={() => onUpgradeAirport(cfg.key)}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md font-semibold text-[11px] shrink-0 transition-colors ${
                              maxed
                                ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 cursor-default'
                                : canAfford
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {maxed ? (
                              'MAX'
                            ) : (
                              <>
                                <ArrowUpCircle className="w-3.5 h-3.5" />
                                {isSandbox ? 'Free' : `$${(cost / 1000).toFixed(1)}k`}
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
            );
          })()}

          {/* RAILWAYS & CARGO FREIGHT DASHBOARD */}
          {tab === 'rail' && (() => {
            const rs = hud.railCargoStats;
            const totalCargoTrains = Object.values(rs.activeCargoByType).reduce((sum, n) => sum + n, 0);
            const netRail = rs.income - rs.expenses;
            return (
            <div className="space-y-5 text-xs">
              {/* Dual Independent External Railway Corridor Status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-4 rounded-lg bg-[#101f30] border border-sky-400/35 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-white">
                      Line 1 · External Passenger Railway
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        rs.passengerConnected
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {rs.passengerConnected
                        ? 'Connected to City'
                        : 'External Active · Connect West Stub'}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-snug">
                    Runs parallel on the <strong>West flank</strong> beside the external highway.
                    Connect <strong>Passenger Rail</strong> tracks from the cyan ring to bring
                    regional commuters & tourists straight into city stations.
                  </p>
                  <div className="flex items-center gap-4 pt-1 font-mono-num text-[11px] text-sky-200">
                    <span>Status: {rs.externalPassengerActive ? 'Trains Running' : 'Idle'}</span>
                    <span>Passengers: {rs.passengerVolume.toLocaleString()}/day</span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#1f1a10] border border-amber-400/35 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-white">
                      Line 2 · External Cargo Freight Railway
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        rs.cargoConnected
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {rs.cargoConnected
                        ? 'Connected to City'
                        : 'External Active · Connect East Stub'}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-snug">
                    Runs independently on the <strong>East flank</strong> beside the external
                    highway. Connect <strong>Cargo Freight Rail</strong> tracks from the amber ring
                    to link Freight Stations, Container Yards & industry exports.
                  </p>
                  <div className="flex items-center gap-4 pt-1 font-mono-num text-[11px] text-amber-200">
                    <span>Status: {rs.externalCargoActive ? 'Freight Running' : 'Idle'}</span>
                    <span>Cargo: {rs.cargoVolume.toLocaleString()} t/day</span>
                  </div>
                </div>
              </div>

              {/* Rail & Freight KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Daily Freight Volume</span>
                  <span className="font-mono-num text-base font-bold text-amber-300 mt-1 block">
                    {rs.cargoVolume.toLocaleString()} t
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Train Frequency</span>
                  <span className="font-mono-num text-base font-bold text-white mt-1 block">
                    {rs.trainFrequency}/day
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Freight Capacity</span>
                  <span className="font-mono-num text-base font-bold text-sky-300 mt-1 block">
                    {rs.freightCapacity.toLocaleString()} t
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Rail Net Income</span>
                  <span
                    className={`font-mono-num text-base font-bold mt-1 block ${
                      netRail >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {netRail >= 0 ? '+' : ''}${netRail.toLocaleString()}/t
                  </span>
                </div>
              </div>

              {/* 9 Distinct Cargo Train Types Fleet Breakdown */}
              <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-semibold text-sm text-white">
                    Active Cargo Freight Train Fleet (9 Train Types)
                  </h3>
                  <span className="text-[11px] text-amber-300 font-mono-num">
                    {totalCargoTrains} cargo trains · {rs.freightFacilities} freight hubs
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(Object.keys(CARGO_TRAIN_LABELS) as CargoTrainCategory[]).map((cat) => (
                    <div
                      key={cat}
                      className="flex items-center justify-between px-3 py-2 rounded bg-[#0c131d] border border-white/6"
                    >
                      <span className="text-slate-200 truncate">{CARGO_TRAIN_LABELS[cat]}</span>
                      <span className="font-mono-num font-bold text-amber-300 ml-2">
                        {rs.activeCargoByType[cat] ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            );
          })()}

          {/* TRAFFIC INTELLIGENCE DASHBOARD */}
          {tab === 'traffic' && (
            <div className="space-y-5 text-xs">
              {/* Top KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Congestion</span>
                  <span
                    className={`font-mono-num text-base font-bold mt-1 block ${
                      hud.trafficStats.congestionPct > 55
                        ? 'text-rose-400'
                        : hud.trafficStats.congestionPct > 30
                        ? 'text-amber-300'
                        : 'text-emerald-400'
                    }`}
                  >
                    {hud.trafficStats.congestionPct}%
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Avg Travel Time</span>
                  <span className="font-mono-num text-base font-bold text-white mt-1 block">
                    {hud.trafficStats.avgTravelTimeMin.toFixed(1)} min
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Active Volume</span>
                  <span className="font-mono-num text-base font-bold text-sky-300 mt-1 block">
                    {hud.trafficStats.trafficVolume.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Public Transit</span>
                  <span className="font-mono-num text-base font-bold text-emerald-300 mt-1 block">
                    {hud.trafficStats.publicTransportUsagePct}%
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Incidents</span>
                  <span
                    className={`font-mono-num text-base font-bold mt-1 block ${
                      hud.trafficStats.accidentCount > 0 ? 'text-rose-400' : 'text-slate-200'
                    }`}
                  >
                    {hud.trafficStats.accidentCount}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#131c29] border border-white/8">
                  <span className="text-slate-400 block">Rush Hour</span>
                  <span
                    className={`font-mono-num text-base font-bold mt-1 block ${
                      hud.trafficStats.rushHourActive ? 'text-amber-400' : 'text-slate-300'
                    }`}
                  >
                    {hud.trafficStats.rushHourActive ? 'Active' : 'Normal'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Traffic Controls */}
                <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-4">
                  <h3 className="font-display font-semibold text-sm text-white">Traffic Management Controls</h3>

                  <div>
                    <span className="text-slate-300 block mb-1.5">Citywide Speed Limit</span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'slow', label: 'Slow (Safe)' },
                          { id: 'normal', label: 'Standard' },
                          { id: 'fast', label: 'Express' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => onUpdateTrafficSettings({ speedLimit: opt.id })}
                          className={`py-2 rounded-md border cursor-pointer font-medium ${
                            hud.trafficSettings.speedLimit === opt.id
                              ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                              : 'bg-[#0c131d] text-slate-300 border-white/10 hover:border-white/25'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          key: 'trafficLights',
                          label: 'Intersection Signals',
                          desc: 'Coordinated traffic lights cut accidents',
                        },
                        {
                          key: 'busPriority',
                          label: 'Bus Lane Priority',
                          desc: 'Boosts transit ridership & bus speed',
                        },
                        {
                          key: 'tollRoads',
                          label: 'Highway Toll Booths',
                          desc: 'Collects toll revenue on highways',
                        },
                        {
                          key: 'parkingRestrictions',
                          label: 'Parking Restrictions',
                          desc: 'Clears curb lanes for better flow',
                        },
                        {
                          key: 'emergencyPriority',
                          label: 'Emergency Priority',
                          desc: 'Police, fire & ambulances bypass queues',
                        },
                      ] as const
                    ).map((item) => {
                      const on = hud.trafficSettings[item.key];
                      return (
                        <button
                          key={item.key}
                          onClick={() => onUpdateTrafficSettings({ [item.key]: !on })}
                          className={`text-left p-3 rounded-lg border cursor-pointer transition-colors ${
                            on
                              ? 'bg-[#172638] border-amber-400/65'
                              : 'bg-[#0d141f] border-white/8 hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-white">{item.label}</span>
                            <span className={on ? 'text-amber-300 font-semibold' : 'text-slate-500'}>
                              {on ? 'ON' : 'OFF'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">{item.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Fleet & Road Usage Breakdown */}
                <div className="space-y-4">
                  <div className="bg-[#131c29] p-4 rounded-lg border border-white/8">
                    <h3 className="font-display font-semibold text-sm text-white mb-3">
                      Active Vehicle Fleet (11 Categories)
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {(Object.keys(VEHICLE_LABELS) as VehicleCategory[]).map((cat) => (
                        <div
                          key={cat}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#0c131d] border border-white/6"
                        >
                          <span className="text-slate-300 truncate">{VEHICLE_LABELS[cat]}</span>
                          <span className="font-mono-num font-semibold text-white ml-2">
                            {hud.trafficStats.vehicleCounts[cat] ?? 0}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#131c29] p-4 rounded-lg border border-white/8">
                    <h3 className="font-display font-semibold text-sm text-white mb-2.5">
                      Road Network Composition
                    </h3>
                    {roadUsageRows.length === 0 ? (
                      <p className="text-slate-400">Build roads to view live network usage by road class.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {roadUsageRows.map(([roadType, count]) => {
                          const rDef = ROAD_CATALOG.find((r) => r.type === roadType);
                          return (
                            <div key={roadType} className="flex items-center justify-between text-xs">
                              <span className="text-slate-300">{rDef?.name ?? roadType}</span>
                              <span className="font-mono-num text-amber-300 font-semibold">
                                {count} cells
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CITY EVENTS & FESTIVALS */}
          {tab === 'events' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
              {/* Event Scheduler */}
              <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-4">
                <div>
                  <h3 className="font-display font-semibold text-sm text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    Schedule City Event or Festival
                  </h3>
                  <p className="text-slate-400 mt-1">
                    Host live concerts, cultural parades, sports tournaments, and fireworks spectacles to drive tourism, ticket revenue, and city prestige.
                  </p>
                </div>

                <div>
                  <label className="text-slate-300 block mb-1.5">Event Program</label>
                  <select
                    value={eventType}
                    onChange={(e) => {
                      const next = e.target.value as CityEventType;
                      setEventType(next);
                      const def = EVENT_CATALOG.find((ev) => ev.type === next);
                      if (def) setTicketPrice(def.defaultTicketPrice);
                    }}
                    className="w-full bg-[#0b121c] border border-white/14 rounded-md px-3 py-2 text-white"
                  >
                    {EVENT_CATALOG.map((ev) => (
                      <option key={ev.type} value={ev.type}>
                        {ev.name} — ${ev.baseCost.toLocaleString()} ({ev.durationTicks} cycles)
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400 mt-1.5">{selectedEventDef.description}</p>
                </div>

                <div>
                  <label className="text-slate-300 block mb-1.5">Event Venue</label>
                  <select
                    value={venueId}
                    onChange={(e) => setVenueId(e.target.value)}
                    className="w-full bg-[#0b121c] border border-white/14 rounded-md px-3 py-2 text-white"
                  >
                    <option value="">City Central District (Default Plaza)</option>
                    {eventVenues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.category} · Cap {v.capacity})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-300">Ticket Price</span>
                    <span className="font-mono-num text-amber-300 font-semibold">${ticketPrice}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    step={5}
                    value={ticketPrice}
                    onChange={(e) => setTicketPrice(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Free Public Access</span>
                    <span>Luxury VIP</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() =>
                      setSecurityLevel((s) => (s === 'standard' ? 'high' : 'standard'))
                    }
                    className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                      securityLevel === 'high'
                        ? 'bg-[#172638] border-amber-400/70 text-white'
                        : 'bg-[#0b121c] border-white/10 text-slate-300'
                    }`}
                  >
                    <div className="font-semibold">
                      Security: {securityLevel === 'high' ? 'High (+$850)' : 'Standard'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Higher safety & smooth crowds
                    </div>
                  </button>
                  <button
                    onClick={() => setTransitBoost((t) => !t)}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                      transitBoost
                        ? 'bg-[#172638] border-amber-400/70 text-white'
                        : 'bg-[#0b121c] border-white/10 text-slate-300'
                    }`}
                  >
                    <div className="font-semibold">
                      Shuttle Boost: {transitBoost ? 'Active (+$650)' : 'Off'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Cuts event traffic & raises turnout
                    </div>
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <div>
                    <div className="text-slate-400">Hosting Budget</div>
                    <div className="font-mono-num text-sm font-bold text-amber-300">
                      {isSandbox ? 'Free (Sandbox)' : `$${totalEventCost.toLocaleString()}`}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onLaunchEvent({
                        type: eventType,
                        venueBuildingId: venueId || null,
                        ticketPrice,
                        securityLevel,
                        transitBoost,
                      })
                    }
                    disabled={!isSandbox && hud.economy.money < totalEventCost}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold cursor-pointer"
                  >
                    Launch Event
                  </button>
                </div>
              </div>

              {/* Active & Recent Events */}
              <div className="space-y-3">
                <h3 className="font-display font-semibold text-sm text-white">
                  Active & Recent Events ({hud.activeEvents.filter((e) => e.active).length}/3 Live)
                </h3>
                {hud.activeEvents.length === 0 ? (
                  <div className="p-6 rounded-lg bg-[#131c29] border border-white/8 text-center text-slate-400">
                    No events hosted yet. Launch a festival, concert, or fireworks show to see live attendance and revenue here.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {hud.activeEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className={`p-3.5 rounded-lg border ${
                          ev.active
                            ? 'bg-[#152436] border-amber-400/50'
                            : 'bg-[#111824] border-white/8 opacity-80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-semibold text-white text-sm">
                            {ev.name}
                          </span>
                          <span
                            className={`font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded ${
                              ev.active
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {ev.active ? `${ev.ticksRemaining} cycles left` : 'Completed'}
                          </span>
                        </div>
                        <div className="text-slate-400 mt-1">
                          Venue: <span className="text-slate-200">{ev.venueName}</span> · Ticket ${ev.ticketPrice}
                        </div>
                        <div className="grid grid-cols-3 gap-2 mt-2.5 pt-2 border-t border-white/8 font-mono-num">
                          <div>
                            <span className="text-slate-400 block font-sans text-[10px]">Attendance</span>
                            <span className="text-white font-semibold">
                              {ev.visitors.toLocaleString()} / {ev.capacity}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block font-sans text-[10px]">Revenue</span>
                            <span className="text-emerald-400 font-semibold">
                              +${ev.revenueEarned.toLocaleString()}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block font-sans text-[10px]">Logistics</span>
                            <span className="text-sky-300 font-sans">
                              {ev.securityLevel === 'high' ? 'High Sec' : 'Std'}
                              {ev.transitBoost ? ' + Shuttles' : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PRESTIGE, CITIZEN ACTIVITIES, ACHIEVEMENTS & MILESTONES */}
          {tab === 'prestige' && (
            <div className="space-y-6 text-xs">
              {/* Prestige Banner */}
              <div className="p-4 rounded-xl bg-[#132032] border border-amber-400/35 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                    City Prestige Index
                  </div>
                  <div className="font-display text-2xl font-bold text-white mt-0.5 flex items-baseline gap-3">
                    <span className="font-mono-num text-amber-400">{hud.prestige.total}</span>
                    <span className="text-base text-slate-200">{hud.prestige.tier}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 font-mono-num text-right">
                  <div>
                    <span className="text-slate-400 block font-sans text-[11px]">Population</span>
                    <span className="text-white font-semibold text-sm">
                      {hud.stats.population.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-sans text-[11px]">Tourists</span>
                    <span className="text-violet-300 font-semibold text-sm">
                      {hud.stats.tourists.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-sans text-[11px]">Recreation</span>
                    <span className="text-emerald-300 font-semibold text-sm">
                      {hud.citizenActivities.recreationScore}%
                    </span>
                  </div>
                </div>
              </div>

              {/* 11 Prestige Pillars */}
              <div className="bg-[#131c29] p-4 rounded-lg border border-white/8">
                <h3 className="font-display font-semibold text-sm text-white mb-3">
                  11-Pillar Prestige Breakdown
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {prestigePillars.map((p) => {
                    const pct = Math.max(0, Math.min(100, Math.round((p.value / p.max) * 100)));
                    return (
                      <div key={p.label}>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-300">{p.label}</span>
                          <span className="font-mono-num text-white font-semibold">+{p.value}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div className={`h-full ${p.color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Live Citizen Activities */}
              <div className="bg-[#131c29] p-4 rounded-lg border border-white/8">
                <h3 className="font-display font-semibold text-sm text-white mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-400" />
                  Live Citizen Activities & City Metrics
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                  {[
                    { label: 'Working', val: hud.citizenActivities.working },
                    { label: 'Shopping', val: hud.citizenActivities.shopping },
                    { label: 'In Parks', val: hud.citizenActivities.inParks },
                    { label: 'At School', val: hud.citizenActivities.atSchool },
                    { label: 'Healthcare', val: hud.citizenActivities.atHospital },
                    { label: 'Waterfront', val: hud.citizenActivities.atWaterfront },
                    { label: 'Landmarks', val: hud.citizenActivities.atLandmarks },
                    { label: 'Live Events', val: hud.citizenActivities.atEvents },
                    { label: 'Public Transit', val: hud.citizenActivities.usingTransit },
                    { label: 'Avg Land Value', val: `${hud.stats.avgLandValue}/100` },
                  ].map((item) => (
                    <div key={item.label} className="p-2.5 rounded bg-[#0c131d] border border-white/6">
                      <span className="text-slate-400 block text-[11px]">{item.label}</span>
                      <span className="font-mono-num text-sm font-semibold text-white mt-0.5 block">
                        {typeof item.val === 'number' ? item.val.toLocaleString() : item.val}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3 pt-3 border-t border-white/8">
                  <div className="text-slate-300">
                    Power: <span className="font-mono-num text-white">{hud.stats.powerProduced}/{hud.stats.powerConsumed} MW</span>
                  </div>
                  <div className="text-slate-300">
                    Water: <span className="font-mono-num text-white">{hud.stats.waterProduced}/{hud.stats.waterConsumed} kL</span>
                  </div>
                  <div className="text-slate-300">
                    Health / Edu: <span className="font-mono-num text-white">{hud.stats.health}% / {hud.stats.education}%</span>
                  </div>
                  <div className="text-slate-300">
                    Safety / Env: <span className="font-mono-num text-white">{hud.stats.safety}% / {hud.stats.environment}%</span>
                  </div>
                </div>
              </div>

              {/* 12 City Achievements */}
              <div>
                <h3 className="font-display font-semibold text-sm text-white mb-3">
                  City Achievements ({hud.achievements.length}/{ACHIEVEMENT_CATALOG.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {ACHIEVEMENT_CATALOG.map((ach) => {
                    const unlocked = hud.achievements.includes(ach.id);
                    return (
                      <div
                        key={ach.id}
                        className={`p-3 rounded-lg border ${
                          unlocked
                            ? 'bg-[#172638] border-amber-400/55'
                            : 'bg-[#111824] border-white/8 opacity-65'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">{ach.name}</span>
                          <span
                            className={`font-mono-num text-[11px] font-semibold ${
                              unlocked ? 'text-amber-300' : 'text-slate-500'
                            }`}
                          >
                            +{ach.prestigeReward}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{ach.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 9 Progression Milestones */}
              <div>
                <h3 className="font-display font-semibold text-sm text-white mb-3">
                  Progression Milestones
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {MILESTONES.map((m) => {
                    const reached = isSandbox || hud.stats.milestoneIndex >= m.index;
                    return (
                      <div
                        key={m.index}
                        className={`p-3 rounded-lg border ${
                          reached
                            ? 'bg-[#152432] border-emerald-500/40'
                            : 'bg-[#111824] border-white/8 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-white">{m.name}</span>
                          <span className="font-mono-num text-amber-300">
                            {m.popRequired.toLocaleString()} pop
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{m.unlockSummary}</p>
                        {m.reward > 0 && (
                          <div className="text-[11px] font-mono-num text-emerald-400 mt-1.5">
                            Grant: +${m.reward.toLocaleString()}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* HISTORICAL CHARTS DASHBOARD */}
          {tab === 'history' && <HistoryChartsTab hud={hud} savedCities={savedCities} />}

          {/* CITY CUSTOMIZATION & DISTRICTS */}
          {tab === 'customize' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
              {/* Identity & Visual Style */}
              <div className="space-y-4">
                <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-4">
                  <h3 className="font-display font-semibold text-sm text-white">City Identity & Civic Style</h3>

                  <div>
                    <label className="text-slate-300 block mb-1">City Name</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={cityNameDraft}
                        onChange={(e) => setCityNameDraft(e.target.value)}
                        maxLength={32}
                        className="flex-1 bg-[#0b121c] border border-white/14 rounded-md px-3 py-1.5 text-white"
                      />
                      <button
                        onClick={() => onSetCityName(cityNameDraft)}
                        className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-300 block mb-1">City Motto</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={mottoDraft}
                        onChange={(e) => setMottoDraft(e.target.value)}
                        maxLength={60}
                        placeholder="e.g. Progress Through Harmony"
                        className="flex-1 bg-[#0b121c] border border-white/14 rounded-md px-3 py-1.5 text-white"
                      />
                      <button
                        onClick={() => onUpdateCustomization({ motto: mottoDraft.trim() })}
                        className="px-3 py-1.5 rounded-md bg-[#1a293d] hover:bg-[#233752] text-white border border-white/12 cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-slate-300 block mb-1.5">Primary Civic Color</span>
                      <div className="flex flex-wrap gap-1.5">
                        {COLOR_SWATCHES.map((col) => (
                          <button
                            key={col}
                            onClick={() => onUpdateCustomization({ primaryColor: col })}
                            className={`w-6 h-6 rounded-md cursor-pointer border-2 ${
                              hud.customization.primaryColor === col
                                ? 'border-white scale-110'
                                : 'border-transparent'
                            }`}
                            style={{ backgroundColor: col }}
                            title={col}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-300 block mb-1.5">Accent Color</span>
                      <div className="flex flex-wrap gap-1.5">
                        {COLOR_SWATCHES.map((col) => (
                          <button
                            key={col}
                            onClick={() => onUpdateCustomization({ accentColor: col })}
                            className={`w-6 h-6 rounded-md cursor-pointer border-2 ${
                              hud.customization.accentColor === col
                                ? 'border-white scale-110'
                                : 'border-transparent'
                            }`}
                            style={{ backgroundColor: col }}
                            title={col}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-300 block mb-1.5">Road Surface Material</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {ROAD_SURFACES.map((rs) => (
                        <button
                          key={rs.style}
                          onClick={() => onUpdateCustomization({ roadSurface: rs.style })}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-md border cursor-pointer ${
                            hud.customization.roadSurface === rs.style
                              ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                              : 'bg-[#0c131d] text-slate-200 border-white/10 hover:border-white/25'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-xs shrink-0 border border-white/20"
                            style={{ backgroundColor: rs.swatch }}
                          />
                          <span className="truncate">{rs.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-slate-300 block mb-1.5">Street Sign Style</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['classic', 'modern', 'heritage'] as const).map((st) => (
                          <button
                            key={st}
                            onClick={() => onUpdateCustomization({ streetSignStyle: st })}
                            className={`py-1.5 rounded capitalize border cursor-pointer ${
                              hud.customization.streetSignStyle === st
                                ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                                : 'bg-[#0c131d] text-slate-300 border-white/10'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-300 block mb-1.5">City Entrance Arch</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'standard', label: 'Classic' },
                            { id: 'grand_arch', label: 'Grand' },
                            { id: 'futuristic', label: 'Futuristic' },
                          ] as const
                        ).map((st) => (
                          <button
                            key={st.id}
                            onClick={() => onUpdateCustomization({ entranceStyle: st.id })}
                            className={`py-1.5 rounded border cursor-pointer ${
                              hud.customization.entranceStyle === st.id
                                ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                                : 'bg-[#0c131d] text-slate-300 border-white/10'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Districts Manager */}
              <div className="space-y-4">
                <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-3">
                  <h3 className="font-display font-semibold text-sm text-white">Create Custom District</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={districtName}
                      onChange={(e) => setDistrictName(e.target.value)}
                      placeholder="District name (e.g. Harborfront)"
                      className="bg-[#0b121c] border border-white/14 rounded-md px-3 py-1.5 text-white"
                    />
                    <select
                      value={districtSpecialty}
                      onChange={(e) =>
                        setDistrictSpecialty(e.target.value as CityDistrict['specialty'])
                      }
                      className="bg-[#0b121c] border border-white/14 rounded-md px-2.5 py-1.5 text-white"
                    >
                      {DISTRICT_SPECIALTIES.map((sp) => (
                        <option key={sp.value} value={sp.value}>
                          {sp.label} ({sp.bonus})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {COLOR_SWATCHES.slice(0, 6).map((c) => (
                        <button
                          key={c}
                          onClick={() => setDistrictColor(c)}
                          className={`w-5 h-5 rounded cursor-pointer border-2 ${
                            districtColor === c ? 'border-white' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <button
                      onClick={() => {
                        if (!districtName.trim()) return;
                        onCreateDistrict(districtName.trim(), districtColor, districtSpecialty);
                        setDistrictName('');
                      }}
                      disabled={!districtName.trim()}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add District
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="font-display font-semibold text-sm text-white">
                    Named Districts ({hud.districts.length})
                  </h3>
                  {hud.districts.length === 0 ? (
                    <div className="p-4 rounded-lg bg-[#131c29] border border-white/8 text-slate-400">
                      Create districts above and assign owned land sectors to apply district specialties.
                    </div>
                  ) : (
                    hud.districts.map((d) => {
                      const sp = DISTRICT_SPECIALTIES.find((s) => s.value === d.specialty);
                      return (
                        <div
                          key={d.id}
                          className="p-3.5 rounded-lg bg-[#131c29] border border-white/10 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3 h-3 rounded-xs shrink-0"
                                style={{ backgroundColor: d.color }}
                              />
                              <span className="font-semibold text-white">{d.name}</span>
                              <span className="text-[11px] text-amber-300">
                                {sp?.label ?? d.specialty}
                              </span>
                            </div>
                            <button
                              onClick={() => onDeleteDistrict(d.id)}
                              className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                              title="Delete district"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div>
                            <span className="text-[11px] text-slate-400 block mb-1">
                              Assign Owned Sectors:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {hud.ownedTiles.map((tk) => {
                                const assigned = d.tiles.includes(tk);
                                const [tx, tz] = tk.split(',').map(Number);
                                return (
                                  <button
                                    key={tk}
                                    onClick={() => onToggleDistrictTile(d.id, tk)}
                                    className={`px-2 py-1 rounded text-[11px] font-mono-num border cursor-pointer ${
                                      assigned
                                        ? 'text-slate-950 font-semibold border-white/30'
                                        : 'bg-[#0b121c] text-slate-300 border-white/10 hover:border-white/25'
                                    }`}
                                    style={assigned ? { backgroundColor: d.color } : undefined}
                                  >
                                    ({tx + 1},{tz + 1})
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* POLICIES */}
          {tab === 'policies' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {POLICIES.map((p) => {
                const enabled = hud.policies[p.key];
                return (
                  <button
                    key={p.key}
                    onClick={() => onTogglePolicy(p.key)}
                    className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                      enabled
                        ? 'bg-[#172638] border-amber-400/70'
                        : 'bg-[#131c29] border-white/8 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-semibold text-sm text-white">{p.name}</span>
                      <span
                        className={`text-xs font-mono-num font-semibold ${
                          enabled ? 'text-amber-300' : 'text-slate-400'
                        }`}
                      >
                        {enabled ? 'Active' : 'Off'} · ${p.costPerTick}/tick
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5">{p.description}</p>
                    <p className="text-xs text-emerald-300 mt-2">{p.effectSummary}</p>
                  </button>
                );
              })}
            </div>
          )}

          {/* WEATHER & DISASTERS */}
          {tab === 'weather' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-sm text-white">Time of Day & Weather</h3>
                <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-4">
                  <div>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-slate-300">24-Hour Sky Cycle</span>
                      <span className="font-mono-num text-amber-300">
                        {Math.floor(hud.timeOfDay)}:00 · {hud.season}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={23.9}
                      step={0.5}
                      value={hud.timeOfDay}
                      onChange={(e) => onSetTimeOfDay(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  <div>
                    <span className="block text-slate-300 mb-2">Weather Override</span>
                    <div className="grid grid-cols-5 gap-1.5">
                      {(['sunny', 'cloudy', 'rain', 'storm', 'snow'] as WeatherType[]).map((w) => (
                        <button
                          key={w}
                          onClick={() => onSetWeather(w)}
                          className={`py-2 rounded capitalize border cursor-pointer ${
                            hud.weather === w
                              ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                              : 'bg-[#0d141f] text-slate-300 border-white/10 hover:border-white/25'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={hud.autoWeather}
                      onChange={onToggleAutoWeather}
                      className="accent-amber-500"
                    />
                    Automatic Seasonal Weather Transitions
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-display font-semibold text-sm text-white">
                  Emergency & Disaster Simulation
                </h3>
                <div className="bg-[#131c29] p-4 rounded-lg border border-white/8 space-y-3">
                  <p className="text-slate-400 leading-relaxed">
                    Test your city&apos;s resilience and emergency service coverage by triggering a
                    localized event. Fire Stations actively combat fires and you can repair damaged
                    buildings directly in the Inspector.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => onTriggerDisaster('fire')}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-rose-900/80 hover:bg-rose-800 text-rose-100 border border-rose-500/35 cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      Trigger Fire
                    </button>
                    <button
                      onClick={() => onTriggerDisaster('storm')}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sky-900/80 hover:bg-sky-800 text-sky-100 border border-sky-500/35 cursor-pointer"
                    >
                      <CloudLightning className="w-3.5 h-3.5" />
                      Trigger Storm
                    </button>
                    <button
                      onClick={() => onTriggerDisaster('quake')}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-amber-900/80 hover:bg-amber-800 text-amber-100 border border-amber-500/35 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Seismic Tremor
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SAVE / LOAD */}
          {tab === 'saves' && (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg bg-[#131c29] border border-white/10">
                <div>
                  <div className="font-display font-semibold text-sm text-white">
                    Current City: {hud.cityName}
                  </div>
                  <p className="text-slate-400 mt-0.5">
                    Autosaves every 45 seconds and on milestones with rolling backup protection.
                  </p>
                </div>
                <button
                  onClick={onManualSave}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Save City Now
                </button>
              </div>

              <div className="space-y-2.5">
                {savedCities.map((slot) => {
                  const m = getMapById(slot.mapId);
                  const isCurrent = slot.id === currentCityId;
                  const isEditing = renamingId === slot.id;
                  return (
                    <div
                      key={slot.id}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-lg border ${
                        isCurrent
                          ? 'bg-[#172436] border-amber-400/50'
                          : 'bg-[#121a26] border-white/8'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              className="px-2 py-1 rounded bg-[#0a1018] border border-amber-400 text-white text-xs"
                              autoFocus
                            />
                            <button
                              onClick={() => {
                                onRenameCity(slot.id, renameDraft);
                                setRenamingId(null);
                              }}
                              className="p-1 text-emerald-400 hover:text-emerald-300 cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white text-sm truncate">
                              {slot.name}
                            </span>
                            {isCurrent && (
                              <span className="text-[11px] text-amber-300">Active</span>
                            )}
                            <span className="text-slate-500">·</span>
                            <span className="text-slate-400">{m.name}</span>
                          </div>
                        )}
                        <div className="font-mono-num text-[11px] text-slate-400 mt-1">
                          Pop {slot.population.toLocaleString()} · Prestige {slot.prestige ?? 0} · Day{' '}
                          {slot.dayCount} · Saved {new Date(slot.lastSavedAt).toLocaleString()}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isCurrent && (
                          <button
                            onClick={() => onLoadCity(slot.id)}
                            className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold cursor-pointer"
                          >
                            Load
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setRenamingId(slot.id);
                            setRenameDraft(slot.name);
                          }}
                          className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer"
                          title="Rename city"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {!isCurrent && (
                          <button
                            onClick={() => onDeleteCity(slot.id)}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-white/8 cursor-pointer"
                            title="Delete save"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
