import React, { useMemo, useState } from 'react';
import {
  Boxes,
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Crown,
  Factory,
  Grid,
  Hammer,
  Home,
  Lock,
  Map,
  MousePointer2,
  Mountain,
  Plane,
  Redo2,
  RotateCw,
  Route,
  Search,
  Shield,
  TrainFront,
  Trees,
  Undo2,
  Waves,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BRIDGE_CATALOG,
  MILESTONES,
  PLACEABLE_BUILDINGS_BY_CATEGORY,
  POWER_LINE_COST,
  ROAD_CATALOG,
  ROAD_SURFACES,
  ZONE_CATALOG,
} from '../game/catalog';
import { PROP_CATEGORIES, PROPS_CATALOG, PropCategory } from '../game/propsCatalog';
import {
  ActiveTool,
  BridgeStyle,
  RoadBuildMode,
  RoadSurfaceStyle,
  TerrainBrushType,
  ToolCategory,
} from '../game/types';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  category: ToolCategory;
  onSelectCategory: (cat: ToolCategory) => void;
  activeTool: ActiveTool;
  onSelectTool: (tool: ActiveTool) => void;
  unlockedMilestone: number;
  isSandbox: boolean;
  highwayConnected: boolean;
  canUndo: boolean;
  canRedo: boolean;
  roadSurface: RoadSurfaceStyle;
  costPreview: { label: string; cost: number; valid: boolean; reason?: string } | null;
  onUndo: () => void;
  onRedo: () => void;
  onSelectRoadSurface: (surface: RoadSurfaceStyle) => void;
  onRotateBuilding: () => void;
  onUndoTerrain: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFocusHome: () => void;
}

const CATEGORIES: Array<{
  id: ToolCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'select', label: 'Inspect', icon: MousePointer2 },
  { id: 'roads', label: 'Roads', icon: Route },
  { id: 'zones', label: 'Zones', icon: Grid },
  { id: 'industry', label: 'Industry', icon: Factory },
  { id: 'utilities', label: 'Utilities', icon: Zap },
  { id: 'services', label: 'Services', icon: Shield },
  { id: 'transit', label: 'Transit', icon: TrainFront },
  { id: 'airport', label: 'Airport', icon: Plane },
  { id: 'waterfront', label: 'Waterfront', icon: Waves },
  { id: 'parks', label: 'Parks', icon: Trees },
  { id: 'props', label: 'Props', icon: Boxes },
  { id: 'landmarks', label: 'Landmarks', icon: Crown },
  { id: 'terrain', label: 'Terrain', icon: Mountain },
  { id: 'land', label: 'Land', icon: Map },
  { id: 'bulldoze', label: 'Bulldoze', icon: Hammer },
];

const TERRAIN_BRUSHES: Array<{ id: TerrainBrushType; label: string }> = [
  { id: 'raise', label: 'Raise' },
  { id: 'lower', label: 'Lower' },
  { id: 'flatten', label: 'Flatten' },
  { id: 'plant_trees', label: 'Plant Trees' },
  { id: 'clear_trees', label: 'Clear Trees' },
];

const ROAD_GRID_PRESETS: Array<{ label: string; sx: number; sz: number; hint: string }> = [
  { label: '3×3', sx: 3, sz: 3, hint: 'Compact 2×2 interior plots' },
  { label: '4×4', sx: 4, sz: 4, hint: 'Standard 3×3 city blocks' },
  { label: '5×5', sx: 5, sz: 5, hint: 'Medium 4×4 city blocks' },
  { label: '6×6', sx: 6, sz: 6, hint: 'Large 5×5 avenue blocks' },
  { label: '4×6', sx: 4, sz: 6, hint: 'Rectangular 3×5 blocks' },
];

export const BottomDock: React.FC<BottomDockProps> = ({
  collapsed,
  onToggleCollapsed,
  category,
  onSelectCategory,
  activeTool,
  onSelectTool,
  unlockedMilestone,
  isSandbox,
  highwayConnected,
  canUndo,
  canRedo,
  roadSurface,
  costPreview,
  onUndo,
  onRedo,
  onSelectRoadSurface,
  onRotateBuilding,
  onUndoTerrain,
  onZoomIn,
  onZoomOut,
  onFocusHome,
}) => {
  const [propCategory, setPropCategory] = useState<PropCategory>('road');
  const [propQuery, setPropQuery] = useState('');

  const filteredProps = useMemo(() => {
    const q = propQuery.trim().toLowerCase();
    if (q) {
      return PROPS_CATALOG.filter(
        (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    }
    return PROPS_CATALOG.filter((p) => p.category === propCategory);
  }, [propCategory, propQuery]);

  const isUnlocked = (req: number) => isSandbox || unlockedMilestone >= req;
  const currentBridgeStyle: BridgeStyle =
    activeTool.kind === 'road' && activeTool.bridgeStyle ? activeTool.bridgeStyle : 'beam';
  const currentRoadMode: RoadBuildMode =
    activeTool.kind === 'road' && activeTool.buildMode ? activeTool.buildMode : 'line';
  const currentGridSpacingX =
    activeTool.kind === 'road' && activeTool.gridSpacingX ? activeTool.gridSpacingX : 4;
  const currentGridSpacingZ =
    activeTool.kind === 'road' && activeTool.gridSpacingZ ? activeTool.gridSpacingZ : 4;

  return (
    <>
      {/* Subtle compact camera buttons at bottom-right for touch/tablet ergonomics */}
      <div className="fixed bottom-4 right-4 z-20 hidden sm:flex flex-col gap-1.5 bg-[#0d141f]/95 border border-white/12 rounded-lg p-1 shadow-lg">
        <button
          onClick={onZoomIn}
          className="p-2 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={onZoomOut}
          className="p-2 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={onFocusHome}
          className="p-2 rounded hover:bg-white/10 text-slate-300 hover:text-amber-300 cursor-pointer"
          title="Center on Highway Start"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock (strictly viewport-bounded so it never clips off-screen) */}
      <div
        className="fixed bottom-2.5 inset-x-2 sm:left-3 sm:right-16 z-20 flex flex-col items-center pointer-events-none transition-transform duration-200"
        style={{
          transform: collapsed ? 'translateY(calc(100% - 26px))' : 'translateY(0)',
        }}
      >
        {/* Live Placement & Construction Cost Preview */}
        {!collapsed && costPreview && (
          <div
            className={`pointer-events-auto mb-1.5 px-3 py-1 rounded-md border text-xs flex flex-wrap items-center justify-center gap-2 shadow-lg max-w-full ${
              costPreview.valid
                ? 'bg-[#0d141f]/96 border-emerald-400/40 text-slate-100'
                : 'bg-[#241218]/96 border-rose-500/50 text-rose-100'
            }`}
          >
            <span className="font-medium">{costPreview.label}</span>
            <span
              className={`font-mono-num font-semibold ${
                costPreview.valid ? 'text-amber-300' : 'text-rose-300'
              }`}
            >
              {isSandbox
                ? 'Free (Sandbox)'
                : costPreview.cost > 0
                ? `$${costPreview.cost.toLocaleString()}`
                : 'Free'}
            </span>
            {!costPreview.valid && costPreview.reason && (
              <span className="text-rose-300 border-l border-rose-400/30 pl-2">
                {costPreview.reason}
              </span>
            )}
          </div>
        )}

        {/* Onboarding gentle single-line prompt when map is freshly empty */}
        {!collapsed && !highwayConnected && !costPreview && (
          <div className="pointer-events-auto mb-1.5 px-3 py-1 rounded bg-[#0d141f]/95 border border-amber-400/40 text-xs text-amber-200 flex items-center gap-2 shadow max-w-full">
            <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">
              Empty map ready — select <strong>Roads</strong> and drag from the amber highway entry
              to build your first avenue.
            </span>
          </div>
        )}

        {/* Collapse / Zen Mode Toggle Tab */}
        <button
          onClick={onToggleCollapsed}
          className="pointer-events-auto px-3 py-0.5 rounded-t-md bg-[#0d141f]/95 border border-b-0 border-white/12 text-[11px] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
          title="Toggle HUD (H)"
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{collapsed ? 'Show Controls' : 'Hide HUD'}</span>
        </button>

        {/* Main Unified Dock Shell */}
        <div className="pointer-events-auto w-full max-w-[1040px] min-w-0 rounded-xl bg-[#0d141f]/96 border border-white/12 shadow-2xl overflow-hidden">
          {/* Roads Sub-tool Strip + Bridge Style & Surface Selector */}
          {category === 'roads' && (
            <div className="border-b border-white/10 min-w-0">
              <div className="flex items-center justify-start gap-1.5 px-2.5 py-2 overflow-x-auto">
                {ROAD_CATALOG.map((r) => {
                  const ok = isUnlocked(r.unlockMilestone);
                  const selected = activeTool.kind === 'road' && activeTool.roadType === r.type;
                  return (
                    <button
                      key={r.type}
                      disabled={!ok}
                      onClick={() =>
                        onSelectTool({
                          kind: 'road',
                          roadType: r.type,
                          bridgeStyle: currentBridgeStyle,
                          buildMode: currentRoadMode,
                          gridSpacingX: currentGridSpacingX,
                          gridSpacingZ: currentGridSpacingZ,
                        })
                      }
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs border transition-colors whitespace-nowrap shrink-0 ${
                        !ok
                          ? 'opacity-45 bg-[#101824] border-white/5 text-slate-400 cursor-not-allowed'
                          : selected
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold cursor-pointer'
                          : 'bg-[#141e2d] text-slate-200 border-white/10 hover:border-white/25 cursor-pointer'
                      }`}
                      title={ok ? r.description : `Unlocks at ${MILESTONES[r.unlockMilestone].name}`}
                    >
                      {!ok && <Lock className="w-3 h-3" />}
                      <span>{r.shortName}</span>
                      <span
                        className={`font-mono-num text-[11px] ${
                          selected ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        ${r.cost}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Placement Mode (Line / Grid) + Bridge Design + Surface Texture Compact Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 bg-[#0a1019] border-t border-white/8 text-[11px]">
                {/* Road Placement Mode: Line vs Grid */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400">Mode:</span>
                  <div className="inline-flex rounded bg-[#131e2e] border border-white/12 p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        const roadType =
                          activeTool.kind === 'road' ? activeTool.roadType : 'road_2lane';
                        onSelectTool({
                          kind: 'road',
                          roadType,
                          bridgeStyle: currentBridgeStyle,
                          buildMode: 'line',
                          gridSpacingX: currentGridSpacingX,
                          gridSpacingZ: currentGridSpacingZ,
                        });
                      }}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded cursor-pointer transition-colors ${
                        currentRoadMode === 'line'
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                      title="Drag straight or L-shaped roads"
                    >
                      <Route className="w-3 h-3" />
                      <span>Line</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const roadType =
                          activeTool.kind === 'road' ? activeTool.roadType : 'road_2lane';
                        onSelectTool({
                          kind: 'road',
                          roadType,
                          bridgeStyle: currentBridgeStyle,
                          buildMode: 'grid',
                          gridSpacingX: currentGridSpacingX,
                          gridSpacingZ: currentGridSpacingZ,
                        });
                      }}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded cursor-pointer transition-colors ${
                        currentRoadMode === 'grid'
                          ? 'bg-emerald-400 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                      title="Drag any rectangular area to automatically lay a city road grid with the selected road type"
                    >
                      <Grid className="w-3 h-3" />
                      <span>Grid</span>
                    </button>
                  </div>

                  {currentRoadMode === 'grid' && (
                    <div className="flex items-center gap-1 pl-1 border-l border-white/10">
                      <span className="text-slate-400">Block:</span>
                      {ROAD_GRID_PRESETS.map((preset) => {
                        const isPresetActive =
                          currentGridSpacingX === preset.sx && currentGridSpacingZ === preset.sz;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              const roadType =
                                activeTool.kind === 'road' ? activeTool.roadType : 'road_2lane';
                              onSelectTool({
                                kind: 'road',
                                roadType,
                                bridgeStyle: currentBridgeStyle,
                                buildMode: 'grid',
                                gridSpacingX: preset.sx,
                                gridSpacingZ: preset.sz,
                              });
                            }}
                            title={preset.hint}
                            className={`px-1.5 py-0.5 rounded border font-mono-num cursor-pointer transition-colors ${
                              isPresetActive
                                ? 'bg-emerald-400 text-slate-950 border-emerald-300 font-semibold'
                                : 'bg-[#131e2e] text-slate-300 border-white/10 hover:border-white/25'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Bridge:</span>
                  <select
                    value={currentBridgeStyle}
                    onChange={(e) => {
                      const style = e.target.value as BridgeStyle;
                      const roadType =
                        activeTool.kind === 'road' ? activeTool.roadType : 'road_2lane';
                      onSelectTool({
                        kind: 'road',
                        roadType,
                        bridgeStyle: style,
                        buildMode: currentRoadMode,
                        gridSpacingX: currentGridSpacingX,
                        gridSpacingZ: currentGridSpacingZ,
                      });
                    }}
                    className="bg-[#131e2e] border border-white/14 rounded px-2 py-1 text-xs text-slate-100 cursor-pointer"
                  >
                    {BRIDGE_CATALOG.map((br) => {
                      const ok = isUnlocked(br.unlockMilestone);
                      return (
                        <option key={br.style} value={br.style} disabled={!ok}>
                          {br.name} ({br.costMultiplier}x{ok ? '' : ` · Locked`})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400">Surface:</span>
                  {ROAD_SURFACES.map((rs) => (
                    <button
                      key={rs.style}
                      onClick={() => onSelectRoadSurface(rs.style)}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded border cursor-pointer ${
                        roadSurface === rs.style
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                          : 'bg-[#131e2e] text-slate-300 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-xs border border-white/20"
                        style={{ backgroundColor: rs.swatch }}
                      />
                      <span>{rs.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {category === 'zones' && (
            <div className="flex items-center justify-start gap-1.5 px-2.5 py-2 border-b border-white/10 overflow-x-auto">
              {ZONE_CATALOG.map((z) => {
                const ok = isUnlocked(z.unlockMilestone);
                const selected = activeTool.kind === 'zone' && activeTool.zoneType === z.type;
                return (
                  <button
                    key={z.type}
                    disabled={!ok}
                    onClick={() => onSelectTool({ kind: 'zone', zoneType: z.type })}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs border transition-colors whitespace-nowrap shrink-0 ${
                      !ok
                        ? 'opacity-45 bg-[#101824] border-white/5 text-slate-400 cursor-not-allowed'
                        : selected
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold cursor-pointer'
                        : 'bg-[#141e2d] text-slate-200 border-white/10 hover:border-white/25 cursor-pointer'
                    }`}
                    title={ok ? z.description : `Unlocks at ${MILESTONES[z.unlockMilestone].name}`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: z.color }}
                    />
                    {!ok && <Lock className="w-3 h-3" />}
                    <span>{z.shortName}</span>
                    <span
                      className={`font-mono-num text-[11px] ${
                        selected ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      ${z.cost}
                    </span>
                  </button>
                );
              })}
              <button
                onClick={() => onSelectTool({ kind: 'zone', zoneType: 'dezone' })}
                className={`px-3 py-1.5 rounded-md text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTool.kind === 'zone' && activeTool.zoneType === 'dezone'
                    ? 'bg-slate-200 text-slate-950 border-white font-semibold'
                    : 'bg-[#141e2d] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                Dezone
              </button>
            </div>
          )}

          {(category === 'industry' ||
            category === 'utilities' ||
            category === 'services' ||
            category === 'transit' ||
            category === 'airport' ||
            category === 'waterfront' ||
            category === 'parks' ||
            category === 'landmarks') && (
            <div className="flex items-center justify-start gap-1.5 px-2.5 py-2 border-b border-white/10 overflow-x-auto">
              {category === 'utilities' && (
                <button
                  onClick={() => onSelectTool({ kind: 'power_line' })}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTool.kind === 'power_line'
                      ? 'bg-sky-400 text-slate-950 border-sky-300 font-semibold'
                      : 'bg-[#141e2d] text-sky-200 border-sky-400/35 hover:border-sky-300'
                  }`}
                  title="Drag across land or water to string high-voltage pylons and connect disconnected buildings to the power grid"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Power Line</span>
                  <span
                    className={`font-mono-num text-[11px] ${
                      activeTool.kind === 'power_line' ? 'text-slate-900' : 'text-sky-300/80'
                    }`}
                  >
                    ${POWER_LINE_COST}
                  </span>
                </button>
              )}
              {PLACEABLE_BUILDINGS_BY_CATEGORY[category].map((b) => {
                const ok = isUnlocked(b.unlockMilestone);
                const selected = activeTool.kind === 'building' && activeTool.buildingType === b.type;
                const isAnimus = Boolean(b.isPremiumLandmark);
                return (
                  <button
                    key={b.type}
                    disabled={!ok}
                    onClick={() => onSelectTool({ kind: 'building', buildingType: b.type })}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs border transition-colors whitespace-nowrap shrink-0 ${
                      !ok
                        ? 'opacity-45 bg-[#101824] border-white/5 text-slate-400 cursor-not-allowed'
                        : selected
                        ? isAnimus
                          ? 'bg-cyan-400 text-slate-950 border-amber-300 font-bold cursor-pointer'
                          : 'bg-amber-500 text-slate-950 border-amber-400 font-semibold cursor-pointer'
                        : isAnimus
                        ? 'bg-[#112536] text-cyan-200 border-cyan-400/70 hover:border-amber-300 cursor-pointer font-semibold'
                        : 'bg-[#141e2d] text-slate-200 border-white/10 hover:border-white/25 cursor-pointer'
                    }`}
                    title={ok ? b.description : `Unlocks at ${MILESTONES[b.unlockMilestone].name}`}
                  >
                    {!ok && <Lock className="w-3 h-3" />}
                    {isAnimus ? (
                      <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    ) : (
                      <Building2 className="w-3.5 h-3.5 opacity-80" />
                    )}
                    <span>{b.name}</span>
                    <span
                      className={`font-mono-num text-[11px] ${
                        selected ? 'text-slate-900' : isAnimus ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      ${b.cost.toLocaleString()}
                    </span>
                  </button>
                );
              })}
              {activeTool.kind === 'power_line' ? (
                <span className="ml-auto text-[11px] text-sky-300 whitespace-nowrap shrink-0 pl-2">
                  Drag to string power lines
                </span>
              ) : (
                <button
                  onClick={onRotateBuilding}
                  className="ml-auto flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#182436] hover:bg-[#22324a] text-xs text-slate-200 border border-white/12 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Rotate Placement (R)"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Rotate (R)</span>
                </button>
              )}
            </div>
          )}

          {/* 160 Placeable 3D Props Browser (8 Categories + Search + Rotate) */}
          {category === 'props' && (
            <div className="border-b border-white/10 min-w-0">
              {/* Prop Category Filter Tabs + Search Input */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 bg-[#0a1019] border-b border-white/8 text-[11px]">
                <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                  {PROP_CATEGORIES.map((pc) => {
                    const active = !propQuery.trim() && propCategory === pc.id;
                    return (
                      <button
                        key={pc.id}
                        onClick={() => {
                          setPropQuery('');
                          setPropCategory(pc.id);
                          const first = PROPS_CATALOG.find((p) => p.category === pc.id);
                          if (first) onSelectTool({ kind: 'prop', propId: first.id });
                        }}
                        className={`px-2 py-1 rounded border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          active
                            ? 'bg-sky-500 text-slate-950 border-sky-400 font-semibold'
                            : 'bg-[#131e2e] text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        {pc.shortLabel}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="relative">
                    <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={propQuery}
                      onChange={(e) => setPropQuery(e.target.value)}
                      placeholder="Search 160 props..."
                      className="w-36 sm:w-44 pl-6 pr-2 py-1 rounded bg-[#131e2e] border border-white/12 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  <button
                    onClick={onRotateBuilding}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-[#182436] hover:bg-[#22324a] text-[11px] text-slate-200 border border-white/12 whitespace-nowrap cursor-pointer"
                    title="Rotate Prop 45° (R)"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>R</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Props Strip */}
              <div className="flex items-center justify-start gap-1.5 px-2.5 py-2 overflow-x-auto">
                {filteredProps.length === 0 ? (
                  <span className="text-xs text-slate-400 py-1 px-2">
                    No props match &ldquo;{propQuery}&rdquo;.
                  </span>
                ) : (
                  filteredProps.map((p) => {
                    const selected = activeTool.kind === 'prop' && activeTool.propId === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => onSelectTool({ kind: 'prop', propId: p.id })}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          selected
                            ? 'bg-sky-400 text-slate-950 border-sky-300 font-semibold'
                            : 'bg-[#141e2d] text-slate-200 border-white/10 hover:border-white/25'
                        }`}
                        title={p.description}
                      >
                        <span
                          className="w-2 h-2 rounded-xs shrink-0 border border-white/20"
                          style={{ backgroundColor: `#${p.primaryColor.toString(16).padStart(6, '0')}` }}
                        />
                        <span>{p.name}</span>
                        <span
                          className={`font-mono-num text-[10px] ${
                            selected ? 'text-slate-900' : 'text-slate-400'
                          }`}
                        >
                          {isSandbox ? 'Free' : `$${p.cost}`}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {category === 'terrain' && (
            <div className="flex items-center justify-start gap-1.5 px-2.5 py-2 border-b border-white/10 overflow-x-auto">
              {TERRAIN_BRUSHES.map((tb) => {
                const selected = activeTool.kind === 'terrain' && activeTool.brush === tb.id;
                const size = activeTool.kind === 'terrain' ? activeTool.size : 2;
                return (
                  <button
                    key={tb.id}
                    onClick={() => onSelectTool({ kind: 'terrain', brush: tb.id, size })}
                    className={`px-3 py-1.5 rounded-md text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-[#141e2d] text-slate-200 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {tb.label}
                  </button>
                );
              })}
              <div className="flex items-center gap-1 ml-2 pl-2 border-l border-white/10 text-xs text-slate-400 shrink-0">
                <span>Brush:</span>
                {[1, 2, 3].map((sz) => (
                  <button
                    key={sz}
                    onClick={() =>
                      onSelectTool({
                        kind: 'terrain',
                        brush: activeTool.kind === 'terrain' ? activeTool.brush : 'raise',
                        size: sz,
                      })
                    }
                    className={`w-6 h-6 rounded text-xs font-mono-num cursor-pointer ${
                      activeTool.kind === 'terrain' && activeTool.size === sz
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-[#141e2d] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <button
                onClick={onUndoTerrain}
                className="ml-auto flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#182436] hover:bg-[#22324a] text-xs text-slate-200 border border-white/12 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo Terrain</span>
              </button>
            </div>
          )}

          {category === 'land' && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-white/10 text-xs text-slate-300">
              <span>
                Click any amber neighboring sector on the 3D map to inspect natural resources and
                expand your city boundaries.
              </span>
              <span className="font-mono-num text-emerald-400 whitespace-nowrap">
                Emerald = Owned · Amber = Available
              </span>
            </div>
          )}

          {/* Primary Category Bar + Undo / Redo (wraps cleanly on smaller screens, zero off-screen clipping) */}
          <div className="flex flex-wrap items-center justify-center gap-1 px-2 py-1.5">
            <div className="flex items-center gap-0.5 pr-1.5 mr-0.5 border-r border-white/10 shrink-0">
              <button
                onClick={onUndo}
                disabled={!canUndo}
                className="p-1.5 rounded-md text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                title="Undo Construction (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onRedo}
                disabled={!canRedo}
                className="p-1.5 rounded-md text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                title="Redo Construction (Ctrl+Y)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => onSelectCategory(cat.id)}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? cat.id === 'bulldoze'
                        ? 'bg-rose-500/90 text-white'
                        : 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};
