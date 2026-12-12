// Fitted internal electronics for ELLA Pond, built to the exact millimetre
// dimensions and placements in cad/enclosure.scad (internal_electronics()).
// CAD space is Z-up; the film rotates the whole assembly to Y-up.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;

const MATS = new Map();
function mat(color, o = {}) {
  const key = color + '|' + (o.metalness ?? 0.08) + '|' + (o.roughness ?? 0.58) + '|' + (o.emissive ?? 0);
  if (MATS.has(key)) return MATS.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    metalness: o.metalness ?? 0.08,
    roughness: o.roughness ?? 0.58,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emissiveIntensity ?? 1,
  });
  MATS.set(key, m);
  return m;
}

function box(g, w, d, h, x, y, z, color, o = {}) {
  const geo = new RoundedBoxGeometry(w, d, h, 2, Math.min(o.bevel ?? 0.35, Math.min(w, d, h) * 0.24));
  const m = new THREE.Mesh(geo, mat(color, o));
  m.position.set(x + w / 2, y + d / 2, z + h / 2);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}

// Vertical cylinder (CAD Z axis), base at [x,y,z].
function cylZ(g, dia, h, x, y, z, color, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(dia / 2, dia / 2, h, 28), mat(color, o));
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z + h / 2);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}

// Horizontal cylinder along CAD X, base at [x,y,z].
function cylX(g, dia, h, x, y, z, color, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(dia / 2, dia / 2, h, 28), mat(color, o));
  m.rotation.z = Math.PI / 2;
  m.position.set(x + h / 2, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}

// --- Exact modules from enclosure.scad -----------------------------------
function esp32Cam() {
  const p = new THREE.Group();
  box(p, 58, 28.3, 1.6, 0, 0, 0, 0x1a1f24, { roughness: 0.5 });
  box(p, 18, 18, 3.2, 6, 5.1, 1.6, 0xc0c6cc, { metalness: 0.55, roughness: 0.35 });
  box(p, 7, 8.9, 3.2, -1, 4, 1.6, 0xb0b7be, { metalness: 0.6, roughness: 0.35 });
  box(p, 7, 8.9, 3.2, -1, 15.5, 1.6, 0xb0b7be, { metalness: 0.6, roughness: 0.35 });
  box(p, 15, 15, 2, 41, 6.5, -2, 0x9ba3ab, { metalness: 0.65, roughness: 0.3 });
  box(p, 50, 2.5, 2.5, 4, 1, -2.5, 0x111111);
  box(p, 50, 2.5, 2.5, 4, 24.8, -2.5, 0x111111);
  box(p, 8, 8, 5.5, 25, 10.15, 1.6, 0x22262b);
  cylZ(p, 8.5, 4.5, 29, 14.15, 7.1, 0x0b0d10, { roughness: 0.35 });
  cylZ(p, 4.6, 0.5, 29, 14.15, 11.4, 0x1e6091, { metalness: 0.4, roughness: 0.15 });

  // Mount exactly as internal_electronics(): tilt 35° into the front wedge.
  const g = new THREE.Group();
  g.add(p);
  p.position.set(-29, -14.15, -3);
  g.position.set(92, 30, 44);
  g.rotation.x = 35 * D2R;
  g.name = 'esp32';
  return g;
}

function batteryPack() {
  const g = new THREE.Group();
  g.position.set(40, 104, 3.2);
  box(g, 76, 40, 12, 0, 0, 0, 0x1f2937);
  cylX(g, 18, 65, 5, 10.5, 11.5, 0x10b981, { roughness: 0.42 });
  cylX(g, 18, 65, 5, 29.5, 11.5, 0x10b981, { roughness: 0.42 });
  box(g, 28, 3, 7, 0, 38, 12, 0x15803d);
  g.name = 'battery';
  return g;
}

function lm2596() {
  const g = new THREE.Group();
  g.position.set(36, 46, 11.2);
  box(g, 43.2, 21, 1.6, 0, 0, 0, 0x1e4e8c);
  box(g, 12, 12, 7.2, 15, 4.5, 1.6, 0x374151);
  box(g, 9.5, 4.5, 10, 16, 17, 1.6, 0x2563eb, { metalness: 0.5, roughness: 0.4 });
  cylZ(g, 2.5, 1.2, 17.5, 19.2, 11.5, 0xfacc15, { metalness: 0.6, roughness: 0.3 });
  cylZ(g, 8, 10, 6, 6, 1.6, 0xcbd5e1, { metalness: 0.75, roughness: 0.3 });
  cylZ(g, 8, 10, 35, 14, 1.6, 0xcbd5e1, { metalness: 0.75, roughness: 0.3 });
  g.name = 'lm2596';
  return g;
}

function relay() {
  const g = new THREE.Group();
  g.position.set(86, 45, 11.2);
  box(g, 38, 26, 1.6, 0, 0, 0, 0x15803d);
  box(g, 19, 15, 15.2, 10, 5.5, 1.6, 0x2563eb);
  box(g, 7.5, 16, 10.5, 30, 5, 1.6, 0x16a34a);
  g.name = 'relay';
  return g;
}

function preamp() {
  const g = new THREE.Group();
  g.position.set(36, 76, 11.2);
  box(g, 33.5, 14, 1.6, 0, 0, 0, 0x1e40af);
  box(g, 6, 5, 2, 12, 4, 1.6, 0x111827);
  box(g, 9.5, 8, 9, 2, 3, 1.6, 0x3b82f6, { metalness: 0.45, roughness: 0.45 });
  g.name = 'preamp';
  return g;
}

function sim800l() {
  const g = new THREE.Group();
  g.position.set(130, 62, 11.2);
  box(g, 28, 40, 1.6, 0, 0, 0, 0x1d4ed8);
  box(g, 15.8, 17.8, 2.4, 6, 12, 1.6, 0xc4c9ce, { metalness: 0.6, roughness: 0.32 });
  cylZ(g, 3, 2, 23, 35, 1.6, 0xeab308, { metalness: 0.55, roughness: 0.3 });
  box(g, 6, 26, 1.2, 18, 38, 4, 0x16a34a);
  box(g, 16, 15, 2.2, 6, 11, -2.2, 0x9fa7b0, { metalness: 0.6, roughness: 0.35 });
  g.name = 'sim800l';
  return g;
}

function capacitor() {
  const g = new THREE.Group();
  g.position.set(146, 115, 3.2);
  cylZ(g, 10, 20, 0, 0, 0, 0x1d4ed8, { roughness: 0.42 });
  cylZ(g, 8.5, 0.5, 0, 0, 19.8, 0xe5e7eb, { metalness: 0.65, roughness: 0.25 });
  g.name = 'cap';
  return g;
}

// --- Internal harness (16 routes from internal_wires()) ------------------
const WIRES = [
  { c: 0xef4444, d: 1.8, p: [[120, 4, 9], [120, 30, 12], [108, 96, 12], [96, 118, 16]] },
  { c: 0xef4444, d: 1.8, p: [[36, 102, 16], [30, 74, 16], [30, 50, 14]] },
  { c: 0xef4444, d: 1.6, p: [[64, 49, 14], [82, 49, 16]] },
  { c: 0xef4444, d: 1.6, p: [[64, 49, 14], [64, 42, 32]] },
  { c: 0xef4444, d: 1.6, p: [[64, 49, 14], [128, 72, 16], [134, 78, 14]] },
  { c: 0xef4444, d: 1.4, p: [[138, 86, 14], [144, 118, 16]] },
  { c: 0xef4444, d: 1.4, p: [[34, 62, 14], [34, 76, 14]] },
  { c: 0x111827, d: 1.8, p: [[120, 6, 7], [92, 18, 7], [32, 36, 7], [32, 102, 8]] },
  { c: 0x111827, d: 1.5, p: [[46, 42, 7], [92, 42, 7], [136, 76, 10]] },
  { c: 0xf97316, d: 2.0, p: [[123, 52, 21], [123, 28, 16], [100, 4, 9]] },
  { c: 0x3b82f6, d: 1.6, p: [[78, 4, 9], [78, 28, 22], [95, 42, 30]] },
  { c: 0xeab308, d: 1.5, p: [[56, 4, 9], [44, 30, 24], [66, 38, 30]] },
  { c: 0x06b6d4, d: 1.5, p: [[56, 4, 9], [56, 30, 26], [76, 38, 30]] },
  { c: 0xa855f7, d: 1.5, p: [[56, 4, 9], [56, 34, 12], [56, 82, 13], [48, 82, 14]] },
  { c: 0xa855f7, d: 1.5, p: [[32, 88, 14], [48, 88, 24], [70, 44, 30]] },
  { c: 0x22c55e, d: 1.5, p: [[134, 88, 15], [116, 62, 28], [106, 44, 32]] },
];

function wire(g, pts, color, dia) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), false, 'catmullrom', 0.28);
  const geo = new THREE.TubeGeometry(curve, Math.max(12, pts.length * 8), dia / 2, 6, false);
  const m = new THREE.Mesh(geo, mat(color, { roughness: 0.7 }));
  m.castShadow = true;
  g.add(m);
}

export function buildElectronics() {
  const g = new THREE.Group();
  g.name = 'electronics';

  const esp = esp32Cam();
  const batt = batteryPack();
  const buck = lm2596();
  const rel = relay();
  const pre = preamp();
  const sim = sim800l();
  const cap = capacitor();
  g.add(esp, batt, buck, rel, pre, sim, cap);

  // 3 sealable status LEDs on the top deck.
  cylZ(g, 4.9, 6.2, 78, 122, 50.5, 0x22c55e, { emissive: 0x14532d, emissiveIntensity: 0.5 });
  cylZ(g, 4.9, 6.2, 92, 122, 50.5, 0xf59e0b, { emissive: 0x78350f, emissiveIntensity: 0.5 });
  cylZ(g, 4.9, 6.2, 106, 122, 50.5, 0xef4444, { emissive: 0x7f1d1d, emissiveIntensity: 0.5 });

  for (const w of WIRES) wire(g, w.p, w.c, w.d);

  g.userData.parts = { esp32: esp, battery: batt, lm2596: buck, relay: rel, preamp: pre, sim800l: sim, cap };
  return g;
}
