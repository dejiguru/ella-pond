#ifndef TINYML_POND_H
#define TINYML_POND_H

#include <Arduino.h>

/**
 * @brief Pond behavioral & health states inferred on-device without cloud/Wi-Fi.
 */
enum PondMlState : uint8_t {
  ML_STATE_NORMAL = 0,
  ML_STATE_FEEDING_ACTIVE = 1,
  ML_STATE_STRESS_PANIC = 2,
  ML_STATE_HYPOXIA_OR_FAULT = 3
};

/**
 * @brief Raw & derived sensor features fed into the on-device TinyML classifier.
 */
struct PondMlFeatures {
  int   piezoPeakToPeak;   // 120ms burst max - min (0..4095)
  float piezoRms;          // 120ms burst RMS around mean
  int   piezoImpulses;     // Zero-crossing / splash impulse count
  float tempC;             // DS18B20 temperature (C)
  float tempDeltaC;        // Rate of change vs previous reading (C)
  bool  waterLow;          // Float switch debounced state
  bool  pumpRunning;       // CT clamp pump state
  float battV;             // Battery voltage
  float camMotionPct;      // Camera surface motion % (0 if cam unavailable)
  bool  camAvailable;      // Whether camera is healthy and active
};

/**
 * @brief Inference output from the on-device TinyML model.
 */
struct PondMlResult {
  PondMlState state;
  uint8_t     confidencePct; // 0..100
  float       anomalyScore;  // 0.0..1.0+ (Z-score + rule fusion)
  bool        shouldAlert;   // True if state warrants an SMS/MQTT alert
  const char* stateLabel;    // Short ASCII label for telemetry/UI
};

class PondTinyMl {
public:
  PondTinyMl();

  /**
   * @brief Run feature normalization, rolling baseline update, and linear-softmax
   *        TinyML classification + anomaly scoring.
   */
  PondMlResult infer(const PondMlFeatures& f);

  /**
   * @brief Format a concise Pidgin or English SMS alert for the given ML result.
   */
  static void formatSmsAlert(const PondMlResult& res, const PondMlFeatures& f,
                             bool usePidgin, char* outBuf, size_t outLen);

  static const char* stateToString(PondMlState s);

private:
  float _piezoEmaMean;
  float _piezoEmaVar;
  uint32_t _sampleCount;
  uint32_t _lastAlertMs[4];
};

#endif // TINYML_POND_H
