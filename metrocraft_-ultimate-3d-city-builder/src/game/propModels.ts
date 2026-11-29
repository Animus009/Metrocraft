import * as THREE from 'three';
import { PropCatalogItem } from './propsCatalog';
import { ExpansionModelContext } from './expansionModels';

const propMatCache = new Map<string, THREE.MeshStandardMaterial>();

function getPropMat(
  hex: number,
  roughness = 0.6,
  metalness = 0.2,
  emissiveHex?: number,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  const key = `${hex}_${roughness}_${metalness}_${emissiveHex ?? 0}_${emissiveIntensity}`;
  let m = propMatCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness,
      metalness,
      emissive: emissiveHex ? new THREE.Color(emissiveHex) : new THREE.Color(0x000000),
      emissiveIntensity,
    });
    propMatCache.set(key, m);
  }
  return m;
}

/**
 * Optimized composite 3D procedural builder for all 160 placeable props.
 * Reuses shared unit geometries (boxGeo, cylGeo, coneGeo, sphereGeo) and cached PBR materials
 * so hundreds of placed props stay fast on both desktop and mobile/Android WebGL.
 */
export function createPropMesh(
  ctx: ExpansionModelContext,
  item: PropCatalogItem
): THREE.Group {
  const g = new THREE.Group();
  const { addBox, addCyl, mats } = ctx;
  const pMat = getPropMat(item.primaryColor, 0.56, 0.24);
  const sMat = getPropMat(item.secondaryColor, 0.52, 0.28);
  const aMat = getPropMat(item.accentColor, 0.35, 0.35);
  const glowMat = getPropMat(item.accentColor, 0.25, 0.2, item.accentColor, 0.85);
  const a = item.archetype;

  switch (a) {
    // --- ROAD & TRAFFIC ---
    case 'traffic_light':
      addCyl(g, 0.04, 0.05, 1.25, 0, 0, 0, pMat);
      addBox(g, 0.52, 0.06, 0.06, 0.24, 1.18, 0, pMat, false);
      addBox(g, 0.14, 0.34, 0.14, 0.44, 0.9, 0, sMat);
      addBox(g, 0.08, 0.08, 0.04, 0.44, 1.12, 0.07, mats.taillight, false);
      addBox(g, 0.08, 0.08, 0.04, 0.44, 0.95, 0.07, glowMat, false);
      break;
    case 'sign_post':
      addCyl(g, 0.03, 0.035, 0.95, 0, 0, 0, sMat);
      addBox(g, 0.34, 0.3, 0.04, 0, 0.85, 0, pMat);
      addBox(g, 0.24, 0.18, 0.05, 0, 0.91, 0, aMat, false);
      break;
    case 'road_barrier':
      addBox(g, 1.15, 0.34, 0.24, 0, 0, 0, pMat);
      addBox(g, 1.1, 0.14, 0.14, 0, 0.34, 0, sMat);
      addBox(g, 0.18, 0.12, 0.26, -0.35, 0.12, 0, aMat, false);
      addBox(g, 0.18, 0.12, 0.26, 0.35, 0.12, 0, aMat, false);
      break;
    case 'traffic_cone':
      for (const [cx, cz] of [
        [-0.22, -0.14],
        [0.18, 0.12],
        [0.02, -0.22],
      ]) {
        addBox(g, 0.2, 0.04, 0.2, cx, 0, cz, aMat, false);
        const cone = new THREE.Mesh(ctx.coneGeo, pMat);
        cone.scale.set(0.14, 0.32, 0.14);
        cone.position.set(cx, 0.2, cz);
        g.add(cone);
        addCyl(g, 0.045, 0.055, 0.07, cx, 0.16, cz, sMat);
      }
      break;
    case 'divider':
      addBox(g, 1.3, 0.16, 0.24, 0, 0, 0, pMat);
      for (const dx of [-0.42, 0, 0.42]) {
        addBox(g, 0.08, 0.22, 0.08, dx, 0.16, 0, aMat, false);
      }
      break;
    case 'speed_breaker':
      addBox(g, 1.25, 0.09, 0.34, 0, 0, 0, pMat, false);
      for (const sx of [-0.42, -0.14, 0.14, 0.42]) {
        addBox(g, 0.12, 0.1, 0.35, sx, 0, 0, sMat, false);
      }
      break;
    case 'bus_shelter':
      addBox(g, 1.35, 0.06, 0.7, 0, 0, 0, mats.concrete, false);
      addBox(g, 1.28, 0.78, 0.06, 0, 0.06, -0.28, mats.glassCyan, false);
      addBox(g, 0.06, 0.8, 0.06, -0.62, 0.06, -0.28, pMat);
      addBox(g, 0.06, 0.8, 0.06, 0.62, 0.06, -0.28, pMat);
      addBox(g, 1.42, 0.08, 0.76, 0, 0.86, 0, pMat);
      addBox(g, 0.9, 0.18, 0.22, 0, 0.06, -0.05, sMat);
      addBox(g, 0.24, 0.42, 0.06, 0.5, 0.3, 0.18, glowMat, false);
      break;
    case 'bench':
      addBox(g, 0.92, 0.08, 0.32, 0, 0.22, 0, pMat);
      addBox(g, 0.92, 0.24, 0.06, 0, 0.3, -0.14, pMat);
      addBox(g, 0.08, 0.24, 0.28, -0.36, 0, 0, sMat);
      addBox(g, 0.08, 0.24, 0.28, 0.36, 0, 0, sMat);
      break;
    case 'parking_meter':
      addCyl(g, 0.04, 0.05, 0.56, 0, 0, 0, sMat);
      addBox(g, 0.18, 0.28, 0.14, 0, 0.56, 0, pMat);
      addBox(g, 0.1, 0.1, 0.15, 0, 0.66, 0, glowMat, false);
      break;
    case 'billboard':
      addCyl(g, 0.06, 0.08, 1.15, -0.45, 0, 0, sMat);
      addCyl(g, 0.06, 0.08, 1.15, 0.45, 0, 0, sMat);
      addBox(g, 1.48, 0.76, 0.12, 0, 0.98, 0, pMat);
      addBox(g, 1.32, 0.6, 0.14, 0, 1.06, 0, glowMat, false);
      break;
    case 'bike_rack':
      addBox(g, 1.05, 0.05, 0.44, 0, 0, 0, mats.concrete, false);
      for (const bx of [-0.36, -0.12, 0.12, 0.36]) {
        addBox(g, 0.04, 0.28, 0.34, bx, 0.05, 0, pMat, false);
      }
      addBox(g, 0.1, 0.24, 0.32, -0.12, 0.08, 0.04, sMat, false);
      break;
    case 'bollard':
      addCyl(g, 0.09, 0.1, 0.54, 0, 0, 0, pMat);
      addCyl(g, 0.095, 0.095, 0.12, 0, 0.42, 0, glowMat);
      break;
    case 'planter':
      addBox(g, 0.72, 0.34, 0.72, 0, 0, 0, pMat);
      addBox(g, 0.6, 0.28, 0.6, 0, 0.34, 0, sMat);
      addBox(g, 0.24, 0.12, 0.24, -0.14, 0.6, 0.1, aMat, false);
      addBox(g, 0.22, 0.12, 0.22, 0.14, 0.6, -0.1, aMat, false);
      break;
    case 'street_lamp':
      addCyl(g, 0.035, 0.055, 1.55, 0, 0, 0, pMat);
      addBox(g, 0.42, 0.05, 0.07, 0.18, 1.5, 0, pMat, false);
      addBox(g, 0.18, 0.08, 0.12, 0.36, 1.44, 0, glowMat, false);
      break;

    // --- CITY DECORATION ---
    case 'fountain':
      addCyl(g, 0.78, 0.84, 0.24, 0, 0, 0, pMat);
      addCyl(g, 0.66, 0.66, 0.1, 0, 0.18, 0, sMat);
      addCyl(g, 0.14, 0.18, 0.56, 0, 0.24, 0, pMat);
      addCyl(g, 0.42, 0.22, 0.16, 0, 0.72, 0, pMat);
      addCyl(g, 0.08, 0.05, 0.34, 0, 0.86, 0, sMat);
      break;
    case 'sculpture':
      addBox(g, 0.62, 0.24, 0.62, 0, 0, 0, sMat);
      addBox(g, 0.26, 0.85, 0.26, 0, 0.24, 0, pMat);
      const orb = new THREE.Mesh(ctx.sphereGeo, aMat);
      orb.scale.set(0.45, 0.45, 0.45);
      orb.position.set(0, 1.24, 0);
      g.add(orb);
      break;
    case 'monument':
      addBox(g, 0.92, 0.22, 0.92, 0, 0, 0, sMat);
      addBox(g, 0.62, 0.24, 0.62, 0, 0.22, 0, pMat);
      addCyl(g, 0.12, 0.24, 1.25, 0, 0.46, 0, pMat);
      const tip = new THREE.Mesh(ctx.coneGeo, aMat);
      tip.scale.set(0.2, 0.3, 0.2);
      tip.position.set(0, 1.85, 0);
      g.add(tip);
      break;
    case 'pillar':
      addBox(g, 0.46, 0.16, 0.46, 0, 0, 0, sMat);
      addCyl(g, 0.15, 0.17, 1.28, 0, 0.16, 0, pMat);
      addBox(g, 0.48, 0.16, 0.48, 0, 1.44, 0, glowMat);
      break;
    case 'clock_tower':
      addBox(g, 0.38, 0.22, 0.38, 0, 0, 0, pMat);
      addCyl(g, 0.08, 0.11, 1.15, 0, 0.22, 0, pMat);
      addBox(g, 0.4, 0.4, 0.4, 0, 1.32, 0, pMat);
      addBox(g, 0.3, 0.3, 0.42, 0, 1.37, 0, sMat, false);
      addBox(g, 0.42, 0.3, 0.3, 0, 1.37, 0, sMat, false);
      addBox(g, 0.08, 0.18, 0.44, 0, 1.43, 0, aMat, false);
      break;
    case 'banner_pole':
      addCyl(g, 0.035, 0.05, 1.65, 0, 0, 0, pMat);
      addBox(g, 0.32, 0.62, 0.04, 0.2, 0.9, 0, sMat, false);
      addBox(g, 0.32, 0.62, 0.04, -0.2, 0.9, 0, aMat, false);
      break;
    case 'welcome_arch':
      addBox(g, 0.24, 1.35, 0.24, -0.68, 0, 0, pMat);
      addBox(g, 0.24, 1.35, 0.24, 0.68, 0, 0, pMat);
      addBox(g, 1.68, 0.26, 0.3, 0, 1.32, 0, sMat);
      addBox(g, 1.35, 0.12, 0.34, 0, 1.39, 0, glowMat, false);
      break;
    case 'pergola':
      for (const [px, pz] of [
        [-0.6, -0.42],
        [0.6, -0.42],
        [-0.6, 0.42],
        [0.6, 0.42],
      ]) {
        addBox(g, 0.1, 1.05, 0.1, px, 0, pz, pMat);
      }
      for (let bx = -0.62; bx <= 0.62; bx += 0.31) {
        addBox(g, 0.08, 0.08, 1.05, bx, 1.05, 0, pMat, false);
      }
      addBox(g, 1.3, 0.06, 0.82, 0, 1.12, 0, aMat, false);
      break;
    case 'decorative_wall':
      addBox(g, 1.45, 0.48, 0.22, 0, 0, 0, pMat);
      addBox(g, 1.5, 0.09, 0.28, 0, 0.48, 0, sMat);
      addBox(g, 0.26, 0.68, 0.28, -0.68, 0, 0, sMat);
      addBox(g, 0.26, 0.68, 0.28, 0.68, 0, 0, sMat);
      break;
    case 'water_feature':
      addBox(g, 1.35, 0.24, 0.92, 0, 0, 0, pMat);
      addBox(g, 1.15, 0.12, 0.72, 0, 0.16, 0, sMat, false);
      addBox(g, 1.05, 0.95, 0.18, 0, 0.24, -0.32, pMat);
      addBox(g, 0.82, 0.82, 0.08, 0, 0.28, -0.22, aMat, false);
      break;

    // --- PARK PROPS ---
    case 'slide':
      addBox(g, 0.44, 0.65, 0.44, -0.35, 0, 0, sMat);
      const chute = new THREE.Mesh(ctx.boxGeo, pMat);
      chute.scale.set(0.32, 0.08, 0.95);
      chute.rotation.x = 0.56;
      chute.position.set(0.18, 0.36, 0);
      chute.rotation.y = Math.PI / 2;
      g.add(chute);
      addBox(g, 0.48, 0.08, 0.48, -0.35, 0.95, 0, aMat);
      break;
    case 'swing':
      addBox(g, 0.07, 0.96, 0.07, -0.58, 0, 0, pMat);
      addBox(g, 0.07, 0.96, 0.07, 0.58, 0, 0, pMat);
      addBox(g, 1.28, 0.07, 0.08, 0, 0.92, 0, pMat);
      addBox(g, 0.22, 0.05, 0.16, -0.22, 0.32, 0, sMat, false);
      addBox(g, 0.22, 0.05, 0.16, 0.22, 0.32, 0, sMat, false);
      break;
    case 'climber':
      addBox(g, 0.92, 0.06, 0.92, 0, 0, 0, mats.sandBeach, false);
      const dome = new THREE.Mesh(ctx.sphereGeo, pMat);
      dome.scale.set(0.95, 0.82, 0.95);
      dome.position.set(0, 0.32, 0);
      g.add(dome);
      addBox(g, 0.36, 0.9, 0.36, 0, 0.06, 0, sMat);
      break;
    case 'picnic_table':
      addBox(g, 0.96, 0.07, 0.5, 0, 0.42, 0, pMat);
      addBox(g, 0.96, 0.06, 0.18, 0, 0.24, -0.38, sMat);
      addBox(g, 0.96, 0.06, 0.18, 0, 0.24, 0.38, sMat);
      addBox(g, 0.08, 0.42, 0.72, -0.34, 0, 0, sMat);
      addBox(g, 0.08, 0.42, 0.72, 0.34, 0, 0, sMat);
      break;
    case 'gazebo':
      addCyl(g, 0.82, 0.85, 0.14, 0, 0, 0, pMat);
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3;
        addCyl(g, 0.04, 0.04, 0.95, Math.cos(ang) * 0.68, 0.14, Math.sin(ang) * 0.68, pMat);
      }
      const roof = new THREE.Mesh(ctx.coneGeo, sMat);
      roof.scale.set(1.38, 0.56, 1.38);
      roof.position.set(0, 1.35, 0);
      g.add(roof);
      break;
    case 'kiosk_hut':
      addBox(g, 0.98, 0.78, 0.82, 0, 0, 0, pMat);
      addBox(g, 1.14, 0.14, 0.98, 0, 0.78, 0, sMat);
      addBox(g, 0.62, 0.32, 0.06, 0, 0.36, 0.41, mats.glassCyan, false);
      break;
    case 'drinking_fountain':
      addCyl(g, 0.12, 0.15, 0.58, 0, 0, 0, pMat);
      addCyl(g, 0.2, 0.14, 0.1, 0, 0.56, 0, aMat);
      addBox(g, 0.08, 0.08, 0.08, 0, 0.66, 0, sMat, false);
      break;
    case 'flower_bed':
      addBox(g, 1.2, 0.14, 0.78, 0, 0, 0, mats.concrete, false);
      addBox(g, 1.08, 0.12, 0.66, 0, 0.12, 0, pMat, false);
      for (let fx = -0.4; fx <= 0.4; fx += 0.26) {
        addBox(g, 0.14, 0.12, 0.14, fx, 0.22, -0.14, sMat, false);
        addBox(g, 0.14, 0.12, 0.14, fx, 0.22, 0.14, aMat, false);
      }
      break;
    case 'fence':
      for (const fx of [-0.6, -0.2, 0.2, 0.6]) {
        addBox(g, 0.06, 0.52, 0.06, fx, 0, 0, pMat);
      }
      addBox(g, 1.32, 0.06, 0.04, 0, 0.38, 0, sMat, false);
      addBox(g, 1.32, 0.06, 0.04, 0, 0.18, 0, sMat, false);
      break;
    case 'dog_agility':
      addBox(g, 0.34, 0.46, 0.68, -0.25, 0, 0, pMat);
      addBox(g, 0.08, 0.66, 0.08, 0.22, 0, -0.22, sMat);
      addBox(g, 0.08, 0.66, 0.08, 0.22, 0, 0.22, sMat);
      addBox(g, 0.08, 0.08, 0.5, 0.22, 0.6, 0, aMat);
      break;
    case 'gym_rack':
      for (const gx of [-0.55, 0, 0.55]) {
        addCyl(g, 0.035, 0.04, 1.1, gx, 0, 0, pMat);
      }
      addBox(g, 1.2, 0.05, 0.05, 0, 1.05, 0, sMat, false);
      addBox(g, 0.55, 0.05, 0.05, -0.28, 0.65, 0, aMat, false);
      break;
    case 'trash_bin':
      addBox(g, 0.24, 0.42, 0.26, -0.28, 0, 0, pMat);
      addBox(g, 0.24, 0.42, 0.26, 0, 0, 0, sMat);
      addBox(g, 0.24, 0.42, 0.26, 0.28, 0, 0, aMat);
      break;

    // --- AIRPORT PROPS ---
    case 'airport_sign':
      addBox(g, 0.16, 0.2, 0.16, -0.36, 0, 0, pMat);
      addBox(g, 0.16, 0.2, 0.16, 0.36, 0, 0, pMat);
      addBox(g, 1.08, 0.48, 0.14, 0, 0.2, 0, pMat);
      addBox(g, 0.96, 0.34, 0.16, 0, 0.27, 0, glowMat, false);
      break;
    case 'info_display':
      addBox(g, 0.58, 0.16, 0.34, 0, 0, 0, pMat);
      addBox(g, 0.54, 0.96, 0.16, 0, 0.16, 0, pMat);
      addBox(g, 0.44, 0.66, 0.18, 0, 0.34, 0, glowMat, false);
      break;
    case 'checkin_desk':
      addBox(g, 1.25, 0.54, 0.55, 0, 0, 0, pMat);
      addBox(g, 1.28, 0.12, 0.62, 0, 0.54, 0, sMat);
      addBox(g, 0.38, 0.26, 0.08, 0, 0.66, -0.1, glowMat, false);
      break;
    case 'baggage_carousel':
      addBox(g, 1.4, 0.28, 0.85, 0, 0, 0, pMat);
      addBox(g, 1.1, 0.12, 0.58, 0, 0.28, 0, sMat);
      addBox(g, 0.24, 0.18, 0.18, -0.35, 0.34, 0.18, aMat, false);
      addBox(g, 0.22, 0.16, 0.16, 0.28, 0.34, -0.18, mats.blueAccent, false);
      break;
    case 'luggage_cart':
      addBox(g, 0.62, 0.08, 0.36, 0, 0.1, 0, pMat);
      addBox(g, 0.06, 0.48, 0.34, -0.28, 0.12, 0, pMat);
      addBox(g, 0.26, 0.22, 0.22, 0.05, 0.18, 0, sMat);
      addBox(g, 0.22, 0.18, 0.2, 0.05, 0.4, 0, aMat);
      break;
    case 'boarding_gate':
      addCyl(g, 0.14, 0.16, 0.72, -0.5, 0, 0, mats.steel);
      addCyl(g, 0.14, 0.16, 0.72, 0.5, 0, 0, mats.steel);
      addBox(g, 1.48, 0.42, 0.46, 0, 0.65, 0, pMat);
      addBox(g, 1.2, 0.2, 0.48, 0, 0.76, 0, mats.glassCyan, false);
      break;
    case 'security_scanner':
      addBox(g, 0.12, 0.96, 0.38, -0.32, 0, 0, pMat);
      addBox(g, 0.12, 0.96, 0.38, 0.32, 0, 0, pMat);
      addBox(g, 0.78, 0.14, 0.42, 0, 0.92, 0, pMat);
      addBox(g, 0.52, 0.36, 0.62, 0.68, 0, 0, sMat);
      addBox(g, 0.24, 0.08, 0.08, 0, 1.06, 0, glowMat, false);
      break;
    case 'gpu_cart':
      addBox(g, 0.82, 0.38, 0.48, 0, 0.12, 0, pMat);
      addBox(g, 0.2, 0.2, 0.46, 0.22, 0.34, 0, sMat);
      addBox(g, 0.12, 0.12, 0.12, -0.25, 0.04, -0.24, mats.tire, false);
      addBox(g, 0.12, 0.12, 0.12, 0.25, 0.04, -0.24, mats.tire, false);
      addBox(g, 0.12, 0.12, 0.12, -0.25, 0.04, 0.24, mats.tire, false);
      addBox(g, 0.12, 0.12, 0.12, 0.25, 0.04, 0.24, mats.tire, false);
      break;
    case 'runway_light':
      addBox(g, 0.95, 0.1, 0.28, 0, 0, 0, pMat);
      for (const lx of [-0.34, -0.11, 0.11, 0.34]) {
        addBox(g, 0.14, 0.14, 0.14, lx, 0.1, 0, glowMat, false);
      }
      break;
    case 'fuel_hydrant':
      addCyl(g, 0.34, 0.38, 0.12, 0, 0, 0, sMat);
      addCyl(g, 0.12, 0.14, 0.42, 0, 0.12, 0, pMat);
      addBox(g, 0.36, 0.08, 0.12, 0, 0.42, 0, aMat);
      break;
    case 'windsock':
      addCyl(g, 0.035, 0.05, 1.35, 0, 0, 0, aMat);
      const sock = new THREE.Mesh(ctx.coneGeo, pMat);
      sock.scale.set(0.18, 0.65, 0.18);
      sock.rotation.z = -Math.PI / 2.2;
      sock.position.set(0.32, 1.24, 0);
      g.add(sock);
      break;
    case 'radar_dish':
      addBox(g, 0.72, 0.65, 0.72, 0, 0, 0, sMat);
      const radome = new THREE.Mesh(ctx.sphereGeo, pMat);
      radome.scale.set(0.82, 0.82, 0.82);
      radome.position.set(0, 1.02, 0);
      g.add(radome);
      break;

    // --- RAILWAY PROPS ---
    case 'rail_signal':
      addCyl(g, 0.04, 0.05, 1.35, 0, 0, 0, pMat);
      addBox(g, 0.22, 0.44, 0.16, 0, 0.96, 0, pMat);
      addBox(g, 0.1, 0.1, 0.05, 0, 1.22, 0.08, sMat, false);
      addBox(g, 0.1, 0.1, 0.05, 0, 1.06, 0.08, glowMat, false);
      break;
    case 'crossing_gate':
      addBox(g, 0.22, 0.72, 0.22, -0.45, 0, 0, mats.darkRoof);
      addBox(g, 1.15, 0.07, 0.07, 0.1, 0.58, 0, pMat, false);
      addBox(g, 0.35, 0.08, 0.08, 0.15, 0.58, 0, sMat, false);
      addBox(g, 0.14, 0.14, 0.14, -0.45, 0.74, 0, glowMat, false);
      break;
    case 'station_clock':
      addCyl(g, 0.05, 0.07, 1.15, 0, 0, 0, pMat);
      addCyl(g, 0.28, 0.28, 0.14, 0, 1.15, 0, sMat);
      addBox(g, 0.06, 0.18, 0.16, 0, 1.15, 0, aMat, false);
      break;
    case 'ticket_kiosk':
      addBox(g, 0.52, 0.94, 0.36, 0, 0, 0, pMat);
      addBox(g, 0.38, 0.34, 0.06, 0, 0.5, 0.18, glowMat, false);
      addBox(g, 0.56, 0.1, 0.42, 0, 0.94, 0, sMat);
      break;
    case 'track_cabinet':
      addBox(g, 0.64, 0.74, 0.42, 0, 0, 0, pMat);
      addBox(g, 0.68, 0.08, 0.46, 0, 0.74, 0, sMat);
      addBox(g, 0.14, 0.14, 0.04, 0.16, 0.46, 0.22, aMat, false);
      break;
    case 'freight_container':
      addBox(g, 1.42, 0.58, 0.62, 0, 0, 0, pMat);
      addBox(g, 1.38, 0.1, 0.64, 0, 0.46, 0, sMat, false);
      break;
    case 'gantry_crane':
      for (const [cx, cz] of [
        [-0.58, -0.42],
        [0.58, -0.42],
        [-0.58, 0.42],
        [0.58, 0.42],
      ]) {
        addBox(g, 0.12, 1.55, 0.12, cx, 0, cz, pMat);
      }
      addBox(g, 1.48, 0.18, 1.02, 0, 1.52, 0, pMat);
      addBox(g, 0.42, 0.26, 0.34, 0.12, 1.2, 0, sMat);
      break;
    case 'rail_cart':
      addBox(g, 0.95, 0.2, 0.54, 0, 0.12, 0, pMat);
      addBox(g, 0.42, 0.36, 0.46, -0.22, 0.32, 0, sMat);
      addBox(g, 0.32, 0.26, 0.36, 0.26, 0.32, 0, aMat);
      break;
    case 'buffer_stop':
      addBox(g, 0.96, 0.1, 0.52, 0, 0, 0, pMat);
      addBox(g, 0.88, 0.36, 0.18, 0, 0.1, 0, sMat);
      addBox(g, 0.86, 0.12, 0.22, 0, 0.32, 0.04, aMat, false);
      break;

    // --- COMMERCIAL PROPS ---
    case 'shop_sign':
      addCyl(g, 0.04, 0.05, 1.15, -0.22, 0, 0, sMat);
      addBox(g, 0.54, 0.68, 0.1, 0.08, 0.42, 0, glowMat);
      break;
    case 'cafe_set':
      addCyl(g, 0.28, 0.28, 0.06, 0, 0.44, 0, sMat);
      addCyl(g, 0.04, 0.08, 0.44, 0, 0, 0, pMat);
      addBox(g, 0.22, 0.24, 0.22, -0.44, 0, 0, pMat);
      addBox(g, 0.22, 0.24, 0.22, 0.44, 0, 0, pMat);
      break;
    case 'food_cart':
      addBox(g, 0.88, 0.46, 0.52, 0, 0.12, 0, pMat);
      addCyl(g, 0.03, 0.03, 0.58, -0.38, 0.56, -0.22, aMat);
      addCyl(g, 0.03, 0.03, 0.58, 0.38, 0.56, -0.22, aMat);
      addBox(g, 1.04, 0.12, 0.68, 0, 1.08, 0, sMat);
      break;
    case 'vending_machine':
      addBox(g, 0.56, 0.96, 0.42, 0, 0, 0, pMat);
      addBox(g, 0.38, 0.54, 0.06, 0, 0.3, 0.21, glowMat, false);
      addBox(g, 0.42, 0.16, 0.06, 0, 0.08, 0.21, sMat, false);
      break;
    case 'market_stall':
      addBox(g, 1.18, 0.42, 0.64, 0, 0, 0, pMat);
      for (const [mx, mz] of [
        [-0.55, -0.28],
        [0.55, -0.28],
        [-0.55, 0.28],
        [0.55, 0.28],
      ]) {
        addBox(g, 0.05, 0.96, 0.05, mx, 0, mz, mats.steel);
      }
      addBox(g, 1.32, 0.14, 0.82, 0, 0.96, 0, sMat);
      addBox(g, 0.32, 0.18, 0.28, -0.28, 0.42, 0, aMat, false);
      addBox(g, 0.32, 0.18, 0.28, 0.28, 0.42, 0, aMat, false);
      break;
    case 'umbrella_table':
      addCyl(g, 0.32, 0.32, 0.06, 0, 0.42, 0, sMat);
      addCyl(g, 0.04, 0.05, 1.18, 0, 0, 0, aMat);
      const canopy = new THREE.Mesh(ctx.coneGeo, pMat);
      canopy.scale.set(1.05, 0.32, 1.05);
      canopy.position.set(0, 1.18, 0);
      g.add(canopy);
      break;
    case 'shopping_cart_bay':
      addBox(g, 1.24, 0.05, 0.72, 0, 0, 0, mats.concrete, false);
      addBox(g, 1.22, 0.66, 0.05, 0, 0.05, -0.34, sMat, false);
      addBox(g, 1.22, 0.66, 0.05, 0, 0.05, 0.34, sMat, false);
      addBox(g, 1.26, 0.08, 0.76, 0, 0.72, 0, pMat);
      break;
    case 'delivery_crates':
      addBox(g, 0.42, 0.34, 0.42, -0.22, 0, 0.1, pMat);
      addBox(g, 0.36, 0.3, 0.36, 0.24, 0, -0.06, sMat);
      addBox(g, 0.32, 0.26, 0.32, -0.18, 0.34, 0.08, aMat);
      break;
    case 'atm_booth':
      addBox(g, 0.74, 1.08, 0.62, 0, 0, 0, pMat);
      addBox(g, 0.46, 0.32, 0.06, 0, 0.56, 0.31, glowMat, false);
      addBox(g, 0.78, 0.14, 0.68, 0, 1.08, 0, sMat);
      break;
    case 'menu_board':
      addBox(g, 0.42, 0.58, 0.26, 0, 0, 0, sMat);
      addBox(g, 0.34, 0.46, 0.28, 0, 0.06, 0, pMat, false);
      addBox(g, 0.24, 0.08, 0.3, 0, 0.34, 0, aMat, false);
      break;

    // --- INDUSTRIAL PROPS ---
    case 'storage_tank':
      addCyl(g, 0.44, 0.46, 1.08, 0, 0.12, 0, pMat);
      addBox(g, 1.02, 0.12, 1.02, 0, 0, 0, sMat);
      addCyl(g, 0.46, 0.46, 0.1, 0, 0.9, 0, aMat);
      break;
    case 'pipe_rack':
      addBox(g, 0.1, 0.92, 0.65, -0.52, 0, 0, pMat);
      addBox(g, 0.1, 0.92, 0.65, 0.52, 0, 0, pMat);
      for (const pz of [-0.18, 0, 0.18]) {
        const pipe = new THREE.Mesh(ctx.cylGeo, pz === 0 ? sMat : aMat);
        pipe.scale.set(0.14, 1.32, 0.14);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0, 0.76, pz);
        g.add(pipe);
      }
      break;
    case 'generator':
      addBox(g, 1.18, 0.66, 0.64, 0, 0.08, 0, pMat);
      addBox(g, 1.24, 0.08, 0.7, 0, 0, 0, sMat);
      addCyl(g, 0.05, 0.05, 0.42, -0.4, 0.72, 0, aMat);
      break;
    case 'machinery':
      addBox(g, 0.92, 0.54, 0.76, 0, 0, 0, pMat);
      addBox(g, 0.48, 0.44, 0.46, -0.15, 0.54, 0, sMat);
      addBox(g, 0.18, 0.32, 0.18, 0.26, 0.54, 0, aMat);
      break;
    case 'pallet_stack':
      addBox(g, 0.86, 0.1, 0.86, 0, 0, 0, pMat);
      addBox(g, 0.78, 0.34, 0.78, 0, 0.1, 0, sMat);
      addBox(g, 0.72, 0.28, 0.72, 0, 0.44, 0, aMat);
      break;
    case 'conveyor':
      addBox(g, 0.12, 0.38, 0.42, -0.52, 0, 0, pMat);
      addBox(g, 0.12, 0.76, 0.42, 0.52, 0, 0, pMat);
      const belt = new THREE.Mesh(ctx.boxGeo, sMat);
      belt.scale.set(1.32, 0.12, 0.44);
      belt.rotation.z = 0.28;
      belt.position.set(0, 0.58, 0);
      g.add(belt);
      break;
    case 'cargo_rack':
      for (const rx of [-0.52, 0.52]) {
        addBox(g, 0.08, 1.08, 0.5, rx, 0, 0, pMat);
      }
      addBox(g, 1.15, 0.08, 0.46, 0, 0.44, 0, sMat);
      addBox(g, 1.15, 0.08, 0.46, 0, 0.88, 0, sMat);
      addBox(g, 0.92, 0.22, 0.38, 0, 0.52, 0, aMat, false);
      break;
    case 'hvac_unit':
      addBox(g, 1.08, 0.58, 0.72, 0, 0, 0, pMat);
      addCyl(g, 0.24, 0.24, 0.1, -0.26, 0.58, 0, sMat);
      addCyl(g, 0.24, 0.24, 0.1, 0.26, 0.58, 0, sMat);
      break;
    case 'transformer':
      addBox(g, 0.82, 0.72, 0.68, 0, 0, 0, pMat);
      for (const tx of [-0.24, 0, 0.24]) {
        addCyl(g, 0.05, 0.06, 0.38, tx, 0.72, 0, sMat);
      }
      addBox(g, 0.92, 0.12, 0.76, 0, 0.08, 0, aMat, false);
      break;
    case 'loading_dock':
      addBox(g, 1.32, 0.32, 0.86, 0, 0, 0, pMat);
      addBox(g, 1.34, 0.08, 0.12, 0, 0.3, 0.42, sMat, false);
      addBox(g, 0.12, 0.44, 0.12, -0.58, 0, 0.38, aMat);
      addBox(g, 0.12, 0.44, 0.12, 0.58, 0, 0.38, aMat);
      break;

    // --- WATERFRONT PROPS ---
    case 'boat_dock':
      addBox(g, 1.48, 0.14, 0.96, 0, 0.18, 0, pMat);
      for (const [dx, dz] of [
        [-0.64, -0.4],
        [0.64, -0.4],
        [-0.64, 0.4],
        [0.64, 0.4],
      ]) {
        addCyl(g, 0.07, 0.07, 0.58, dx, -0.08, dz, sMat);
      }
      break;
    case 'cleat_mooring':
      addCyl(g, 0.14, 0.18, 0.42, 0, 0, 0, pMat);
      addCyl(g, 0.18, 0.14, 0.1, 0, 0.42, 0, sMat);
      break;
    case 'buoy':
      addCyl(g, 0.28, 0.22, 0.28, 0, 0, 0, pMat);
      const btop = new THREE.Mesh(ctx.coneGeo, pMat);
      btop.scale.set(0.24, 0.52, 0.24);
      btop.position.set(0, 0.52, 0);
      g.add(btop);
      addBox(g, 0.12, 0.12, 0.12, 0, 0.78, 0, glowMat, false);
      break;
    case 'lifeguard_tower':
      for (const [lx, lz] of [
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ]) {
        addBox(g, 0.08, 0.85, 0.08, lx, 0, lz, pMat);
      }
      addBox(g, 0.92, 0.1, 0.92, 0, 0.82, 0, pMat);
      addBox(g, 0.74, 0.58, 0.74, 0, 0.92, 0, pMat);
      addBox(g, 0.88, 0.12, 0.88, 0, 1.5, 0, sMat);
      break;
    case 'beach_umbrella':
      addCyl(g, 0.03, 0.035, 1.05, 0, 0, 0, aMat);
      const paras = new THREE.Mesh(ctx.coneGeo, pMat);
      paras.scale.set(0.95, 0.3, 0.95);
      paras.position.set(0, 1.02, 0);
      g.add(paras);
      break;
    case 'lounge_chair':
      for (const lx of [-0.28, 0.28]) {
        addBox(g, 0.34, 0.12, 0.88, lx, 0.14, 0, pMat);
        addBox(g, 0.34, 0.26, 0.26, lx, 0.22, -0.34, sMat);
      }
      break;
    case 'fishing_rack':
      addBox(g, 0.82, 0.34, 0.44, 0, 0, 0, pMat);
      addBox(g, 0.32, 0.26, 0.32, -0.2, 0.34, 0, sMat);
      addCyl(g, 0.025, 0.03, 1.15, 0.25, 0.1, 0, aMat);
      break;
    case 'harbor_crane':
      addBox(g, 0.68, 0.54, 0.68, 0, 0, 0, aMat);
      addBox(g, 0.46, 0.56, 0.46, 0, 0.54, 0, pMat);
      const boom = new THREE.Mesh(ctx.boxGeo, sMat);
      boom.scale.set(0.18, 0.16, 1.48);
      boom.rotation.x = -0.52;
      boom.position.set(0, 1.38, 0.46);
      g.add(boom);
      break;
    case 'lifebuoy_post':
      addCyl(g, 0.04, 0.05, 0.86, 0, 0, 0, aMat);
      addBox(g, 0.34, 0.34, 0.12, 0, 0.45, 0.06, pMat);
      addBox(g, 0.16, 0.16, 0.14, 0, 0.54, 0.06, sMat, false);
      break;
    case 'lighthouse_mini':
      addCyl(g, 0.26, 0.38, 1.25, 0, 0, 0, pMat);
      addCyl(g, 0.31, 0.35, 0.34, 0, 0.42, 0, sMat);
      addCyl(g, 0.24, 0.24, 0.26, 0, 1.25, 0, glowMat);
      const cap = new THREE.Mesh(ctx.coneGeo, sMat);
      cap.scale.set(0.36, 0.28, 0.36);
      cap.position.set(0, 1.64, 0);
      g.add(cap);
      break;
  }

  g.scale.setScalar(item.scale);
  return g;
}
