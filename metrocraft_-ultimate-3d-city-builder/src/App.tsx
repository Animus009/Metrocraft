import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { InspectorPanel } from './components/InspectorPanel';
import { ManagementModal, ManagementTab } from './components/ManagementModal';
import { PauseModal } from './components/PauseModal';
import { StartupSplash } from './components/StartupSplash';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { soundEngine } from './game/audio';
import { backgroundMusicManager } from './game/backgroundMusic';
import { BUILDING_CATALOG, PLACEABLE_BUILDINGS_BY_CATEGORY } from './game/catalog';
import { PROPS_CATALOG } from './game/propsCatalog';
import { CityEngine } from './game/CityEngine';
import {
  deleteSavedCity,
  listSavedCities,
  loadCityState,
  renameSavedCity,
  saveCityState,
} from './game/saveManager';
import { CitySimulation, createEmptyCityState } from './game/simulation';
import {
  ActiveTool,
  AirportUpgradeState,
  BuildingType,
  CityCustomization,
  CityDistrict,
  CityEventType,
  CityNotification,
  Difficulty,
  GraphicsQuality,
  HudSnapshot,
  OverlayType,
  ParkPropType,
  PolicyState,
  RoadSurfaceStyle,
  SaveSlotSummary,
  SelectedInspection,
  ToolCategory,
  TrafficSettings,
  WeatherType,
} from './game/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CityEngine | null>(null);
  const simRef = useRef<CitySimulation | null>(null);

  const [showSplash, setShowSplash] = useState(true);
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [previewMapId, setPreviewMapId] = useState<string>('green_valley');
  const [savedCities, setSavedCities] = useState<SaveSlotSummary[]>(() => listSavedCities());

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [category, setCategory] = useState<ToolCategory>('select');
  const [activeTool, setActiveTool] = useState<ActiveTool>({ kind: 'select' });
  const [overlay, setOverlay] = useState<OverlayType>('none');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [inspection, setInspection] = useState<SelectedInspection | null>(null);
  const [managementTab, setManagementTab] = useState<ManagementTab | null>(null);
  const [paused, setPaused] = useState(false);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('high');
  const [costPreview, setCostPreview] = useState<{
    label: string;
    cost: number;
    valid: boolean;
    reason?: string;
  } | null>(null);
  const [toasts, setToasts] = useState<CityNotification[]>([]);

  const pushToast = useCallback((n: CityNotification) => {
    setToasts((prev) => [...prev.slice(-2), n]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== n.id));
    }, 3800);
  }, []);

  const syncHud = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    setHud(sim.getHudSnapshot());
    setInspection((curr) => {
      if (!curr) return null;
      if (curr.kind === 'building' && curr.building) {
        const fresh = sim.getBuildingById(curr.building.id);
        return fresh ? { kind: 'building', building: { ...fresh } } : null;
      }
      if (curr.kind === 'tile' && curr.tile) {
        const fresh = sim.getTileInfo(curr.tile.tx, curr.tile.tz);
        return fresh
          ? {
              kind: 'tile',
              tile: { ...fresh },
              canPurchaseTile: sim.canPurchaseTile(fresh.tx, fresh.tz),
            }
          : null;
      }
      if (curr.kind === 'road' && curr.roadCell) {
        const cell = sim.getCell(curr.roadCell.x, curr.roadCell.z);
        if (!cell || !cell.road) return null;
        const closed = Boolean(
          sim.state.trafficSettings?.roadClosures?.[`${curr.roadCell.x},${curr.roadCell.z}`]
        );
        return {
          kind: 'road',
          roadCell: {
            x: curr.roadCell.x,
            z: curr.roadCell.z,
            roadType: cell.road,
            bridgeStyle: cell.bridgeStyle,
            traffic: cell.traffic,
            closed,
          },
        };
      }
      if (curr.kind === 'prop' && curr.prop) {
        const fresh = (sim.state.props ?? []).find((p) => p.id === curr.prop!.id);
        return fresh ? { kind: 'prop', prop: { ...fresh } } : null;
      }
      return curr;
    });
  }, []);

  const persistCurrentCity = useCallback(
    (showToast = false) => {
      const sim = simRef.current;
      if (!sim) return;
      const ok = saveCityState(sim.state);
      if (ok) {
        setSavedCities(listSavedCities());
        if (showToast) {
          soundEngine.click();
          pushToast({
            id: `save_${Date.now()}`,
            title: 'City Saved',
            message: `${sim.state.name} saved permanently with backup verification.`,
            kind: 'success',
            timestamp: Date.now(),
          });
        }
      }
    },
    [pushToast]
  );

  const handleUndo = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (sim.undo()) {
      soundEngine.click();
      engineRef.current?.rebuildWorld();
      syncHud();
    }
  }, [syncHud]);

  const handleRedo = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (sim.redo()) {
      soundEngine.click();
      engineRef.current?.rebuildWorld();
      syncHud();
    }
  }, [syncHud]);

  // Mount Three.js engine once in isolated container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const initialState = createEmptyCityState({
      name: 'Preview',
      mapId: 'green_valley',
      difficulty: 'normal',
      disastersEnabled: true,
    });
    const initialSim = new CitySimulation(initialState, {
      onNotify: (n) => pushToast(n),
    });
    simRef.current = initialSim;

    const engine = new CityEngine(container, initialSim, {
      onInspect: (insp) => setInspection(insp),
      onActionError: (msg) =>
        pushToast({
          id: `err_${Date.now()}`,
          title: 'Cannot Build',
          message: msg,
          kind: 'warning',
          timestamp: Date.now(),
        }),
      onHudUpdate: () => syncHud(),
      onAutoSave: () => {
        if (simRef.current) {
          saveCityState(simRef.current.state);
          setSavedCities(listSavedCities());
        }
      },
      onCostPreview: (preview) => setCostPreview(preview),
    });
    engineRef.current = engine;
    setHud(initialSim.getHudSnapshot());
    backgroundMusicManager.ensureStarted();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [pushToast, syncHud]);

  // Auto-save on tab hide / window close while playing
  useEffect(() => {
    if (screen !== 'playing') return;
    const handleUnload = () => {
      if (simRef.current) saveCityState(simRef.current.state);
    };
    const handleVis = () => {
      if (document.visibilityState === 'hidden' && simRef.current) {
        saveCityState(simRef.current.state);
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      document.removeEventListener('visibilitychange', handleVis);
    };
  }, [screen]);

  const handleSelectCategory = useCallback((cat: ToolCategory) => {
    soundEngine.click();
    setCategory(cat);
    let nextTool: ActiveTool = { kind: 'select' };
    if (cat === 'roads') {
      nextTool = {
        kind: 'road',
        roadType: 'road_2lane',
        bridgeStyle: 'beam',
        buildMode: 'line',
        gridSpacingX: 4,
        gridSpacingZ: 4,
      };
    }
    else if (cat === 'zones') nextTool = { kind: 'zone', zoneType: 'res_low' };
    else if (cat === 'industry')
      nextTool = { kind: 'building', buildingType: PLACEABLE_BUILDINGS_BY_CATEGORY.industry[0].type };
    else if (cat === 'utilities') nextTool = { kind: 'power_line' };
    else if (cat === 'services')
      nextTool = { kind: 'building', buildingType: PLACEABLE_BUILDINGS_BY_CATEGORY.services[0].type };
    else if (cat === 'transit')
      nextTool = { kind: 'building', buildingType: PLACEABLE_BUILDINGS_BY_CATEGORY.transit[0].type };
    else if (cat === 'airport')
      nextTool = { kind: 'building', buildingType: PLACEABLE_BUILDINGS_BY_CATEGORY.airport[0].type };
    else if (cat === 'waterfront')
      nextTool = { kind: 'building', buildingType: PLACEABLE_BUILDINGS_BY_CATEGORY.waterfront[0].type };
    else if (cat === 'parks')
      nextTool = { kind: 'building', buildingType: PLACEABLE_BUILDINGS_BY_CATEGORY.parks[0].type };
    else if (cat === 'props')
      nextTool = { kind: 'prop', propId: PROPS_CATALOG[0].id };
    else if (cat === 'landmarks')
      nextTool = { kind: 'building', buildingType: PLACEABLE_BUILDINGS_BY_CATEGORY.landmarks[0].type };
    else if (cat === 'terrain') nextTool = { kind: 'terrain', brush: 'raise', size: 2 };
    else if (cat === 'land') nextTool = { kind: 'land' };
    else if (cat === 'bulldoze') nextTool = { kind: 'bulldoze' };

    setActiveTool(nextTool);
    engineRef.current?.setActiveTool(nextTool);
    if (cat !== 'select' && cat !== 'land') {
      setInspection(null);
    }
    if (cat === 'select') {
      setCostPreview(null);
    }
  }, []);

  // Global keyboard shortcuts during gameplay
  useEffect(() => {
    if (screen !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.code === 'Escape') {
        if (managementTab) {
          setManagementTab(null);
        } else if (activeTool.kind !== 'select') {
          handleSelectCategory('select');
        } else {
          setPaused((p) => !p);
        }
      } else if (e.code === 'KeyH') {
        setDockCollapsed((c) => !c);
      } else if (e.code === 'KeyG' && activeTool.kind === 'road') {
        soundEngine.click();
        const nextTool: ActiveTool = {
          ...activeTool,
          buildMode: activeTool.buildMode === 'grid' ? 'line' : 'grid',
          gridSpacingX: activeTool.gridSpacingX ?? 4,
          gridSpacingZ: activeTool.gridSpacingZ ?? 4,
        };
        setActiveTool(nextTool);
        engineRef.current?.setActiveTool(nextTool);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, managementTab, activeTool, handleSelectCategory, handleUndo, handleRedo]);

  const attachSimulation = useCallback((sim: CitySimulation) => {
    simRef.current = sim;
    const engine = engineRef.current;
    if (engine) {
      engine.setSimulation(sim, true);
      engine.setTitleOrbitMode(false);
      engine.setActiveTool({ kind: 'select' });
      engine.setOverlay('none');
    }
    setCategory('select');
    setActiveTool({ kind: 'select' });
    setOverlay('none');
    setInspection(null);
    setManagementTab(null);
    setPaused(false);
    setDockCollapsed(false);
    setCostPreview(null);
    setHud(sim.getHudSnapshot());
    setScreen('playing');
    backgroundMusicManager.ensureStarted();
  }, []);

  const handlePreviewMap = (mapId: string) => {
    setPreviewMapId(mapId);
    engineRef.current?.previewMapInTitle(mapId);
  };

  const handleStartNewCity = (params: {
    name: string;
    mapId: string;
    difficulty: Difficulty;
    customBudget?: number;
    disastersEnabled: boolean;
    unlockAllTiles?: boolean;
  }) => {
    soundEngine.purchaseLand();
    const state = createEmptyCityState(params);
    saveCityState(state);
    setSavedCities(listSavedCities());
    const sim = new CitySimulation(state, {
      onNotify: (n) => pushToast(n),
    });
    attachSimulation(sim);
  };

  const handleLoadCity = (cityId: string) => {
    const loaded = loadCityState(cityId);
    if (!loaded) {
      pushToast({
        id: `loaderr_${Date.now()}`,
        title: 'Save Load Failed',
        message: 'Could not verify save slot data.',
        kind: 'danger',
        timestamp: Date.now(),
      });
      return;
    }
    soundEngine.click();
    const sim = new CitySimulation(loaded, {
      onNotify: (n) => pushToast(n),
    });
    attachSimulation(sim);
  };

  const handleDeleteCity = (cityId: string) => {
    soundEngine.click();
    deleteSavedCity(cityId);
    setSavedCities(listSavedCities());
  };

  const handleRenameCity = (cityId: string, newName: string) => {
    if (!newName.trim()) return;
    renameSavedCity(cityId, newName);
    if (simRef.current && simRef.current.state.id === cityId) {
      simRef.current.setCityName(newName);
      syncHud();
    }
    setSavedCities(listSavedCities());
  };

  const handleSelectTool = (tool: ActiveTool) => {
    soundEngine.click();
    setActiveTool(tool);
    engineRef.current?.setActiveTool(tool);
  };

  const handleChangeSpeed = (speed: 0 | 1 | 2 | 3) => {
    soundEngine.click();
    if (!simRef.current) return;
    simRef.current.state.simSpeed = speed;
    syncHud();
  };

  const handleChangeOverlay = (ov: OverlayType) => {
    soundEngine.click();
    setOverlay(ov);
    engineRef.current?.setOverlay(ov);
  };

  const handleUpgradeBuilding = (buildingId: string) => {
    const sim = simRef.current;
    if (!sim) return;
    const res = sim.upgradeBuilding(buildingId);
    if (res.ok) {
      soundEngine.placeBuilding();
      engineRef.current?.rebuildBuildings();
      engineRef.current?.rebuildDataOverlay();
      syncHud();
    } else if (res.reason) {
      soundEngine.error();
      pushToast({
        id: `upg_${Date.now()}`,
        title: 'Upgrade Unavailable',
        message: res.reason,
        kind: 'warning',
        timestamp: Date.now(),
      });
    }
  };

  const handleToggleParkProp = (buildingId: string, prop: ParkPropType) => {
    const sim = simRef.current;
    if (!sim) return;
    const res = sim.toggleParkProp(buildingId, prop);
    if (res.ok) {
      soundEngine.placeBuilding();
      engineRef.current?.rebuildBuildings();
      engineRef.current?.rebuildDataOverlay();
      syncHud();
    } else if (res.reason) {
      soundEngine.error();
      pushToast({
        id: `prop_${Date.now()}`,
        title: 'Cannot Customize Park',
        message: res.reason,
        kind: 'warning',
        timestamp: Date.now(),
      });
    }
  };

  const handleCopyBuilding = (buildingType: BuildingType, rotation: number) => {
    const def = BUILDING_CATALOG[buildingType];
    if (!def || def.category === 'zoned') return;
    soundEngine.click();
    setCategory(def.category as ToolCategory);
    const nextTool: ActiveTool = { kind: 'building', buildingType };
    setActiveTool(nextTool);
    engineRef.current?.setBuildRotation(rotation);
    engineRef.current?.setActiveTool(nextTool);
    setInspection(null);
  };

  const handleUpgradeRoad = (x: number, z: number) => {
    const sim = simRef.current;
    if (!sim) return;
    const res = sim.upgradeRoadAt(x, z);
    if (res.ok) {
      soundEngine.buildRoad();
      engineRef.current?.rebuildRoadsAndLamps();
      engineRef.current?.rebuildDataOverlay();
      syncHud();
    } else if (res.reason) {
      soundEngine.error();
      pushToast({
        id: `rupg_${Date.now()}`,
        title: 'Road Upgrade Unavailable',
        message: res.reason,
        kind: 'warning',
        timestamp: Date.now(),
      });
    }
  };

  const handleToggleRoadClosure = (x: number, z: number) => {
    const sim = simRef.current;
    if (!sim) return;
    const res = sim.toggleRoadClosure(x, z);
    if (res.ok) {
      soundEngine.click();
      engineRef.current?.rebuildRoadsAndLamps();
      engineRef.current?.rebuildDataOverlay();
      syncHud();
    }
  };

  const handleDemolishBuilding = (x: number, z: number) => {
    const sim = simRef.current;
    if (!sim) return;
    const res = sim.bulldozeCell(x, z);
    if (res.ok) {
      soundEngine.bulldoze();
      setInspection(null);
      engineRef.current?.rebuildBuildings();
      engineRef.current?.rebuildProps();
      engineRef.current?.rebuildRoadsAndLamps();
      engineRef.current?.rebuildPowerLines();
      engineRef.current?.rebuildDataOverlay();
      syncHud();
    }
  };

  const handleRotateProp = (propInstanceId: string) => {
    const sim = simRef.current;
    if (!sim) return;
    if (sim.rotateProp(propInstanceId)) {
      soundEngine.click();
      engineRef.current?.rebuildProps();
      syncHud();
    }
  };

  const handleRemoveProp = (propInstanceId: string) => {
    const sim = simRef.current;
    if (!sim) return;
    if (sim.removeProp(propInstanceId)) {
      soundEngine.bulldoze();
      setInspection(null);
      engineRef.current?.rebuildProps();
      syncHud();
    }
  };

  const handleCopyProp = (propId: string) => {
    soundEngine.click();
    setCategory('props');
    const nextTool: ActiveTool = { kind: 'prop', propId };
    setActiveTool(nextTool);
    engineRef.current?.setActiveTool(nextTool);
    setInspection(null);
  };

  const handleUpgradeAirport = (key: keyof AirportUpgradeState) => {
    const sim = simRef.current;
    if (!sim) return;
    const res = sim.upgradeAirportFacility(key);
    if (res.ok) {
      soundEngine.purchaseLand();
      syncHud();
    } else if (res.reason) {
      soundEngine.error();
      pushToast({
        id: `airupg_${Date.now()}`,
        title: 'Airport Upgrade Unavailable',
        message: res.reason,
        kind: 'warning',
        timestamp: Date.now(),
      });
    }
  };

  const handlePurchaseTile = (tx: number, tz: number) => {
    const sim = simRef.current;
    if (!sim) return;
    const res = sim.purchaseTile(tx, tz);
    if (res.ok) {
      soundEngine.purchaseLand();
      engineRef.current?.rebuildLandBorders();
      engineRef.current?.rebuildDataOverlay();
      persistCurrentCity(false);
      syncHud();
    } else if (res.reason) {
      soundEngine.error();
      pushToast({
        id: `tile_${Date.now()}`,
        title: 'Cannot Purchase Territory',
        message: res.reason,
        kind: 'warning',
        timestamp: Date.now(),
      });
    }
  };

  const handleUndoTerrain = () => {
    const sim = simRef.current;
    if (!sim) return;
    if (sim.undoTerrain()) {
      soundEngine.click();
      engineRef.current?.rebuildWorld();
      syncHud();
    }
  };

  const handleUpdateTrafficSettings = (patch: Partial<TrafficSettings>) => {
    const sim = simRef.current;
    if (!sim) return;
    soundEngine.click();
    sim.updateTrafficSettings(patch);
    engineRef.current?.rebuildRoadsAndLamps();
    syncHud();
  };

  const handleLaunchEvent = (params: {
    type: CityEventType;
    venueBuildingId: string | null;
    ticketPrice: number;
    securityLevel: 'standard' | 'high';
    transitBoost: boolean;
  }) => {
    const sim = simRef.current;
    if (!sim) return;
    const res = sim.launchEvent(params);
    if (res.ok) {
      soundEngine.purchaseLand();
      syncHud();
    } else if (res.reason) {
      soundEngine.error();
      pushToast({
        id: `evt_${Date.now()}`,
        title: 'Cannot Launch Event',
        message: res.reason,
        kind: 'warning',
        timestamp: Date.now(),
      });
    }
  };

  const handleUpdateCustomization = (patch: Partial<CityCustomization>) => {
    const sim = simRef.current;
    if (!sim) return;
    soundEngine.click();
    sim.updateCustomization(patch);
    if (patch.roadSurface || patch.entranceStyle || patch.primaryColor || patch.accentColor) {
      engineRef.current?.rebuildWorld();
    }
    syncHud();
  };

  const handleSelectRoadSurface = (roadSurface: RoadSurfaceStyle) => {
    handleUpdateCustomization({ roadSurface });
  };

  const handleSetCityName = (name: string) => {
    const sim = simRef.current;
    if (!sim || !name.trim()) return;
    soundEngine.click();
    sim.setCityName(name);
    renameSavedCity(sim.state.id, name);
    setSavedCities(listSavedCities());
    syncHud();
  };

  const handleCreateDistrict = (
    name: string,
    color: string,
    specialty: CityDistrict['specialty']
  ) => {
    const sim = simRef.current;
    if (!sim) return;
    soundEngine.click();
    sim.createDistrict(name, color, specialty);
    syncHud();
  };

  const handleToggleDistrictTile = (districtId: string, tileKeyStr: string) => {
    const sim = simRef.current;
    if (!sim) return;
    soundEngine.click();
    sim.toggleTileInDistrict(districtId, tileKeyStr);
    syncHud();
  };

  const handleDeleteDistrict = (districtId: string) => {
    const sim = simRef.current;
    if (!sim) return;
    soundEngine.click();
    sim.deleteDistrict(districtId);
    syncHud();
  };

  const handleReturnToTitle = () => {
    persistCurrentCity(false);
    setPaused(false);
    setManagementTab(null);
    setInspection(null);
    setCostPreview(null);
    setScreen('title');
    if (engineRef.current) {
      engineRef.current.setTitleOrbitMode(true);
      engineRef.current.setOverlay('none');
      engineRef.current.previewMapInTitle(previewMapId);
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b1017]">
      {/* Isolated Full-Viewport Three.js WebGL Canvas Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {/* Startup Splash Screen with ANIKET MUKHERJEE Developer Credit */}
      {showSplash && <StartupSplash onComplete={() => setShowSplash(false)} />}

      {/* Title Screen & Map Selector */}
      {screen === 'title' && (
        <TitleScreen
          savedCities={savedCities}
          selectedPreviewMapId={previewMapId}
          onSelectPreviewMap={handlePreviewMap}
          onStartNewCity={handleStartNewCity}
          onLoadCity={handleLoadCity}
          onDeleteCity={handleDeleteCity}
        />
      )}

      {/* Active Gameplay HUD */}
      {screen === 'playing' && hud && (
        <>
          <TopHud
            hud={hud}
            overlay={overlay}
            muted={muted}
            onChangeSpeed={handleChangeSpeed}
            onChangeOverlay={handleChangeOverlay}
            onOpenManagement={(tab) => {
              soundEngine.click();
              setManagementTab(tab ?? 'economy');
            }}
            onQuickSave={() => persistCurrentCity(true)}
            onToggleMute={() => setMuted(soundEngine.toggleMute())}
            onOpenPause={() => {
              soundEngine.click();
              setPaused(true);
            }}
          />

          {/* Non-intrusive Toast Feed */}
          {toasts.length > 0 && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center gap-1.5 w-full max-w-md px-3">
              {toasts.map((t) => (
                <div
                  key={t.id}
                  className={`px-3.5 py-2 rounded-lg text-xs border shadow-lg w-full ${
                    t.kind === 'success'
                      ? 'bg-[#0e221b]/95 border-emerald-500/45 text-emerald-100'
                      : t.kind === 'danger'
                      ? 'bg-[#2a1116]/95 border-rose-500/50 text-rose-100'
                      : t.kind === 'warning'
                      ? 'bg-[#281d0f]/95 border-amber-500/45 text-amber-100'
                      : 'bg-[#0e1623]/95 border-white/14 text-slate-100'
                  }`}
                >
                  <span className="font-semibold">{t.title}: </span>
                  <span className="text-slate-200">{t.message}</span>
                </div>
              ))}
            </div>
          )}

          {/* Contextual Building / Road / Land Tile Inspector */}
          {inspection && (
            <InspectorPanel
              inspection={inspection}
              isSandbox={hud.difficulty === 'sandbox'}
              money={hud.economy.money}
              onClose={() => setInspection(null)}
              onUpgradeBuilding={handleUpgradeBuilding}
              onDemolishBuilding={handleDemolishBuilding}
              onPurchaseTile={handlePurchaseTile}
              onToggleParkProp={handleToggleParkProp}
              onCopyBuilding={handleCopyBuilding}
              onUpgradeRoad={handleUpgradeRoad}
              onToggleRoadClosure={handleToggleRoadClosure}
              onRotateProp={handleRotateProp}
              onRemoveProp={handleRemoveProp}
              onCopyProp={handleCopyProp}
              onOpenAirportDashboard={() => {
                soundEngine.click();
                setManagementTab('airport');
              }}
            />
          )}

          {/* Unified Collapsible Bottom Build Dock */}
          <BottomDock
            collapsed={dockCollapsed}
            onToggleCollapsed={() => setDockCollapsed((c) => !c)}
            category={category}
            onSelectCategory={handleSelectCategory}
            activeTool={activeTool}
            onSelectTool={handleSelectTool}
            unlockedMilestone={hud.stats.milestoneIndex}
            isSandbox={hud.difficulty === 'sandbox'}
            highwayConnected={hud.highwayConnected}
            canUndo={hud.canUndo}
            canRedo={hud.canRedo}
            roadSurface={hud.customization.roadSurface}
            costPreview={costPreview}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onSelectRoadSurface={handleSelectRoadSurface}
            onRotateBuilding={() => {
              soundEngine.click();
              engineRef.current?.rotatePlacement();
            }}
            onUndoTerrain={handleUndoTerrain}
            onZoomIn={() => engineRef.current?.zoomBy(0.82)}
            onZoomOut={() => engineRef.current?.zoomBy(1.22)}
            onFocusHome={() => engineRef.current?.focusOnStartTile()}
          />

          {/* City Management Modal */}
          {managementTab && simRef.current && (
            <ManagementModal
              initialTab={managementTab}
              hud={hud}
              savedCities={savedCities}
              currentCityId={simRef.current.state.id}
              onClose={() => setManagementTab(null)}
              onSetTax={(zone, val) => {
                simRef.current?.setTaxRate(zone, val);
                simRef.current?.recomputeNetworksAndMetrics();
                syncHud();
              }}
              onTakeLoan={(amt) => {
                if (simRef.current?.takeLoan(amt)) {
                  soundEngine.purchaseLand();
                  syncHud();
                }
              }}
              onRepayLoan={(amt) => {
                if (simRef.current?.repayLoan(amt)) {
                  soundEngine.click();
                  syncHud();
                }
              }}
              onTogglePolicy={(key: keyof PolicyState) => {
                soundEngine.click();
                simRef.current?.togglePolicy(key);
                syncHud();
              }}
              onSetWeather={(w: WeatherType) => {
                soundEngine.click();
                if (!simRef.current) return;
                simRef.current.state.weather = w;
                simRef.current.state.autoWeather = false;
                simRef.current.ensureWeatherForecast();
                simRef.current.recomputeNetworksAndMetrics();
                syncHud();
              }}
              onToggleAutoWeather={() => {
                if (!simRef.current) return;
                simRef.current.state.autoWeather = !simRef.current.state.autoWeather;
                simRef.current.ensureWeatherForecast();
                syncHud();
              }}
              onSetTimeOfDay={(hour) => {
                if (!simRef.current) return;
                simRef.current.state.timeOfDay = hour;
                syncHud();
              }}
              onTriggerDisaster={(kind) => {
                soundEngine.error();
                simRef.current?.triggerDisaster(kind);
                engineRef.current?.rebuildBuildings();
                syncHud();
              }}
              onManualSave={() => persistCurrentCity(true)}
              onLoadCity={handleLoadCity}
              onDeleteCity={handleDeleteCity}
              onRenameCity={handleRenameCity}
              onUpdateTrafficSettings={handleUpdateTrafficSettings}
              onLaunchEvent={handleLaunchEvent}
              onUpdateCustomization={handleUpdateCustomization}
              onSetCityName={handleSetCityName}
              onCreateDistrict={handleCreateDistrict}
              onToggleDistrictTile={handleToggleDistrictTile}
              onDeleteDistrict={handleDeleteDistrict}
              onUpgradeAirport={handleUpgradeAirport}
            />
          )}

          {/* Pause & Settings Modal */}
          {paused && (
            <PauseModal
              cityName={hud.cityName}
              graphicsQuality={graphicsQuality}
              sfxMuted={muted}
              onChangeGraphics={(q) => {
                setGraphicsQuality(q);
                engineRef.current?.setGraphicsQuality(q);
              }}
              onToggleSfxMute={() => setMuted(soundEngine.toggleMute())}
              onResume={() => setPaused(false)}
              onSaveNow={() => persistCurrentCity(true)}
              onReturnToTitle={handleReturnToTitle}
            />
          )}
        </>
      )}
    </div>
  );
}
