import React, { useState } from 'react';
import {
  Compass,
  FolderOpen,
  Play,
  Plus,
  Trash2,
  MapPin,
  Droplets,
  Trees,
  Mountain,
  Wheat,
  ArrowLeft,
  ShieldAlert,
  Infinity as InfinityIcon,
  Map as MapIcon,
  Award,
  X,
} from 'lucide-react';
import { DIFFICULTY_PRESETS, MILESTONES } from '../game/catalog';
import { getMapById, MAPS } from '../game/maps';
import { Difficulty, MapDefinition, SaveSlotSummary } from '../game/types';
import { MusicToggleButton } from './MusicToggleButton';

interface TitleScreenProps {
  savedCities: SaveSlotSummary[];
  selectedPreviewMapId: string;
  onSelectPreviewMap: (mapId: string) => void;
  onStartNewCity: (params: {
    name: string;
    mapId: string;
    difficulty: Difficulty;
    customBudget?: number;
    disastersEnabled: boolean;
    unlockAllTiles?: boolean;
  }) => void;
  onLoadCity: (cityId: string) => void;
  onDeleteCity: (cityId: string) => void;
}

function MapMiniTopo({ map }: { map: MapDefinition }) {
  return (
    <svg
      viewBox="0 0 120 68"
      className="w-full h-16 rounded border border-white/10 shrink-0"
      aria-hidden="true"
    >
      <rect width="120" height="68" fill={map.colors.grassHigh} />
      <path
        d={
          map.biome === 'coastal' || map.biome === 'tropical'
            ? 'M0 0 H120 V26 Q85 36 52 24 T0 30 Z'
            : map.biome === 'alpine' || map.biome === 'snow'
            ? 'M0 44 L24 14 L48 38 L78 10 L102 32 L120 18 V68 H0 Z'
            : 'M0 24 Q35 12 65 28 T120 22 V36 Q85 44 55 34 T0 38 Z'
        }
        fill={
          map.biome === 'alpine' || map.biome === 'snow'
            ? map.colors.rock
            : map.colors.shallowWater
        }
        opacity={0.9}
      />
      <path
        d="M60 68 L60 44"
        stroke="#e2e8f0"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M60 68 L60 44"
        stroke="#f59e0b"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <rect
        x="48"
        y="34"
        width="24"
        height="18"
        fill="none"
        stroke="#34d399"
        strokeWidth="1.2"
        strokeDasharray="2 2"
      />
    </svg>
  );
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedCities,
  selectedPreviewMapId,
  onSelectPreviewMap,
  onStartNewCity,
  onLoadCity,
  onDeleteCity,
}) => {
  const [mode, setMode] = useState<'main' | 'new' | 'sandbox' | 'load' | 'credits'>('main');
  const [cityName, setCityName] = useState('New Haven');
  const [sandboxName, setSandboxName] = useState('Sandbox Metropolis');
  const [difficulty, setDifficulty] = useState<'easy' | 'normal' | 'hard'>('normal');
  const [useCustomBudget, setUseCustomBudget] = useState(false);
  const [customBudget, setCustomBudget] = useState(100000);
  const [disastersEnabled, setDisastersEnabled] = useState(true);
  const [sandboxDisasters, setSandboxDisasters] = useState(false);
  const [sandboxUnlockAllTiles, setSandboxUnlockAllTiles] = useState(true);

  const selectedMap = getMapById(selectedPreviewMapId);
  const latestSave = savedCities[0];

  const handleLaunchStandard = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNewCity({
      name: cityName.trim() || 'New Metropolis',
      mapId: selectedMap.id,
      difficulty,
      customBudget: useCustomBudget ? customBudget : undefined,
      disastersEnabled,
    });
  };

  const handleLaunchSandbox = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNewCity({
      name: sandboxName.trim() || 'Sandbox Metropolis',
      mapId: selectedMap.id,
      difficulty: 'sandbox',
      disastersEnabled: sandboxDisasters,
      unlockAllTiles: sandboxUnlockAllTiles,
    });
  };

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-6 md:p-10">
      {/* Subtle top-left & bottom gradient scrim for crisp legibility over live 3D world */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            mode === 'main'
              ? 'linear-gradient(105deg, rgba(8,13,20,0.84) 0%, rgba(8,13,20,0.45) 42%, rgba(8,13,20,0.12) 100%)'
              : 'rgba(8,13,20,0.72)',
        }}
      />

      {/* Persistent Music Toggle accessible on Title & Setup Menus */}
      <div className="fixed top-4 right-4 z-40 pointer-events-auto">
        <MusicToggleButton showLabel />
      </div>

      {mode === 'main' && (
        <>
          <div className="relative z-10 max-w-xl mt-6 md:mt-14 pointer-events-auto">
            {/* Bespoke Inline SVG Title Lockup */}
            <svg
              viewBox="0 0 420 96"
              className="w-80 md:w-[400px] h-auto mb-4"
              role="img"
              aria-label="MetroCraft"
            >
              <g fill="none" stroke="none">
                {/* Architectural Skyline Emblem */}
                <rect x="2" y="42" width="12" height="44" fill="#334155" />
                <rect x="18" y="24" width="14" height="62" fill="#475569" />
                <rect x="36" y="10" width="16" height="76" fill="#f59e0b" />
                <polygon points="44,2 36,10 52,10" fill="#fbbf24" />
                <rect x="56" y="32" width="12" height="54" fill="#64748b" />
                <rect x="2" y="86" width="66" height="3" fill="#e2e8f0" />
                {/* Window ticks on gold tower */}
                <rect x="40" y="18" width="3" height="5" fill="#0b1017" />
                <rect x="45" y="18" width="3" height="5" fill="#0b1017" />
                <rect x="40" y="28" width="3" height="5" fill="#0b1017" />
                <rect x="45" y="28" width="3" height="5" fill="#0b1017" />
                <rect x="40" y="38" width="3" height="5" fill="#0b1017" />
                <rect x="45" y="38" width="3" height="5" fill="#0b1017" />
                {/* Wordmark */}
                <text
                  x="84"
                  y="56"
                  fill="#f8fafc"
                  fontFamily="Outfit, sans-serif"
                  fontWeight="800"
                  fontSize="44"
                  letterSpacing="2"
                >
                  METROCRAFT
                </text>
                <text
                  x="86"
                  y="78"
                  fill="#cbd5e1"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="500"
                  fontSize="13.5"
                  letterSpacing="3.2"
                >
                  3D CITY BUILDER & SIMULATION
                </text>
              </g>
            </svg>

            <p className="text-slate-300 text-sm md:text-base max-w-md leading-relaxed mb-8">
              Begin with untouched natural terrain and a single external highway. Pave every
              avenue, expand across 25 land sectors, manage utilities and multi-modal transit,
              and raise a living metropolis.
            </p>

            <div className="flex flex-wrap items-stretch sm:items-center gap-3 max-w-xl">
              {latestSave ? (
                <button
                  onClick={() => onLoadCity(latestSave.id)}
                  className="flex items-center justify-center gap-2.5 px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Continue {latestSave.name}
                </button>
              ) : (
                <button
                  onClick={() => setMode('new')}
                  className="flex items-center justify-center gap-2.5 px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Start New City
                </button>
              )}

              <button
                onClick={() => setMode('sandbox')}
                className="flex items-center justify-center gap-2 px-5 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <InfinityIcon className="w-4 h-4" />
                Sandbox Mode
              </button>

              {latestSave && (
                <button
                  onClick={() => setMode('new')}
                  className="flex items-center justify-center gap-2 px-5 py-3.5 bg-[#121a26] hover:bg-[#1a2536] text-slate-100 border border-white/15 font-medium text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  New City
                </button>
              )}

              {savedCities.length > 0 && (
                <button
                  onClick={() => setMode('load')}
                  className="flex items-center justify-center gap-2 px-5 py-3.5 bg-[#121a26] hover:bg-[#1a2536] text-slate-200 border border-white/15 font-medium text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FolderOpen className="w-4 h-4" />
                  Saved Cities ({savedCities.length})
                </button>
              )}

              <button
                onClick={() => setMode('credits')}
                className="flex items-center justify-center gap-2 px-4 py-3.5 bg-[#121a26] hover:bg-[#1a2536] text-slate-300 hover:text-amber-300 border border-white/12 font-medium text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Award className="w-4 h-4 text-amber-400" />
                Credits
              </button>
            </div>

            {/* Quiet live map preview switcher on title screen */}
            <div className="mt-8 flex items-center gap-3 text-xs text-slate-400">
              <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Previewing: {selectedMap.name}</span>
              <span aria-hidden="true">·</span>
              <button
                onClick={() => {
                  const idx = MAPS.findIndex((m) => m.id === selectedMap.id);
                  const next = MAPS[(idx + 1) % MAPS.length];
                  onSelectPreviewMap(next.id);
                }}
                className="text-slate-200 hover:text-amber-400 underline underline-offset-4 cursor-pointer"
              >
                Next Landscape
              </button>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pointer-events-auto">
            <span>WASD / Drag Pan · Right-Drag / Q-E Rotate · Scroll Zoom · R Rotate · H Hide HUD · Esc Pause</span>
            <span className="font-medium text-slate-300 tracking-wide">
              METROCRAFT — Developed by <span className="text-amber-300 font-semibold">ANIKET MUKHERJEE</span>
            </span>
          </div>
        </>
      )}

      {mode === 'new' && (
        <div className="relative z-10 m-auto w-full max-w-5xl max-h-[90vh] bg-[#0e1520] border border-white/12 rounded-xl overflow-hidden flex flex-col pointer-events-auto shadow-2xl">
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMode('main')}
                className="p-2 rounded-lg hover:bg-white/8 text-slate-300 cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h2 className="font-display text-lg font-bold text-white">Create New City</h2>
                <p className="text-xs text-slate-400">
                  Every new city begins on untouched natural terrain with one external highway entry.
                </p>
              </div>
            </div>
            <span className="text-xs text-slate-400 hidden sm:inline">
              Select 1 of 12 Original Maps
            </span>
          </div>

          <form onSubmit={handleLaunchStandard} className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
            {/* Left: 12 Playable Maps Grid */}
            <div className="lg:col-span-7 p-5 border-b lg:border-b-0 lg:border-r border-white/10 overflow-y-auto max-h-[58vh] lg:max-h-[68vh]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MAPS.map((m) => {
                  const active = m.id === selectedMap.id;
                  return (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => onSelectPreviewMap(m.id)}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#172233] border-amber-400/80'
                          : 'bg-[#121a26] border-white/8 hover:border-white/20'
                      }`}
                    >
                      <MapMiniTopo map={m} />
                      <div className="mt-2.5 flex items-baseline justify-between gap-2">
                        <span className="font-display font-semibold text-sm text-white truncate">
                          {m.name}
                        </span>
                        <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                          ${(m.baseLandPrice / 1000).toFixed(1)}k/tile
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{m.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Map Summary + City Setup */}
            <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-amber-400 text-xs font-medium">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{selectedMap.name}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    {selectedMap.description}
                  </p>
                  <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-white/8 text-xs">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Droplets className="w-3 h-3 text-sky-400" /> Water
                      </span>
                      <span className="font-mono-num text-slate-100">{selectedMap.resources.water}/5</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Trees className="w-3 h-3 text-emerald-400" /> Timber
                      </span>
                      <span className="font-mono-num text-slate-100">{selectedMap.resources.forest}/5</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Wheat className="w-3 h-3 text-lime-400" /> Fertile
                      </span>
                      <span className="font-mono-num text-slate-100">{selectedMap.resources.fertile}/5</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Mountain className="w-3 h-3 text-amber-400" /> Ore
                      </span>
                      <span className="font-mono-num text-slate-100">{selectedMap.resources.minerals}/5</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    City Name
                  </label>
                  <input
                    type="text"
                    value={cityName}
                    onChange={(e) => setCityName(e.target.value)}
                    maxLength={28}
                    placeholder="Enter city name"
                    className="w-full px-3 py-2 bg-[#0a1018] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Difficulty & Economy
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['easy', 'normal', 'hard'] as const).map((d) => (
                      <button
                        type="button"
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className={`py-2 px-2 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          difficulty === d
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-[#121a26] text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        {DIFFICULTY_PRESETS[d].label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">
                    {DIFFICULTY_PRESETS[difficulty].description}
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useCustomBudget}
                      onChange={(e) => setUseCustomBudget(e.target.checked)}
                      className="accent-amber-500"
                    />
                    Custom Starting Budget
                  </label>
                  {useCustomBudget && (
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={25000}
                        max={500000}
                        step={5000}
                        value={customBudget}
                        onChange={(e) => setCustomBudget(Number(e.target.value))}
                        className="flex-1 accent-amber-500"
                      />
                      <span className="font-mono-num text-xs text-amber-300 w-20 text-right">
                        ${customBudget.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={disastersEnabled}
                    onChange={(e) => setDisastersEnabled(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <ShieldAlert className="w-3.5 h-3.5 text-orange-400" />
                  Enable Natural Disasters & Urban Fires
                </label>

                <button
                  type="button"
                  onClick={() => setMode('sandbox')}
                  className="text-xs text-emerald-400 hover:text-emerald-300 underline underline-offset-4 cursor-pointer text-left"
                >
                  Want unlimited money & everything unlocked? Open Sandbox Mode →
                </button>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                Found City on {selectedMap.name}
              </button>
            </div>
          </form>
        </div>
      )}

      {mode === 'sandbox' && (
        <div className="relative z-10 m-auto w-full max-w-5xl max-h-[90vh] bg-[#0e1520] border border-emerald-500/35 rounded-xl overflow-hidden flex flex-col pointer-events-auto shadow-2xl">
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0d1c1b]">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMode('main')}
                className="p-2 rounded-lg hover:bg-white/8 text-slate-300 cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <InfinityIcon className="w-5 h-5 text-emerald-400" />
                  Sandbox Mode — Unlimited Money
                </h2>
                <p className="text-xs text-emerald-200/80">
                  Zero construction costs, zero upkeep, and every zone, industry, utility & landmark unlocked from Day 1.
                </p>
              </div>
            </div>
            <span className="text-xs text-emerald-300 font-mono-num hidden sm:inline">
              ∞ Unlimited Treasury
            </span>
          </div>

          <form onSubmit={handleLaunchSandbox} className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
            {/* Left: 12 Playable Maps Grid */}
            <div className="lg:col-span-7 p-5 border-b lg:border-b-0 lg:border-r border-white/10 overflow-y-auto max-h-[58vh] lg:max-h-[68vh]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MAPS.map((m) => {
                  const active = m.id === selectedMap.id;
                  return (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => onSelectPreviewMap(m.id)}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#122629] border-emerald-400/80'
                          : 'bg-[#121a26] border-white/8 hover:border-white/20'
                      }`}
                    >
                      <MapMiniTopo map={m} />
                      <div className="mt-2.5 flex items-baseline justify-between gap-2">
                        <span className="font-display font-semibold text-sm text-white truncate">
                          {m.name}
                        </span>
                        <span className="text-[11px] font-mono-num text-emerald-400 shrink-0">
                          Free Land
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{m.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Sandbox Setup */}
            <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{selectedMap.name}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    {selectedMap.description}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-[#112324] border border-emerald-500/30 space-y-1.5 text-xs">
                  <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                    <InfinityIcon className="w-4 h-4" />
                    Creative Sandbox Rules Active
                  </div>
                  <p className="text-slate-300">
                    Unlimited money, all 9 progression milestones unlocked immediately, and zero municipal debt or upkeep penalties.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Sandbox City Name
                  </label>
                  <input
                    type="text"
                    value={sandboxName}
                    onChange={(e) => setSandboxName(e.target.value)}
                    maxLength={28}
                    placeholder="Enter sandbox city name"
                    className="w-full px-3 py-2 bg-[#0a1018] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="space-y-2.5 pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sandboxUnlockAllTiles}
                      onChange={(e) => setSandboxUnlockAllTiles(e.target.checked)}
                      className="accent-emerald-500"
                    />
                    <MapIcon className="w-3.5 h-3.5 text-emerald-400" />
                    Unlock All 25 Land Sectors Immediately
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sandboxDisasters}
                      onChange={(e) => setSandboxDisasters(e.target.checked)}
                      className="accent-emerald-500"
                    />
                    <ShieldAlert className="w-3.5 h-3.5 text-orange-400" />
                    Enable Random Disasters & Fires
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                Launch Sandbox on {selectedMap.name}
              </button>
            </div>
          </form>
        </div>
      )}

      {mode === 'load' && (
        <div className="relative z-10 m-auto w-full max-w-2xl max-h-[85vh] bg-[#0e1520] border border-white/12 rounded-xl overflow-hidden flex flex-col pointer-events-auto shadow-2xl">
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMode('main')}
                className="p-2 rounded-lg hover:bg-white/8 text-slate-300 cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h2 className="font-display text-lg font-bold text-white">Saved Cities</h2>
            </div>
            <span className="text-xs text-slate-400 font-mono-num">
              {savedCities.length} slot{savedCities.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="p-5 overflow-y-auto space-y-3">
            {savedCities.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-10">No saved cities yet.</p>
            ) : (
              savedCities.map((slot) => {
                const m = getMapById(slot.mapId);
                const ms = MILESTONES[slot.milestoneIndex] ?? MILESTONES[0];
                return (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between gap-4 p-4 rounded-lg bg-[#131c29] border border-white/10"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-semibold text-white truncate">
                          {slot.name}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-amber-300">{m.name}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-400 font-mono-num">
                        <span>{m.name === slot.name ? '' : `${ms.name}`}</span>
                        <span>Pop {slot.population.toLocaleString()}</span>
                        <span>·</span>
                        <span>
                          {slot.difficulty === 'sandbox'
                            ? 'Sandbox'
                            : `$${slot.money.toLocaleString()}`}
                        </span>
                        <span>·</span>
                        <span>Day {slot.dayCount}</span>
                        <span>·</span>
                        <span>{new Date(slot.lastSavedAt).toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => onLoadCity(slot.id)}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-md cursor-pointer"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => onDeleteCity(slot.id)}
                        className="p-2 text-slate-400 hover:text-red-400 hover:bg-white/5 rounded-md cursor-pointer"
                        aria-label="Delete save"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {mode === 'credits' && (
        <div className="relative z-10 m-auto w-full max-w-lg rounded-xl bg-[#0e1520] border border-white/14 overflow-hidden flex flex-col pointer-events-auto shadow-2xl">
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-amber-400" />
              <h2 className="font-display text-lg font-bold text-white">Credits & About</h2>
            </div>
            <button
              onClick={() => setMode('main')}
              className="p-1.5 rounded-lg hover:bg-white/8 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close credits"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5 text-xs">
            <div className="p-4 rounded-lg bg-[#131d2c] border border-amber-400/35 text-center space-y-1.5">
              <div className="text-[10px] uppercase tracking-[0.24em] text-slate-400">
                Created & Developed By
              </div>
              <div className="font-display text-xl font-extrabold tracking-[0.12em] text-amber-300">
                ANIKET MUKHERJEE
              </div>
              <div className="text-slate-300 text-xs pt-1">
                METROCRAFT — Developed by ANIKET MUKHERJEE
              </div>
            </div>

            <div className="space-y-2.5 text-slate-300">
              <div className="flex items-center justify-between py-2 border-b border-white/8">
                <span className="text-slate-400">Lead Developer & Game Architect</span>
                <span className="font-semibold text-white">ANIKET MUKHERJEE</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/8">
                <span className="text-slate-400">3D City, Aviation & Rail Engineering</span>
                <span className="font-semibold text-white">ANIKET MUKHERJEE</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/8">
                <span className="text-slate-400">Simulation Edition</span>
                <span className="font-mono-num text-amber-300">METROCRAFT v2.2 International</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-400">Systems Included</span>
                <span className="text-slate-200 text-right">
                  12 Maps · Intl Airport · Dual Rail · 160 3D Props
                </span>
              </div>
            </div>

            <button
              onClick={() => setMode('main')}
              className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Back to Main Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
