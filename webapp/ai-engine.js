/**
 * ELLA Pond AI Engine — Plain-Language Pond Intelligence
 * Uses ONLY real ELLA Pond hardware sensors:
 *  - Water Temperature (°C)
 *  - Water Level (Full / Low)
 *  - Underwater Sound (Fish splash energy & rhythm)
 *  - Camera Water Color (Greenness & clarity)
 *  - Pump & Battery Power (Running / On Battery / Power Out)
 */

window.AquaAI = (function () {
  const SPECIES = {
    catfish: { name: 'Catfish', tempMax: 32.0, tempMin: 23.0 },
    tilapia: { name: 'Tilapia', tempMax: 31.0, tempMin: 24.5 }
  };

  function mean(arr) {
    return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  }

  function std(arr, avg) {
    if (arr.length < 2) return 0.001;
    const m = avg !== undefined ? avg : mean(arr);
    const v = arr.reduce((s, x) => s + (x - m) ** 2, 0) / arr.length;
    return Math.max(Math.sqrt(v), 0.001);
  }

  // Computes an honest Oxygen Comfort Score (0-100%) from real sensors:
  // warmer water holds less O2, pump off cuts aeration, surface thrashing or stillness flags stress.
  function estimateComfort(pkt, speciesKey = 'catfish') {
    const sp = SPECIES[speciesKey] || SPECIES.catfish;
    const temp = Number(pkt.temp_c ?? 28);
    const pumpOn = Number(pkt.pump_current_a ?? 0) > 0.25 || pkt.grid_ok === 1;
    const waterFull = pkt.water_ok !== 0;
    const sound = Number(pkt.piezo_rms ?? 0.3);
    const bloom = Number(pkt.bloom_risk ?? 25);

    let score = 92;
    if (temp > sp.tempMax) score -= (temp - sp.tempMax) * 10;
    else if (temp > 29.5) score -= (temp - 29.5) * 4;
    if (!pumpOn) score -= 28;
    if (!waterFull) score -= 18;
    if (bloom > 60) score -= (bloom - 60) * 0.45;
    if (sound > 0.85 && !pumpOn) score -= 16; // frantic surface gasping during power cut
    return Math.max(8, Math.min(99, Math.round(score)));
  }

  // 1. Multi-Sensor Change & Fault Check
  function detectChanges(history, latest) {
    const win = history.slice(-20);
    const warnings = [];
    if (win.length >= 6) {
      const checks = [
        { key: 'temp_c', name: 'Water warmth', unit: '°C' },
        { key: 'piezo_rms', name: 'Pond sound', unit: '' },
        { key: 'pump_current_a', name: 'Pump power', unit: 'A' }
      ];
      for (const c of checks) {
        const vals = win.map(r => Number(r[c.key] ?? 0));
        const avg = mean(vals);
        const sd = std(vals, avg);
        const cur = Number(latest[c.key] ?? 0);
        if (Math.abs(cur - avg) / sd >= 2.4 && Math.abs(cur - avg) > 0.25) {
          warnings.push({
            sensor: c.name,
            detail: cur > avg ? `Suddenly higher than usual` : `Suddenly lower than usual`
          });
        }
      }
    }
    return warnings;
  }

  // 2. Fish Activity from Pond Sound
  function classifyFishSound(latest, pidgin = false) {
    const rms = Number(latest.piezo_rms ?? 0);
    const zcr = Number(latest.piezo_zcr ?? 0);
    const pumpOff = !latest.grid_ok && Number(latest.pump_current_a ?? 0) < 0.2;

    if (pumpOff && rms > 0.55) {
      return {
        label: pidgin ? 'Fish Dey Strugle for Top' : 'Gasping Near Surface',
        shortLabel: pidgin ? 'Gasping' : 'Needs Air',
        tone: 'danger',
        note: pidgin
          ? 'Fish dey jump for top because air no plenty.'
          : 'Loud surface splashing while pump is off — fish need air.'
      };
    }
    if (rms > 0.62 && zcr >= 0.35 && zcr <= 0.78) {
      return {
        label: pidgin ? 'Fish Dey Chop Fast' : 'Eating Strongly',
        shortLabel: pidgin ? 'Eating Fast' : 'Eating Well',
        tone: 'good',
        note: pidgin
          ? 'Chop sound strong well-well. Feed them normal.'
          : 'Healthy feeding splashes. Safe to give full ration.'
      };
    }
    if (rms > 0.32 && zcr >= 0.25) {
      return {
        label: pidgin ? 'Fish Dey Chop Small-Small' : 'Calm / Light Feeding',
        shortLabel: pidgin ? 'Calm' : 'Normal',
        tone: 'good',
        note: pidgin
          ? 'Fish dey move small-small inside water.'
          : 'Steady movement. Watch for 5 mins before adding extra feed.'
      };
    }
    if (rms > 0.24 && (zcr < 0.25 || zcr > 0.8)) {
      return {
        label: pidgin ? 'Rain or Pump Noise' : 'Pump / Rain Sound',
        shortLabel: pidgin ? 'Pump Noise' : 'Steady',
        tone: 'neutral',
        note: pidgin
          ? 'Na pump or rain noise, no be fish wahala.'
          : 'Water movement from pump or rainfall.'
      };
    }
    return {
      label: pidgin ? 'Pond Quiet' : 'Very Quiet',
      shortLabel: pidgin ? 'Quiet' : 'Quiet',
      tone: 'warn',
      note: pidgin
        ? 'Pond too quiet. Hold feed first make food no waste.'
        : 'Fish are resting or not eating right now. Wait before feeding.'
    };
  }

  // 3. Next 6 Hours Oxygen Comfort Estimate
  function forecastComfort(history, speciesKey = 'catfish') {
    const recent = history.slice(-10);
    if (recent.length < 2) return { points: [], minComfort: 80, riskLevel: 'good' };

    const scores = recent.map(r => estimateComfort(r, speciesKey));
    const cur = scores[scores.length - 1];
    const slope = (cur - scores[0]) / Math.max(1, scores.length - 1);

    const points = [];
    let minComfort = cur;
    for (let h = 1; h <= 6; h++) {
      const pred = Math.max(8, Math.min(99, Math.round(cur + slope * h * 1.15 - (slope < 0 ? 2.5 * h : 0))));
      if (pred < minComfort) minComfort = pred;
      points.push({ hour: `+${h}h`, comfort: pred });
    }

    const riskLevel = minComfort <= 42 ? 'danger' : minComfort <= 68 ? 'warn' : 'good';
    return { points, minComfort, riskLevel };
  }

  // 4. Strict Pond Photo Validator + Water Color & Clarity Analyzer
  // Rejects random photos (rooms, concrete, desks, sky, people, docs) and passes genuine pond surfaces.
  function analyzeWaterLook(input, pidgin = false) {
    if (input && input.pixels) {
      const d = input.pixels;
      const w = input.width, h = input.height;
      let total = 0, truePondPx = 0, neutralGrayOrDoc = 0, nonWaterColor = 0, sharpManMadeEdges = 0;
      let sumR = 0, sumG = 0, sumB = 0, foamPx = 0;
      const gridN = 6;
      const foamCells = new Array(gridN * gridN).fill(0);
      const cellTotals = new Array(gridN * gridN).fill(0);

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          sumR += r; sumG += g; sumB += b;
          total++;

          const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
          const bright = (r + g + b) / 3;
          const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
          const chroma = maxC - minC;

          const cell = Math.min(gridN - 1, Math.floor(y / h * gridN)) * gridN +
            Math.min(gridN - 1, Math.floor(x / w * gridN));
          cellTotals[cell]++;
          // White/cream floating foam: bright and low-chroma, but not a pure blown-out highlight.
          if (chroma <= 24 && sat <= 0.16 && bright >= 168 && bright <= 246) {
            foamPx++;
            foamCells[cell]++;
          }

          // Neutral gray walls, cement, overcast bright UI, dark silhouettes (low chroma isn't pond water)
          if (chroma < 12 || bright > 218 || bright < 22) neutralGrayOrDoc++;

          // Blue sky/plastic/jeans, strong skin/pink/orange/purple, or vivid neon botanical green
          // Real sky/plastic blue only: blue must dominate green. Teal/olive pond water has b close to g.
          const isBlue = b > g + 10;
          const isRedSkin = r > g + 20 && r > b + 20;
          const isNeonPlant = g > r + 42 && sat > 0.58;
          if (isBlue || isRedSkin || isNeonPlant) nonWaterColor++;

          // Genuine pond surface spectrum: olive/algae green (g dominant over b by >= 10, moderate chroma)
          // or muddy brownish-ochre water (r slightly > g >= b + 10, moderate saturation)
          const isOliveOrAlgae = g >= r * 0.90 && g > b + 10 && bright >= 30 && bright <= 195 && chroma >= 12 && !isNeonPlant;
          const isMuddyPond = r >= g && r <= g + 22 && g > b + 10 && bright >= 35 && bright <= 165 && sat >= 0.14 && sat <= 0.52;
          if (isOliveOrAlgae || isMuddyPond) truePondPx++;

          if (x > 0 && y > 0) {
            const left = (d[i - 4] + d[i - 3] + d[i - 2]) / 3;
            const up = (d[((y - 1) * w + x) * 4] + d[((y - 1) * w + x) * 4 + 1] + d[((y - 1) * w + x) * 4 + 2]) / 3;
            if (Math.abs(bright - left) > 36 || Math.abs(bright - up) > 32) sharpManMadeEdges++;
          }
        }
      }

      const pondRatio = truePondPx / total;
      const grayDocRatio = neutralGrayOrDoc / total;
      const badColorRatio = nonWaterColor / total;
      const sharpEdgeRatio = sharpManMadeEdges / total;
      const foamRatio = foamPx / total;
      const foamBlocks = foamCells.reduce((n, c, i) =>
        n + (cellTotals[i] && c / cellTotals[i] >= 0.45 ? 1 : 0), 0);

      const avgBright = (sumR + sumG + sumB) / (3 * total);
      const avgG = sumG / total, avgR = sumR / total, avgB = sumB / total;
      // Dark, still water is a normal night/evening pond shot; do not reject it as "not pond".
      const darkWater = avgBright < 82 && avgG >= avgR * 0.82 && avgB <= avgG + 22;

      if (pondRatio < 0.24 || grayDocRatio > 0.52 || badColorRatio > 0.42 || sharpEdgeRatio > 0.26) {
        if (darkWater && grayDocRatio <= 0.45 && foamBlocks < 6) {
          return {
            validPond: true,
            label: pidgin ? 'Water Muddy / Dirty' : 'Dark or Muddy Water',
            action: pidgin
              ? 'Water dark or dirty. Check leftover feed and flush bottom waste small.'
              : 'Water looks dark or muddy. Check for leftover feed at the bottom and flush some water.',
            tone: 'warn',
            score: 55
          };
        }
        return {
          validPond: false,
          label: pidgin ? 'Dis Photo No Be Pond!' : 'Not a Fish Pond Photo',
          action: pidgin
            ? 'Dis picture no look like fish pond water. Snap close picture of the pond water or teach AI below.'
            : 'This picture does not look like pond water. Upload a clear close-up of the pond or train it below.',
          tone: 'warn',
          score: 0
        };
      }

      // Foam must sit on a clearly water-dominated frame: bright hazy skies, bokeh
      // leaves and pale road surfaces also score as low-chroma "foam" patches.
      if (foamRatio >= 0.05 && foamRatio <= 0.38 && foamBlocks >= 3 &&
        pondRatio >= 0.55 && grayDocRatio <= 0.30) {
        return {
          validPond: true,
          label: pidgin ? 'Foam or Dead Fish Dey Float!' : 'Floating Foam / Dead Fish Spotted!',
          action: pidgin
            ? 'White foam dey top water. Remove am sharp-sharp, stop feed small, and check ammonia.'
            : 'White foam on the surface. Remove it, pause feeding, and check ammonia before the next feed.',
          tone: 'danger',
          score: Math.min(92, Math.round(64 + foamRatio * 120))
        };
      }

      input = { r: sumR / total, g: sumG / total, b: sumB / total };
    }

    const r = input?.r ?? 46;
    const g = input?.g ?? 128;
    const b = input?.b ?? 118;
    const total = Math.max(1, r + g + b);
    const greenness = (g - (r + b) / 2) / total;
    const brightness = total / 3;
    const brown = r > b + 30 && r >= g - 4;

    if (greenness > 0.20 || (g > 136 && greenness > 0.14)) {
      return {
        validPond: true,
        label: pidgin ? 'Algae Too Much Inside Water' : 'Too Green (Algae)',
        action: pidgin
          ? 'Water don green too much. Change small water before night.'
          : 'Thick green algae can drain oxygen tonight. Refresh 25% of pond water.',
        tone: 'warn',
        score: Math.min(96, Math.round(62 + greenness * 160))
      };
    }
    if ((brightness < 82 && r >= b) || (brown && brightness < 150)) {
      return {
        validPond: true,
        label: pidgin ? 'Water Muddy / Dirty' : 'Dark or Muddy Water',
        action: pidgin
          ? 'Water look dirty. Flush bottom waste small.'
          : 'Water looks dark or muddy. Check for leftover feed at the bottom.',
        tone: 'warn',
        score: 58
      };
    }
    return {
      validPond: true,
      label: pidgin ? 'Clean Healthy Green' : 'Healthy Pond Green',
      action: pidgin
        ? 'Water color fine well-well for fish.'
        : 'Water clarity looks healthy for fish.',
      tone: 'good',
      score: Math.max(12, Math.round(24 + greenness * 70))
    };
  }

  // 5. Plain-Language Pond Verdict & Action Steps
  function buildAdvisor(latest, sound, forecast, waterLook, speciesKey, pidgin = false) {
    const sp = SPECIES[speciesKey] || SPECIES.catfish;
    const temp = Number(latest.temp_c ?? 28);
    const waterFull = latest.water_ok !== 0;
    const pumpOn = Number(latest.pump_current_a ?? 0) > 0.25 || latest.grid_ok === 1;
    const comfortNow = estimateComfort(latest, speciesKey);
    const steps = [];

    if (!pumpOn && comfortNow < 65) {
      steps.push(pidgin
        ? 'Light no dey and air dey drop. On solar pump or generator now.'
        : 'Power is out and pond comfort is dropping. Turn on backup air or generator.');
    }
    if (!waterFull) {
      steps.push(pidgin
        ? 'Water level don go down. Add fresh water make pond full.'
        : 'Water level is low. Top up the pond so the fish do not overheat.');
    }
    if (temp > sp.tempMax) {
      steps.push(pidgin
        ? `Water too hot (${temp.toFixed(1)}°C). Add cool fresh water or shade pond.`
        : `Water is too warm (${temp.toFixed(1)}°C) for ${sp.name}. Add cool water or shade.`);
    }
    if (waterLook.tone === 'warn') {
      steps.push(waterLook.action);
    }
    if (sound.tone === 'danger' || sound.tone === 'warn') {
      steps.push(sound.note);
    }

    let headline = pidgin ? 'Your pond dey healthy. Feed them normal.' : 'Your pond is healthy. Feed normally.';
    let tone = 'good';

    if (forecast.riskLevel === 'danger' || (!pumpOn && sound.tone === 'danger')) {
      headline = pidgin ? 'Emergency: Fish need fresh air right now.' : 'Action needed: Turn on aeration now.';
      tone = 'danger';
    } else if (steps.length > 0) {
      headline = pidgin ? 'Small issue dey. Check pond below.' : 'Heads up: One check needs your attention.';
      tone = 'warn';
    }

    if (steps.length === 0) {
      steps.push(pidgin
        ? 'Water warmth, water level, and fish eating all correct. Keep normal schedule.'
        : `Water warmth (${temp.toFixed(1)}°C), water level, and fish activity all look good.`);
    }

    return { headline, tone, comfortNow, steps };
  }

  return {
    estimateComfort,
    detectChanges,
    classifyFishSound,
    forecastComfort,
    analyzeWaterLook,
    buildAdvisor
  };
})();
