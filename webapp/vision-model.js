/**
 * AquaGuard Local On-Phone Vision AI (100% Offline Capable)
 *  - Pretrained COCO-SSD detector (people + birds/animals); no training needed
 *  - Always runs local 32-D Computer Vision feature extraction + YCbCr human-skin
 *    + water colour/texture analysis (algae, muddy, foam) + optional few-shot prototypes
 *  - A custom 5-class trained TF.js model can still be enabled with ?custommodel
 * Zero photos leave the user's phone.
 */

window.PondVisionAI = (function () {
  const STORAGE_KEY = 'ag_vision_offline_v2';
  const LOCAL_GPU_MODEL_URL = './models/aquaguard_tfjs/model.json';
  const LOCAL_GPU_LABELS_URL = './models/aquaguard_tfjs/labels.json';
  let gpuModel = null;
  let gpuLabels = null;
  let net = null;
  let loadPromise = null;
  let statusText = 'On-Phone Offline AI Ready';

  const HUMAN_TERMS = [
    'person', 'groom', 'scuba', 'snorkel', 'maillot', 'bikini', 'jersey', 'suit',
    'trench', 'kimono', 'lab coat', 'military', 'sunglass', 'hat', 'bonnet', 'wig',
    'mask', 'sweater', 'cardigan', 'jeans', 'pajama'
  ];
  const ANIMAL_TERMS = [
    'bird', 'egret', 'heron', 'stork', 'pelican', 'duck', 'goose', 'swan', 'eagle',
    'hawk', 'dog', 'retriever', 'terrier', 'cat', 'tabby', 'snake', 'python', 'cobra',
    'lizard', 'iguana', 'crocodile', 'alligator', 'frog', 'toad', 'turtle'
  ];
  const WATER_TERMS = [
    'lake', 'lakeside', 'pond', 'river', 'seashore', 'coast', 'sandbar', 'boathouse',
    'dock', 'pier', 'breakwater', 'valley', 'fountain', 'swimming', 'riffle', 'algae', 'water'
  ];

  // Pretrained COCO-SSD (SSDLite MobileNetV2) detector weights, served locally.
  const COCO_MODEL_URL = './models/coco-ssd/model.json';
  const COCO_ANIMALS = new Set([
    'bird', 'cat', 'dog', 'cow', 'horse', 'sheep', 'elephant', 'bear', 'zebra', 'giraffe'
  ]);
  // Objects that can legitimately appear on/near a pond, so they should not mark a photo as "not pond".
  const COCO_POND_OBJECTS = new Set(['boat', 'surfboard']);
  // The 5-class trained model is optional now: open the app with ?custommodel to enable it.
  const USE_CUSTOM_5CLASS = new URLSearchParams(location.search).has('custommodel');
  let detector = null;
  let lastDetections = [];

  function loadPrototypes() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
  }
  function savePrototypes(p) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch (_) {}
  }

  function cosineSim(a, b) {
    if (!a || !b || a.length !== b.length) return 0;
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
    return dot / Math.max(1e-8, Math.sqrt(na) * Math.sqrt(nb));
  }

  // Computes a fast, normalized 32-D Vision Feature Vector directly from pixels (0ms, 100% offline):
  // Spatial top/mid/bot color channels + greenness + YCbCr human skin ratio + Sobel H/V wave ratio
  function extractVisualFeatures(imgEl) {
    const c = document.createElement('canvas');
    const S = 64;
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');
    ctx.drawImage(imgEl, 0, 0, S, S);
    const d = ctx.getImageData(0, 0, S, S).data;

    let skinPx = 0, waterPx = 0, brightPaper = 0, sharpV = 0, sharpH = 0;
    const zones = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; // top, mid, bottom R,G,B,n
    const hueBins = new Array(8).fill(0);

    for (let y = 0; y < S; y++) {
      const z = y < 21 ? 0 : y < 43 ? 1 : 2;
      for (let x = 0; x < S; x++) {
        const i = (y * S + x) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        zones[z][0] += r; zones[z][1] += g; zones[z][2] += b; zones[z][3]++;

        // YCbCr skin detector (robust across skin tones in outdoor daylight)
        const cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
        const Y  = 0.299 * r + 0.587 * g + 0.114 * b;
        if (Y > 55 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173) skinPx++;

        const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
        const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
        const bright = (r + g + b) / 3;
        if (bright > 224 || (sat < 0.08 && bright > 175) || bright < 18) brightPaper++;

        if ((g >= r * 0.72 && g >= b * 0.85 && bright >= 24 && bright <= 210)
          || (r >= g * 0.85 && g >= b && bright <= 170 && sat < 0.55)) waterPx++;

        // Hue bucket
        let h = 0;
        if (maxC !== minC) {
          const delta = maxC - minC;
          if (maxC === r) h = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
          else if (maxC === g) h = ((b - r) / delta + 2) / 6;
          else h = ((r - g) / delta + 4) / 6;
        }
        hueBins[Math.min(7, Math.floor(h * 8))]++;

        if (x > 0 && y > 0) {
          const left = (d[i - 4] + d[i - 3] + d[i - 2]) / 3;
          const up = (d[((y - 1) * S + x) * 4] + d[((y - 1) * S + x) * 4 + 1] + d[((y - 1) * S + x) * 4 + 2]) / 3;
          sharpH += Math.abs(bright - left);
          sharpV += Math.abs(bright - up);
        }
      }
    }

    const total = S * S;
    const vec = [];
    for (const z of zones) {
      const n = Math.max(1, z[3]);
      vec.push(z[0] / (n * 255), z[1] / (n * 255), z[2] / (n * 255));
    }
    for (const hb of hueBins) vec.push(hb / total);
    const skinRatio = skinPx / total;
    const waterRatio = waterPx / total;
    const paperRatio = brightPaper / total;
    const edgeDensity = (sharpH + sharpV) / (total * 255);
    vec.push(skinRatio, waterRatio, paperRatio, edgeDensity);

    return {
      vec,
      pixels: d,
      width: S,
      height: S,
      skinRatio,
      waterRatio,
      paperRatio,
      edgeDensity
    };
  }

  async function ensureModel() {
    if (detector || gpuModel || net) return detector || gpuModel || net;
    if (!window.tf) {
      statusText = 'On-Phone Offline AI Ready';
      return null;
    }
    if (!loadPromise) {
      loadPromise = (async () => {
        // Priority 1: pretrained COCO-SSD detector (people + animals, zero training).
        if (window.cocoSsd) {
          try {
            detector = await window.cocoSsd.load({
              base: 'lite_mobilenet_v2',
              modelUrl: COCO_MODEL_URL
            });
            statusText = 'Pretrained Pond Guard AI';
            return detector;
          } catch (_) {
            // WebGL shader/context failure (weak GPU, too many contexts):
            // retry once on the CPU backend — slower, but detection still works.
            try {
              await window.tf.setBackend('cpu');
              detector = await window.cocoSsd.load({
                base: 'lite_mobilenet_v2',
                modelUrl: COCO_MODEL_URL
              });
              statusText = 'Pretrained Pond Guard AI (CPU)';
              return detector;
            } catch (_) {
              detector = null;
            }
          }
        }

        // Priority 2 (optional): a locally dropped 5-class trained TF.js model.
        // Off by default; enable with ?custommodel so a weak model cannot override the detector.
        if (USE_CUSTOM_5CLASS) {
          try {
            const lblRes = await fetch(LOCAL_GPU_LABELS_URL);
            if (lblRes.ok) {
              let m = null;
              try { m = await window.tf.loadGraphModel(LOCAL_GPU_MODEL_URL); } catch (_) {}
              if (!m) {
                try { m = await window.tf.loadLayersModel(LOCAL_GPU_MODEL_URL); } catch (_) {}
              }
              if (m) {
                gpuModel = m;
                gpuLabels = await lblRes.json();
                statusText = 'Trained 5-Class Model (Local)';
                try {
                  const inShape = gpuModel.inputs?.[0]?.shape;
                  const sz = (inShape && inShape[1] > 0) ? inShape[1] : 160;
                  window.tf.tidy(() => {
                    const t = window.tf.zeros([1, sz, sz, 3]);
                    let o;
                    try { o = gpuModel.predict(t); }
                    catch (_) { o = gpuModel.execute(t); }
                    const tensor = Array.isArray(o) ? o[0] : o;
                    tensor.dataSync();
                  });
                } catch (_) {}
                return gpuModel;
              }
            }
          } catch (_) {}
        }

        // Priority 3: MobileNet v2 semantic fallback when reachable
        if (window.mobilenet) {
          try {
            net = await Promise.race([
              window.mobilenet.load({ version: 2, alpha: 0.5 }),
              new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3500))
            ]);
            statusText = 'Neural + Offline AI Ready';
            return net;
          } catch (_) {}
        }
        statusText = 'On-Phone Offline AI Ready';
        return null;
      })();
    }
    return loadPromise;
  }

  function getNeuralEmbedding(imgEl) {
    if (!net || !window.tf) return null;
    try {
      return window.tf.tidy(() => Array.from(net.infer(imgEl, true).dataSync()));
    } catch { return null; }
  }

  async function trainExample(imgEl, label) {
    const feat = extractVisualFeatures(imgEl);
    await ensureModel();
    const neuralVec = getNeuralEmbedding(imgEl);

    const protos = loadPrototypes();
    const prev = protos[label];
    if (!prev) {
      protos[label] = { count: 1, cvVec: feat.vec, neuralVec };
    } else {
      const n = prev.count;
      const mergedCv = prev.cvVec.map((v, i) => (v * n + feat.vec[i]) / (n + 1));
      const mergedNeural = (prev.neuralVec && neuralVec)
        ? prev.neuralVec.map((v, i) => (v * n + neuralVec[i]) / (n + 1))
        : (neuralVec || prev.neuralVec || null);
      protos[label] = { count: n + 1, cvVec: mergedCv, neuralVec: mergedNeural };
    }
    savePrototypes(protos);
    return { ok: true, count: protos[label].count };
  }

  function clearTraining() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function getTrainedCounts() {
    const p = loadPrototypes();
    return {
      good_pond: p.good_pond?.count || 0,
      algae_bloom: p.algae_bloom?.count || 0,
      muddy_water: p.muddy_water?.count || 0,
      predator: p.predator?.count || 0,
      dead_fish_foam: p.dead_fish_foam?.count || 0,
      human: p.human?.count || 0,
      ignore_shadow: p.ignore_shadow?.count || 0
    };
  }

  function formatCustomLabel(key, pidgin) {
    if (key === 'dead_fish_foam') {
      return {
        category: 'DEAD_FOAM', validPond: true, tone: 'danger',
        label: pidgin ? 'Dead Fish or White Foam Dey Top Water!' : 'Floating Foam / Dead Fish Spotted!',
        action: pidgin ? 'Remove floating dirt sharp-sharp and reduce feed today.' : 'Surface foam or dead fish indicates rotting feed or high ammonia. Remove immediately.'
      };
    }
    if (key === 'predator') {
      return {
        category: 'ANIMAL', validPond: false, tone: 'danger',
        label: pidgin ? 'SHARP ALERT: Animal / Bird Dey Pond!' : 'Predator / Animal Detected at Pond!',
        action: pidgin ? 'Your trained phone AI catch bird or animal near pond! Chase am sharp-sharp.' : 'Matched your phone-trained Predator example. Check pond bank right away.'
      };
    }
    if (key === 'human') {
      return {
        category: 'HUMAN', validPond: false, tone: 'warn',
        label: pidgin ? 'Person Dey Pond Side!' : 'Human Detected at Pond',
        action: pidgin ? 'Your trained phone AI spot person near pond.' : 'Matched your custom phone-trained Human example.'
      };
    }
    if (key === 'algae_bloom') {
      return {
        category: 'ALGAE', validPond: true, tone: 'warn',
        label: pidgin ? 'Algae Too Much Inside Water' : 'Thick Algae Bloom',
        action: pidgin ? 'Your trained AI see thick algae. Change small water before night.' : 'Matched your custom phone-trained Algae Bloom water.'
      };
    }
    if (key === 'muddy_water') {
      return {
        category: 'MUDDY', validPond: true, tone: 'warn',
        label: pidgin ? 'Water Muddy / Dirty' : 'Muddy / Dirty Water',
        action: pidgin ? 'Your trained AI see muddy water. Check runoff.' : 'Matched your custom phone-trained Muddy Water sample.'
      };
    }
    if (key === 'ignore_shadow') {
      return {
        category: 'POND_WATER', validPond: true, tone: 'good',
        label: pidgin ? 'Normal Pond Shadow (No Wahala)' : 'Normal Pond Surface (Ignored)',
        action: pidgin ? 'Your AI know say na shadow or breeze, no be predator.' : 'Matched your safe pond shadow/reflection baseline.'
      };
    }
    return {
      category: 'GOOD_POND', validPond: true, tone: 'good',
      label: pidgin ? 'Good Healthy Pond Water' : 'Healthy Pond Water',
      action: pidgin ? 'Your trained AI confirm pond water fine well-well.' : 'Matched your custom phone-trained Healthy Pond water.'
    };
  }

  function formatGpuLabel(key, pidgin) {
    const base = formatCustomLabel(key, pidgin);
    const actions = {
      predator: pidgin
        ? 'Trained pond model catch bird or animal near pond. Chase am sharp-sharp.'
        : 'Trained pond model spotted an animal or bird near the pond. Check the bank right away.',
      human: pidgin
        ? 'Trained pond model spot person near pond.'
        : 'Trained pond model detected a person near the pond.',
      dead_fish_foam: pidgin
        ? 'Trained model see foam or dead fish for water top. Remove am and check ammonia.'
        : 'Trained model sees surface foam or dead fish. Remove it and check ammonia.',
      algae_bloom: pidgin
        ? 'Trained model see thick algae. Change small water before night.'
        : 'Trained model sees a thick algae bloom. Exchange part of the water before night.',
      muddy_water: pidgin
        ? 'Trained model see muddy water. Check runoff and settle am.'
        : 'Trained model sees muddy water. Check for runoff and let it settle.'
    };
    return { ...base, action: actions[key] || base.action };
  }

  function runGpuPrediction(imgEl) {
    if (!gpuModel || !window.tf) return null;
    const inShape = gpuModel.inputs?.[0]?.shape;
    const sz = (inShape && inShape[1] > 0) ? inShape[1] : 160;
    return window.tf.tidy(() => {
      const t = window.tf.browser.fromPixels(imgEl).resizeBilinear([sz, sz]).toFloat().expandDims(0);
      let out;
      try { out = gpuModel.predict(t); }
      catch (_) {
        try { out = gpuModel.execute(t); }
        catch (_) { out = gpuModel.execute({ keras_tensor_935: t }); }
      }
      const tensor = Array.isArray(out) ? out[0] : out;
      return Array.from(tensor.dataSync());
    });
  }

  async function classifyImage(imgEl, pidgin = false) {
    const feat = extractVisualFeatures(imgEl);
    lastDetections = [];
    await ensureModel();
    const waterLook = window.AquaAI.analyzeWaterLook(
      { pixels: feat.pixels, width: feat.width, height: feat.height }, pidgin);

    // 1. User's On-Phone Trained Prototypes (works 100% offline with CV vectors + Neural if cached)
    const protos = loadPrototypes();
    const neuralVec = getNeuralEmbedding(imgEl);
    let bestKey = null, bestSim = 0;
    for (const [k, entry] of Object.entries(protos)) {
      if (!entry) continue;
      let sim = 0;
      if (neuralVec && entry.neuralVec) sim = cosineSim(neuralVec, entry.neuralVec);
      else if (entry.cvVec) sim = cosineSim(feat.vec, entry.cvVec);
      if (sim > bestSim) { bestSim = sim; bestKey = k; }
    }
    const thresh = neuralVec ? 0.78 : 0.93;
    if (bestKey && bestSim >= thresh) {
      return { ...formatCustomLabel(bestKey, pidgin), confidence: Math.round(bestSim * 100), engine: 'Your Trained Phone AI' };
    }

    // 1.5 Pretrained COCO-SSD detector: people and animals, no training required.
    if (detector) {
      try {
        const dets = await detector.detect(imgEl, 8, 0.32);
        lastDetections = dets;
        const top = (list) => list.sort((a, b) => b.score - a.score)[0];
        const person = top(dets.filter(d => d.class === 'person' && d.score >= 0.45));
        if (person) {
          return {
            category: 'HUMAN', validPond: false, tone: 'warn',
            label: pidgin ? 'Person Dey Pond Side!' : 'Human Detected at Pond',
            action: pidgin
              ? 'Camera see person near pond. Check who dey there.'
              : 'Camera spotted a person near the pond. Check who is there.',
            confidence: Math.round(person.score * 100), engine: 'Pretrained Detector'
          };
        }
        const animal = top(dets.filter(d => COCO_ANIMALS.has(d.class) && d.score >= 0.45));
        if (animal) {
          return {
            category: 'ANIMAL', validPond: false, tone: 'danger',
            label: pidgin ? 'SHARP ALERT: Animal / Bird Dey Pond!' : 'Predator / Animal Detected at Pond!',
            action: pidgin
              ? `Pretrained AI see ${animal.class} near pond. Chase am sharp-sharp.`
              : `Pretrained AI spotted a ${animal.class} near the pond. Check the bank right away.`,
            confidence: Math.round(animal.score * 100), engine: 'Pretrained Detector'
          };
        }
        // Any confident non-pond object means this is not a close-up of pond water.
        const other = top(dets.filter(d =>
          d.class !== 'person' && !COCO_ANIMALS.has(d.class) &&
          !COCO_POND_OBJECTS.has(d.class) && d.score >= 0.62));
        if (other) {
          // Only reject as "not pond" when the water analyzer also disagrees.
          // White foam can look like a frisbee/plate, so real pond close-ups win.
          if (!waterLook.validPond) {
            return {
              category: 'NOT_POND', validPond: false, tone: 'warn',
              label: pidgin ? `No Be Pond! (${other.class})` : `Not a Pond Photo (Looks like ${other.class})`,
              action: pidgin
                ? 'Dis photo no be pond. Upload clear pond water picture.'
                : `Detected a ${other.class}, not pond water. Upload a clear pond close-up.`,
              confidence: Math.round(other.score * 100), engine: 'Pretrained Detector'
            };
          }
        }
      } catch (_) {}
    }

    // 1.6 Optional 5-class trained TF.js model (load with ?custommodel)
    if (gpuModel && window.tf && Array.isArray(gpuLabels)) {
      try {
        const probs = runGpuPrediction(imgEl);
        let bestIdx = 0;
        for (let i = 1; i < probs.length; i++) if (probs[i] > probs[bestIdx]) bestIdx = i;
        const lbl = gpuLabels[bestIdx] || '';
        const conf = Math.round((probs[bestIdx] || 0) * 100);

        // Confidence Guard: require >= 42% for GPU prediction, else fall back to Offline Water AI
        if (conf >= 42) {
          if (lbl.includes('pond_water') || lbl.includes('good_pond')) {
            const spec = waterLook;
            if (!spec.validPond) {
              return { ...spec, category: 'NOT_POND', confidence: conf, engine: 'Colab GPU + Water AI' };
            }
            return { ...spec, category: 'POND_WATER', confidence: conf, engine: 'Colab GPU + Water AI' };
          }
          const mapped = lbl.includes('predator') ? formatGpuLabel('predator', pidgin)
            : lbl.includes('dead') ? formatGpuLabel('dead_fish_foam', pidgin)
            : lbl.includes('human') ? formatGpuLabel('human', pidgin)
            : lbl.includes('algae') ? formatGpuLabel('algae_bloom', pidgin)
            : lbl.includes('muddy') ? formatGpuLabel('muddy_water', pidgin)
            : {
                category: 'NOT_POND', validPond: false, tone: 'warn',
                label: pidgin ? 'Dis Photo No Be Pond!' : 'Not a Fish Pond Photo',
                action: pidgin ? 'Colab GPU model confirm say dis no be pond water.' : 'Custom GPU model rejected non-pond image.'
              };
          return { ...mapped, confidence: conf, engine: 'Colab GPU Model' };
        }
      } catch (_) {}
    }

    // 2. Neural MobileNet classifier if online/cached
    if (net) {
      try {
        const preds = await net.classify(imgEl, 4);
        const top1 = preds[0];
        if (preds.some(p => p.probability > 0.14 && HUMAN_TERMS.some(t => p.className.toLowerCase().includes(t)))) {
          return {
            category: 'HUMAN', validPond: false, tone: 'warn',
            label: pidgin ? 'Person Dey Pond Side!' : 'Human Detected at Pond',
            action: pidgin ? `Camera see person (${top1.className.split(',')[0]}).` : `On-phone AI detected a person (${top1.className.split(',')[0]}).`,
            confidence: Math.round(top1.probability * 100), engine: 'MobileNet Phone AI'
          };
        }
        if (preds.some(p => p.probability > 0.18 && ANIMAL_TERMS.some(t => p.className.toLowerCase().includes(t)))) {
          return {
            category: 'ANIMAL', validPond: false, tone: 'warn',
            label: pidgin ? 'Bird / Animal Near Pond!' : 'Predator / Animal Near Pond',
            action: pidgin ? `AI spot animal (${top1.className.split(',')[0]}) near pond.` : `Spotted bird/animal (${top1.className.split(',')[0]}) near pond.`,
            confidence: Math.round(top1.probability * 100), engine: 'MobileNet Phone AI'
          };
        }
        const hasWater = preds.some(p => WATER_TERMS.some(t => p.className.toLowerCase().includes(t)));
        if (!hasWater && top1.probability >= 0.28) {
          const guess = top1.className.split(',')[0];
          return {
            category: 'NOT_POND', validPond: false, tone: 'warn',
            label: pidgin ? `No Be Pond! (${guess})` : `Not a Pond Photo (Looks like ${guess})`,
            action: pidgin ? 'Upload pond water or teach AI below.' : `Detected "${guess}". Upload pond water or tap Teach AI below.`,
            confidence: Math.round(top1.probability * 100), engine: 'MobileNet Phone AI'
          };
        }
      } catch (_) {}
    }

    // 3. Offline YCbCr Skin Human Detector (works with ZERO internet!)
    // Only used when the pretrained detector is unavailable: warm walls, wood and
    // coffee tones can look like skin, so a loaded COCO-SSD model is authoritative.
    if (!detector && feat.skinRatio > 0.22 && feat.waterRatio < 0.45) {
      return {
        category: 'HUMAN', validPond: false, tone: 'warn',
        label: pidgin ? 'Person / Hand Dey Camera!' : 'Human / Face Detected',
        action: pidgin ? 'Skin/person shape dey cover camera lens.' : 'Detected skin tones / person near the camera lens.',
        confidence: Math.min(95, Math.round(65 + feat.skinRatio * 90)),
        engine: 'Offline Phone AI'
      };
    }

    // 4. Water / Algae Spectral + Texture Classifier
    const spec = waterLook;
    const foam = spec.validPond && spec.tone === 'danger';
    return {
      category: !spec.validPond ? 'NOT_POND' : (foam ? 'DEAD_FOAM' : 'POND_WATER'),
      validPond: spec.validPond,
      tone: spec.tone,
      label: spec.label,
      action: spec.action,
      confidence: spec.score || 88,
      engine: 'Offline Water AI'
    };
  }

  return {
    ensureModel,
    classifyImage,
    getLastDetections: () => lastDetections,
    trainExample,
    clearTraining,
    getTrainedCounts,
    getStatus: () => statusText
  };
})();
