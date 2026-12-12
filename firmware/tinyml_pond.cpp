#include "tinyml_pond.h"
#include <math.h>
#include <stdio.h>

namespace {
// Feature vector: [piezo_norm, rms_norm, impulse_norm, temp_stress, water_low, pump_off, cam_motion]
constexpr int NUM_FEATURES = 7;
constexpr int NUM_CLASSES  = 4;
constexpr uint32_t ML_ALERT_COOLDOWN_MS = 300000UL; // 5 min per-class cooldown

// Pre-trained linear-softmax weights for Nigerian catfish/tilapia pond telemetry
// Classes: 0=NORMAL, 1=FEEDING_ACTIVE, 2=STRESS_PANIC, 3=HYPOXIA_OR_FAULT
const float kWeights[NUM_CLASSES][NUM_FEATURES] = {
  // piezo   rms     imp    tempS   wLow    pOff    cam
  { -1.20f, -1.00f, -0.80f, -1.10f, -2.50f, -1.80f, -0.40f }, // NORMAL
  {  1.45f,  1.20f,  1.10f, -0.40f, -1.50f, -0.80f,  1.60f }, // FEEDING_ACTIVE
  {  2.40f,  2.10f,  2.20f,  1.30f,  0.40f,  0.60f,  0.90f }, // STRESS_PANIC
  { -0.40f, -0.30f, -0.20f,  2.20f,  2.80f,  2.60f, -0.30f }  // HYPOXIA_OR_FAULT
};

const float kBias[NUM_CLASSES] = { 1.60f, -1.10f, -2.80f, -2.20f };

float clampf(float v, float lo, float hi) {
  if (v < lo) return lo;
  if (v > hi) return hi;
  return v;
}
} // namespace

PondTinyMl::PondTinyMl()
  : _piezoEmaMean(120.0f), _piezoEmaVar(2500.0f), _sampleCount(0) {
  for (int i = 0; i < NUM_CLASSES; ++i) {
    _lastAlertMs[i] = 0;
  }
}

const char* PondTinyMl::stateToString(PondMlState s) {
  switch (s) {
    case ML_STATE_NORMAL:          return "NORMAL";
    case ML_STATE_FEEDING_ACTIVE:  return "FEEDING";
    case ML_STATE_STRESS_PANIC:    return "PANIC";
    case ML_STATE_HYPOXIA_OR_FAULT:return "HYPOXIA";
    default:                       return "UNKNOWN";
  }
}

PondMlResult PondTinyMl::infer(const PondMlFeatures& f) {
  // 1. Update rolling EMA baseline for piezo ambient noise (slowly adapts to pond)
  const float alpha = (_sampleCount < 20) ? 0.15f : 0.02f;
  float diff = (float)f.piezoPeakToPeak - _piezoEmaMean;
  _piezoEmaMean += alpha * diff;
  _piezoEmaVar = (1.0f - alpha) * _piezoEmaVar + alpha * (diff * diff);
  if (_piezoEmaVar < 400.0f) _piezoEmaVar = 400.0f;
  _sampleCount++;

  float piezoStd = sqrtf(_piezoEmaVar);
  float piezoZ = clampf(((float)f.piezoPeakToPeak - _piezoEmaMean) / piezoStd, -2.0f, 6.0f);

  // 2. Normalize features to ~[0, 3] range
  float x[NUM_FEATURES];
  x[0] = clampf((float)f.piezoPeakToPeak / 500.0f, 0.0f, 4.0f);
  x[1] = clampf(f.piezoRms / 180.0f, 0.0f, 4.0f);
  x[2] = clampf((float)f.piezoImpulses / 18.0f, 0.0f, 4.0f);

  // Thermal stress: optimal catfish/tilapia range ~25-31C
  float tempStress = 0.0f;
  if (f.tempC > 32.0f) tempStress = (f.tempC - 32.0f) * 0.5f;
  else if (f.tempC < 22.0f) tempStress = (22.0f - f.tempC) * 0.5f;
  tempStress += clampf(fabsf(f.tempDeltaC) * 0.8f, 0.0f, 1.5f);
  x[3] = clampf(tempStress, 0.0f, 3.0f);

  x[4] = f.waterLow ? 1.0f : 0.0f;
  x[5] = f.pumpRunning ? 0.0f : 1.0f;
  x[6] = f.camAvailable ? clampf(f.camMotionPct / 10.0f, 0.0f, 2.5f) : 0.0f;

  // 3. Linear logits + numerically stable softmax
  float logits[NUM_CLASSES];
  float maxLogit = -1e9f;
  for (int c = 0; c < NUM_CLASSES; ++c) {
    float sum = kBias[c];
    for (int j = 0; j < NUM_FEATURES; ++j) {
      sum += kWeights[c][j] * x[j];
    }
    logits[c] = sum;
    if (sum > maxLogit) maxLogit = sum;
  }

  float expSum = 0.0f;
  float probs[NUM_CLASSES];
  for (int c = 0; c < NUM_CLASSES; ++c) {
    probs[c] = expf(logits[c] - maxLogit);
    expSum += probs[c];
  }

  int bestClass = 0;
  float bestProb = 0.0f;
  for (int c = 0; c < NUM_CLASSES; ++c) {
    probs[c] /= (expSum > 0.0f ? expSum : 1.0f);
    if (probs[c] > bestProb) {
      bestProb = probs[c];
      bestClass = c;
    }
  }

  // 4. Anomaly score combines acoustic Z-score + thermal/water/pump risk
  float anomaly = clampf(0.18f * fmaxf(0.0f, piezoZ) + 0.25f * x[3] +
                         0.35f * x[4] + 0.25f * x[5], 0.0f, 2.0f);

  PondMlState st = static_cast<PondMlState>(bestClass);
  bool shouldAlert = false;
  if (st == ML_STATE_STRESS_PANIC || st == ML_STATE_HYPOXIA_OR_FAULT) {
    uint32_t now = millis();
    if (_lastAlertMs[bestClass] == 0 || (now - _lastAlertMs[bestClass]) > ML_ALERT_COOLDOWN_MS) {
      _lastAlertMs[bestClass] = now;
      shouldAlert = true;
    }
  }

  PondMlResult res;
  res.state = st;
  res.confidencePct = (uint8_t)clampf(bestProb * 100.0f, 0.0f, 100.0f);
  res.anomalyScore = anomaly;
  res.shouldAlert = shouldAlert;
  res.stateLabel = stateToString(st);
  return res;
}

void PondTinyMl::formatSmsAlert(const PondMlResult& res, const PondMlFeatures& f,
                                bool usePidgin, char* outBuf, size_t outLen) {
  if (!outBuf || outLen == 0) return;
  if (res.state == ML_STATE_STRESS_PANIC) {
    snprintf(outBuf, outLen,
      usePidgin
        ? "ML ALERT Pond 1: Fish dey jump/scatter (%u%%)! Temp %.1fC, Piezo %d. Check pond sharp!"
        : "ML ALERT Pond 1: Fish panic/thrashing (%u%%)! Temp %.1fC, Piezo %d. Inspect pond.",
      res.confidencePct, f.tempC, f.piezoPeakToPeak);
  } else if (res.state == ML_STATE_HYPOXIA_OR_FAULT) {
    snprintf(outBuf, outLen,
      usePidgin
        ? "ML ALERT Pond 1: Oxygen/Water risk (%u%%)! Temp %.1fC Pump:%s Water:%s Batt:%.1fV"
        : "ML ALERT Pond 1: Hypoxia/Fault risk (%u%%)! Temp %.1fC Pump:%s Water:%s Batt:%.1fV",
      res.confidencePct, f.tempC,
      f.pumpRunning ? "ON" : "OFF",
      f.waterLow ? "LOW" : "OK",
      f.battV);
  } else {
    snprintf(outBuf, outLen, "Pond 1 ML: %s (%u%%) Temp %.1fC",
             res.stateLabel, res.confidencePct, f.tempC);
  }
}
