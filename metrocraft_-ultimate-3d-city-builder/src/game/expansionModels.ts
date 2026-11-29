import * as THREE from 'three';
import { BridgeStyle, CityBuilding, ParkPropType, VehicleCategory } from './types';

let cachedAnimusLogoMat: THREE.MeshStandardMaterial | null = null;
let cachedAnimusBadgeMat: THREE.MeshStandardMaterial | null = null;

function getAnimusLogoMaterial(): THREE.MeshStandardMaterial {
  if (cachedAnimusLogoMat) return cachedAnimusLogoMat;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep metallic obsidian glass backing
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#091426');
    bg.addColorStop(0.5, '#0c1f3a');
    bg.addColorStop(1, '#07101f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top & bottom illuminated cyan/gold architectural trim bars
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(10, 10, canvas.width - 20, 6);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(10, canvas.height - 16, canvas.width - 20, 5);

    // Subtle geometric "A" emblem watermark on the left
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(34, 122);
    ctx.lineTo(66, 36);
    ctx.lineTo(98, 122);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(46, 94);
    ctx.lineTo(86, 94);
    ctx.stroke();
    ctx.restore();

    // Crisp luminous "ANIMUS" futuristic lettermark
    ctx.save();
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#f0f9ff';
    ctx.font = '900 78px Outfit, "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ANIMUS', 118, 84);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  cachedAnimusLogoMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color('#7dd3fc'),
    emissiveIntensity: 1.35,
    roughness: 0.25,
    metalness: 0.45,
  });
  return cachedAnimusLogoMat;
}

function getAnimusBadgeMaterial(): THREE.MeshStandardMaterial {
  if (cachedAnimusBadgeMat) return cachedAnimusBadgeMat;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#081426';
    ctx.fillRect(0, 0, 256, 256);

    // Outer hexagonal/diamond illuminated ring
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(128, 16);
    ctx.lineTo(234, 76);
    ctx.lineTo(234, 180);
    ctx.lineTo(128, 240);
    ctx.lineTo(22, 180);
    ctx.lineTo(22, 76);
    ctx.closePath();
    ctx.stroke();

    // Bold glowing "A" crest
    ctx.save();
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 22;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 18;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(70, 194);
    ctx.lineTo(128, 54);
    ctx.lineTo(186, 194);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(86, 152);
    ctx.lineTo(170, 152);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  cachedAnimusBadgeMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color('#7dd3fc'),
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.45,
  });
  return cachedAnimusBadgeMat;
}

export interface ExpansionModelContext {
  boxGeo: THREE.BoxGeometry;
  cylGeo: THREE.CylinderGeometry;
  coneGeo: THREE.ConeGeometry;
  sphereGeo: THREE.SphereGeometry;
  addBox: (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow?: boolean
  ) => THREE.Mesh;
  addCyl: (
    parent: THREE.Object3D,
    rt: number,
    rb: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow?: boolean
  ) => THREE.Mesh;
  mats: {
    concrete: THREE.MeshStandardMaterial;
    darkRoof: THREE.MeshStandardMaterial;
    warmRoof: THREE.MeshStandardMaterial;
    slateRoof: THREE.MeshStandardMaterial;
    steel: THREE.MeshStandardMaterial;
    glassCyan: THREE.MeshStandardMaterial;
    parkGrass: THREE.MeshStandardMaterial;
    waterPool: THREE.MeshStandardMaterial;
    woodTrunk: THREE.MeshStandardMaterial;
    foliage: THREE.MeshStandardMaterial;
    redAccent: THREE.MeshStandardMaterial;
    blueAccent: THREE.MeshStandardMaterial;
    amberAccent: THREE.MeshStandardMaterial;
    white: THREE.MeshStandardMaterial;
    timberDeck: THREE.MeshStandardMaterial;
    policeStone: THREE.MeshStandardMaterial;
    schoolBrick: THREE.MeshStandardMaterial;
    utilityCladding: THREE.MeshStandardMaterial;
    streetLampGlow: THREE.MeshStandardMaterial;
    headlight: THREE.MeshStandardMaterial;
    taillight: THREE.MeshStandardMaterial;
    navGreen: THREE.MeshStandardMaterial;
    tire: THREE.MeshStandardMaterial;
    animusCyanGlow: THREE.MeshStandardMaterial;
    animusGold: THREE.MeshStandardMaterial;
    animusGlass: THREE.MeshStandardMaterial;
    cherryBlossom: THREE.MeshStandardMaterial;
    sandBeach: THREE.MeshStandardMaterial;
    flowerMagenta: THREE.MeshStandardMaterial;
    flowerYellow: THREE.MeshStandardMaterial;
    offGlass0: THREE.MeshStandardMaterial;
    offGlass1: THREE.MeshStandardMaterial;
    comGlass0: THREE.MeshStandardMaterial;
    comGlass1: THREE.MeshStandardMaterial;
    resTower: THREE.MeshStandardMaterial;
  };
}

/**
 * Adds player-customized 3D props onto any park or green space.
 */
export function addParkPropsToGroup(
  ctx: ExpansionModelContext,
  g: THREE.Group,
  props: ParkPropType[],
  footW: number,
  footD: number
): void {
  if (!props || props.length === 0) return;
  const { addBox, addCyl, sphereGeo, coneGeo, mats } = ctx;
  const hw = footW * 0.36;
  const hd = footD * 0.36;

  for (const prop of props) {
    if (prop === 'trees') {
      for (const [tx, tz] of [
        [-hw, -hd * 0.4],
        [hw, hd * 0.4],
        [0, -hd],
      ]) {
        addCyl(g, 0.05, 0.07, 0.42, tx, 0.22, tz, mats.woodTrunk);
        const c = new THREE.Mesh(sphereGeo, mats.foliage);
        c.scale.set(0.45, 0.52, 0.45);
        c.position.set(tx, 0.78, tz);
        c.castShadow = true;
        g.add(c);
      }
    } else if (prop === 'flowers') {
      addBox(g, footW * 0.38, 0.09, 0.28, -hw * 0.35, 0.2, hd * 0.72, mats.flowerMagenta, false);
      addBox(g, footW * 0.32, 0.09, 0.26, hw * 0.42, 0.2, -hd * 0.7, mats.flowerYellow, false);
    } else if (prop === 'benches') {
      for (const bx of [-hw * 0.45, hw * 0.45]) {
        addBox(g, 0.34, 0.1, 0.14, bx, 0.22, hd * 0.55, mats.timberDeck, false);
        addBox(g, 0.34, 0.12, 0.04, bx, 0.3, hd * 0.55 - 0.06, mats.timberDeck, false);
      }
    } else if (prop === 'fountain') {
      addCyl(g, 0.36, 0.42, 0.18, 0, 0.22, hd * 0.2, mats.white);
      addCyl(g, 0.3, 0.3, 0.2, 0, 0.22, hd * 0.2, mats.waterPool);
      addCyl(g, 0.06, 0.08, 0.45, 0, 0.32, hd * 0.2, mats.animusCyanGlow);
    } else if (prop === 'statue') {
      addBox(g, 0.36, 0.28, 0.36, -hw * 0.65, 0.22, -hd * 0.65, mats.policeStone);
      addCyl(g, 0.12, 0.14, 0.52, -hw * 0.65, 0.5, -hd * 0.65, mats.animusGold);
      const head = new THREE.Mesh(sphereGeo, mats.animusGold);
      head.scale.set(0.18, 0.18, 0.18);
      head.position.set(-hw * 0.65, 1.12, -hd * 0.65);
      g.add(head);
    } else if (prop === 'playground') {
      addBox(g, 0.58, 0.06, 0.58, hw * 0.58, 0.2, -hd * 0.25, mats.sandBeach, false);
      addBox(g, 0.22, 0.45, 0.22, hw * 0.5, 0.25, -hd * 0.25, mats.redAccent);
      const slide = new THREE.Mesh(ctx.boxGeo, mats.amberAccent);
      slide.scale.set(0.16, 0.05, 0.46);
      slide.rotation.x = 0.55;
      slide.position.set(hw * 0.66, 0.42, -hd * 0.1);
      g.add(slide);
    } else if (prop === 'pond') {
      addCyl(g, 0.48, 0.5, 0.08, -hw * 0.42, 0.19, hd * 0.12, mats.waterPool, false);
      addBox(g, 0.22, 0.07, 0.65, -hw * 0.42, 0.26, hd * 0.12, mats.timberDeck, false);
    } else if (prop === 'lamps') {
      for (const [lx, lz] of [
        [-hw * 0.85, hd * 0.85],
        [hw * 0.85, -hd * 0.85],
      ]) {
        addCyl(g, 0.03, 0.04, 0.85, lx, 0.2, lz, mats.steel);
        addBox(g, 0.14, 0.14, 0.14, lx, 1.05, lz, mats.streetLampGlow, false);
      }
    } else if (prop === 'food_stall') {
      addBox(g, 0.48, 0.36, 0.34, hw * 0.65, 0.22, hd * 0.65, mats.white);
      addBox(g, 0.56, 0.12, 0.44, hw * 0.65, 0.58, hd * 0.65, mats.redAccent);
    } else if (prop === 'restroom') {
      addBox(g, 0.44, 0.38, 0.36, -hw * 0.68, 0.22, hd * 0.68, mats.concrete);
      addBox(g, 0.48, 0.08, 0.4, -hw * 0.68, 0.6, hd * 0.68, mats.blueAccent);
    } else if (prop === 'cycle_path') {
      addBox(g, footW * 0.84, 0.04, 0.14, 0, 0.21, hd * 0.92, mats.redAccent, false);
      addBox(g, footW * 0.84, 0.04, 0.14, 0, 0.21, -hd * 0.92, mats.redAccent, false);
    }
  }
  void coneGeo;
}

/**
 * Builds v2.1 expansion buildings (ANIMUS TOWER, 11 landmarks, 12 parks, 10 waterfronts).
 * Returns true if the building type was handled here.
 */
export function buildExpansionBuilding(
  ctx: ExpansionModelContext,
  g: THREE.Group,
  b: CityBuilding,
  footW: number,
  footD: number
): boolean {
  const { addBox, addCyl, coneGeo, sphereGeo, boxGeo, cylGeo, mats } = ctx;
  const t = b.type;

  // =========================================================================
  // 1. ANIMUS TOWER — Original Futuristic Supertall Megastructure (3x3)
  // =========================================================================
  if (t === 'animus_tower') {
    // Grand Marble & Sculpted Entrance Plaza with Twin Reflecting Pools & Landscaping
    addBox(g, 5.75, 0.28, 5.75, 0, 0.12, 0, mats.white);
    addBox(g, 5.45, 0.08, 5.45, 0, 0.4, 0, mats.policeStone);
    // Twin glowing cyan reflecting pools flanking the grand promenade
    addBox(g, 1.35, 0.08, 2.8, -1.9, 0.44, 0.85, mats.waterPool, false);
    addBox(g, 1.35, 0.08, 2.8, 1.9, 0.44, 0.85, mats.waterPool, false);
    addBox(g, 1.4, 0.05, 0.08, -1.9, 0.49, 2.25, mats.animusCyanGlow, false);
    addBox(g, 1.4, 0.05, 0.08, 1.9, 0.49, 2.25, mats.animusCyanGlow, false);
    // Landscaped corner trees on plaza
    for (const [tx, tz] of [
      [-2.35, -2.35],
      [2.35, -2.35],
      [-2.35, 2.35],
      [2.35, 2.35],
    ]) {
      addCyl(g, 0.07, 0.09, 0.48, tx, 0.45, tz, mats.woodTrunk);
      const cr = new THREE.Mesh(sphereGeo, mats.foliage);
      cr.scale.set(0.48, 0.52, 0.48);
      cr.position.set(tx, 1.05, tz);
      cr.castShadow = true;
      g.add(cr);
    }

    // Grand Atrium Podium (Metallic Titanium Exoskeleton + Curved Cyan Glass Entry)
    addBox(g, 3.6, 1.5, 3.2, 0, 0.46, -0.15, mats.animusGlass);
    addBox(g, 3.9, 0.22, 3.5, 0, 1.96, -0.15, mats.steel);
    addBox(g, 1.9, 0.14, 1.05, 0, 1.35, 1.78, mats.animusCyanGlow, false);

    // Lower Tapered Megacore Shaft (Height 1.96 -> 6.8)
    addBox(g, 2.65, 4.9, 2.35, 0, 2.15, -0.25, mats.animusGlass);
    // Dramatic Angled Sweeping Structural Aero-Buttress Fins on Left & Right
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(boxGeo, mats.steel);
      fin.scale.set(0.38, 7.6, 1.25);
      fin.position.set(side * 1.56, 5.2, -0.25);
      fin.rotation.z = side * 0.1;
      fin.castShadow = true;
      g.add(fin);

      // Vertical illuminated cyan light ribs tracing the exoskeleton
      const lightRib = new THREE.Mesh(boxGeo, mats.animusCyanGlow);
      lightRib.scale.set(0.09, 7.4, 0.14);
      lightRib.position.set(side * 1.72, 5.2, 0.36);
      lightRib.rotation.z = side * 0.1;
      g.add(lightRib);
    }

    // Mid-Upper Sculpted Asymmetric Wing + Cantilevered Skydeck Observation Ring (Height 6.8 -> 10.6)
    addBox(g, 2.1, 3.8, 1.85, 0, 7.05, -0.35, mats.animusGlass);
    // Cantilevered Observation Skydeck Halo with Illuminated Gold & Cyan Rim
    addCyl(g, 1.95, 1.65, 0.55, 0, 8.2, -0.25, mats.steel);
    addCyl(g, 2.02, 2.02, 0.16, 0, 8.48, -0.25, mats.animusCyanGlow);
    addCyl(g, 1.98, 1.98, 0.1, 0, 8.76, -0.25, mats.animusGold);

    // Cantilevered High-Altitude Helipad Wing (extending forward at Y = 7.4)
    addBox(g, 1.45, 0.22, 1.55, 0, 7.25, 1.35, mats.steel);
    addCyl(g, 0.72, 0.72, 0.1, 0, 7.48, 1.55, mats.darkRoof);
    addCyl(g, 0.75, 0.75, 0.05, 0, 7.52, 1.55, mats.animusCyanGlow);
    // Glowing Helipad "H"
    addBox(g, 0.08, 0.04, 0.48, -0.2, 7.59, 1.55, mats.animusGold, false);
    addBox(g, 0.08, 0.04, 0.48, 0.2, 7.59, 1.55, mats.animusGold, false);
    addBox(g, 0.4, 0.04, 0.08, 0, 7.59, 1.55, mats.animusGold, false);

    // Sculptural Illuminated Crown (Height 10.8 -> 13.8)
    addBox(g, 1.42, 2.2, 1.25, 0, 10.85, -0.45, mats.animusGlass);
    // Twin soaring metallic crown blades framing a glowing energy core
    addBox(g, 0.24, 3.4, 0.75, -0.78, 11.1, -0.45, mats.steel);
    addBox(g, 0.24, 3.85, 0.75, 0.78, 11.1, -0.45, mats.steel);
    addBox(g, 0.1, 3.3, 0.14, -0.9, 11.2, -0.1, mats.animusCyanGlow, false);
    addBox(g, 0.1, 3.75, 0.14, 0.9, 11.2, -0.1, mats.animusCyanGlow, false);

    // Iconic Illuminated "ANIMUS" Crown Marquee Signboards (Front, Back & Sides)
    const logoMat = getAnimusLogoMaterial();
    const badgeMat = getAnimusBadgeMaterial();
    // Structural crown signage frame at Y = 12.15
    addBox(g, 2.45, 0.78, 1.56, 0, 12.0, -0.45, mats.steel);
    addBox(g, 2.52, 0.08, 1.62, 0, 12.78, -0.45, mats.animusGold, false);
    addBox(g, 2.52, 0.07, 1.62, 0, 11.96, -0.45, mats.animusCyanGlow, false);

    // Front (+Z) & Back (-Z) luminous "ANIMUS" wordmark signs
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 0.72), logoMat);
    frontSign.position.set(0, 12.4, 0.35);
    g.add(frontSign);

    const backSign = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 0.72), logoMat);
    backSign.position.set(0, 12.4, -1.25);
    backSign.rotation.y = Math.PI;
    g.add(backSign);

    // Left (-X) & Right (+X) luminous "A" emblem crests on crown
    const rightBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), badgeMat);
    rightBadge.position.set(1.24, 12.4, -0.45);
    rightBadge.rotation.y = Math.PI / 2;
    g.add(rightBadge);

    const leftBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), badgeMat);
    leftBadge.position.set(-1.24, 12.4, -0.45);
    leftBadge.rotation.y = -Math.PI / 2;
    g.add(leftBadge);

    // Monumental 3D Sculpted Glowing "A" ANIMUS Crest atop the Crown Summit (Y = 13.0 -> 15.1)
    const crestGroup = new THREE.Group();
    crestGroup.position.set(0, 13.05, -0.45);
    // Left & right angled titanium + cyan-lit legs of the "A"
    const leftLeg = new THREE.Mesh(boxGeo, mats.steel);
    leftLeg.scale.set(0.26, 2.15, 0.34);
    leftLeg.position.set(-0.46, 0.98, 0);
    leftLeg.rotation.z = -0.34;
    leftLeg.castShadow = true;
    crestGroup.add(leftLeg);

    const leftLegGlow = new THREE.Mesh(boxGeo, mats.animusCyanGlow);
    leftLegGlow.scale.set(0.12, 2.05, 0.4);
    leftLegGlow.position.set(-0.46, 0.98, 0);
    leftLegGlow.rotation.z = -0.34;
    crestGroup.add(leftLegGlow);

    const rightLeg = new THREE.Mesh(boxGeo, mats.steel);
    rightLeg.scale.set(0.26, 2.15, 0.34);
    rightLeg.position.set(0.46, 0.98, 0);
    rightLeg.rotation.z = 0.34;
    rightLeg.castShadow = true;
    crestGroup.add(rightLeg);

    const rightLegGlow = new THREE.Mesh(boxGeo, mats.animusCyanGlow);
    rightLegGlow.scale.set(0.12, 2.05, 0.4);
    rightLegGlow.position.set(0.46, 0.98, 0);
    rightLegGlow.rotation.z = 0.34;
    crestGroup.add(rightLegGlow);

    // Golden luminous horizontal crossbar of the "A"
    const crossBar = new THREE.Mesh(boxGeo, mats.animusGold);
    crossBar.scale.set(1.05, 0.2, 0.42);
    crossBar.position.set(0, 0.68, 0);
    crestGroup.add(crossBar);

    // Diamond apex crown cap + soaring aviation spire
    const apexCap = new THREE.Mesh(boxGeo, mats.animusGold);
    apexCap.scale.set(0.32, 0.32, 0.32);
    apexCap.rotation.z = Math.PI / 4;
    apexCap.position.set(0, 2.02, 0);
    crestGroup.add(apexCap);

    g.add(crestGroup);

    // Central luminous aviation spire rising cleanly above the ANIMUS emblem
    addCyl(g, 0.04, 0.12, 2.2, 0, 15.1, -0.45, mats.steel);
    addBox(g, 0.22, 0.22, 0.22, 0, 17.3, -0.45, mats.animusCyanGlow, false);
    return true;
  }

  // =========================================================================
  // 2. LANDMARKS & MEGASTRUCTURES
  // =========================================================================
  if (t === 'observation_tower') {
    addBox(g, 3.5, 0.3, 3.5, 0, 0.14, 0, mats.concrete);
    addCyl(g, 0.75, 1.15, 1.1, 0, 0.44, 0, mats.glassCyan);
    addCyl(g, 0.36, 0.52, 6.2, 0, 1.54, 0, mats.white);
    addCyl(g, 1.35, 1.05, 0.72, 0, 7.45, 0, mats.glassCyan);
    addCyl(g, 1.42, 1.42, 0.16, 0, 7.82, 0, mats.animusCyanGlow);
    addCyl(g, 1.15, 1.35, 0.32, 0, 8.15, 0, mats.white);
    addCyl(g, 0.04, 0.16, 2.6, 0, 8.45, 0, mats.steel);
    addBox(g, 0.16, 0.16, 0.16, 0, 11.0, 0, mats.redAccent, false);
    return true;
  }

  if (t === 'luxury_hotel_tower') {
    addBox(g, 5.4, 0.28, 3.6, 0, 0.14, 0, mats.policeStone);
    addBox(g, 1.8, 0.08, 1.2, 1.5, 0.42, 1.0, mats.waterPool, false);
    addBox(g, 4.6, 1.25, 2.4, -0.2, 0.42, -0.2, mats.comGlass0);
    // Twin terraced gold-trimmed hotel towers linked by skybridge
    addBox(g, 1.65, 6.4, 1.7, -1.25, 1.67, -0.35, mats.offGlass0);
    addBox(g, 1.65, 7.4, 1.7, 1.15, 1.67, -0.35, mats.offGlass0);
    addBox(g, 2.4, 0.52, 0.9, -0.05, 5.6, -0.35, mats.animusGold);
    addBox(g, 1.75, 0.22, 1.8, -1.25, 8.07, -0.35, mats.animusGold);
    addBox(g, 1.75, 0.22, 1.8, 1.15, 9.07, -0.35, mats.animusGold);
    addBox(g, 1.5, 0.14, 1.5, 1.15, 9.29, -0.35, mats.streetLampGlow, false);
    return true;
  }

  if (t === 'business_tower') {
    addBox(g, 5.5, 0.24, 5.5, 0, 0.14, 0, mats.concrete);
    // Stepped corporate plaza + triple chamfered glass towers
    addBox(g, 3.2, 1.4, 3.2, 0, 0.38, 0, mats.policeStone);
    addBox(g, 2.2, 8.6, 2.2, 0, 1.78, 0, mats.offGlass1);
    addBox(g, 1.55, 6.2, 1.45, -1.45, 1.78, 0.4, mats.offGlass0);
    addBox(g, 1.55, 5.4, 1.45, 1.45, 1.78, -0.4, mats.offGlass0);
    // Diagonal crown cap + twin antennae
    addBox(g, 2.3, 0.24, 2.3, 0, 10.38, 0, mats.steel);
    addBox(g, 1.6, 0.18, 1.6, 0, 10.62, 0, mats.animusCyanGlow, false);
    addCyl(g, 0.04, 0.08, 2.1, -0.5, 10.8, 0, mats.steel);
    addCyl(g, 0.04, 0.08, 2.6, 0.5, 10.8, 0, mats.steel);
    return true;
  }

  if (t === 'city_museum') {
    addBox(g, 3.6, 0.34, 3.6, 0, 0.14, 0, mats.policeStone);
    // Classical limestone colonnade + central glass pyramid skylight
    addBox(g, 3.1, 1.45, 2.5, 0, 0.48, -0.25, mats.white);
    for (let x = -1.25; x <= 1.25; x += 0.5) {
      addCyl(g, 0.09, 0.11, 1.45, x, 0.48, 1.15, mats.white);
    }
    addBox(g, 3.25, 0.22, 0.45, 0, 1.93, 1.15, mats.policeStone);
    const pyr = new THREE.Mesh(coneGeo, mats.glassCyan);
    pyr.scale.set(1.55, 1.25, 1.55);
    pyr.rotation.y = Math.PI / 4;
    pyr.position.set(0, 2.52, -0.25);
    pyr.castShadow = true;
    g.add(pyr);
    return true;
  }

  if (t === 'broadcast_tower') {
    addBox(g, 3.5, 0.28, 3.5, 0, 0.14, 0, mats.concrete);
    // Tripod steel lattice legs converging into a high-altitude broadcast pod
    for (const [lx, lz, rx, rz] of [
      [-0.9, -0.6, -0.14, -0.18],
      [0.9, -0.6, -0.14, 0.18],
      [0, 1.0, 0.2, 0],
    ]) {
      const leg = new THREE.Mesh(cylGeo, mats.steel);
      leg.scale.set(0.32, 5.2, 0.32);
      leg.position.set(lx * 0.5, 2.9, lz * 0.5);
      leg.rotation.set(rx, 0, rz);
      leg.castShadow = true;
      g.add(leg);
    }
    addCyl(g, 0.28, 0.42, 6.4, 0, 0.42, 0, mats.redAccent);
    addCyl(g, 1.05, 0.88, 0.65, 0, 6.2, 0, mats.white);
    addCyl(g, 1.1, 1.1, 0.18, 0, 6.45, 0, mats.animusCyanGlow);
    addCyl(g, 0.05, 0.2, 3.8, 0, 6.85, 0, mats.redAccent);
    addBox(g, 0.22, 0.22, 0.22, 0, 10.65, 0, mats.taillight, false);
    return true;
  }

  if (t === 'convention_center') {
    addBox(g, 5.6, 0.24, 5.4, 0, 0.14, 0, mats.concrete);
    addBox(g, 5.0, 1.65, 4.4, 0, 0.38, -0.15, mats.comGlass1);
    // Sweeping ribbed wave roof
    for (let rx = -2.0; rx <= 2.0; rx += 0.8) {
      addBox(g, 0.45, 0.42, 4.7, rx, 2.03, -0.15, mats.white);
    }
    addBox(g, 4.8, 0.16, 0.65, 0, 1.55, 2.2, mats.animusCyanGlow, false);
    return true;
  }

  if (t === 'exhibition_center') {
    addBox(g, 5.5, 0.24, 5.5, 0, 0.14, 0, mats.policeStone);
    // Twin geodesic glass domes connected by an illuminated gallery spine
    addBox(g, 4.4, 1.15, 1.6, 0, 0.38, 0, mats.white);
    for (const dx of [-1.45, 1.45]) {
      const dome = new THREE.Mesh(sphereGeo, mats.glassCyan);
      dome.scale.set(1.8, 1.45, 1.8);
      dome.position.set(dx, 1.15, 0);
      dome.castShadow = true;
      g.add(dome);
      addCyl(g, 1.38, 1.38, 0.14, dx, 1.08, 0, mats.animusGold);
    }
    return true;
  }

  if (t === 'science_center') {
    addBox(g, 5.4, 0.24, 3.6, 0, 0.14, 0, mats.concrete);
    addBox(g, 2.4, 1.6, 2.6, -1.1, 0.38, 0, mats.offGlass0);
    // Planetarium glowing sphere
    const orb = new THREE.Mesh(sphereGeo, mats.white);
    orb.scale.set(1.65, 1.65, 1.65);
    orb.position.set(1.25, 1.45, 0);
    orb.castShadow = true;
    g.add(orb);
    addCyl(g, 1.42, 1.42, 0.12, 1.25, 1.38, 0, mats.animusCyanGlow);
    return true;
  }

  if (t === 'cultural_center') {
    addBox(g, 5.4, 0.26, 3.6, 0, 0.14, 0, mats.policeStone);
    // Sculptural sails opera-house silhouette
    addBox(g, 4.4, 0.72, 2.6, 0, 0.4, 0, mats.white);
    for (const [sx, h, s] of [
      [-1.3, 2.15, 1.35],
      [0, 2.85, 1.65],
      [1.3, 1.95, 1.25],
    ]) {
      const sail = new THREE.Mesh(coneGeo, mats.white);
      sail.scale.set(s, h, s * 1.1);
      sail.position.set(sx, 1.1 + h * 0.42, -0.1);
      sail.rotation.z = sx * -0.12;
      sail.castShadow = true;
      g.add(sail);
    }
    addBox(g, 3.6, 0.45, 0.35, 0, 0.85, 1.25, mats.glassCyan);
    return true;
  }

  if (t === 'grand_mall') {
    addBox(g, 5.7, 0.24, 5.5, 0, 0.14, 0, mats.concrete);
    addBox(g, 5.1, 1.85, 4.4, 0, 0.38, -0.2, mats.comGlass0);
    addBox(g, 3.2, 0.65, 4.0, 0, 2.23, -0.2, mats.glassCyan);
    // Illuminated grand atrium signage + entrance canopy
    addBox(g, 2.8, 0.22, 0.75, 0, 1.55, 2.25, mats.amberAccent);
    addBox(g, 2.6, 0.16, 0.12, 0, 2.05, 2.05, mats.streetLampGlow, false);
    return true;
  }

  // =========================================================================
  // 3. EXPANDED PARKS & GREEN SPACES
  // =========================================================================
  if (t === 'neighborhood_park') {
    addBox(g, 1.82, 0.08, 1.82, 0, 0.14, 0, mats.parkGrass, false);
    addBox(g, 0.32, 0.06, 1.72, 0, 0.19, 0, mats.concrete, false);
    addBox(g, 1.72, 0.06, 0.32, 0, 0.19, 0, mats.concrete, false);
    for (const [tx, tz] of [
      [-0.55, -0.55],
      [0.55, 0.55],
    ]) {
      addCyl(g, 0.05, 0.07, 0.38, tx, 0.22, tz, mats.woodTrunk);
      const c = new THREE.Mesh(sphereGeo, mats.foliage);
      c.scale.set(0.46, 0.52, 0.46);
      c.position.set(tx, 0.72, tz);
      c.castShadow = true;
      g.add(c);
    }
    addBox(g, 0.35, 0.12, 0.16, 0.5, 0.22, -0.5, mats.timberDeck, false);
    addParkPropsToGroup(ctx, g, b.parkProps ?? [], footW, footD);
    return true;
  }

  if (t === 'botanical_garden') {
    addBox(g, 3.7, 0.1, 3.7, 0, 0.14, 0, mats.parkGrass, false);
    // Iconic Victorian Glass Conservatory Dome
    addCyl(g, 1.15, 1.2, 0.42, 0, 0.24, 0, mats.white);
    const dome = new THREE.Mesh(sphereGeo, mats.glassCyan);
    dome.scale.set(1.75, 1.55, 1.75);
    dome.position.set(0, 0.72, 0);
    dome.castShadow = true;
    g.add(dome);
    // Surrounding flower parterres
    for (const [fx, fz, m] of [
      [-1.35, -1.25, mats.flowerMagenta],
      [1.35, -1.25, mats.flowerYellow],
      [-1.35, 1.25, mats.flowerYellow],
      [1.35, 1.25, mats.flowerMagenta],
    ] as Array<[number, number, THREE.MeshStandardMaterial]>) {
      addBox(g, 0.72, 0.1, 0.72, fx, 0.24, fz, m, false);
    }
    addParkPropsToGroup(ctx, g, b.parkProps ?? [], footW, footD);
    return true;
  }

  if (t === 'japanese_garden') {
    addBox(g, 3.7, 0.1, 3.7, 0, 0.14, 0, mats.parkGrass, false);
    // Koi Pond + arched red wooden bridge
    addCyl(g, 1.05, 1.08, 0.08, 0.3, 0.22, 0.25, mats.waterPool, false);
    addBox(g, 0.42, 0.16, 1.55, 0.3, 0.34, 0.25, mats.redAccent);
    // Crimson Torii Gate
    addCyl(g, 0.07, 0.08, 1.3, -1.25, 0.22, 0.8, mats.redAccent);
    addCyl(g, 0.07, 0.08, 1.3, -0.45, 0.22, 0.8, mats.redAccent);
    addBox(g, 1.25, 0.12, 0.14, -0.85, 1.48, 0.8, mats.redAccent);
    addBox(g, 1.05, 0.08, 0.1, -0.85, 1.22, 0.8, mats.redAccent);
    // Tea Pavilion
    addBox(g, 1.05, 0.65, 1.05, -0.95, 0.24, -0.95, mats.timberDeck);
    const roof = new THREE.Mesh(coneGeo, mats.slateRoof);
    roof.scale.set(1.25, 0.55, 1.25);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-0.95, 1.15, -0.95);
    g.add(roof);
    // Pink Sakura Cherry Blossom Trees
    for (const [tx, tz] of [
      [1.25, -1.1],
      [-1.3, 0.1],
      [1.2, 1.25],
    ]) {
      addCyl(g, 0.05, 0.07, 0.45, tx, 0.22, tz, mats.woodTrunk);
      const blossom = new THREE.Mesh(sphereGeo, mats.cherryBlossom);
      blossom.scale.set(0.55, 0.52, 0.55);
      blossom.position.set(tx, 0.85, tz);
      blossom.castShadow = true;
      g.add(blossom);
    }
    addParkPropsToGroup(ctx, g, b.parkProps ?? [], footW, footD);
    return true;
  }

  if (t === 'flower_garden') {
    addBox(g, 1.84, 0.08, 1.84, 0, 0.14, 0, mats.parkGrass, false);
    addBox(g, 0.65, 0.1, 0.65, -0.42, 0.22, -0.42, mats.flowerMagenta, false);
    addBox(g, 0.65, 0.1, 0.65, 0.42, 0.22, 0.42, mats.flowerMagenta, false);
    addBox(g, 0.65, 0.1, 0.65, 0.42, 0.22, -0.42, mats.flowerYellow, false);
    addBox(g, 0.65, 0.1, 0.65, -0.42, 0.22, 0.42, mats.flowerYellow, false);
    addCyl(g, 0.22, 0.26, 0.24, 0, 0.22, 0, mats.white);
    addParkPropsToGroup(ctx, g, b.parkProps ?? [], footW, footD);
    return true;
  }

  if (t === 'lakeside_park' || t === 'waterfront_park') {
    addBox(g, 3.72, 0.1, 3.72, 0, 0.14, 0, mats.parkGrass, false);
    addBox(g, 3.72, 0.12, 1.05, 0, 0.2, 1.32, mats.timberDeck, false);
    addCyl(g, 0.82, 0.86, 0.08, -0.65, 0.22, -0.45, mats.waterPool, false);
    // Scenic gazebo
    addCyl(g, 0.55, 0.55, 0.14, 0.95, 0.24, -0.55, mats.white);
    for (const [gx, gz] of [
      [0.62, -0.88],
      [1.28, -0.88],
      [0.62, -0.22],
      [1.28, -0.22],
    ]) {
      addCyl(g, 0.04, 0.04, 0.72, gx, 0.36, gz, mats.white);
    }
    const gzRoof = new THREE.Mesh(coneGeo, mats.blueAccent);
    gzRoof.scale.set(0.95, 0.5, 0.95);
    gzRoof.position.set(0.95, 1.32, -0.55);
    g.add(gzRoof);
    addParkPropsToGroup(ctx, g, b.parkProps ?? [], footW, footD);
    return true;
  }

  if (t === 'central_plaza') {
    addBox(g, 3.75, 0.16, 3.75, 0, 0.14, 0, mats.policeStone, false);
    // Concentric patterned stone plaza + grand tiered fountain + obelisk
    addCyl(g, 0.95, 1.02, 0.22, 0, 0.3, 0, mats.white);
    addCyl(g, 0.82, 0.82, 0.24, 0, 0.3, 0, mats.waterPool);
    addCyl(g, 0.14, 0.24, 1.35, 0, 0.45, 0, mats.animusGold);
    for (const [lx, lz] of [
      [-1.4, -1.4],
      [1.4, -1.4],
      [-1.4, 1.4],
      [1.4, 1.4],
    ]) {
      addCyl(g, 0.04, 0.05, 0.95, lx, 0.3, lz, mats.steel);
      addBox(g, 0.18, 0.18, 0.18, lx, 1.25, lz, mats.streetLampGlow, false);
    }
    addParkPropsToGroup(ctx, g, b.parkProps ?? [], footW, footD);
    return true;
  }

  if (t === 'theme_park') {
    addBox(g, 5.7, 0.14, 5.7, 0, 0.14, 0, mats.parkGrass, false);
    addBox(g, 4.8, 0.08, 4.8, 0, 0.22, 0, mats.concrete, false);
    // Fantasy Castle Centerpiece with Blue Spires
    addBox(g, 2.2, 1.55, 1.85, 0, 0.28, -0.65, mats.white);
    for (const [cx, cz, h] of [
      [-1.05, -1.45, 2.4],
      [1.05, -1.45, 2.4],
      [-0.75, 0.15, 2.1],
      [0.75, 0.15, 2.1],
      [0, -0.65, 3.6],
    ]) {
      addCyl(g, 0.26, 0.3, h, cx, 0.28, cz, mats.white);
      const sp = new THREE.Mesh(coneGeo, mats.blueAccent);
      sp.scale.set(0.48, 0.95, 0.48);
      sp.position.set(cx, 0.28 + h + 0.42, cz);
      g.add(sp);
    }
    // Colorful Attraction Pavilions
    addBox(g, 1.15, 0.85, 1.15, -1.75, 0.28, 1.45, mats.redAccent);
    addBox(g, 1.15, 0.85, 1.15, 1.75, 0.28, 1.45, mats.amberAccent);
    addParkPropsToGroup(ctx, g, b.parkProps ?? [], footW, footD);
    return true;
  }

  if (t === 'amusement_park') {
    addBox(g, 5.7, 0.14, 5.7, 0, 0.14, 0, mats.concrete, false);
    // Spinning Giant Ferris Wheel!
    addBox(g, 0.24, 2.6, 0.24, -0.65, 0.28, -0.35, mats.steel);
    addBox(g, 0.24, 2.6, 0.24, 0.65, 0.28, -0.35, mats.steel);
    const wheel = new THREE.Group();
    wheel.position.set(0, 2.65, -0.35);
    wheel.userData.spinZ = 0.55;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(boxGeo, mats.white);
      spoke.scale.set(0.08, 3.4, 0.08);
      spoke.rotation.z = ang;
      wheel.add(spoke);
      const pod = new THREE.Mesh(boxGeo, i % 2 === 0 ? mats.redAccent : mats.amberAccent);
      pod.scale.set(0.32, 0.32, 0.36);
      pod.position.set(Math.cos(ang) * 1.65, Math.sin(ang) * 1.65, 0);
      wheel.add(pod);
    }
    g.add(wheel);
    // Carousel tent & carnival booths
    addCyl(g, 0.92, 0.92, 0.55, 1.65, 0.28, 1.45, mats.white);
    const tent = new THREE.Mesh(coneGeo, mats.redAccent);
    tent.scale.set(1.45, 0.72, 1.45);
    tent.position.set(1.65, 1.18, 1.45);
    g.add(tent);
    addBox(g, 1.1, 0.7, 0.8, -1.65, 0.28, 1.55, mats.blueAccent);
    addParkPropsToGroup(ctx, g, b.parkProps ?? [], footW, footD);
    return true;
  }

  if (t === 'nature_reserve' || t === 'forest_park') {
    addBox(g, footW - 0.2, 0.08, footD - 0.2, 0, 0.14, 0, mats.parkGrass, false);
    const count = t === 'nature_reserve' ? 14 : 9;
    for (let i = 0; i < count; i++) {
      const rx = ((i * 37) % 100) / 100 - 0.5;
      const rz = ((i * 73) % 100) / 100 - 0.5;
      const tx = rx * (footW * 0.78);
      const tz = rz * (footD * 0.78);
      addCyl(g, 0.06, 0.08, 0.52, tx, 0.2, tz, mats.woodTrunk);
      const pine = new THREE.Mesh(coneGeo, mats.foliage);
      pine.scale.set(0.62, 1.25 + (i % 3) * 0.22, 0.62);
      pine.position.set(tx, 1.05, tz);
      pine.castShadow = true;
      g.add(pine);
    }
    if (t === 'nature_reserve') {
      // Wooden ranger lookout cabin
      addBox(g, 1.05, 0.75, 0.85, 0, 0.22, 0, mats.timberDeck);
      addBox(g, 1.2, 0.15, 1.0, 0, 0.97, 0, mats.warmRoof);
    }
    addParkPropsToGroup(ctx, g, b.parkProps ?? [], footW, footD);
    return true;
  }

  if (t === 'sports_park') {
    addBox(g, 3.75, 0.1, 3.75, 0, 0.14, 0, mats.parkGrass, false);
    // Soccer pitch markings + goals + side bleachers
    addBox(g, 2.8, 0.03, 0.06, 0, 0.24, -1.1, mats.white, false);
    addBox(g, 2.8, 0.03, 0.06, 0, 0.24, 1.1, mats.white, false);
    addBox(g, 0.06, 0.03, 2.2, -1.4, 0.24, 0, mats.white, false);
    addBox(g, 0.06, 0.03, 2.2, 1.4, 0.24, 0, mats.white, false);
    addBox(g, 0.06, 0.03, 2.2, 0, 0.24, 0, mats.white, false);
    // Bleacher stand
    addBox(g, 2.4, 0.45, 0.55, 0, 0.24, -1.52, mats.blueAccent);
    addParkPropsToGroup(ctx, g, b.parkProps ?? [], footW, footD);
    return true;
  }

  // =========================================================================
  // 4. WATERFRONT DEVELOPMENTS
  // =========================================================================
  if (t === 'waterfront_promenade') {
    addBox(g, 3.85, 0.24, 1.85, 0, 0.1, 0, mats.policeStone);
    addBox(g, 3.85, 0.1, 0.14, 0, 0.34, 0.86, mats.white, false);
    for (const lx of [-1.4, 0, 1.4]) {
      addCyl(g, 0.04, 0.05, 0.95, lx, 0.34, 0.72, mats.steel);
      addBox(g, 0.16, 0.16, 0.16, lx, 1.28, 0.72, mats.streetLampGlow, false);
    }
    return true;
  }

  if (t === 'boardwalk') {
    addBox(g, 3.88, 0.24, 1.88, 0, 0.12, 0, mats.timberDeck);
    for (const px of [-1.6, -0.5, 0.5, 1.6]) {
      addCyl(g, 0.08, 0.08, 1.1, px, -0.85, 0.78, mats.woodTrunk);
    }
    // Colorful boardwalk arcade stalls
    addBox(g, 0.95, 0.65, 0.78, -0.95, 0.36, -0.35, mats.white);
    addBox(g, 1.05, 0.14, 0.88, -0.95, 1.01, -0.35, mats.redAccent);
    addBox(g, 0.95, 0.65, 0.78, 0.85, 0.36, -0.35, mats.white);
    addBox(g, 1.05, 0.14, 0.88, 0.85, 1.01, -0.35, mats.amberAccent);
    return true;
  }

  if (t === 'beachfront') {
    addBox(g, 3.82, 0.14, 3.72, 0, 0.12, 0, mats.sandBeach, false);
    // Lifeguard tower
    addBox(g, 0.65, 0.75, 0.65, -1.15, 0.62, -0.95, mats.white);
    addBox(g, 0.72, 0.14, 0.72, -1.15, 1.37, -0.95, mats.redAccent);
    for (const [lx, lz] of [
      [-1.4, -1.2],
      [-0.9, -1.2],
      [-1.4, -0.7],
      [-0.9, -0.7],
    ]) {
      addCyl(g, 0.04, 0.04, 0.55, lx, 0.22, lz, mats.woodTrunk);
    }
    // Colorful beach umbrellas
    for (const [ux, uz, mat] of [
      [0.3, 0.4, mats.redAccent],
      [1.2, 0.6, mats.blueAccent],
      [-0.4, 0.9, mats.amberAccent],
      [0.8, -0.6, mats.flowerMagenta],
    ] as Array<[number, number, THREE.MeshStandardMaterial]>) {
      addCyl(g, 0.03, 0.03, 0.65, ux, 0.22, uz, mats.white);
      const umb = new THREE.Mesh(coneGeo, mat);
      umb.scale.set(0.65, 0.25, 0.65);
      umb.position.set(ux, 0.92, uz);
      g.add(umb);
    }
    return true;
  }

  if (t === 'fishing_harbor') {
    addBox(g, 3.8, 0.26, 3.6, 0, 0.08, 0, mats.timberDeck);
    addBox(g, 1.65, 0.95, 1.35, -0.85, 0.34, -0.85, mats.schoolBrick);
    addBox(g, 1.78, 0.18, 1.48, -0.85, 1.29, -0.85, mats.blueAccent);
    // Small harbor lighthouse beacon
    addCyl(g, 0.24, 0.34, 2.25, 1.3, 0.34, 1.15, mats.white);
    addCyl(g, 0.28, 0.28, 0.36, 1.3, 2.15, 1.15, mats.redAccent);
    addBox(g, 0.34, 0.3, 0.34, 1.3, 2.58, 1.15, mats.streetLampGlow, false);
    return true;
  }

  if (t === 'marina') {
    addBox(g, 3.85, 0.24, 1.3, 0, 0.12, -1.15, mats.concrete);
    // Wooden finger piers + moored white sailboats!
    for (const px of [-1.25, 0, 1.25]) {
      addBox(g, 0.32, 0.16, 2.5, px, 0.14, 0.55, mats.timberDeck);
    }
    for (const [bx, bz] of [
      [-0.62, 0.8],
      [0.62, 0.45],
    ]) {
      addBox(g, 0.42, 0.22, 1.15, bx, 0.12, bz, mats.white);
      addCyl(g, 0.03, 0.03, 1.25, bx, 0.34, bz, mats.steel);
      const sail = new THREE.Mesh(coneGeo, mats.white);
      sail.scale.set(0.35, 0.9, 0.08);
      sail.position.set(bx, 0.95, bz + 0.12);
      g.add(sail);
    }
    return true;
  }

  if (t === 'waterfront_restaurant') {
    addBox(g, 3.7, 0.24, 1.85, 0, 0.12, 0, mats.timberDeck);
    addBox(g, 2.35, 0.95, 1.25, -0.35, 0.36, -0.15, mats.comGlass0);
    addBox(g, 2.55, 0.18, 1.45, -0.35, 1.31, -0.15, mats.warmRoof);
    // Warm patio dining umbrellas
    for (const px of [1.1, 1.55]) {
      addCyl(g, 0.03, 0.03, 0.55, px, 0.36, 0.25, mats.white);
      const u = new THREE.Mesh(coneGeo, mats.amberAccent);
      u.scale.set(0.45, 0.18, 0.45);
      u.position.set(px, 0.96, 0.25);
      g.add(u);
    }
    return true;
  }

  if (t === 'yacht_club') {
    addBox(g, 3.85, 0.26, 3.75, 0, 0.12, 0, mats.white);
    addBox(g, 2.6, 1.25, 1.75, 0, 0.38, -0.7, mats.offGlass0);
    addBox(g, 2.9, 0.2, 2.0, 0, 1.63, -0.7, mats.blueAccent);
    addBox(g, 3.2, 0.16, 1.15, 0, 0.14, 1.15, mats.timberDeck);
    addCyl(g, 0.04, 0.05, 1.85, 1.45, 0.38, 0.95, mats.steel);
    addBox(g, 0.42, 0.22, 0.04, 1.65, 2.0, 0.95, mats.animusGold, false);
    return true;
  }

  if (t === 'seaside_shopping') {
    addBox(g, 5.7, 0.22, 3.75, 0, 0.12, 0, mats.timberDeck);
    for (const [bx, mat] of [
      [-1.75, mats.comGlass0],
      [0, mats.comGlass1],
      [1.75, mats.comGlass0],
    ] as Array<[number, THREE.MeshStandardMaterial]>) {
      addBox(g, 1.5, 1.25, 2.1, bx, 0.34, -0.45, mat);
      addBox(g, 1.62, 0.18, 2.24, bx, 1.59, -0.45, mats.blueAccent);
    }
    return true;
  }

  if (t === 'beach_resort') {
    addBox(g, 5.7, 0.18, 5.6, 0, 0.12, 0, mats.sandBeach, false);
    // Resort Pool & Sun Deck
    addBox(g, 2.8, 0.12, 1.75, 0, 0.26, 1.25, mats.waterPool, false);
    // Curved Resort Hotel Tower
    addBox(g, 4.4, 3.2, 1.9, 0, 0.3, -1.25, mats.resTower);
    addBox(g, 4.65, 0.22, 2.15, 0, 3.5, -1.25, mats.white);
    addBox(g, 2.4, 1.2, 1.4, 0, 3.72, -1.25, mats.offGlass0);
    return true;
  }

  if (t === 'cruise_terminal') {
    addBox(g, 5.8, 0.34, 3.8, 0, 0.08, 0, mats.concrete);
    // Sleek Wave-Roofed International Ocean Terminal
    addBox(g, 4.9, 1.55, 2.2, 0, 0.42, -0.45, mats.glassCyan);
    addBox(g, 5.3, 0.28, 2.55, 0, 1.97, -0.45, mats.white);
    addBox(g, 5.1, 0.14, 0.2, 0, 2.25, 0.72, mats.animusCyanGlow, false);
    // Boarding gangways along pier
    for (const gx of [-1.5, 0, 1.5]) {
      addBox(g, 0.55, 0.42, 1.1, gx, 0.85, 1.1, mats.white);
    }
    return true;
  }

  return false;
}

/**
 * Builds realistic 3D bridge supports & superstructures for all 8 bridge styles.
 */
export function createBridgeStructure(
  ctx: ExpansionModelContext,
  style: BridgeStyle,
  horiz: boolean,
  yDeck: number,
  waterLevel: number
): THREE.Group {
  const { addBox, addCyl, mats } = ctx;
  const g = new THREE.Group();
  const pierDepth = Math.max(1.2, yDeck - waterLevel + 1.4);
  const yBase = yDeck - pierDepth;

  // Under-deck piers (always built so bridge rests solidly in river/valley)
  addCyl(g, 0.18, 0.24, pierDepth, -0.72, yBase, -0.72, mats.concrete);
  addCyl(g, 0.18, 0.24, pierDepth, 0.72, yBase, 0.72, mats.concrete);

  // Side guardrails along bridge direction
  if (style === 'beam' || style === 'highway_bridge') {
    const railH = style === 'highway_bridge' ? 0.32 : 0.22;
    const mat = style === 'highway_bridge' ? mats.concrete : mats.steel;
    addBox(g, 0.12, railH, 2.0, -0.94, yDeck, 0, mat, false);
    addBox(g, 0.12, railH, 2.0, 0.94, yDeck, 0, mat, false);
    if (style === 'highway_bridge') {
      addBox(g, 0.08, 1.15, 0.08, 0, yDeck, 0, mats.steel, false);
      addBox(g, 0.52, 0.08, 0.12, 0, yDeck + 1.15, 0, mats.streetLampGlow, false);
    }
  } else if (style === 'suspension') {
    // Twin towering crimson/steel suspension pylons + catenary cables
    addBox(g, 0.18, 3.1, 0.22, -0.92, yDeck, 0, mats.redAccent);
    addBox(g, 0.18, 3.1, 0.22, 0.92, yDeck, 0, mats.redAccent);
    addBox(g, 1.98, 0.18, 0.18, 0, yDeck + 2.2, 0, mats.redAccent);
    addBox(g, 1.98, 0.18, 0.18, 0, yDeck + 2.95, 0, mats.redAccent);
    // Suspension cables running along bridge
    addBox(g, 0.05, 0.05, 2.0, -0.92, yDeck + 2.65, 0, mats.steel, false);
    addBox(g, 0.05, 0.05, 2.0, 0.92, yDeck + 2.65, 0, mats.steel, false);
    for (const sz of [-0.65, 0, 0.65]) {
      addBox(g, 0.03, 2.6, 0.03, -0.92, yDeck, sz, mats.steel, false);
      addBox(g, 0.03, 2.6, 0.03, 0.92, yDeck, sz, mats.steel, false);
    }
  } else if (style === 'cable_stayed') {
    // Sleek white central-or-side harp pylon + diagonal stay cables
    addBox(g, 0.2, 3.3, 0.24, -0.92, yDeck, 0, mats.white);
    addBox(g, 0.2, 3.3, 0.24, 0.92, yDeck, 0, mats.white);
    addBox(g, 1.98, 0.14, 0.16, 0, yDeck + 3.1, 0, mats.animusCyanGlow, false);
    for (const side of [-0.92, 0.92]) {
      for (const dir of [-1, 1]) {
        const stay = new THREE.Mesh(ctx.boxGeo, mats.white);
        stay.scale.set(0.035, 2.4, 0.035);
        stay.position.set(side, yDeck + 1.5, dir * 0.45);
        stay.rotation.x = dir * 0.42;
        g.add(stay);
      }
    }
  } else if (style === 'arch') {
    // Twin parabolic architectural arches framing deck
    for (const side of [-0.92, 0.92]) {
      addBox(g, 0.14, 1.15, 0.16, side, yDeck, -0.78, mats.white);
      addBox(g, 0.14, 1.15, 0.16, side, yDeck, 0.78, mats.white);
      addBox(g, 0.16, 0.16, 1.65, side, yDeck + 1.15, 0, mats.white);
      addBox(g, 0.04, 1.1, 0.04, side, yDeck, 0, mats.steel, false);
    }
    addBox(g, 1.95, 0.12, 0.14, 0, yDeck + 1.25, 0, mats.white);
  } else if (style === 'railway_bridge') {
    // Heavy steel through-truss railway bridge
    for (const side of [-0.94, 0.94]) {
      addBox(g, 0.12, 1.35, 0.12, side, yDeck, -0.85, mats.steel);
      addBox(g, 0.12, 1.35, 0.12, side, yDeck, 0, mats.steel);
      addBox(g, 0.12, 1.35, 0.12, side, yDeck, 0.85, mats.steel);
      addBox(g, 0.12, 0.12, 2.0, side, yDeck + 1.32, 0, mats.steel);
    }
    addBox(g, 1.98, 0.1, 0.12, 0, yDeck + 1.35, -0.6, mats.steel);
    addBox(g, 1.98, 0.1, 0.12, 0, yDeck + 1.35, 0.6, mats.steel);
  } else if (style === 'pedestrian_bridge') {
    // Light timber & glass arch footbridge with warm lamps
    addBox(g, 0.1, 0.42, 2.0, -0.82, yDeck, 0, mats.glassCyan, false);
    addBox(g, 0.1, 0.42, 2.0, 0.82, yDeck, 0, mats.glassCyan, false);
    addBox(g, 0.12, 0.08, 2.0, -0.82, yDeck + 0.42, 0, mats.timberDeck, false);
    addBox(g, 0.12, 0.08, 2.0, 0.82, yDeck + 0.42, 0, mats.timberDeck, false);
    addBox(g, 0.12, 0.12, 0.12, -0.82, yDeck + 0.55, 0, mats.streetLampGlow, false);
    addBox(g, 0.12, 0.12, 0.12, 0.82, yDeck + 0.55, 0, mats.streetLampGlow, false);
  } else if (style === 'drawbridge') {
    // Classic twin counterweighted bascule drawbridge towers
    addBox(g, 0.34, 2.35, 0.38, -0.92, yDeck, -0.55, mats.blueAccent);
    addBox(g, 0.34, 2.35, 0.38, 0.92, yDeck, -0.55, mats.blueAccent);
    addBox(g, 2.1, 0.28, 0.34, 0, yDeck + 2.15, -0.55, mats.white);
    addBox(g, 0.14, 0.14, 0.14, -0.92, yDeck + 2.42, -0.55, mats.taillight, false);
    addBox(g, 0.14, 0.14, 0.14, 0.92, yDeck + 2.42, -0.55, mats.taillight, false);
    addBox(g, 0.12, 0.32, 2.0, -0.92, yDeck, 0, mats.steel, false);
    addBox(g, 0.12, 0.32, 2.0, 0.92, yDeck, 0, mats.steel, false);
  }

  if (horiz) {
    g.rotation.y = Math.PI / 2;
  }
  return g;
}

/**
 * Builds all 11 realistic vehicle categories for the v2.1 Traffic Intelligence system.
 */
export function createExpandedVehicleMesh(
  ctx: ExpansionModelContext,
  category: VehicleCategory,
  colorHex: number
): THREE.Group {
  const { addBox, mats } = ctx;
  const g = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color:
      category === 'taxi'
        ? 0xfacc15
        : category === 'police'
        ? 0x1e293b
        : category === 'ambulance'
        ? 0xf8fafc
        : category === 'fire'
        ? 0xdc2626
        : category === 'garbage'
        ? 0x15803d
        : category === 'construction'
        ? 0xeab308
        : category === 'bus'
        ? 0x0284c7
        : colorHex,
    roughness: 0.34,
    metalness: 0.4,
  });

  if (category === 'motorcycle') {
    addBox(g, 0.14, 0.14, 0.42, 0, 0.06, 0, bodyMat, false);
    addBox(g, 0.12, 0.18, 0.14, 0, 0.18, -0.02, mats.darkRoof, false);
    addBox(g, 0.08, 0.06, 0.04, 0, 0.14, 0.22, mats.headlight, false);
    addBox(g, 0.08, 0.06, 0.04, 0, 0.14, -0.22, mats.taillight, false);
    return g;
  }

  const isLong = category === 'bus' || category === 'fire' || category === 'truck' || category === 'garbage';
  const len =
    category === 'bus'
      ? 1.12
      : category === 'fire'
      ? 1.02
      : category === 'truck' || category === 'garbage'
      ? 0.94
      : category === 'van' || category === 'ambulance' || category === 'construction'
      ? 0.78
      : 0.62;
  const w = isLong ? 0.36 : 0.3;
  const h = isLong ? 0.32 : category === 'van' || category === 'ambulance' ? 0.28 : 0.18;

  addBox(g, w, h, len, 0, 0.07, 0, bodyMat, false);

  if (category === 'car' || category === 'taxi' || category === 'police') {
    addBox(g, w * 0.86, 0.14, len * 0.52, 0, 0.07 + h, -0.04, mats.glassCyan, false);
    if (category === 'taxi') {
      addBox(g, 0.14, 0.06, 0.08, 0, 0.07 + h + 0.14, 0, mats.streetLampGlow, false);
    } else if (category === 'police') {
      addBox(g, 0.1, 0.06, 0.08, -0.05, 0.07 + h + 0.14, 0, mats.blueAccent, false);
      addBox(g, 0.1, 0.06, 0.08, 0.05, 0.07 + h + 0.14, 0, mats.redAccent, false);
    }
  } else if (category === 'ambulance') {
    addBox(g, w * 1.02, 0.06, len * 0.7, 0, 0.22, -0.04, mats.redAccent, false);
    addBox(g, 0.18, 0.06, 0.08, 0, 0.07 + h, 0.18, mats.redAccent, false);
  } else if (category === 'fire') {
    // White rooftop extension ladder + flashing beacons
    addBox(g, 0.16, 0.09, len * 0.8, 0, 0.07 + h, -0.06, mats.white, false);
    addBox(g, 0.2, 0.07, 0.08, 0, 0.07 + h, 0.36, mats.taillight, false);
  } else if (category === 'bus') {
    addBox(g, w * 1.02, 0.13, len * 0.86, 0, 0.22, 0, mats.glassCyan, false);
    addBox(g, w * 0.9, 0.05, len * 0.6, 0, 0.39, 0, mats.white, false);
  } else if (category === 'truck' || category === 'garbage' || category === 'construction') {
    addBox(
      g,
      w * 0.94,
      0.3,
      len * 0.64,
      0,
      0.12,
      -len * 0.16,
      category === 'garbage' ? mats.white : category === 'construction' ? mats.amberAccent : mats.white,
      false
    );
    addBox(g, w * 0.84, 0.12, 0.16, 0, 0.24, len * 0.32, mats.glassCyan, false);
  } else if (category === 'van') {
    addBox(g, w * 0.92, 0.12, 0.22, 0, 0.22, len * 0.24, mats.glassCyan, false);
  }

  // 4 wheels
  for (const [wx, wz] of [
    [-w * 0.48, len * 0.28],
    [w * 0.48, len * 0.28],
    [-w * 0.48, -len * 0.28],
    [w * 0.48, -len * 0.28],
  ]) {
    addBox(g, 0.06, 0.1, 0.12, wx, 0.01, wz, mats.tire, false);
  }

  addBox(g, 0.08, 0.06, 0.04, -w * 0.3, 0.12, len * 0.5, mats.headlight, false);
  addBox(g, 0.08, 0.06, 0.04, w * 0.3, 0.12, len * 0.5, mats.headlight, false);
  addBox(g, 0.08, 0.06, 0.04, -w * 0.3, 0.12, -len * 0.5, mats.taillight, false);
  addBox(g, 0.08, 0.06, 0.04, w * 0.3, 0.12, -len * 0.5, mats.taillight, false);
  return g;
}

export function createCitizenMesh(ctx: ExpansionModelContext, shirtHex: number): THREE.Group {
  const { addBox, sphereGeo, mats } = ctx;
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.7 });
  addBox(g, 0.1, 0.16, 0.08, 0, 0.02, 0, mats.darkRoof, false); // legs
  addBox(g, 0.12, 0.17, 0.09, 0, 0.18, 0, shirtMat, false); // torso
  const head = new THREE.Mesh(sphereGeo, mats.sandBeach);
  head.scale.set(0.11, 0.11, 0.11);
  head.position.set(0, 0.42, 0);
  g.add(head);
  return g;
}

export function createTrafficLightMesh(ctx: ExpansionModelContext): THREE.Group {
  const { addBox, addCyl, mats } = ctx;
  const g = new THREE.Group();
  addCyl(g, 0.035, 0.045, 1.35, 0, 0, 0, mats.darkRoof, false);
  addBox(g, 0.48, 0.06, 0.06, 0.22, 1.28, 0, mats.darkRoof, false);
  addBox(g, 0.1, 0.24, 0.1, 0.38, 1.08, 0, mats.darkRoof, false);
  addBox(g, 0.06, 0.06, 0.12, 0.38, 1.22, 0, mats.taillight, false);
  addBox(g, 0.06, 0.06, 0.12, 0.38, 1.14, 0, mats.navGreen, false);
  return g;
}
