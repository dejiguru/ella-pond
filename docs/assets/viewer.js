// Interactive "open it up" viewer for the ELLA Pond anatomy section.
// Built on the open-3d-skills exploded-view + threejs-product-viewer patterns:
// real CAD parts, staged explode, x-ray shell, pinned labels, orbit controls,
// render-on-demand and lazy init so the page stays fast.
import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Exploder, Labels, Xray, Picker } from './explode.js';
import { buildElectronics } from './electronics.js';

const stage = document.getElementById('viewerStage');
const canvas = document.getElementById('insideCanvas');
if (stage && canvas) initViewer();

function initViewer() {
  const labelBox = document.getElementById('viewerLabels');
  const caption = document.getElementById('viewerCaption');
  const slider = document.getElementById('explodeRange');
  const xrayBtn = document.getElementById('xrayBtn');
  const segBtns = [...document.querySelectorAll('[data-explode]')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let built = false;
  let running = false;
  let visible = false;

  async function build() {
    if (built) return;
    built = true;
    try {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 1.0;

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.42;

      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 500);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x081116, 0.75));
      const key = new THREE.DirectionalLight(0xffffff, 2.0);
      key.position.set(6, 10, 8);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.left = -10; key.shadow.camera.right = 10;
      key.shadow.camera.top = 10; key.shadow.camera.bottom = -10;
      key.shadow.radius = 6;
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x2dd4bf, 1.4);
      rim.position.set(-8, 5, -7);
      scene.add(rim);
      const fill = new THREE.DirectionalLight(0xffb27a, 0.5);
      fill.position.set(5, 2, -8);
      scene.add(fill);

      const ground = new THREE.Mesh(new THREE.CircleGeometry(11, 64), new THREE.ShadowMaterial({ opacity: 0.26 }));
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      const loader = new STLLoader();
      const physical = () => new THREE.MeshPhysicalMaterial({ color: 0xdfe8e7, roughness: 0.4, metalness: 0.05, clearcoat: 0.55, clearcoatRoughness: 0.4 });
      const load = (url) => new Promise((res, rej) => loader.load(url, (g) => {
        g = mergeVertices(g, 1e-4);
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, physical());
        m.castShadow = m.receiveShadow = true;
        res(m);
      }, undefined, rej));

      const CAD = { W: 184, D: 160, H: 56 };
      const group = new THREE.Group();
      const [chassis, shell, podBase, podCap] = await Promise.all([
        load('assets/models/pebble_chassis.stl'),
        load('assets/models/pebble_shell.stl'),
        load('assets/models/sensor_pod_base.stl'),
        load('assets/models/sensor_pod_cap.stl'),
      ]);
      shell.geometry.translate(0, -CAD.D, -CAD.H);
      shell.geometry.rotateX(Math.PI);
      podBase.position.set(CAD.W + 54, CAD.D * 0.64, 0);
      podCap.position.set(CAD.W + 54, CAD.D * 0.64, 24);
      const electronics = buildElectronics();
      group.add(chassis, shell, podBase, podCap, electronics);

      chassis.userData = { stage: 0, explode: [0, 0, 0] };
      shell.userData = { shell: true, stage: 0, explode: [0, 0, 115] };
      electronics.userData = Object.assign(electronics.userData, { stage: 1, explode: [0, 58, 0] });
      podCap.userData = { stage: 2, explode: [30, 8, 115] };
      podBase.userData = { stage: 2, explode: [70, 0, 0] };

      const world = new THREE.Group();
      world.rotation.x = -Math.PI / 2;
      world.add(group);
      scene.add(world);

      const whole = new THREE.Box3().setFromObject(world);
      const wholeSize = whole.getSize(new THREE.Vector3());
      world.scale.setScalar(11 / Math.max(wholeSize.x, wholeSize.y, wholeSize.z));
      const w2 = new THREE.Box3().setFromObject(world);
      const c2 = w2.getCenter(new THREE.Vector3());
      world.position.x -= c2.x; world.position.z -= c2.z; world.position.y -= w2.min.y;
      scene.updateMatrixWorld(true);

      const ex = new Exploder(group);
      ex.set(0);
      scene.updateMatrixWorld(true);

      // Frame the assembled and exploded states separately. The camera dollies
      // between the two as the model opens, so the assembled product fills the
      // stage instead of sitting small inside the exploded bounds.
      const boxA = new THREE.Box3().setFromObject(world);
      ex.set(1); scene.updateMatrixWorld(true);
      const boxE = new THREE.Box3().setFromObject(world);
      ex.set(0); scene.updateMatrixWorld(true);
      const sizeA = boxA.getSize(new THREE.Vector3());
      const sizeE = boxE.getSize(new THREE.Vector3());
      const cenA = boxA.getCenter(new THREE.Vector3());
      const cenE = boxE.getCenter(new THREE.Vector3());

      function fitDistance(size, pad = 1.08) {
        const vFov = THREE.MathUtils.degToRad(camera.fov);
        const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
        return Math.max((size.y * 0.5) / Math.tan(vFov / 2), (Math.hypot(size.x, size.z) * 0.5) / Math.tan(hFov / 2)) * pad;
      }
      const frameDistance = (t) => THREE.MathUtils.lerp(fitDistance(sizeA, 1.32), fitDistance(sizeE, 1.32), t);
      const frameCenter = (t) => cenA.clone().lerp(cenE, t);

      const dir = new THREE.Vector3(0.58, 0.4, 0.72).normalize();
      camera.position.copy(cenA).addScaledVector(dir, frameDistance(0));
      camera.near = 0.1;
      camera.far = 500;
      camera.updateProjectionMatrix();

      const controls = new OrbitControls(camera, canvas);
      controls.target.copy(cenA);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.minDistance = fitDistance(sizeA, 1.32) * 0.55;
      controls.maxDistance = fitDistance(sizeE, 1.32) * 2.2;
      controls.minPolarAngle = 0.18;
      controls.maxPolarAngle = Math.PI * 0.49;
      controls.autoRotate = !reduced;
      controls.autoRotateSpeed = 0.55;
      controls.update();

      let cur = 0;
      let target = 0;
      let autoFrame = true;
      canvas.addEventListener('pointerdown', () => { controls.autoRotate = false; autoFrame = false; }, { passive: true });

      // Sensor cable follows the pod through every explode position.
      const cableMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.48, metalness: 0.25 });
      const cable = new THREE.Mesh(new THREE.BufferGeometry(), cableMat);
      cable.castShadow = true;
      group.add(cable);
      let lastCable = '';
      function updateCable() {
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
        lastCable = key;
        const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.24);
        cable.geometry.dispose();
        cable.geometry = new THREE.TubeGeometry(curve, 64, 3.1, 8, false);
      }
      updateCable();

      const labels = new Labels(labelBox, camera, canvas, { top: 30, bottom: 66 });
      const parts = electronics.userData.parts;
      labels.add(shell, 'Shell', { note: 'weatherproof cover', anchor: [92, 140, 56] });
      labels.add(parts.esp32, 'Camera board', { note: 'night vision · on-device AI', anchor: [29, 14.15, 9] });
      labels.add(parts.sim800l, '4G radio', { note: 'alerts without Wi-Fi', anchor: [14, 20, 9], tier: 1 });
      labels.add(parts.battery, 'Battery pack', { note: 'runs the whole night', anchor: [38, 20, 16], tier: 1 });
      labels.add(parts.lm2596, 'Power board', { note: 'charges · protects', anchor: [21, 10, 9], tier: 1 });
      labels.add(podCap, 'Sensor pod', { note: 'temp · level · sound', anchor: [0, 0, 58] });
      labelBox.style.opacity = '0';

      const xray = new Xray(group);
      const what = new Map([
        [shell, 'Weatherproof shell — camera hood and sealed lid'],
        [chassis, 'Hub chassis — battery, radio and control board live here'],
        [electronics, 'Control tray — camera, radio, battery and power inside'],
        [podCap, 'Sensor pod — temperature, water level and feeding sound'],
        [podBase, 'Pod base — sealed into the pond pipe'],
      ]);
      new Picker(canvas, camera, [shell, chassis, electronics, podCap, podBase], {
        onHover: (p) => { if (p) caption.textContent = what.get(p) || 'ELLA Pond'; },
        onPick: (p) => { if (p) caption.textContent = what.get(p) || 'ELLA Pond'; },
      });

      let need = true;
      function requestRender() { need = true; }

      function resize() {
        const w = stage.clientWidth, h = stage.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        labelBox.classList.toggle('compact', w < 640);
        if (autoFrame) {
          const d = camera.position.clone().sub(controls.target);
          if (d.lengthSq() < 1e-6) d.copy(dir);
          const c = frameCenter(cur);
          controls.target.copy(c);
          camera.position.copy(c).addScaledVector(d.normalize(), frameDistance(cur));
        }
        requestRender();
      }
      new ResizeObserver(resize).observe(stage);
      resize();

      function setActive(v) {
        segBtns.forEach((b) => b.classList.toggle('on', Number(b.dataset.explode) === v));
        if (slider) slider.value = String(Math.round(v * 100));
      }
      setActive(0);
      slider?.addEventListener('input', () => { target = Number(slider.value) / 100; setActive(target); });
      segBtns.forEach((b) => b.addEventListener('click', () => { target = Number(b.dataset.explode); setActive(target); controls.autoRotate = false; autoFrame = true; }));
      xrayBtn?.addEventListener('click', () => {
        const on = !xray.on;
        xray.set(on, 0.16);
        xrayBtn.classList.toggle('on', on);
        xrayBtn.setAttribute('aria-pressed', String(on));
        if (on) controls.autoRotate = false;
        requestRender();
      });

      function tick() {
        const move = controls.update();
        if (Math.abs(cur - target) > 0.0015) {
          cur += (target - cur) * (reduced ? 1 : 0.09);
          ex.set(cur);
          updateCable();
          labelBox.style.opacity = String(THREE.MathUtils.clamp((cur - 0.22) / 0.18, 0, 1));
          if (autoFrame) {
            const d = camera.position.clone().sub(controls.target);
            if (d.lengthSq() > 1e-6) {
              const c = frameCenter(cur);
              controls.target.copy(c);
              camera.position.copy(c).addScaledVector(d.normalize(), frameDistance(cur));
            }
          }
          need = true;
        }
        if (need || move || controls.autoRotate) {
          renderer.render(scene, camera);
          if (cur > 0.2) labels.update();
          need = false;
        }
      }

      const io = new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !running) { running = true; renderer.setAnimationLoop(tick); }
        else if (!visible && running) { running = false; renderer.setAnimationLoop(null); }
      }, { rootMargin: '200px' });
      io.observe(stage);
      stage.classList.add('is-ready');
    } catch (err) {
      console.error('ELLA viewer:', err);
      stage.classList.add('is-error');
      const msg = stage.querySelector('.viewer-loader');
      if (msg) msg.textContent = '3D viewer unavailable on this device.';
    }
  }

  // Lazy-build when the section is close to the viewport.
  const boot = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { boot.disconnect(); build(); }
  }, { rootMargin: '700px' });
  boot.observe(stage);
}
