import React from 'react';
import {
  ArrowUpCircle,
  Ban,
  Check,
  Copy,
  Crown,
  Droplets,
  Flame,
  Hammer,
  MapPin,
  Mountain,
  Plane,
  RotateCw,
  Route,
  Sparkles,
  Trees,
  Wheat,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  BRIDGE_CATALOG,
  BUILDING_CATALOG,
  PARK_PROPS_CATALOG,
  ROAD_CATALOG,
} from '../game/catalog';
import { PROP_CATEGORIES, PROPS_BY_ID } from '../game/propsCatalog';
import { BuildingType, ParkPropType, SelectedInspection } from '../game/types';

interface InspectorPanelProps {
  inspection: SelectedInspection;
  isSandbox: boolean;
  money: number;
  onClose: () => void;
  onUpgradeBuilding: (buildingId: string) => void;
  onDemolishBuilding: (x: number, z: number) => void;
  onPurchaseTile: (tx: number, tz: number) => void;
  onToggleParkProp: (buildingId: string, prop: ParkPropType) => void;
  onCopyBuilding: (buildingType: BuildingType, rotation: number) => void;
  onUpgradeRoad: (x: number, z: number) => void;
  onToggleRoadClosure: (x: number, z: number) => void;
  onRotateProp: (propInstanceId: string) => void;
  onRemoveProp: (propInstanceId: string) => void;
  onCopyProp: (propId: string) => void;
  onOpenAirportDashboard: () => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  inspection,
  isSandbox,
  money,
  onClose,
  onUpgradeBuilding,
  onDemolishBuilding,
  onPurchaseTile,
  onToggleParkProp,
  onCopyBuilding,
  onUpgradeRoad,
  onToggleRoadClosure,
  onRotateProp,
  onRemoveProp,
  onCopyProp,
  onOpenAirportDashboard,
}) => {
  if (inspection.kind === 'prop' && inspection.prop) {
    const inst = inspection.prop;
    const def = PROPS_BY_ID[inst.propId];
    const catMeta = PROP_CATEGORIES.find((c) => c.id === def?.category);
    return (
      <div className="fixed bottom-28 left-4 z-20 w-76 rounded-xl bg-[#0d141f]/96 border border-sky-400/35 shadow-2xl p-4 text-xs">
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-white/10">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300 mb-0.5">
              3D Prop · {catMeta?.label ?? def?.category}
            </div>
            <h3 className="font-display font-bold text-sm text-white">
              {def?.name ?? inst.propId}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Grid ({inst.x}, {inst.z}) · Angle {inst.rotation * 45}°
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
            aria-label="Close prop inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {def && (
          <p className="text-[11px] text-slate-300 mt-2.5 leading-snug">{def.description}</p>
        )}

        <div className="flex flex-wrap items-center gap-1.5 mt-4 pt-3 border-t border-white/10">
          <button
            onClick={() => onRotateProp(inst.id)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            Rotate 45°
          </button>
          <button
            onClick={() => onCopyProp(inst.propId)}
            className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-[#162334] hover:bg-[#1f3148] text-slate-100 border border-white/12 cursor-pointer"
            title="Place another copy of this prop"
          >
            <Copy className="w-3.5 h-3.5" />
            Place
          </button>
          <button
            onClick={() => onRemoveProp(inst.id)}
            className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-rose-950/90 hover:bg-rose-900 text-rose-200 border border-rose-500/30 cursor-pointer"
            title="Remove prop (50% refund)"
          >
            <Hammer className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (inspection.kind === 'building' && inspection.building) {
    const b = inspection.building;
    const def = BUILDING_CATALOG[b.type];
    const upgradeCost = b.damaged || b.onFire ? 600 : b.level === 1 ? 1500 : 4000;
    const canAfford = isSandbox || money >= upgradeCost;
    const isPark = def?.category === 'parks';
    const isAirport = def?.category === 'airport';
    const isLandmark = Boolean(def?.isLandmark || def?.category === 'landmarks');
    const isAnimus = Boolean(def?.isPremiumLandmark);
    const isCopyable = def && def.category !== 'zoned';
    const installedProps = b.parkProps ?? [];

    return (
      <div
        className={`fixed bottom-28 left-4 z-20 w-80 max-h-[65vh] overflow-y-auto rounded-xl bg-[#0d141f]/96 border shadow-2xl p-4 text-xs ${
          isAnimus ? 'border-cyan-400/65' : 'border-white/14'
        }`}
      >
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-white/10">
          <div>
            {isAnimus && (
              <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-300 mb-1">
                <Crown className="w-3 h-3 text-amber-300" />
                Premium Megastructure Landmark
              </div>
            )}
            {isLandmark && !isAnimus && (
              <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300 mb-1">
                <Sparkles className="w-3 h-3" />
                Civic Landmark
              </div>
            )}
            <h3 className="font-display font-bold text-sm text-white">{def?.name ?? b.type}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Level {b.level} · Happiness{' '}
              <span className="font-mono-num text-slate-200">{b.happiness}%</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
            aria-label="Close inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {(b.onFire || b.damaged) && (
          <div className="mt-2.5 p-2 rounded bg-rose-950/80 border border-rose-500/40 text-rose-200 flex items-center gap-2">
            <Flame className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              {b.onFire
                ? 'Active fire reported! Repair or await fire engines.'
                : 'Structure damaged.'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 mt-3">
          <div>
            <span className="text-slate-400 block">Residents / Jobs</span>
            <span className="font-mono-num text-slate-100 font-medium">
              {b.residents} / {b.jobs}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Upkeep</span>
            <span className="font-mono-num text-slate-100 font-medium">
              ${def?.upkeep ?? 0}/tick
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className={`w-3.5 h-3.5 ${b.powered ? 'text-amber-400' : 'text-rose-400'}`} />
            <span className={b.powered ? 'text-slate-200' : 'text-rose-300'}>
              {b.powered ? 'Powered' : 'No Power'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Droplets className={`w-3.5 h-3.5 ${b.watered ? 'text-sky-400' : 'text-rose-400'}`} />
            <span className={b.watered ? 'text-slate-200' : 'text-rose-300'}>
              {b.watered ? 'Watered' : 'No Water'}
            </span>
          </div>
        </div>

        {/* Landmark & ANIMUS TOWER Feature Panel */}
        {isLandmark && def && (
          <div
            className={`mt-3 p-2.5 rounded-lg border space-y-1.5 ${
              isAnimus
                ? 'bg-[#102233] border-cyan-400/40'
                : 'bg-[#141e2e] border-amber-400/30'
            }`}
          >
            <div className="grid grid-cols-2 gap-2 font-mono-num text-[11px]">
              <div>
                <span className="text-slate-400 font-sans block">Live Visitors</span>
                <span className="text-white font-semibold">
                  {(b.visitors ?? 0).toLocaleString()} / {(def.visitorCapacity ?? 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-sans block">Tourism Appeal</span>
                <span className="text-violet-300 font-semibold">+{def.tourismBonus ?? 0}</span>
              </div>
              <div>
                <span className="text-slate-400 font-sans block">City Prestige</span>
                <span className="text-amber-300 font-semibold">+{def.prestigeBonus ?? 0}</span>
              </div>
              <div>
                <span className="text-slate-400 font-sans block">Land Value Radius</span>
                <span className="text-emerald-300 font-semibold">
                  {def.serviceRadius ?? 20} cells
                </span>
              </div>
            </div>
            {isAnimus && (
              <p className="text-[11px] text-cyan-200/90 pt-1.5 border-t border-cyan-400/20 leading-snug">
                Features illuminated skydeck, executive helipad, reflecting plaza & global prestige beacon.
              </p>
            )}
          </div>
        )}

        {def?.resourceRevenue && (
          <div className="mt-2.5 p-2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-200 flex items-center justify-between">
            <span>Base Resource Exports</span>
            <span className="font-mono-num font-semibold">+${def.resourceRevenue}/tick</span>
          </div>
        )}

        {def?.waterfrontRevenue && (
          <div className="mt-2.5 p-2 rounded bg-sky-950/60 border border-sky-500/30 text-sky-200 flex items-center justify-between">
            <span>Waterfront Revenue</span>
            <span className="font-mono-num font-semibold">+${def.waterfrontRevenue}/tick</span>
          </div>
        )}

        {isAirport && (
          <button
            onClick={onOpenAirportDashboard}
            className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#14263b] hover:bg-[#1c3450] border border-sky-400/40 text-sky-200 font-semibold cursor-pointer"
          >
            <Plane className="w-3.5 h-3.5 text-sky-300" />
            Open International Airport Dashboard
          </button>
        )}

        {!b.powered && (
          <p className="mt-2 text-[11px] text-amber-300/90 leading-snug">
            Disconnected from power grid — string a <strong>Power Line</strong> from Utilities to
            energize.
          </p>
        )}

        {/* Interactive Park Customization Props */}
        {isPark && (
          <div className="mt-3 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="font-display font-semibold text-white">
                Park Customization ({installedProps.length}/{PARK_PROPS_CATALOG.length})
              </span>
              <span className="text-[10px] text-emerald-300">Live 3D Props</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PARK_PROPS_CATALOG.map((prop) => {
                const active = installedProps.includes(prop.type);
                return (
                  <button
                    key={prop.type}
                    onClick={() => onToggleParkProp(b.id, prop.type)}
                    className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded border text-left cursor-pointer transition-colors ${
                      active
                        ? 'bg-emerald-900/60 border-emerald-400/60 text-emerald-100'
                        : 'bg-[#121c2a] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                    title={`+${prop.happinessBonus} Joy, +${prop.landValueBonus} Land Value, +${prop.tourismBonus} Tourism`}
                  >
                    <span className="truncate text-[11px]">{prop.name}</span>
                    {active ? (
                      <Check className="w-3 h-3 text-emerald-300 shrink-0" />
                    ) : (
                      <span className="font-mono-num text-[10px] text-amber-300 shrink-0">
                        {isSandbox ? 'Free' : `$${prop.cost}`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5 mt-4 pt-3 border-t border-white/10">
          {(b.damaged || b.onFire || b.level < 3) && (
            <button
              disabled={!canAfford}
              onClick={() => onUpgradeBuilding(b.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg font-semibold transition-colors ${
                canAfford
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {b.damaged || b.onFire ? (
                <>
                  <Wrench className="w-3.5 h-3.5" />
                  Repair ${upgradeCost}
                </>
              ) : (
                <>
                  <ArrowUpCircle className="w-3.5 h-3.5" />
                  Upgrade ${upgradeCost.toLocaleString()}
                </>
              )}
            </button>
          )}
          {isCopyable && (
            <button
              onClick={() => onCopyBuilding(b.type, b.rotation)}
              className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-[#162334] hover:bg-[#1f3148] text-slate-100 border border-white/12 cursor-pointer"
              title="Copy building to placement cursor"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          )}
          <button
            onClick={() => onDemolishBuilding(b.x, b.z)}
            className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-rose-950/90 hover:bg-rose-900 text-rose-200 border border-rose-500/30 cursor-pointer"
            title="Demolish structure"
          >
            <Hammer className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (inspection.kind === 'road' && inspection.roadCell) {
    const rc = inspection.roadCell;
    const rDef = ROAD_CATALOG.find((r) => r.type === rc.roadType);
    const upgDef = rDef?.upgradeTo
      ? ROAD_CATALOG.find((r) => r.type === rDef.upgradeTo)
      : undefined;
    const brDef = rc.bridgeStyle
      ? BRIDGE_CATALOG.find((br) => br.style === rc.bridgeStyle)
      : undefined;
    const upgradePrice = upgDef ? Math.max(20, upgDef.cost - (rDef?.cost ?? 0)) : 0;

    return (
      <div className="fixed bottom-28 left-4 z-20 w-76 rounded-xl bg-[#0d141f]/96 border border-white/14 shadow-2xl p-4 text-xs">
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-white/10">
          <div>
            <h3 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
              <Route className="w-3.5 h-3.5 text-amber-400" />
              {rDef?.name ?? rc.roadType}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Grid ({rc.x}, {rc.z}){brDef ? ` · ${brDef.name}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
            aria-label="Close road inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-3">
          <div>
            <span className="text-slate-400 block">Traffic Load</span>
            <span
              className={`font-mono-num font-semibold ${
                rc.traffic > 70
                  ? 'text-rose-400'
                  : rc.traffic > 40
                  ? 'text-amber-300'
                  : 'text-emerald-400'
              }`}
            >
              {Math.round(rc.traffic)}%
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Status</span>
            <span className={rc.closed ? 'text-rose-400 font-semibold' : 'text-emerald-300'}>
              {rc.closed ? 'Road Closed' : 'Open to Traffic'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Capacity</span>
            <span className="font-mono-num text-slate-100">{rDef?.capacity ?? 50} veh</span>
          </div>
          <div>
            <span className="text-slate-400 block">Upkeep</span>
            <span className="font-mono-num text-slate-100">${rDef?.upkeep ?? 2}/tick</span>
          </div>
        </div>

        <div className="flex flex-col gap-2 mt-4 pt-3 border-t border-white/10">
          {upgDef && (
            <button
              onClick={() => onUpgradeRoad(rc.x, rc.z)}
              disabled={!isSandbox && money < upgradePrice}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold cursor-pointer"
            >
              <ArrowUpCircle className="w-3.5 h-3.5" />
              Upgrade to {upgDef.shortName} ({isSandbox ? 'Free' : `$${upgradePrice}`})
            </button>
          )}
          <div className="flex gap-2">
            <button
              onClick={() => onToggleRoadClosure(rc.x, rc.z)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border font-medium cursor-pointer ${
                rc.closed
                  ? 'bg-emerald-900/70 hover:bg-emerald-800 text-emerald-100 border-emerald-500/40'
                  : 'bg-[#1a2434] hover:bg-[#233248] text-amber-200 border-white/12'
              }`}
            >
              <Ban className="w-3.5 h-3.5" />
              {rc.closed ? 'Reopen Road' : 'Close Road'}
            </button>
            <button
              onClick={() => onDemolishBuilding(rc.x, rc.z)}
              className="flex items-center justify-center gap-1 py-2 px-3 rounded-lg bg-rose-950/90 hover:bg-rose-900 text-rose-200 border border-rose-500/30 cursor-pointer"
              title="Demolish road segment"
            >
              <Hammer className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (inspection.kind === 'tile' && inspection.tile) {
    const t = inspection.tile;
    const canAfford = isSandbox || money >= t.price;
    return (
      <div className="fixed bottom-28 left-4 z-20 w-72 rounded-xl bg-[#0d141f]/96 border border-white/14 shadow-2xl p-4 text-xs">
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-white/10">
          <div>
            <h3 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              Land Sector ({t.tx + 1}, {t.tz + 1})
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {t.owned
                ? 'Owned City Territory'
                : inspection.canPurchaseTile
                ? 'Available for Annexation'
                : 'Locked — Must border owned land'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
            aria-label="Close sector inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1">
              <Droplets className="w-3 h-3 text-sky-400" /> Water
            </span>
            <span className="font-mono-num text-slate-100">{t.waterPercent}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1">
              <Trees className="w-3 h-3 text-emerald-400" /> Forest
            </span>
            <span className="font-mono-num text-slate-100">{t.forestRating}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1">
              <Wheat className="w-3 h-3 text-lime-400" /> Fertile
            </span>
            <span className="font-mono-num text-slate-100">{t.fertileRating}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1">
              <Mountain className="w-3 h-3 text-amber-400" /> Ore
            </span>
            <span className="font-mono-num text-slate-100">{t.oreRating}%</span>
          </div>
        </div>

        {!t.owned && (
          <div className="mt-4 pt-3 border-t border-white/10">
            <button
              disabled={!inspection.canPurchaseTile || !canAfford}
              onClick={() => onPurchaseTile(t.tx, t.tz)}
              className={`w-full py-2.5 px-3 rounded-lg font-semibold transition-colors ${
                inspection.canPurchaseTile && canAfford
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {!inspection.canPurchaseTile
                ? 'Purchase Adjacent Sector First'
                : isSandbox
                ? 'Claim Territory (Sandbox)'
                : `Buy Sector — $${t.price.toLocaleString()}`}
            </button>
          </div>
        )}
      </div>
    );
  }

  return null;
};
