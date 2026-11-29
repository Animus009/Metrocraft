import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  Car,
  ChevronDown,
  Cloud,
  CloudLightning,
  CloudRain,
  FastForward,
  Footprints,
  Layers,
  Menu,
  Palette,
  Pause,
  Plane,
  Play,
  Save,
  ShieldAlert,
  SlidersHorizontal,
  Snowflake,
  Sun,
  TrainFront,
  TrendingUp,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { MILESTONES } from '../game/catalog';
import { DisasterRiskLevel, HudSnapshot, OverlayType, WeatherType } from '../game/types';
import { ManagementTab } from './ManagementModal';
import { MusicToggleButton } from './MusicToggleButton';

interface TopHudProps {
  hud: HudSnapshot;
  overlay: OverlayType;
  muted: boolean;
  onChangeSpeed: (speed: 0 | 1 | 2 | 3) => void;
  onChangeOverlay: (overlay: OverlayType) => void;
  onOpenManagement: (tab?: ManagementTab) => void;
  onQuickSave: () => void;
  onToggleMute: () => void;
  onOpenPause: () => void;
}

const OVERLAY_OPTIONS: Array<{ value: OverlayType; label: string }> = [
  { value: 'none', label: 'No Overlay' },
  { value: 'zoning', label: 'Zoning' },
  { value: 'power', label: 'Power Grid' },
  { value: 'water', label: 'Water Grid' },
  { value: 'landValue', label: 'Land Value' },
  { value: 'traffic', label: 'Traffic' },
  { value: 'pollution', label: 'Pollution' },
  { value: 'services', label: 'City Services' },
];

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getWeatherMeta(weather: WeatherType) {
  switch (weather) {
    case 'sunny':
      return { label: 'Clear Skies', Icon: Sun, color: 'text-amber-300' };
    case 'cloudy':
      return { label: 'Overcast', Icon: Cloud, color: 'text-slate-300' };
    case 'rain':
      return { label: 'Rainfall', Icon: CloudRain, color: 'text-sky-300' };
    case 'storm':
      return { label: 'Thunderstorm', Icon: CloudLightning, color: 'text-amber-400' };
    case 'snow':
      return { label: 'Snowfall', Icon: Snowflake, color: 'text-cyan-200' };
  }
}

function getDisasterRiskColor(level: DisasterRiskLevel): string {
  switch (level) {
    case 'Severe':
      return 'text-rose-400';
    case 'High':
      return 'text-orange-400';
    case 'Elevated':
      return 'text-amber-300';
    case 'Moderate':
      return 'text-sky-300';
    default:
      return 'text-emerald-400';
  }
}

export const TopHud: React.FC<TopHudProps> = ({
  hud,
  overlay,
  muted,
  onChangeSpeed,
  onChangeOverlay,
  onOpenManagement,
  onQuickSave,
  onToggleMute,
  onOpenPause,
}) => {
  const [forecastOpen, setForecastOpen] = useState(false);
  const forecastRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!forecastOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (forecastRef.current && !forecastRef.current.contains(e.target as Node)) {
        setForecastOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [forecastOpen]);

  const milestone = MILESTONES[hud.stats.milestoneIndex] ?? MILESTONES[0];
  const isSandbox = hud.difficulty === 'sandbox';

  const currentMeta = getWeatherMeta(hud.weather);
  const WeatherIcon = currentMeta.Icon;
  const wi = hud.weatherImpact;
  const roadFlowPct = Math.round(100 / Math.max(1, wi.roadFlowMult));
  const hasActiveWeatherWarning =
    wi.disasterRiskLevel === 'Severe' ||
    wi.disasterRiskLevel === 'High' ||
    wi.electricityDemandPct >= 115 ||
    wi.pedestrianTrafficPct <= 65;

  const forecast = hud.weatherForecast ?? [];
  const nextForecast = forecast[0];
  const NextWeatherIcon = nextForecast ? getWeatherMeta(nextForecast.weather).Icon : null;
  const upcomingAlert = forecast
    .slice(0, 2)
    .find((f) => f.weather === 'storm' || f.weather === 'snow');

  const rPct = Math.max(8, Math.min(100, Math.round((hud.stats.demandR + 100) / 2)));
  const cPct = Math.max(8, Math.min(100, Math.round((hud.stats.demandC + 100) / 2)));
  const iPct = Math.max(8, Math.min(100, Math.round((hud.stats.demandI + 100) / 2)));
  const liveEventCount = hud.activeEvents.filter((e) => e.active).length;

  return (
    <div className="fixed top-3 left-3 right-3 z-20 pointer-events-none flex flex-wrap items-center justify-between gap-2">
      {/* Left Cluster: City Identity + Treasury + Population + Prestige + RCI */}
      <div className="pointer-events-auto flex items-center gap-3 md:gap-3.5 px-3.5 py-2 rounded-lg bg-[#0d141f]/95 border border-white/12 shadow-lg">
        <button
          onClick={() => onOpenManagement('customize')}
          className="min-w-0 text-left hover:opacity-90 cursor-pointer"
          title="Customize City Name, Motto & Districts"
        >
          <div className="font-display font-bold text-sm text-white leading-tight truncate max-w-[130px] md:max-w-[170px] flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-xs shrink-0"
              style={{ backgroundColor: hud.customization.primaryColor }}
            />
            <span className="truncate">{hud.cityName}</span>
          </div>
          <div className="text-[11px] text-slate-400 leading-tight whitespace-nowrap">
            {milestone.name} · {hud.mapName}
          </div>
        </button>

        <div className="h-7 w-px bg-white/10" />

        {/* Money & Cashflow */}
        <button
          onClick={() => onOpenManagement('economy')}
          className="text-left hover:opacity-90 cursor-pointer"
          title="Open Economy & Taxes"
        >
          <div
            className={`font-mono-num text-sm font-semibold leading-tight whitespace-nowrap ${
              isSandbox ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {isSandbox ? '∞ Unlimited' : `$${hud.economy.money.toLocaleString()}`}
          </div>
          <div
            className={`font-mono-num text-[11px] leading-tight whitespace-nowrap ${
              isSandbox
                ? 'text-emerald-300/80'
                : hud.economy.lastNet >= 0
                ? 'text-emerald-400'
                : 'text-rose-400'
            }`}
          >
            {isSandbox
              ? 'Sandbox Mode'
              : `${hud.economy.lastNet >= 0 ? '+' : ''}$${hud.economy.lastNet.toLocaleString()}/tick`}
          </div>
        </button>

        <div className="h-7 w-px bg-white/10 hidden sm:block" />

        {/* Population & Happiness */}
        <button
          onClick={() => onOpenManagement('prestige')}
          className="hidden sm:block text-left hover:opacity-90 cursor-pointer"
          title="Open City Prestige, Citizen Activities & Milestones"
        >
          <div className="font-mono-num text-sm font-semibold text-white leading-tight whitespace-nowrap">
            {hud.stats.population.toLocaleString()}{' '}
            <span className="text-[11px] font-normal text-slate-400">pop</span>
          </div>
          <div className="font-mono-num text-[11px] text-slate-300 leading-tight whitespace-nowrap">
            Joy {hud.stats.happiness}% · Land {hud.ownedTileCount}/{hud.totalTiles}
          </div>
        </button>

        <div className="h-7 w-px bg-white/10 hidden md:block" />

        {/* Prestige Badge */}
        <button
          onClick={() => onOpenManagement('prestige')}
          className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded bg-[#142030] hover:bg-[#1b2b40] border border-amber-400/25 cursor-pointer"
          title={`City Prestige: ${hud.prestige.tier}`}
        >
          <Award className="w-3.5 h-3.5 text-amber-400" />
          <div className="text-left">
            <div className="font-mono-num text-xs font-bold text-amber-300 leading-none">
              {hud.prestige.total}
            </div>
            <div className="text-[9px] text-slate-400 leading-tight">Prestige</div>
          </div>
        </button>

        <div className="h-7 w-px bg-white/10" />

        {/* Compact RCI Demand Bars */}
        <div className="flex items-end gap-1.5 h-7" title="Residential / Commercial / Industrial Demand">
          <div className="flex flex-col items-center gap-0.5">
            <div className="w-2.5 h-4 bg-slate-800 rounded-xs overflow-hidden flex items-end">
              <div className="w-full bg-emerald-500" style={{ height: `${rPct}%` }} />
            </div>
            <span className="text-[9px] font-mono-num text-emerald-400 leading-none">R</span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <div className="w-2.5 h-4 bg-slate-800 rounded-xs overflow-hidden flex items-end">
              <div className="w-full bg-sky-500" style={{ height: `${cPct}%` }} />
            </div>
            <span className="text-[9px] font-mono-num text-sky-400 leading-none">C</span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <div className="w-2.5 h-4 bg-slate-800 rounded-xs overflow-hidden flex items-end">
              <div className="w-full bg-amber-500" style={{ height: `${iPct}%` }} />
            </div>
            <span className="text-[9px] font-mono-num text-amber-400 leading-none">I</span>
          </div>
        </div>
      </div>

      {/* Right Cluster: Real-Time Weather Forecast + Speed + Overlays + Quick Panels + Music/SFX + Pause */}
      <div className="pointer-events-auto flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0d141f]/95 border border-white/12 shadow-lg">
        {/* Real-Time Weather Forecasting & Live Simulation Impact Trigger */}
        <div ref={forecastRef} className="relative">
          <button
            type="button"
            onClick={() => setForecastOpen((v) => !v)}
            aria-expanded={forecastOpen}
            className={`flex items-center gap-1.5 px-2 py-1.5 min-h-[34px] rounded-md border text-xs cursor-pointer whitespace-nowrap transition-colors ${
              forecastOpen
                ? 'bg-[#172638] border-amber-400/60 text-white'
                : wi.disasterRiskLevel === 'Severe' || wi.disasterRiskLevel === 'High'
                ? 'bg-[#261419] border-rose-400/50 text-rose-100 hover:bg-[#311820]'
                : hasActiveWeatherWarning || upcomingAlert
                ? 'bg-[#1a1c26] border-amber-400/40 text-slate-100 hover:bg-[#222634]'
                : 'bg-transparent border-transparent hover:bg-white/8 text-slate-200'
            }`}
            title="Real-Time Weather Forecast & Active City Simulation Impacts"
          >
            <WeatherIcon className={`w-3.5 h-3.5 ${currentMeta.color} shrink-0`} />
            <span className="font-mono-num text-slate-200">{wi.tempC}°C</span>
            <span className="font-mono-num text-slate-300 hidden sm:inline">
              {formatClock(hud.timeOfDay)}
            </span>
            <span className="text-slate-400 hidden xl:inline">Day {hud.dayCount}</span>
            {wi.electricityDemandPct > 100 && (
              <span className="hidden lg:inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono-num text-[10px]">
                <Zap className="w-2.5 h-2.5" />+{wi.electricityDemandPct - 100}%
              </span>
            )}
            {wi.pedestrianTrafficPct < 90 && (
              <span className="hidden lg:inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-sky-500/15 text-sky-300 font-mono-num text-[10px]">
                <Footprints className="w-2.5 h-2.5" />
                {wi.pedestrianTrafficPct}%
              </span>
            )}
            {nextForecast && NextWeatherIcon && (
              <span className="hidden sm:inline-flex items-center gap-1 pl-1.5 ml-0.5 border-l border-white/12 text-[11px] text-slate-300">
                <ArrowRight className="w-2.5 h-2.5 text-slate-500" />
                <NextWeatherIcon
                  className={`w-3.5 h-3.5 ${getWeatherMeta(nextForecast.weather).color}`}
                />
              </span>
            )}
            {(wi.disasterRiskLevel === 'Severe' ||
              wi.disasterRiskLevel === 'High' ||
              upcomingAlert) && (
              <AlertTriangle
                className={`w-3.5 h-3.5 shrink-0 ${
                  wi.disasterRiskLevel === 'Severe' ? 'text-rose-400' : 'text-amber-400'
                }`}
              />
            )}
            <ChevronDown
              className={`w-3 h-3 text-slate-400 transition-transform ${
                forecastOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {forecastOpen && (
            <div className="absolute right-0 top-full mt-2 w-[340px] sm:w-[395px] rounded-xl bg-[#0d141f] border border-white/16 shadow-2xl p-3.5 text-xs z-40">
              {/* Header */}
              <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                <div>
                  <div className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                    <WeatherIcon className={`w-4 h-4 ${currentMeta.color}`} />
                    <span>{currentMeta.label}</span>
                    <span className="font-mono-num text-cyan-200 font-semibold">{wi.tempC}°C</span>
                    <span className="text-slate-400 font-normal">· {hud.season}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Day {hud.dayCount} · {formatClock(hud.timeOfDay)} ·{' '}
                    {hud.autoWeather ? 'Live Simulation Weather' : 'Manual Weather Override'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setForecastOpen(false);
                    onOpenManagement('weather');
                  }}
                  className="px-2 py-1 rounded bg-[#162234] hover:bg-[#1f3048] text-amber-300 border border-white/10 text-[11px] font-medium cursor-pointer"
                >
                  Controls
                </button>
              </div>

              {/* Current Live Simulation Modifiers */}
              <div className="mt-2.5 p-2.5 rounded-lg bg-[#131c29] border border-white/8 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Live Simulation Modifiers
                  </span>
                  <span className={`text-[10px] font-semibold ${getDisasterRiskColor(wi.disasterRiskLevel)}`}>
                    {wi.disasterHazardLabel}
                  </span>
                </div>

                {/* Primary 3 Weather Modifiers: Power Consumption, Pedestrian Traffic, Disaster Risk */}
                <div className="grid grid-cols-3 gap-1.5 font-mono-num">
                  <div className="px-2 py-1.5 rounded bg-[#0c131d] border border-white/6">
                    <div className="text-[10px] text-slate-400 font-sans flex items-center gap-1">
                      <Zap className="w-3 h-3 text-cyan-300" /> Power Load
                    </div>
                    <div
                      className={`font-semibold text-xs mt-0.5 ${
                        wi.electricityDemandPct >= 115
                          ? 'text-rose-300'
                          : wi.electricityDemandPct > 100
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                      }`}
                    >
                      {wi.electricityDemandPct}%
                    </div>
                    <div className="text-[9px] font-sans text-slate-400 leading-tight">
                      {wi.isColdWeather && wi.electricityDemandPct > 100
                        ? 'Cold heating'
                        : wi.electricityDemandPct > 100
                        ? 'Peak load'
                        : 'Baseline'}
                    </div>
                  </div>

                  <div className="px-2 py-1.5 rounded bg-[#0c131d] border border-white/6">
                    <div className="text-[10px] text-slate-400 font-sans flex items-center gap-1">
                      <Footprints className="w-3 h-3 text-sky-300" /> Pedestrians
                    </div>
                    <div
                      className={`font-semibold text-xs mt-0.5 ${
                        wi.pedestrianTrafficPct <= 50
                          ? 'text-rose-300'
                          : wi.pedestrianTrafficPct < 90
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                      }`}
                    >
                      {wi.pedestrianTrafficPct}%
                    </div>
                    <div className="text-[9px] font-sans text-slate-400 leading-tight">
                      {wi.pedestrianTrafficPct < 75
                        ? 'Indoors shelter'
                        : wi.pedestrianTrafficPct > 100
                        ? 'Active outdoors'
                        : 'Normal walk'}
                    </div>
                  </div>

                  <div className="px-2 py-1.5 rounded bg-[#0c131d] border border-white/6">
                    <div className="text-[10px] text-slate-400 font-sans flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3 text-amber-400" /> Disaster Risk
                    </div>
                    <div
                      className={`font-semibold text-xs mt-0.5 ${getDisasterRiskColor(
                        wi.disasterRiskLevel
                      )}`}
                    >
                      {wi.disasterRiskLevel}
                    </div>
                    <div className="text-[9px] font-mono-num text-slate-400 leading-tight">
                      {hud.disastersEnabled ? `${wi.disasterRiskMult.toFixed(2)}x rate` : 'Disabled'}
                    </div>
                  </div>
                </div>

                {/* Secondary Generation & Road Flow Modifiers */}
                <div className="grid grid-cols-3 gap-1.5 font-mono-num">
                  <div className="px-2 py-1 rounded bg-[#0c131d] border border-white/6 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-sans flex items-center gap-1">
                      <Sun className="w-2.5 h-2.5 text-amber-300" /> Solar
                    </span>
                    <span
                      className={`font-semibold text-[11px] ${
                        wi.solarPct < 70
                          ? 'text-rose-300'
                          : wi.solarPct < 90
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                      }`}
                    >
                      {wi.solarPct}%
                    </span>
                  </div>
                  <div className="px-2 py-1 rounded bg-[#0c131d] border border-white/6 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-sans flex items-center gap-1">
                      <Wind className="w-2.5 h-2.5 text-sky-300" /> Wind
                    </span>
                    <span
                      className={`font-semibold text-[11px] ${
                        wi.windPct > 105 ? 'text-emerald-400' : 'text-slate-200'
                      }`}
                    >
                      {wi.windPct}%
                    </span>
                  </div>
                  <div className="px-2 py-1 rounded bg-[#0c131d] border border-white/6 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-sans flex items-center gap-1">
                      <Car className="w-2.5 h-2.5 text-slate-300" /> Roads
                    </span>
                    <span
                      className={`font-semibold text-[11px] ${
                        roadFlowPct < 92 ? 'text-amber-300' : 'text-slate-200'
                      }`}
                    >
                      {roadFlowPct}%
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-300 leading-snug">{wi.summary}</p>
              </div>

              {/* Incoming Severe Weather Advisory Banner */}
              {upcomingAlert && (
                <div className="mt-2.5 p-2 rounded-lg bg-[#271b0e] border border-amber-400/45 text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-snug">
                    <span className="font-semibold text-amber-300">
                      Day {upcomingAlert.dayNumber} Advisory:{' '}
                    </span>
                    {upcomingAlert.alert}. Prepare fire stations and backup power capacity.
                  </div>
                </div>
              )}

              {/* 4-Day Real-Time Upcoming Forecast */}
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    4-Day Outlook
                  </span>
                  {!hud.autoWeather && (
                    <span className="text-[10px] text-amber-300">Auto-weather paused</span>
                  )}
                </div>

                <div className="space-y-1.5">
                  {forecast.map((entry) => {
                    const meta = getWeatherMeta(entry.weather);
                    const EntryIcon = meta.Icon;
                    const entryRisk = entry.disasterRiskLevel ?? 'Low';
                    return (
                      <div
                        key={entry.dayOffset}
                        className="p-2 rounded-lg bg-[#121b28] border border-white/8 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <EntryIcon className={`w-4 h-4 ${meta.color} shrink-0`} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-white">
                                {entry.dayOffset === 1 ? 'Tomorrow' : `Day ${entry.dayNumber}`}
                              </span>
                              <span className="text-slate-400 truncate">{meta.label}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {entry.trafficImpact} · {entry.tourismImpact}
                            </div>
                          </div>
                        </div>

                        <div className="text-right font-mono-num shrink-0">
                          <div className="text-slate-100 font-semibold">
                            {entry.tempC}°C{' '}
                            <span className="text-[10px] font-normal text-slate-400">
                              ({entry.confidence}%)
                            </span>
                          </div>
                          <div className="text-[10px] flex items-center justify-end gap-1.5 mt-0.5">
                            {entry.powerDemandPct > 100 && (
                              <span className="text-cyan-300">
                                +{entry.powerDemandPct - 100}% MW
                              </span>
                            )}
                            {entry.pedestrianPct !== undefined && entry.pedestrianPct < 100 && (
                              <span className="text-sky-300">Ped {entry.pedestrianPct}%</span>
                            )}
                            <span className={getDisasterRiskColor(entryRisk)}>
                              {entryRisk} Risk
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Speed Controls */}
        <div className="flex items-center bg-[#080d14] rounded-md p-0.5 border border-white/8">
          <button
            onClick={() => onChangeSpeed(0)}
            className={`p-1.5 rounded cursor-pointer ${
              hud.simSpeed === 0 ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
            title="Pause Simulation"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onChangeSpeed(1)}
            className={`p-1.5 rounded cursor-pointer ${
              hud.simSpeed === 1 ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
            title="1x Speed"
          >
            <Play className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onChangeSpeed(2)}
            className={`px-1.5 py-1 rounded text-[11px] font-mono-num font-semibold cursor-pointer ${
              hud.simSpeed === 2 ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
            title="2x Speed"
          >
            2x
          </button>
          <button
            onClick={() => onChangeSpeed(3)}
            className={`p-1.5 rounded cursor-pointer ${
              hud.simSpeed === 3 ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
            title="3x Fast Speed"
          >
            <FastForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Data Overlay Selector */}
        <div className="hidden sm:flex items-center gap-1 pl-1">
          <Layers className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={overlay}
            onChange={(e) => onChangeOverlay(e.target.value as OverlayType)}
            className="bg-[#121c2b] border border-white/12 text-xs text-slate-200 rounded px-2 py-1 focus:outline-none focus:border-amber-400 cursor-pointer"
            aria-label="Map Data Overlay"
          >
            {OVERLAY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Quick Dashboards */}
        <div className="hidden lg:flex items-center gap-0.5 pl-1 border-l border-white/10">
          <button
            onClick={() => onOpenManagement('airport')}
            className="p-1.5 rounded-md hover:bg-white/8 text-slate-300 hover:text-sky-300 cursor-pointer"
            title={`International Airport Hub (${hud.airportStats.passengers.toLocaleString()} pax/day)`}
          >
            <Plane className="w-4 h-4" />
          </button>
          <button
            onClick={() => onOpenManagement('rail')}
            className="p-1.5 rounded-md hover:bg-white/8 text-slate-300 hover:text-amber-300 cursor-pointer"
            title={`Railways & Cargo Freight (${hud.railCargoStats.cargoVolume.toLocaleString()} t/day)`}
          >
            <TrainFront className="w-4 h-4" />
          </button>
          <button
            onClick={() => onOpenManagement('traffic')}
            className="p-1.5 rounded-md hover:bg-white/8 text-slate-300 hover:text-amber-300 cursor-pointer"
            title={`Traffic Dashboard (${hud.trafficStats.congestionPct}% congestion)`}
          >
            <Car className="w-4 h-4" />
          </button>
          <button
            onClick={() => onOpenManagement('events')}
            className="relative p-1.5 rounded-md hover:bg-white/8 text-slate-300 hover:text-amber-300 cursor-pointer"
            title="City Events & Festivals"
          >
            <Calendar className="w-4 h-4" />
            {liveEventCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 px-1 rounded bg-amber-500 text-slate-950 font-mono-num text-[9px] font-bold leading-tight">
                {liveEventCount}
              </span>
            )}
          </button>
          <button
            onClick={() => onOpenManagement('history')}
            className="p-1.5 rounded-md hover:bg-white/8 text-slate-300 hover:text-amber-300 cursor-pointer"
            title="Historical Statistics & Charts"
          >
            <TrendingUp className="w-4 h-4" />
          </button>
          <button
            onClick={() => onOpenManagement('customize')}
            className="p-1.5 rounded-md hover:bg-white/8 text-slate-300 hover:text-amber-300 cursor-pointer"
            title="City Customization & Districts"
          >
            <Palette className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={() => onOpenManagement('economy')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-md bg-[#162131] hover:bg-[#1e2d42] text-xs font-medium text-slate-100 border border-white/10 cursor-pointer whitespace-nowrap"
          title="City Management Hub"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden xl:inline">Manage</span>
        </button>

        <button
          onClick={onQuickSave}
          className="p-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md hover:bg-white/8 text-slate-300 hover:text-white cursor-pointer"
          title="Save City Now"
        >
          <Save className="w-4 h-4" />
        </button>

        {/* Dedicated Background Music ON/OFF Toggle */}
        <MusicToggleButton compact />

        {/* Separate Sound Effects (SFX) Mute Toggle */}
        <button
          onClick={onToggleMute}
          className="p-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md hover:bg-white/8 text-slate-300 hover:text-white cursor-pointer"
          title={muted ? 'Sound Effects (SFX): Muted' : 'Sound Effects (SFX): ON'}
          aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          onClick={onOpenPause}
          className="p-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md hover:bg-white/8 text-slate-300 hover:text-white cursor-pointer"
          title="Pause & Settings (Esc)"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
