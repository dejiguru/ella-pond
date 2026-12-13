// ELLA Pond scroll film — pinned canvas, scroll-scrubbed staged explode.
// Patterns: open-3d-skills scroll-film (keys/holds, smoothing) + exploded-view
// (Exploder stages, pinned Labels) + threejs-product-viewer (r186, RoomEnvironment,
// NeutralToneMapping, auto-framing, render while visible).
//
// Perf notes (this section used to stutter and freeze on phones):
//  - the STLs are built lazily, only when the section is within 700px of the viewport,
//    so parsing 5 MB of ASCII STL never blocks the first paint;
//  - the render loop is started and STOPPED with an IntersectionObserver, so nothing is
//    drawn (and no rAF is spent) while any other section is on screen;
//  - the sensor-cable tube is rebuilt at most ~20x/sec instead of every frame;
//  - mobile gets a lighter render budget (smaller shadow map, no MSAA, lower DPR);
//  - scroll progress is measured against the sticky panel's own height, not
//    window.innerHeight, so it spans the exact pinned range on mobile too.
import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Exploder } from './explode.js';
import { buildElectronics } from './electronics.js';

const section = document.getElementById('tour');
const pin = document.querySelector('.film-pin');
const canvas = document.getElementById('modelCanvas');
const poster = document.getElementById('stagePoster');
const hint = document.getElementById('stageHint');
const loadFill = document.getElementById('loadFill');
const loadbar = document.getElementById('loadbar');
const progFill = document.getElementById('filmProg');
const chapterEl = document.getElementById('filmChapter');
const caps = [...document.querySelectorAll('.cap')];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Coarse pointer or a small screen => cut the render budget and reach for a phone-friendly blend.
const isMobile = window.matchMedia('(pointer: coarse)').matches
  || Math.min(window.innerWidth, window.innerHeight) < 768;

const CAP_WINDOWS = [[0, 0.16], [0.20, 0.40], [0.44, 0.60], [0.64, 0.80], [0.84, 1.0]];
const CHAPTERS = [['01', 'MEET ELLA'], ['02', 'THE SHELL'], ['03', 'THE BRAIN'], ['04', 'THE POD'], ['05', 'ON WATCH']];
let chapterIndex = -1;
function captionOpacity(p, i) {
  const [a, b] = CAP_WINDOWS[i];
  const fade = 0.035;
  if (p < a || p > b) return 0;
  return Math.min(1, Math.min((p - a) / fade, (b - p) / fade) * 1.6);
}
const smoothstep = (t) => { t = THREE.MathUtils.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// Explode envelope: assembled during a short intro (so there is no dead scroll at the
// top), staged apart, hold, reassemble at the end.
function explodeAt(p) {
  if (p < 0.08) return 0;
  if (p < 0.42) return smoothstep((p - 0.08) / 0.34);
  if (p < 0.78) return 1;
  if (p < 0.93) return 1 - smoothstep((p - 0.78) / 0.15);
  return 0;
}

let built = false;
let running = false;

async function build() {
  if (built) return;
  built = true;
  // Start on idle: the STL parse, the environment bake and the first shader compile are
  // unavoidable one-off costs, but they must not compete with first paint or an active
  // scroll. requestIdleCallback (with a timeout fallback) parks the whole build until the
  // main thread is quiet.
  await new Promise((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 1200 });
    else setTimeout(resolve, 0);
  });
  // Yield the main thread between the expensive synchronous steps (STL parse + weld,
  // PMREM environment bake, electronics build), so building the film can never block
  // scrolling the way it used to when it all ran in one go at page load.
  const yieldToBrowser = () => new Promise((resolve) => setTimeout(resolve, 0));
  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.92;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.38;
    pmrem.dispose();
    await yieldToBrowser();

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x0b2b26, 0.7));
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(6, 9, 7);
    key.castShadow = true;
    const shadowSize = isMobile ? 512 : 1024;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.left = -9; key.shadow.camera.right = 9;
    key.shadow.camera.top = 9; key.shadow.camera.bottom = -9;
    key.shadow.radius = 6;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x2dd4bf, 1.0);
    rim.position.set(-7, 4, -6);
    scene.add(rim);

    const ground = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.ShadowMaterial({ opacity: 0.22 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const manager = new THREE.LoadingManager();
    manager.onProgress = (u, l, t) => { if (loadFill && t) loadFill.style.width = Math.round(l / t * 100) + '%'; };
    manager.onLoad = () => { if (loadbar) loadbar.style.display = 'none'; };
    const loader = new STLLoader(manager);
    const baseMat = () => new THREE.MeshPhysicalMaterial({ color: 0xdfe8e7, roughness: 0.42, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.45 });

    function loadPart(url) {
      return new Promise((resolve, reject) => {
        loader.load(url, (geo) => {
          // STL is non-indexed: weld it first, then smooth, otherwise every
          // triangle is flat-shaded and curved parts show print-layer stripes.
          geo = mergeVertices(geo, 1e-4);
          geo.computeVertexNormals();
          const mesh = new THREE.Mesh(geo, baseMat());
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          resolve(mesh);
        }, undefined, reject);
      });
    }

    // Assembly from cad/enclosure.scad SHOW_ASSEMBLED layout (W=184, D=160, H=56).
    const CAD = { W: 184, D: 160, H: 56 };
    const group = new THREE.Group();
    // Yield between parts: parsing 5 MB of ASCII STL and welding each mesh is
    // synchronous work, and doing all four back to back froze scrolling on phones.
    const chassis = await loadPart('assets/models/pebble_chassis.stl');
    await yieldToBrowser();
    const shell = await loadPart('assets/models/pebble_shell.stl');
    await yieldToBrowser();
    shell.geometry.translate(0, -CAD.D, -CAD.H);   // undo print-bed flip
    shell.geometry.rotateX(Math.PI);
    const podBase = await loadPart('assets/models/sensor_pod_base.stl');
    await yieldToBrowser();
    podBase.position.set(CAD.W + 54, CAD.D * 0.64, 0);
    const podCap = await loadPart('assets/models/sensor_pod_cap.stl');
    await yieldToBrowser();
    podCap.position.set(CAD.W + 54, CAD.D * 0.64, 24);
    const electronics = buildElectronics();
    group.add(chassis, shell, podBase, podCap, electronics);
    await yieldToBrowser();

    // Outer shell lifts first, then the whole electronics tray rises clear of
    // the chassis, then the pond pod separates last.
    chassis.userData = { stage: 0, explode: [0, 0, 0] };
    shell.userData = { shell: true, stage: 0, explode: [0, 0, 115] };
    electronics.userData = Object.assign(electronics.userData, { stage: 1, explode: [0, 58, 0] });
    podCap.userData = { stage: 2, explode: [30, 8, 115] };
    podBase.userData = { stage: 2, explode: [70, 0, 0] };

    const world = new THREE.Group();
    world.rotation.x = -Math.PI / 2; // OpenSCAD Z-up -> three.js Y-up
    world.add(group);
    scene.add(world);

    const whole = new THREE.Box3().setFromObject(world);
    const wholeSize = new THREE.Vector3(); whole.getSize(wholeSize);
    world.scale.setScalar(11 / Math.max(wholeSize.x, wholeSize.y, wholeSize.z));
    const whole2 = new THREE.Box3().setFromObject(world);
    const c2 = new THREE.Vector3(); whole2.getCenter(c2);
    world.position.x -= c2.x; world.position.z -= c2.z; world.position.y -= whole2.min.y;
    scene.updateMatrixWorld(true);

    const ex = new Exploder(group);
    ex.set(0);
    scene.updateMatrixWorld(true);

    // Frame both the assembled product and the fully exploded state, so every
    // beat stays in shot and the camera pulls back only as far as it must.
    const boxA = new THREE.Box3().setFromObject(world);
    ex.set(1); scene.updateMatrixWorld(true);
    const boxE = new THREE.Box3().setFromObject(world);
    ex.set(0); scene.updateMatrixWorld(true);
    const sizeA = boxA.getSize(new THREE.Vector3());
    const sizeE = boxE.getSize(new THREE.Vector3());
    const cenA = boxA.getCenter(new THREE.Vector3());
    const cenE = boxE.getCenter(new THREE.Vector3());
    const baseDir = new THREE.Vector3(0.62, 0.40, 0.68).normalize();

    function fitDistance(size, pad = 1.30) {
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const halfV = size.y * 0.5;
      const halfH = Math.max(size.x, size.z) * 0.5;
      return Math.max(halfV / Math.tan(vFov / 2), halfH / Math.tan(hFov / 2)) * pad;
    }

    camera.near = 0.1;
    camera.far = 500;
    camera.updateProjectionMatrix();

    // The sensor cable is one continuous run from the hub gland to the pod.
    // It is not an Exploder part: its ends stay attached while the pod separates.
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.48, metalness: 0.25 });
    const cable = new THREE.Mesh(new THREE.BufferGeometry(), cableMat);
    cable.castShadow = true;
    group.add(cable);
    let lastCable = '';
    let lastCableAt = -1e9;
    const CABLE_MIN_MS = 50; // rebuild at most ~20x/sec; framing is generous enough to hide it
    function updateCable(now, force) {
      const px = podBase.position.x, py = podBase.position.y;
      const cx = chassis.position.x, cy = chassis.position.y, cz = chassis.position.z;
      const pts = [
        [56 + cx, -9 + cy, 9 + cz],
        [56 + cx, -30 + cy, 9 + cz],
        [78 + cx, -48 + cy, 7 + cz],
        [176 + cx, -48 + cy, 7 + cz],
        [Math.max(px - 46, 186), Math.min(py - 64, -24), 7 + cz],
        [px - 12, py - 44, 8 + cz],
        [px, py - 33, 9.5 + cz],
        [px, py - 25, 11 + cz],
      ];
      const key = pts.map((p) => p.map((v) => Math.round(v)).join(',')).join('|');
      if (key === lastCable) return;
      // Throttle: during the explode the key changes nearly every frame, and allocating a
      // fresh TubeGeometry per frame caused GC pauses mid-scroll. Skipping leaves lastCable
      // unchanged, so the next eligible frame still picks the newest position up.
      if (!force && now - lastCableAt < CABLE_MIN_MS) return;
      lastCable = key;
      lastCableAt = now;
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.24);
      cable.geometry.dispose();
      cable.geometry = new THREE.TubeGeometry(curve, 64, 3.1, 8, false);
    }
    updateCable(performance.now(), true);

    function resize() {
      const w = pin.clientWidth, h = pin.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(pin);
    resize();

    hint.innerHTML = 'Real CAD · <b>scroll to open</b>';

    let cur = 0;
    let firstFrame = true;
    let lastT = performance.now();
    function targetProgress() {
      const r = section.getBoundingClientRect();
      // Measure against the sticky panel, not window.innerHeight: on mobile innerHeight
      // changes as the toolbar hides, which made progress jump and finish early.
      const total = r.height - pin.offsetHeight;
      if (total <= 0) return 0;
      return THREE.MathUtils.clamp(-r.top / total, 0, 1);
    }

    function frame() {
      const sr = section.getBoundingClientRect();
      const onScreen = sr.bottom > 0 && sr.top < window.innerHeight;
      if (!onScreen) return;
      const target = targetProgress();
      const now = performance.now();
      const dt = Math.min(100, now - lastT);
      lastT = now;
      cur = reduced ? target : cur + (target - cur) * (1 - Math.exp(-dt * 0.008));

      // Slow azimuth drift; the camera pulls back only as the assembly opens.
      const az = THREE.MathUtils.lerp(-0.26, 0.26, smoothstep(cur));
      const exT = explodeAt(cur);
      ex.set(exT);
      updateCable(now, false);
      const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), az);
      const tgt = cenA.clone().lerp(cenE, exT);
      // Portrait screens have far less width to spend, so fill more of it and
      // let the empty vertical room carry the chapter and caption instead.
      const portrait = camera.aspect < 0.85;
      const padA = portrait ? 1.16 : 1.46;
      const padE = portrait ? 1.4 : 1.74;
      const dist = THREE.MathUtils.lerp(fitDistance(sizeA, padA), fitDistance(sizeE, padE), exT);
      camera.position.copy(tgt).addScaledVector(dir, dist);
      camera.lookAt(tgt);
      renderer.render(scene, camera);
      if (firstFrame) {
        firstFrame = false;
        poster.style.opacity = '0';
        setTimeout(() => { poster.style.display = 'none'; }, 900);
      }
      caps.forEach((el, i) => {
        const op = captionOpacity(cur, i);
        el.style.opacity = String(op);
        el.style.transform = 'translateY(' + ((1 - op) * 18).toFixed(1) + 'px)';
      });
      const ci = cur < 0.20 ? 0 : cur < 0.44 ? 1 : cur < 0.64 ? 2 : cur < 0.84 ? 3 : 4;
      if (ci !== chapterIndex) {
        chapterIndex = ci;
        const [n, label] = CHAPTERS[ci];
        if (chapterEl) chapterEl.innerHTML = '<b>' + n + '</b> ' + label;
      }
      if (progFill) progFill.style.width = (cur * 100).toFixed(1) + '%';
    }

    // Render only while the film is on screen; stop the loop entirely otherwise so the
    // rest of the page (and the phone's battery) is not paying for a hidden WebGL scene.
    const io = new IntersectionObserver((entries) => {
      const visible = entries[0].isIntersecting;
      document.body.classList.toggle('film-visible', visible);
      if (visible && !running) { running = true; lastT = performance.now(); renderer.setAnimationLoop(frame); }
      else if (!visible && running) { running = false; renderer.setAnimationLoop(null); }
    }, { rootMargin: '200px' });
    io.observe(section);
  } catch (err) {
    console.error('ELLA film:', err);
    if (hint) hint.innerHTML = '3D film unavailable — ' + (err && err.message ? err.message : 'unknown error');
  }
}

// Lazy-build: nothing (no STL parse, no WebGL context) happens until the film approaches.
if (section && pin && canvas) {
  const boot = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { boot.disconnect(); build(); }
  }, { rootMargin: '700px' });
  boot.observe(section);
} else if (hint) {
  hint.innerHTML = '3D film unavailable';
}
