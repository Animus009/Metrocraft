import * as THREE from 'three';
import {
  AircraftCategory,
  AirportGroundVehicleKind,
  CargoTrainCategory,
  CityBuilding,
} from './types';
import { ExpansionModelContext } from './expansionModels';

export interface AirportAndRailTextures {
  runwayShortTex: THREE.CanvasTexture;
  runwayMedTex: THREE.CanvasTexture;
  runwayLongTex: THREE.CanvasTexture;
  taxiwayTex: THREE.CanvasTexture;
  cargoRailTex: THREE.CanvasTexture;
  passengerRailTex: THREE.CanvasTexture;
  runwayLightMat: THREE.MeshStandardMaterial;
  redBeaconMat: THREE.MeshStandardMaterial;
  greenThreshMat: THREE.MeshStandardMaterial;
  yellowHoldMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  anisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}

function drawRunwayCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  numLeft: string,
  numRight: string,
  heavy: boolean
) {
  // Grooved dark airfield asphalt
  ctx.fillStyle = '#252b33';
  ctx.fillRect(0, 0, w, h);
  // Subtle rubber tire skid marks in touchdown zones
  ctx.fillStyle = 'rgba(10,12,16,0.34)';
  ctx.fillRect(w * 0.16, h * 0.25, w * 0.2, h * 0.5);
  ctx.fillRect(w * 0.64, h * 0.25, w * 0.2, h * 0.5);

  // Edge solid white lines
  ctx.fillStyle = '#e5edf5';
  ctx.fillRect(10, 12, w - 20, 6);
  ctx.fillRect(10, h - 18, w - 20, 6);

  // Yellow blast-pad chevrons at both ends
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 16, h);
  ctx.fillRect(w - 16, 0, 16, h);
  ctx.fillStyle = '#1e293b';
  for (let y = 8; y < h; y += 22) {
    ctx.fillRect(3, y, 10, 10);
    ctx.fillRect(w - 13, y, 10, 10);
  }

  // Piano-key threshold markings on both ends
  ctx.fillStyle = '#f8fafc';
  const keys = heavy ? 6 : 4;
  const step = (h - 44) / keys;
  for (let i = 0; i < keys; i++) {
    const ky = 24 + i * step;
    ctx.fillRect(24, ky, 44, step * 0.58);
    ctx.fillRect(w - 68, ky, 44, step * 0.58);
  }

  // Runway numbers (09 / 27 or 09L / 27R)
  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.font = `bold ${heavy ? 38 : 34}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(106, h / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillText(numLeft, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.font = `bold ${heavy ? 38 : 34}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(w - 106, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(numRight, 0, 0);
  ctx.restore();

  // Aiming point & touchdown zone blocks
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(w * 0.22, h * 0.22, 46, 16);
  ctx.fillRect(w * 0.22, h * 0.78 - 16, 46, 16);
  ctx.fillRect(w * 0.78 - 46, h * 0.22, 46, 16);
  ctx.fillRect(w * 0.78 - 46, h * 0.78 - 16, 46, 16);

  // Dashed white centerline
  ctx.fillStyle = '#f8fafc';
  for (let x = 148; x < w - 168; x += 56) {
    ctx.fillRect(x, h / 2 - 4, 30, 8);
  }
}

export function createAirportAndRailTextures(maxAnisotropy: number): AirportAndRailTextures {
  const runwayShortTex = makeTex(
    512,
    160,
    (ctx, w, h) => drawRunwayCanvas(ctx, w, h, '09', '27', false),
    maxAnisotropy
  );
  const runwayMedTex = makeTex(
    768,
    160,
    (ctx, w, h) => drawRunwayCanvas(ctx, w, h, '09L', '27R', true),
    maxAnisotropy
  );
  const runwayLongTex = makeTex(
    1024,
    160,
    (ctx, w, h) => drawRunwayCanvas(ctx, w, h, '10R', '28L', true),
    maxAnisotropy
  );

  const taxiwayTex = makeTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#68737f';
      ctx.fillRect(0, 0, w, h);
      // Concrete slab expansion joints
      ctx.strokeStyle = 'rgba(30,41,59,0.28)';
      ctx.lineWidth = 2;
      for (let i = 32; i < w; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
      // Yellow taxiway guidance cross & aircraft stand T-stop mark
      ctx.fillStyle = '#facc15';
      ctx.fillRect(w / 2 - 5, 0, 10, h);
      ctx.fillRect(0, h / 2 - 5, w, 10);
      // Stand stop bar & safety red perimeter box
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 5;
      ctx.strokeRect(26, 26, w - 52, h - 52);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(w / 2 - 28, h * 0.3, 56, 8);
    },
    maxAnisotropy
  );

  // Heavy industrial Cargo Railway track texture (warm brown ballast + dark timber ties + amber industrial stripes)
  const cargoRailTex = makeTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#5c4b3b';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#47392c' : '#73604d';
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
      }
      // Amber cargo line shoulder marker lines (clearly distinguishes from Passenger Rail)
      ctx.fillStyle = '#d97706';
      ctx.fillRect(8, 0, 8, h);
      ctx.fillRect(w - 16, 0, 8, h);
      // Heavy timber sleepers
      ctx.fillStyle = '#332419';
      for (let y = 4; y < h; y += 18) {
        ctx.fillRect(22, y, 88, 9);
        ctx.fillRect(w - 110, y, 88, 9);
      }
      // Heavy weathered freight steel rails
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(38, 0, 7, h);
      ctx.fillRect(88, 0, 7, h);
      ctx.fillRect(w - 95, 0, 7, h);
      ctx.fillRect(w - 45, 0, 7, h);
    },
    maxAnisotropy
  );
  cargoRailTex.wrapS = THREE.RepeatWrapping;
  cargoRailTex.wrapT = THREE.RepeatWrapping;

  // Electrified Passenger Railway track texture (crisp grey concrete ties + cyan electric rail guide)
  const passengerRailTex = makeTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#6d757d';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 520; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#5b636b' : '#858e96';
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
      }
      // Blue electrified express rail shoulder strip
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(8, 0, 7, h);
      ctx.fillRect(w - 15, 0, 7, h);
      // Concrete passenger sleepers
      ctx.fillStyle = '#adb5bd';
      for (let y = 6; y < h; y += 20) {
        ctx.fillRect(26, y, 82, 7);
        ctx.fillRect(w - 108, y, 82, 7);
      }
      // Polished passenger steel tracks
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(42, 0, 6, h);
      ctx.fillRect(86, 0, 6, h);
      ctx.fillRect(w - 92, 0, 6, h);
      ctx.fillRect(w - 48, 0, 6, h);
    },
    maxAnisotropy
  );
  passengerRailTex.wrapS = THREE.RepeatWrapping;
  passengerRailTex.wrapT = THREE.RepeatWrapping;

  const runwayLightMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b3b,
    emissive: new THREE.Color(0xef4444),
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const greenThreshMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: new THREE.Color(0x22c55e),
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const yellowHoldMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });

  return {
    runwayShortTex,
    runwayMedTex,
    runwayLongTex,
    taxiwayTex,
    cargoRailTex,
    passengerRailTex,
    runwayLightMat,
    redBeaconMat,
    greenThreshMat,
    yellowHoldMat,
    dispose: () => {
      runwayShortTex.dispose();
      runwayMedTex.dispose();
      runwayLongTex.dispose();
      taxiwayTex.dispose();
      cargoRailTex.dispose();
      passengerRailTex.dispose();
      runwayLightMat.dispose();
      redBeaconMat.dispose();
      greenThreshMat.dispose();
      yellowHoldMat.dispose();
    },
  };
}

const matCache = new Map<string, THREE.MeshStandardMaterial>();
function sharedMat(hex: number, rough = 0.55, metal = 0.2): THREE.MeshStandardMaterial {
  const k = `${hex}_${rough}_${metal}`;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal });
    matCache.set(k, m);
  }
  return m;
}

/**
 * Builds all 14 Massive International Airport structures & 3 Cargo Railway facilities.
 * Returns true if handled, false to fall back to expansion/core builders.
 */
export function buildAirportOrRailBuilding(
  ctx: ExpansionModelContext,
  tex: AirportAndRailTextures,
  g: THREE.Group,
  b: CityBuilding,
  footW: number,
  footD: number
): boolean {
  const { addBox, addCyl, mats } = ctx;
  const t = b.type;

  if (t === 'runway_short' || t === 'runway_medium' || t === 'runway_long') {
    const rwTex =
      t === 'runway_short'
        ? tex.runwayShortTex
        : t === 'runway_medium'
        ? tex.runwayMedTex
        : tex.runwayLongTex;
    const rwMat = new THREE.MeshStandardMaterial({ map: rwTex, roughness: 0.86, metalness: 0.04 });
    // Safety grass shoulders on sides
    addBox(g, footW * 0.99, 0.12, footD * 0.98, 0, 0.04, 0, mats.parkGrass, false);
    // Main grooved runway deck
    const deck = new THREE.Mesh(ctx.boxGeo, rwMat);
    deck.scale.set(footW * 0.98, 0.08, footD * 0.78);
    deck.position.set(0, 0.2, 0);
    deck.receiveShadow = true;
    g.add(deck);

    // Runway edge lights along both sides
    const lightCount = t === 'runway_short' ? 6 : t === 'runway_medium' ? 9 : 12;
    for (let i = 0; i < lightCount; i++) {
      const lx = -footW * 0.45 + (i / (lightCount - 1)) * footW * 0.9;
      addBox(g, 0.1, 0.12, 0.1, lx, 0.22, -footD * 0.41, tex.runwayLightMat, false);
      addBox(g, 0.1, 0.12, 0.1, lx, 0.22, footD * 0.41, tex.runwayLightMat, false);
    }
    // Green threshold lights (west end) & Red end lights (east end) + Approach light bars
    for (const lz of [-0.55, -0.25, 0.25, 0.55]) {
      addBox(g, 0.12, 0.14, 0.12, -footW * 0.47, 0.22, lz, tex.greenThreshMat, false);
      addBox(g, 0.12, 0.14, 0.12, footW * 0.47, 0.22, lz, tex.redBeaconMat, false);
    }
    // Yellow holding-point marker bar on apron side
    addBox(g, 0.9, 0.05, 0.14, -footW * 0.28, 0.21, footD * 0.44, tex.yellowHoldMat, false);
    addBox(g, 0.9, 0.05, 0.14, footW * 0.28, 0.21, footD * 0.44, tex.yellowHoldMat, false);
    return true;
  }

  if (t === 'airport_taxiway') {
    const apMat = new THREE.MeshStandardMaterial({ map: tex.taxiwayTex, roughness: 0.82, metalness: 0.06 });
    const pad = new THREE.Mesh(ctx.boxGeo, apMat);
    pad.scale.set(footW * 0.98, 0.1, footD * 0.98);
    pad.position.set(0, 0.18, 0);
    pad.receiveShadow = true;
    g.add(pad);
    // Blue taxiway edge lights + yellow stand board + mobile GPU cart
    for (const [lx, lz] of [
      [-1.7, -1.7],
      [1.7, -1.7],
      [-1.7, 1.7],
      [1.7, 1.7],
    ]) {
      addBox(g, 0.12, 0.16, 0.12, lx, 0.22, lz, tex.runwayLightMat, false);
    }
    addBox(g, 0.34, 0.26, 0.22, -1.25, 0.23, -1.2, mats.amberAccent);
    addBox(g, 0.12, 0.72, 0.45, 1.4, 0.23, -1.3, mats.darkRoof);
    addBox(g, 0.14, 0.16, 0.36, 1.4, 0.74, -1.3, tex.yellowHoldMat, false);
    return true;
  }

  if (t === 'intl_airport_hub') {
    // Massive 6x4 International Terminal: Main departure hall, arrival concourse, 2 angled piers, 4 glass jetways, plaza & fencing
    addBox(g, footW * 0.98, 0.12, footD * 0.98, 0, 0.12, 0, mats.concrete, false);
    // Apron airside half
    const apMat = new THREE.MeshStandardMaterial({ map: tex.taxiwayTex, roughness: 0.85 });
    const apron = new THREE.Mesh(ctx.boxGeo, apMat);
    apron.scale.set(footW * 0.96, 0.05, footD * 0.44);
    apron.position.set(0, 0.24, -footD * 0.26);
    apron.receiveShadow = true;
    g.add(apron);

    // Sweeping central international terminal hall (glass + vaulted steel roof)
    addBox(g, 8.6, 1.75, 2.6, 0, 0.24, 1.2, mats.offGlass1);
    addBox(g, 9.2, 0.24, 3.1, 0, 1.98, 1.2, mats.white);
    // Dramatic winged roof ribs
    for (let rx = -3.8; rx <= 3.8; rx += 1.52) {
      addBox(g, 0.18, 0.36, 3.25, rx, 2.08, 1.2, mats.steel);
    }
    // Glowing sky-blue architectural spine ("DEPARTURES / ARRIVALS")
    addBox(g, 8.2, 0.16, 0.2, 0, 2.34, 2.55, mats.animusCyanGlow, false);
    addBox(g, 4.4, 0.35, 1.1, -2.1, 0.24, 2.85, mats.white); // Arrivals canopy
    addBox(g, 4.4, 0.35, 1.1, 2.1, 0.24, 2.85, mats.blueAccent); // Departures canopy

    // East & West Concourse Piers extending airside
    addBox(g, 1.7, 1.15, 3.2, -3.9, 0.24, -1.1, mats.offGlass0);
    addBox(g, 1.9, 0.16, 3.4, -3.9, 1.38, -1.1, mats.white);
    addBox(g, 1.7, 1.15, 3.2, 3.9, 0.24, -1.1, mats.offGlass0);
    addBox(g, 1.9, 0.16, 3.4, 3.9, 1.38, -1.1, mats.white);

    // 4 Telescoping Glass Jetway Boarding Bridges
    for (const [jx, jz] of [
      [-2.1, -0.55],
      [-0.7, -0.55],
      [0.7, -0.55],
      [2.1, -0.55],
    ]) {
      addBox(g, 0.36, 0.36, 1.65, jx, 0.85, jz, mats.white);
      addBox(g, 0.4, 0.16, 1.2, jx, 0.94, jz, mats.glassCyan);
      addCyl(g, 0.12, 0.14, 0.85, jx, 0.24, jz - 0.65, mats.steel);
    }
    // Mini control spire + security perimeter fence posts
    addCyl(g, 0.42, 0.56, 3.2, 0, 1.9, 0.2, mats.white);
    addCyl(g, 0.72, 0.54, 0.52, 0, 5.05, 0.2, mats.glassCyan);
    addCyl(g, 0.78, 0.78, 0.12, 0, 5.58, 0.2, mats.darkRoof);
    addBox(g, 0.14, 0.14, 0.14, 0, 5.85, 0.2, tex.redBeaconMat, false);
    return true;
  }

  if (t === 'domestic_terminal') {
    addBox(g, footW * 0.96, 0.12, footD * 0.96, 0, 0.12, 0, mats.concrete, false);
    addBox(g, 5.8, 1.35, 2.2, 0, 0.24, 0.85, mats.comGlass0);
    addBox(g, 6.2, 0.2, 2.6, 0, 1.58, 0.85, mats.white);
    addBox(g, 5.2, 0.14, 0.18, 0, 1.78, 2.02, mats.blueAccent, false);
    // 2 Jetway gates extending airside
    for (const jx of [-1.45, 1.45]) {
      addBox(g, 0.34, 0.34, 1.5, jx, 0.74, -0.95, mats.white);
      addBox(g, 0.38, 0.14, 1.1, jx, 0.82, -0.95, mats.glassCyan);
      addCyl(g, 0.1, 0.12, 0.74, jx, 0.24, -1.55, mats.steel);
    }
    return true;
  }

  if (t === 'airport_control_tower') {
    // Tall sculptural international ATC tower + rotating radar dome
    addBox(g, 2.9, 0.85, 2.9, 0, 0.16, 0, mats.utilityCladding);
    addBox(g, 3.05, 0.14, 3.05, 0, 1.0, 0, mats.darkRoof);
    addCyl(g, 0.56, 0.82, 4.4, 0, 1.1, 0, mats.white);
    // Structural steel ribs around shaft
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      addBox(g, 0.14, 4.3, 0.24, Math.cos(a) * 0.68, 1.1, Math.sin(a) * 0.68, mats.steel);
    }
    // Panoramic flared control cab
    addCyl(g, 1.22, 0.72, 0.72, 0, 5.45, 0, mats.glassCyan);
    addCyl(g, 1.32, 1.24, 0.22, 0, 6.16, 0, mats.white);
    // Radar radome & beacon
    const dome = new THREE.Mesh(ctx.sphereGeo, mats.white);
    dome.scale.set(0.68, 0.62, 0.68);
    dome.position.set(0, 6.62, 0);
    g.add(dome);
    addCyl(g, 0.04, 0.06, 0.7, 0.55, 6.38, 0.35, mats.steel);
    addBox(g, 0.14, 0.14, 0.14, 0.55, 7.08, 0.35, tex.redBeaconMat, false);
    return true;
  }

  if (t === 'aircraft_hangar') {
    // Wide-span curved hangar with open bay & interior illuminated work floor
    addBox(g, footW * 0.96, 0.12, footD * 0.96, 0, 0.12, 0, mats.concrete, false);
    addBox(g, 4.8, 1.55, 2.75, 0, 0.22, -0.35, mats.utilityCladding);
    // Arched cylindrical hangar roof
    const arch = new THREE.Mesh(ctx.cylGeo, mats.slateRoof);
    arch.scale.set(2.75, 4.9, 1.15);
    arch.rotation.z = Math.PI / 2;
    arch.position.set(0, 1.78, -0.35);
    arch.castShadow = true;
    g.add(arch);
    // Open sliding hangar door bay + yellow apron stripes
    addBox(g, 3.4, 1.25, 0.16, 0, 0.24, 1.02, mats.darkRoof);
    addBox(g, 0.8, 1.28, 0.22, -1.95, 0.24, 1.04, mats.amberAccent);
    addBox(g, 0.8, 1.28, 0.22, 1.95, 0.24, 1.04, mats.amberAccent);
    addBox(g, 4.2, 0.04, 0.12, 0, 0.25, 1.55, tex.yellowHoldMat, false);
    return true;
  }

  if (t === 'airport_cargo_terminal') {
    // 4x2 Air Cargo Terminal with logistics bays, airside cargo stand & stacked ULD containers
    addBox(g, footW * 0.96, 0.12, footD * 0.96, 0, 0.12, 0, mats.concrete, false);
    addBox(g, 6.2, 1.45, 2.2, 0, 0.22, 0.5, mats.utilityCladding);
    addBox(g, 6.45, 0.18, 2.45, 0, 1.66, 0.5, mats.darkRoof);
    addBox(g, 6.25, 0.22, 0.12, 0, 1.42, 1.62, mats.amberAccent);
    // Roll-up freight truck loading bays
    for (let x = -2.2; x <= 2.2; x += 1.1) {
      addBox(g, 0.72, 0.78, 0.1, x, 0.24, 1.6, mats.darkRoof);
    }
    // Airside cargo ULD containers & yellow loading crane
    addBox(g, 0.85, 0.45, 0.65, -2.2, 0.24, -1.25, mats.blueAccent);
    addBox(g, 0.85, 0.45, 0.65, -1.1, 0.24, -1.25, mats.amberAccent);
    addBox(g, 0.85, 0.45, 0.65, 1.4, 0.24, -1.25, mats.redAccent);
    addBox(g, 0.85, 0.45, 0.65, 1.4, 0.69, -1.25, mats.white);
    addBox(g, 5.6, 0.04, 0.12, 0, 0.25, -0.75, tex.yellowHoldMat, false);
    return true;
  }

  if (t === 'airport_cargo_warehouse') {
    // 3x2 Freight Sorting & Customs Hub
    addBox(g, footW * 0.96, 0.12, footD * 0.96, 0, 0.12, 0, mats.concrete, false);
    addBox(g, 4.9, 1.32, 2.6, 0, 0.22, 0, mats.utilityCladding);
    addBox(g, 5.1, 0.16, 2.8, 0, 1.54, 0, mats.slateRoof);
    // Clerestory sorting skylight ridge
    addBox(g, 3.8, 0.34, 0.72, 0, 1.7, 0, mats.glassCyan);
    addBox(g, 4.95, 0.18, 0.1, 0, 1.28, 1.32, mats.blueAccent);
    // Customs office annex
    addBox(g, 1.5, 1.0, 0.9, -1.6, 0.22, 1.5, mats.offGlass0);
    return true;
  }

  if (t === 'airport_parking_deck') {
    // 5-level Multi-Storey Passenger Parking Deck
    addBox(g, footW * 0.96, 0.12, footD * 0.96, 0, 0.12, 0, mats.concrete, false);
    for (let fl = 0; fl < 5; fl++) {
      const y = 0.22 + fl * 0.48;
      addBox(g, 3.4, 0.14, 3.2, 0, y, 0, mats.concrete);
      addBox(g, 3.46, 0.18, 0.08, 0, y + 0.14, 1.6, mats.white);
      addBox(g, 3.46, 0.18, 0.08, 0, y + 0.14, -1.6, mats.white);
    }
    // Corner stair/elevator towers + blue "P" crown accent
    for (const [cx, cz] of [
      [-1.55, -1.45],
      [1.55, -1.45],
      [-1.55, 1.45],
      [1.55, 1.45],
    ]) {
      addBox(g, 0.42, 2.75, 0.42, cx, 0.22, cz, mats.slateRoof);
    }
    addBox(g, 0.65, 0.65, 0.14, 0, 2.55, 1.64, mats.blueAccent, false);
    // Tiny parked cars on roof deck
    addBox(g, 0.32, 0.18, 0.56, -0.75, 2.35, -0.5, mats.redAccent, false);
    addBox(g, 0.32, 0.18, 0.56, 0.1, 2.35, -0.5, mats.white, false);
    addBox(g, 0.32, 0.18, 0.56, 0.85, 2.35, 0.45, mats.blueAccent, false);
    return true;
  }

  if (t === 'airport_hotel') {
    // Sleek Airport Grand Hotel & Shopping Arcade
    addBox(g, 3.5, 0.85, 3.4, 0, 0.18, 0, mats.comGlass0); // Podium shopping/restaurants
    addBox(g, 2.7, 3.4, 1.85, 0, 1.03, -0.2, mats.offGlass1); // Hotel tower
    addBox(g, 2.86, 0.22, 2.0, 0, 4.42, -0.2, mats.white);
    addBox(g, 2.4, 0.16, 0.18, 0, 4.64, 0.8, mats.animusGold, false);
    addBox(g, 1.6, 0.14, 0.9, 0, 0.85, 1.65, mats.glassCyan); // Drop-off portico
    return true;
  }

  if (t === 'airport_fire_police') {
    // Dual ARFF Airport Fire & Airport Police Security HQ
    addBox(g, footW * 0.96, 0.12, footD * 0.96, 0, 0.12, 0, mats.concrete, false);
    // Left crimson ARFF fire bay
    addBox(g, 1.75, 1.35, 2.4, -0.92, 0.22, -0.1, mats.redAccent);
    addBox(g, 1.4, 0.82, 0.12, -0.92, 0.24, 1.1, mats.amberAccent);
    // Right navy airport police & security checkpoint wing
    addBox(g, 1.75, 1.55, 2.4, 0.92, 0.22, -0.1, mats.policeStone);
    addBox(g, 1.82, 0.2, 2.48, 0.92, 1.74, -0.1, mats.blueAccent);
    // Security boom barrier at front
    addBox(g, 1.5, 0.08, 0.08, 0, 0.62, 1.65, mats.amberAccent, false);
    addBox(g, 0.22, 0.72, 0.22, -0.85, 0.22, 1.65, mats.darkRoof);
    return true;
  }

  if (t === 'airport_rail_hub') {
    // Integrated Airport Railway, Metro & Bus Terminal
    addBox(g, footW * 0.96, 0.12, footD * 0.96, 0, 0.12, 0, mats.concrete, false);
    // Curved steel-and-glass train hall
    addBox(g, 5.2, 1.35, 1.9, 0, 0.22, -0.65, mats.offGlass0);
    const canopy = new THREE.Mesh(ctx.cylGeo, mats.glassCyan);
    canopy.scale.set(2.1, 5.4, 0.85);
    canopy.rotation.z = Math.PI / 2;
    canopy.position.set(0, 1.58, -0.65);
    g.add(canopy);
    addBox(g, 5.3, 0.14, 0.18, 0, 1.55, 0.35, mats.animusCyanGlow, false);
    // Front shuttle bus terminal bay canopy
    addBox(g, 4.6, 0.14, 1.1, 0, 0.98, 1.15, mats.white);
    for (const px of [-2.0, -0.65, 0.65, 2.0]) {
      addCyl(g, 0.07, 0.08, 0.78, px, 0.22, 1.15, mats.steel);
    }
    return true;
  }

  if (t === 'freight_rail_station') {
    // 3x2 Heavy Cargo Freight Rail Station
    addBox(g, footW * 0.96, 0.12, footD * 0.96, 0, 0.12, 0, mats.concrete, false);
    // Parallel freight tracks through yard
    const trackMat = new THREE.MeshStandardMaterial({ map: tex.cargoRailTex, roughness: 0.9 });
    const tr = new THREE.Mesh(ctx.boxGeo, trackMat);
    tr.scale.set(footW * 0.94, 0.06, 1.45);
    tr.position.set(0, 0.24, -1.05);
    g.add(tr);
    // Main freight warehouse shed + amber trim
    addBox(g, 4.9, 1.45, 1.75, 0, 0.22, 0.75, mats.utilityCladding);
    addBox(g, 5.15, 0.18, 1.95, 0, 1.66, 0.75, mats.darkRoof);
    addBox(g, 5.0, 0.2, 0.1, 0, 1.38, 1.64, mats.amberAccent);
    // Overhead rail crane bridge
    addBox(g, 0.22, 2.2, 0.22, -1.6, 0.22, -1.65, mats.amberAccent);
    addBox(g, 0.22, 2.2, 0.22, 1.6, 0.22, -1.65, mats.amberAccent);
    addBox(g, 3.6, 0.24, 0.35, 0, 2.35, -1.65, mats.amberAccent);
    return true;
  }

  if (t === 'container_rail_yard') {
    // 3x2 Intermodal Container Rail Yard with giant gantry crane & container stacks
    addBox(g, footW * 0.96, 0.12, footD * 0.96, 0, 0.12, 0, mats.concrete, false);
    const trackMat = new THREE.MeshStandardMaterial({ map: tex.cargoRailTex, roughness: 0.9 });
    const tr = new THREE.Mesh(ctx.boxGeo, trackMat);
    tr.scale.set(footW * 0.94, 0.06, 1.25);
    tr.position.set(0, 0.24, -1.15);
    g.add(tr);
    // Multi-color double-stacked intermodal shipping containers
    const colors = [mats.blueAccent, mats.redAccent, mats.amberAccent, mats.parkGrass];
    for (let i = 0; i < 4; i++) {
      const cx = -1.9 + i * 1.25;
      addBox(g, 1.08, 0.48, 0.56, cx, 0.22, 0.85, colors[i % colors.length]);
      addBox(g, 1.08, 0.48, 0.56, cx, 0.7, 0.85, colors[(i + 1) % colors.length]);
    }
    // Tall straddling yellow intermodal rail gantry crane
    for (const [gx, gz] of [
      [-1.5, -1.55],
      [-1.5, 1.45],
      [1.5, -1.55],
      [1.5, 1.45],
    ]) {
      addBox(g, 0.22, 2.7, 0.22, gx, 0.22, gz, mats.amberAccent);
    }
    addBox(g, 3.8, 0.28, 3.25, 0, 2.75, -0.05, mats.amberAccent);
    addBox(g, 0.95, 0.36, 0.6, 0.2, 2.25, -0.05, mats.blueAccent);
    return true;
  }

  if (t === 'rail_depot') {
    // 2x2 Locomotive Maintenance Shed & Siding Depot
    addBox(g, footW * 0.96, 0.12, footD * 0.96, 0, 0.12, 0, mats.concrete, false);
    addBox(g, 3.1, 1.45, 2.3, 0, 0.22, -0.35, mats.schoolBrick);
    addBox(g, 3.3, 0.18, 2.5, 0, 1.66, -0.35, mats.darkRoof);
    // Twin locomotive bay arches
    addBox(g, 0.88, 1.02, 0.12, -0.68, 0.22, 0.8, mats.darkRoof);
    addBox(g, 0.88, 1.02, 0.12, 0.68, 0.22, 0.8, mats.darkRoof);
    // Diesel fuel cistern
    addCyl(g, 0.32, 0.32, 1.4, -1.3, 0.22, 1.35, mats.steel);
    return true;
  }

  return false;
}

/**
 * Creates one of 7 genuinely distinct 3D Aircraft categories (oriented facing +Z).
 */
export function createAircraftMesh(
  ctx: ExpansionModelContext,
  tex: AirportAndRailTextures,
  category: AircraftCategory
): THREE.Group {
  const g = new THREE.Group();
  const { addBox, addCyl, mats } = ctx;

  const cfg: Record<
    AircraftCategory,
    {
      len: number;
      rad: number;
      span: number;
      engines: 2 | 4;
      doubleDeck?: boolean;
      livery: THREE.Material;
      body: THREE.Material;
      tail: THREE.Material;
    }
  > = {
    private: {
      len: 1.55,
      rad: 0.14,
      span: 1.75,
      engines: 2,
      livery: sharedMat(0xf59e0b, 0.3, 0.6),
      body: mats.white,
      tail: sharedMat(0x1e293b, 0.35, 0.4),
    },
    regional: {
      len: 2.05,
      rad: 0.18,
      span: 2.25,
      engines: 2,
      livery: sharedMat(0x0ea5e9, 0.32, 0.45),
      body: mats.white,
      tail: sharedMat(0x0284c7, 0.35, 0.4),
    },
    medium: {
      len: 2.55,
      rad: 0.22,
      span: 2.8,
      engines: 2,
      livery: sharedMat(0x1d4ed8, 0.32, 0.45),
      body: mats.white,
      tail: sharedMat(0x1e40af, 0.35, 0.4),
    },
    international: {
      len: 3.25,
      rad: 0.29,
      span: 3.65,
      engines: 2,
      livery: sharedMat(0x0d9488, 0.3, 0.5),
      body: mats.white,
      tail: sharedMat(0x0f766e, 0.32, 0.45),
    },
    long_haul: {
      len: 3.85,
      rad: 0.34,
      span: 4.35,
      engines: 4,
      doubleDeck: true,
      livery: sharedMat(0x4338ca, 0.28, 0.55),
      body: mats.white,
      tail: sharedMat(0x312e81, 0.3, 0.5),
    },
    cargo: {
      len: 3.35,
      rad: 0.32,
      span: 3.7,
      engines: 4,
      livery: sharedMat(0xd97706, 0.4, 0.35),
      body: sharedMat(0xcbd5e1, 0.42, 0.35),
      tail: sharedMat(0xd97706, 0.38, 0.4),
    },
    emergency: {
      len: 1.9,
      rad: 0.18,
      span: 2.15,
      engines: 2,
      livery: sharedMat(0xdc2626, 0.35, 0.3),
      body: mats.white,
      tail: sharedMat(0xdc2626, 0.35, 0.3),
    },
  };

  const c = cfg[category];

  // Fuselage cylinder along Z (+Z is nose)
  const fuse = new THREE.Mesh(ctx.cylGeo, c.body);
  fuse.scale.set(c.rad * 2, c.len, c.rad * 2);
  fuse.rotation.x = Math.PI / 2;
  fuse.position.set(0, c.rad + 0.08, 0);
  fuse.castShadow = true;
  g.add(fuse);

  // Nose cone (+Z)
  const nose = new THREE.Mesh(ctx.coneGeo, c.body);
  nose.scale.set(c.rad * 1.45, c.rad * 2.2, c.rad * 1.45);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, c.rad + 0.08, c.len * 0.5 + c.rad * 0.9);
  g.add(nose);

  // Cockpit glass visor
  addBox(g, c.rad * 1.15, c.rad * 0.52, c.rad * 0.9, 0, c.rad * 1.2 + 0.06, c.len * 0.44, mats.glassCyan, false);

  // Double-deck upper hump on long-haul jumbo
  if (c.doubleDeck) {
    addBox(g, c.rad * 1.35, c.rad * 0.65, c.len * 0.42, 0, c.rad * 1.65, c.len * 0.16, c.body);
  }

  // Livery cheatline stripe along fuselage
  addBox(g, c.rad * 2.04, c.rad * 0.32, c.len * 0.84, 0, c.rad * 0.9 + 0.06, -0.02, c.livery, false);

  // Main swept wings + upturned winglets
  addBox(g, c.span, 0.07, c.len * 0.22, 0, c.rad * 0.72 + 0.06, c.len * 0.04, mats.steel, false);
  addBox(g, 0.05, 0.24, c.len * 0.12, -c.span * 0.5, c.rad * 0.78 + 0.08, c.len * 0.01, c.tail, false);
  addBox(g, 0.05, 0.24, c.len * 0.12, c.span * 0.5, c.rad * 0.78 + 0.08, c.len * 0.01, c.tail, false);

  // Horizontal tailplane + vertical fin
  addBox(g, c.span * 0.36, 0.05, c.len * 0.12, 0, c.rad * 1.1 + 0.08, -c.len * 0.43, mats.steel, false);
  addBox(g, 0.06, c.rad * 2.4, c.len * 0.18, 0, c.rad * 1.2 + 0.08, -c.len * 0.41, c.tail, false);

  // Engines (2 or 4 underwing pods, or rear-mounted for private jet)
  const engXs =
    category === 'private'
      ? [-c.rad * 1.25, c.rad * 1.25]
      : c.engines === 4
      ? [-c.span * 0.22, -c.span * 0.36, c.span * 0.22, c.span * 0.36]
      : [-c.span * 0.24, c.span * 0.24];
  const engZ = category === 'private' ? -c.len * 0.26 : c.len * 0.09;
  const engY = category === 'private' ? c.rad * 1.15 : c.rad * 0.42;

  for (const ex of engXs) {
    const eng = new THREE.Mesh(ctx.cylGeo, mats.darkRoof);
    eng.scale.set(c.rad * 0.65, c.len * 0.17, c.rad * 0.65);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(ex, engY + 0.08, engZ);
    g.add(eng);
  }

  // Wingtip navigation lights (port red, starboard green) + top red beacon
  addBox(g, 0.09, 0.07, 0.09, -c.span * 0.5, c.rad * 0.9 + 0.12, c.len * 0.04, tex.redBeaconMat, false);
  addBox(g, 0.09, 0.07, 0.09, c.span * 0.5, c.rad * 0.9 + 0.12, c.len * 0.04, tex.greenThreshMat, false);
  addBox(g, 0.08, 0.08, 0.08, 0, c.rad * 2.0 + 0.1, 0, category === 'emergency' ? tex.redBeaconMat : tex.runwayLightMat, false);

  // Subtle landing gear struts
  addCyl(g, 0.03, 0.03, 0.14, 0, 0, c.len * 0.32, mats.tire);
  addCyl(g, 0.03, 0.03, 0.14, -c.span * 0.12, 0, -0.05, mats.tire);
  addCyl(g, 0.03, 0.03, 0.14, c.span * 0.12, 0, -0.05, mats.tire);

  return g;
}

/**
 * Creates 7 distinct animated Airport Ground Support Vehicles (facing +Z).
 */
export function createAirportGroundVehicleMesh(
  ctx: ExpansionModelContext,
  tex: AirportAndRailTextures,
  kind: AirportGroundVehicleKind
): THREE.Group {
  const g = new THREE.Group();
  const { addBox, addCyl, mats } = ctx;

  if (kind === 'shuttle_bus') {
    addBox(g, 0.4, 0.34, 1.15, 0, 0.07, 0, mats.white, false);
    addBox(g, 0.42, 0.12, 0.95, 0, 0.24, 0, mats.blueAccent, false);
    addBox(g, 0.43, 0.09, 0.88, 0, 0.3, 0, mats.glassCyan, false);
  } else if (kind === 'baggage_cart') {
    // Lead tractor + 2 towed luggage carts
    addBox(g, 0.28, 0.2, 0.44, 0, 0.06, 0.48, mats.amberAccent, false);
    addBox(g, 0.24, 0.14, 0.32, 0, 0.08, -0.02, mats.steel, false);
    addBox(g, 0.16, 0.12, 0.18, 0, 0.22, -0.02, mats.blueAccent, false);
    addBox(g, 0.24, 0.14, 0.32, 0, 0.08, -0.45, mats.steel, false);
    addBox(g, 0.18, 0.11, 0.2, 0, 0.22, -0.45, mats.redAccent, false);
  } else if (kind === 'fuel_truck') {
    addBox(g, 0.34, 0.24, 0.3, 0, 0.07, 0.34, mats.amberAccent, false);
    const tank = new THREE.Mesh(ctx.cylGeo, mats.white);
    tank.scale.set(0.32, 0.65, 0.32);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.24, -0.14);
    g.add(tank);
    addBox(g, 0.35, 0.08, 0.52, 0, 0.22, -0.14, mats.redAccent, false);
  } else if (kind === 'catering_truck') {
    addBox(g, 0.34, 0.22, 0.28, 0, 0.07, 0.34, mats.white, false);
    addBox(g, 0.38, 0.42, 0.66, 0, 0.12, -0.12, mats.white, false);
    addBox(g, 0.4, 0.1, 0.64, 0, 0.34, -0.12, mats.blueAccent, false);
  } else if (kind === 'pushback_tug') {
    addBox(g, 0.36, 0.16, 0.56, 0, 0.06, 0, mats.amberAccent, false);
    addBox(g, 0.24, 0.1, 0.22, 0, 0.22, 0.04, mats.glassCyan, false);
    addBox(g, 0.08, 0.06, 0.08, 0, 0.32, 0.04, tex.yellowHoldMat, false);
  } else if (kind === 'airport_fire') {
    const limeMat = sharedMat(0xa3e635, 0.35, 0.25);
    addBox(g, 0.42, 0.34, 1.05, 0, 0.08, 0, limeMat, false);
    addBox(g, 0.44, 0.09, 1.0, 0, 0.22, 0, mats.redAccent, false);
    addBox(g, 0.36, 0.14, 0.24, 0, 0.28, 0.36, mats.glassCyan, false);
    addBox(g, 0.18, 0.07, 0.1, 0, 0.42, 0.25, tex.redBeaconMat, false);
  } else {
    // airport_security SUV
    addBox(g, 0.32, 0.22, 0.68, 0, 0.06, 0, mats.blueAccent, false);
    addBox(g, 0.28, 0.14, 0.38, 0, 0.26, -0.02, mats.glassCyan, false);
    addBox(g, 0.18, 0.06, 0.08, 0, 0.41, 0, tex.runwayLightMat, false);
  }

  addBox(g, 0.08, 0.05, 0.04, -0.11, 0.12, 0.45, mats.headlight, false);
  addBox(g, 0.08, 0.05, 0.04, 0.11, 0.12, 0.45, mats.headlight, false);
  addCyl(g, 0.04, 0.04, 0.04, 0, 0.01, 0, mats.tire);
  return g;
}

/**
 * Sleek high-speed 4-car Passenger Express Train (External Line 1 & internal passenger rail).
 */
export function createPassengerTrainMesh(ctx: ExpansionModelContext): THREE.Group {
  const g = new THREE.Group();
  const { addBox, mats } = ctx;
  for (let i = 0; i < 4; i++) {
    const zOff = (1.5 - i) * 1.48;
    addBox(g, 0.5, 0.44, 1.36, 0, 0.1, zOff, mats.white, false);
    addBox(g, 0.52, 0.12, 1.32, 0, 0.24, zOff, mats.blueAccent, false);
    addBox(g, 0.53, 0.11, 1.2, 0, 0.36, zOff, mats.glassCyan, false);
    // Roof electric pantograph on lead & rear cars
    if (i === 0 || i === 3) {
      addBox(g, 0.26, 0.14, 0.28, 0, 0.54, zOff, mats.steel, false);
    }
  }
  addBox(g, 0.34, 0.09, 0.05, 0, 0.2, 2.94, mats.headlight, false);
  addBox(g, 0.34, 0.09, 0.05, 0, 0.2, -2.94, mats.taillight, false);
  return g;
}

/**
 * Creates all 9 genuinely distinct Cargo Freight Train types (External Line 2 & internal cargo rail).
 */
export function createCargoTrainMesh(
  ctx: ExpansionModelContext,
  type: CargoTrainCategory
): THREE.Group {
  const g = new THREE.Group();
  const { addBox, mats } = ctx;

  const carCount =
    type === 'short_freight' ? 2 : type === 'long_freight' ? 5 : 4;

  const locoColors: Record<CargoTrainCategory, number> = {
    short_freight: 0xb91c1c,
    long_freight: 0x1e3a8a,
    container: 0xd97706,
    oil_tanker: 0x334155,
    coal: 0x1f2937,
    industrial: 0x0369a1,
    construction: 0xca8a04,
    agricultural: 0x15803d,
    mixed_freight: 0x9a3412,
  };

  const locoMat = sharedMat(locoColors[type], 0.42, 0.35);
  const totalCars = carCount + 1; // lead locomotive + cargo cars
  const spacing = 1.44;
  const startZ = ((totalCars - 1) * spacing) / 2;

  // Heavy Diesel-Electric Freight Locomotive at lead (+Z)
  addBox(g, 0.54, 0.48, 1.36, 0, 0.1, startZ, locoMat, false);
  addBox(g, 0.56, 0.12, 1.38, 0, 0.22, startZ, mats.amberAccent, false);
  addBox(g, 0.48, 0.2, 0.42, 0, 0.46, startZ + 0.32, mats.glassCyan, false);
  addBox(g, 0.36, 0.1, 0.05, 0, 0.24, startZ + 0.7, mats.headlight, false);

  const containerPalette = [
    sharedMat(0x1d4ed8, 0.55, 0.2),
    sharedMat(0xdc2626, 0.55, 0.2),
    sharedMat(0xd97706, 0.55, 0.2),
    sharedMat(0x15803d, 0.55, 0.2),
  ];
  const coalMat = sharedMat(0x18181b, 0.94, 0.05);
  const tankMat = sharedMat(0x1e293b, 0.32, 0.65);
  const grainMat = sharedMat(0xd6c79c, 0.68, 0.15);
  const woodMat = sharedMat(0x854d0e, 0.85, 0.05);
  const steelCoilMat = sharedMat(0x94a3b8, 0.3, 0.75);

  for (let i = 1; i <= carCount; i++) {
    const z = startZ - i * spacing;
    // Flat chassis deck
    addBox(g, 0.52, 0.1, 1.32, 0, 0.08, z, mats.darkRoof, false);

    const effectiveKind =
      type === 'mixed_freight'
        ? (['container', 'oil_tanker', 'coal', 'construction'][(i - 1) % 4] as CargoTrainCategory)
        : type;

    if (effectiveKind === 'container') {
      // Double-stacked intermodal shipping containers
      addBox(g, 0.48, 0.26, 1.2, 0, 0.18, z, containerPalette[i % containerPalette.length], false);
      addBox(g, 0.48, 0.24, 1.2, 0, 0.44, z, containerPalette[(i + 2) % containerPalette.length], false);
    } else if (effectiveKind === 'oil_tanker') {
      // Cylindrical pressurized petroleum tanker
      const tank = new THREE.Mesh(ctx.cylGeo, tankMat);
      tank.scale.set(0.46, 1.24, 0.46);
      tank.rotation.x = Math.PI / 2;
      tank.position.set(0, 0.38, z);
      g.add(tank);
      addBox(g, 0.48, 0.07, 0.24, 0, 0.38, z, mats.amberAccent, false);
    } else if (effectiveKind === 'coal') {
      // Open hopper gondola heaped with black coal
      addBox(g, 0.5, 0.28, 1.24, 0, 0.18, z, mats.darkRoof, false);
      addBox(g, 0.42, 0.14, 1.06, 0, 0.44, z, coalMat, false);
    } else if (effectiveKind === 'industrial') {
      // Flatbed hauling giant steel coils & industrial machinery
      for (const cz of [-0.36, 0.02, 0.38]) {
        const coil = new THREE.Mesh(ctx.cylGeo, steelCoilMat);
        coil.scale.set(0.32, 0.34, 0.32);
        coil.rotation.z = Math.PI / 2;
        coil.position.set(0, 0.34, z + cz);
        g.add(coil);
      }
    } else if (effectiveKind === 'construction') {
      // Timber beams, steel girders & orange concrete pipe bundles
      addBox(g, 0.44, 0.22, 1.22, 0, 0.18, z, woodMat, false);
      addBox(g, 0.38, 0.14, 1.18, 0, 0.4, z, mats.amberAccent, false);
    } else if (effectiveKind === 'agricultural') {
      // Rounded covered grain hoppers
      addBox(g, 0.5, 0.38, 1.24, 0, 0.18, z, grainMat, false);
      addBox(g, 0.38, 0.1, 1.16, 0, 0.56, z, mats.white, false);
    } else {
      // short_freight / long_freight: classic ribbed boxcars
      addBox(
        g,
        0.5,
        0.4,
        1.24,
        0,
        0.18,
        z,
        i % 2 === 0 ? sharedMat(0x9a3412, 0.65, 0.15) : sharedMat(0x475569, 0.6, 0.2),
        false
      );
      addBox(g, 0.52, 0.08, 0.36, 0, 0.34, z, mats.white, false);
    }
  }

  // Rear red end-of-train marker
  addBox(g, 0.26, 0.08, 0.05, 0, 0.22, startZ - carCount * spacing - 0.68, mats.taillight, false);
  return g;
}
