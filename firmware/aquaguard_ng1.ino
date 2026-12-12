/*
 * =========================================================================
 *  AQUAGUARD NG-1 ("THE PEBBLE") — Field-Hardened Dual-Core Firmware v2.0
 *  Target MCU:  ESP32-S3 N16R8 CAM (OV3660/OV2640, 16MB Flash, 8MB PSRAM)
 *  Comms:       SIM800L Blue EVB -> 2G GPRS MQTT + N0 Missed-Call / SMS
 *               + Incoming SMS Commands (STATUS / AIR ON / AIR OFF / SNAP)
 *               + Local Wi-Fi AP Web App + Settings (http://192.168.4.1)
 *
 *  Upgrades in v2.0:
 *    1. Incoming SMS command parsing (works with zero mobile data!)
 *    2. Feeding-window appetite-drop alert (Piezo + Camera fusion)
 *    3. 5-minute rolling blobPrev refresh (stops false dead-fish alerts)
 *    4. Flash-saved Preferences editable right inside http://192.168.4.1
 *    5. Exponential GPRS retry backoff (1m -> 5m -> 15m)
 *    6. Daily Nigeria USSD airtime balance check (*310#, warns < N200)
 *    7. Low-battery survival mode (< 6.2V shuts Wi-Fi + camera to save SMS/relay)
 *    8. v2.1 AP+STA: own Wi-Fi AP at the pond PLUS house-WiFi station to cloud MQTT.
 *       Set Modem=0 in settings for a Wi-Fi-only Lite unit (no SIM800L needed).
 *    9. v2.2 NTP clock, feeding-window appetite peaks, event-driven publishing,
 *       SD store-and-forward queue, HTTP cloud relay (+piggyback commands),
 *       snapshot upload, self-test + CT calibration endpoints, alert gallery,
 *       log download, daily water-colour trend, adaptive sampling, OTA updates.
 *
 *  Required Arduino Libraries:
 *    - OneWire | DallasTemperature | TinyGSM | PubSubClient
 *  Board Settings:
 *    - ESP32S3 Dev Module | PSRAM: OPI PSRAM | Flash: 16MB | Huge APP
 * =========================================================================
 */

#define TINY_GSM_MODEM_SIM800
#define TINY_GSM_RX_BUFFER 512

#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <Preferences.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <TinyGsmClient.h>
#include <PubSubClient.h>
#include <esp_task_wdt.h>
#include "esp_camera.h"
#include "SD_MMC.h"
#include <ArduinoOTA.h>
#include <HTTPClient.h>
#include <time.h>
#include "tinyml_pond.h"

// ======================= DEFAULTS (Overridden by Flash Preferences) =======================
const char* DEVICE_ID      = "ng1_pond_01";
const char* MQTT_BROKER    = "broker.hivemq.com";   // Replace with private broker for production!
const int   MQTT_PORT      = 1883;
const char* MQTT_USER      = "";
const char* MQTT_PASS      = "";
const char* AP_SSID        = "AquaGuard-Pond1";
const char* AP_PASS        = "12345678";
const bool  USE_PIDGIN_SMS = true;

String cfgPhone    = "+2348000000000";
String cfgApn      = "web.gprs.mtnnigeria.net"; // MTN | Airtel: internet.ng.airtel.com | Glo: gloflat
int    cfgCtThresh = 120;
int    cfgFeed1Hr  = 7;   // 7:00 AM feeding window
int    cfgFeed2Hr  = 17;  // 5:00 PM feeding window
// AP+STA / cloud settings (editable at http://192.168.4.1, saved to flash)
String cfgStaSsid  = "";              // farmhouse Wi-Fi SSID (empty = AP only, local use)
String cfgStaPass  = "";
String cfgBroker   = MQTT_BROKER;     // MQTT broker used over house Wi-Fi (and GPRS fallback)
String cfgMqttUser = "";
String cfgMqttPass = "";
int    cfgMqttIntervalSec = 60;       // telemetry publish interval (Lite units: raise to 900)
bool   cfgUseModem   = true;          // false = Wi-Fi-only Lite unit: SIM800L code paths skipped
String cfgRelayUrl   = "";            // optional HTTP relay e.g. http://192.168.1.50:8080 (blank = MQTT only)
String cfgApPass     = "";            // AP password override (blank = default AP_PASS); CHANGE IT in production!

String TOPIC_TELEMETRY = String("aquaguard/") + DEVICE_ID + "/telemetry";
String TOPIC_ALERT     = String("aquaguard/") + DEVICE_ID + "/alert";
String TOPIC_CMD       = String("aquaguard/") + DEVICE_ID + "/cmd";

// Thresholds
const uint32_t OUTAGE_DELAY_MS     = 180000;  // 3 min outage -> backup air
const uint32_t FLOAT_DELAY_MS      = 5000;    // 5 s debounce -> low-water leak
const float    TEMP_HIGH_C         = 34.0f;
const float    TEMP_LOW_C          = 20.0f;
// Battery thresholds default to a 2S Li-ion pack (6.0-8.4V). For a 12V lead-acid
// battery, override at build time, e.g. -DBATT_MIN_V=10.5f -DBATT_MAX_V=14.4f
// -DBATT_LOW_V=12.0f -DBATT_SURVIVAL_V=11.4f (and check the divider module ratio).
#ifndef BATT_LOW_V
#define BATT_LOW_V 6.50f
#endif
#ifndef BATT_SURVIVAL_V
#define BATT_SURVIVAL_V 6.20f   // Auto-shut Wi-Fi + Cam to save relay/SMS
#endif
#ifndef BATT_MIN_V
#define BATT_MIN_V 6.00f
#endif
#ifndef BATT_MAX_V
#define BATT_MAX_V 8.40f
#endif
const int      PIEZO_FEED_MIN      = 260;     // Expected acoustic energy during feeding
const int      PIEZO_PANIC_THRESH  = 1100;
const float    CAM_FEED_MIN_PCT    = 4.0f;    // Expected surface motion % during feeding
const float    AIRTIME_MIN_NGN     = 200.0f;
const uint32_t MQTT_INTERVAL_MS    = 60000;
const uint32_t SMS_COOLDOWN_MS     = 300000;
const uint32_t BLOB_REFRESH_MS     = 300000;  // 5 min rolling refresh
const uint32_t SMS_POLL_MS         = 15000;   // Check incoming SMS every 15s
const uint32_t USSD_INTERVAL_MS    = 86400000UL; // Check *310# daily

// ======================= PIN MAP =======================
#define PIN_PIEZO_ADC   1
#define PIN_CT_ADC      2
// Board-specific overrides: add -DPIN_FLOAT_SW=.. etc. in Arduino IDE build flags.
// WARNING: GPIO19/20 are ESP32-S3 native USB (D-/D+) and GPIO3 is a strapping pin.
// On boards where USB-C programming matters, move float/relay/battery-sense to
// free non-strapping GPIOs exposed by your exact board variant.
#ifndef PIN_BATT_ADC
#define PIN_BATT_ADC    3
#endif
#ifndef PIN_FLOAT_SW
#define PIN_FLOAT_SW    19
#endif
#ifndef PIN_RELAY_AIR
#define PIN_RELAY_AIR   20
#endif
#ifndef RELAY_ACTIVE_LOW
#define RELAY_ACTIVE_LOW 0   // set 1 if your relay module turns ON when IN is LOW (common)
#endif
#define PIN_DS18B20     21
#define PIN_LED_RED     41
#define PIN_FLASH_LED   42
#define PIN_SIM_TX      43
#define PIN_SIM_RX      44
#define PIN_LED_GREEN   45
#define PIN_LED_AMBER   46

// ESP32-S3 N16R8 CAM Camera Pins (verify on your PCB!)
#define PWDN_GPIO_NUM   -1
#define RESET_GPIO_NUM  -1
#define XCLK_GPIO_NUM   15
#define SIOD_GPIO_NUM   4
#define SIOC_GPIO_NUM   5
#define Y9_GPIO_NUM     16
#define Y8_GPIO_NUM     17
#define Y7_GPIO_NUM     18
#define Y6_GPIO_NUM     12
#define Y5_GPIO_NUM     10
#define Y4_GPIO_NUM     8
#define Y3_GPIO_NUM     9
#define Y2_GPIO_NUM     11
#define VSYNC_GPIO_NUM  6
#define HREF_GPIO_NUM   7
#define PCLK_GPIO_NUM   13

// ======================= OBJECTS & STATE =======================
Preferences prefs;
OneWire oneWire(PIN_DS18B20);
DallasTemperature tempSensor(&oneWire);
HardwareSerial simSerial(1);
TinyGsm modem(simSerial);
TinyGsmClient gsmClient(modem);
PubSubClient mqtt(gsmClient);       // GPRS path (Pro units with modem)
WiFiClient wifiClient;
WiFiClient httpWifiClient;          // separate client for HTTP relay: sharing one would break MQTT
PubSubClient mqttWifi(wifiClient);  // farmhouse-WiFi -> cloud path (Lite + Pro)

bool staConnected() { return WiFi.status() == WL_CONNECTED; }
const char* apPass() { return cfgApPass.length() ? cfgApPass.c_str() : AP_PASS; }
WebServer server(80);

struct PondTelemetry {
  float    tempC          = 28.0f;
  float    battV          = 8.0f;
  int      battPct        = 80;
  int      ctEnergy       = 0;
  int      piezoEnergy    = 0;
  float    camMotionPct   = 0.0f;
  int      stillBlobCount = 0;
  int      rssi           = -99;
  float    airtimeNgn     = -1.0f;
  bool     pumpRunning    = true;
  bool     waterLow       = false;
  bool     backupAirOn    = false;
  bool     manualAirLock  = false;
  bool     survivalMode   = false;
  bool     gprsConnected  = false;
  bool     mqttConnected  = false;
  bool     alertActive    = false;
  bool     camHealthy     = false;
  bool     predatorAlert  = false;
  bool     rainDetected   = false;
  bool     airPumpFault   = false;
  float    battHoursLeft  = 11.5f;
  uint8_t  feedSatiation  = 100;
  float    waterGreenPct  = 0.0f;   // % green-dominant pixels in latest colour snapshot
  uint32_t outageCount    = 0;
  uint32_t alertSnapId    = 0;
  uint8_t  mlConf         = 0;
  float    mlScore        = 0.0f;
  String   mlState        = "NORMAL";
  String   lastAlert      = "System OK";
} telemetry;

struct AlertEvent {
  char text[160];
  bool urgentCall;
  bool flashSnap;
};
QueueHandle_t alertQueue;
SemaphoreHandle_t camMutex = nullptr;

bool     sdReady        = false;
bool     camReady       = false;
bool     wifiActive     = true;
uint8_t* prevGray       = nullptr;
uint8_t* blobPrev       = nullptr;
int      grayW          = 320;
int      grayH          = 240;
uint8_t  camFailCount   = 0;
uint32_t lastCamRetryMs = 0;
PondTinyMl pondMl;

uint32_t lastSmsSentMs   = 0;
uint32_t lastBlobRefresh = 0;
uint32_t lastPredAlertMs = 0;
uint32_t snapCounter     = 0;
uint8_t* alertJpgBuf     = nullptr;
size_t   alertJpgLen     = 0;
uint32_t gprsBackoffMs   = 60000;    // 1m -> 5m -> 15m
uint32_t nextGprsTryMs   = 0;
int      lastFeedCheckHr = -1;
int      feedPeakPiezo   = 0;
float    feedPeakCam     = 0.0f;
volatile bool inFeedWindow = false;  // peaks tracked only inside a feeding hour
int      tempSensorCount = 0;        // DS18B20 devices found (self-test)
int      cachedGsmHour   = -1;       // last hour from GSM network time (commsTask updates)
int      lastWaterCheckHr = -1;
volatile bool pendingSnapUpload = false;
String   lastCalMsg = "";

// Wall-clock helpers: SNTP epoch when synced, else cached GSM hour, else -1.
time_t pondEpoch() { time_t t = time(nullptr); return (t > 1700000000) ? t : 0; }
int pondHour() {
  time_t e = pondEpoch();
  if (e) { struct tm tmv; gmtime_r(&e, &tmv); return (tmv.tm_hour + 1) % 24; } // UTC -> Nigeria (UTC+1)
  return cachedGsmHour;
}

// ======================= PREFERENCES (FLASH STORAGE) =======================
void loadSettings() {
  prefs.begin("aquaguard", true);
  cfgPhone    = prefs.getString("phone", cfgPhone);
  cfgApn      = prefs.getString("apn",   cfgApn);
  cfgCtThresh = prefs.getInt("ct",       cfgCtThresh);
  cfgFeed1Hr  = prefs.getInt("f1",       cfgFeed1Hr);
  cfgFeed2Hr  = prefs.getInt("f2",       cfgFeed2Hr);
  cfgStaSsid  = prefs.getString("ssid",   cfgStaSsid);
  cfgStaPass  = prefs.getString("wpass",  cfgStaPass);
  cfgBroker   = prefs.getString("broker", cfgBroker);
  cfgMqttUser = prefs.getString("muser",  cfgMqttUser);
  cfgMqttPass = prefs.getString("mpass",  cfgMqttPass);
  cfgMqttIntervalSec = prefs.getInt("mint", cfgMqttIntervalSec);
  if (cfgMqttIntervalSec < 10) cfgMqttIntervalSec = 10;
  cfgUseModem = prefs.getBool("modem", cfgUseModem);
  cfgRelayUrl = prefs.getString("relay", cfgRelayUrl);
  cfgApPass   = prefs.getString("appass", cfgApPass);
  prefs.end();
}

void saveSettings() {
  prefs.begin("aquaguard", false);
  prefs.putString("phone", cfgPhone);
  prefs.putString("apn",   cfgApn);
  prefs.putInt("ct",       cfgCtThresh);
  prefs.putInt("f1",       cfgFeed1Hr);
  prefs.putInt("f2",       cfgFeed2Hr);
  prefs.putString("ssid",   cfgStaSsid);
  prefs.putString("wpass",  cfgStaPass);
  prefs.putString("broker", cfgBroker);
  prefs.putString("muser",  cfgMqttUser);
  prefs.putString("mpass",  cfgMqttPass);
  prefs.putInt("mint",      cfgMqttIntervalSec);
  prefs.putBool("modem",    cfgUseModem);
  prefs.putString("relay",  cfgRelayUrl);
  prefs.putString("appass", cfgApPass);
  prefs.end();
}

// ======================= HELPERS =======================
void enqueueAlert(const String& msg, bool urgentCall, bool flashSnap) {
  telemetry.lastAlert = msg;
  telemetry.alertActive = true;
  AlertEvent ev = {};
  msg.toCharArray(ev.text, sizeof(ev.text));
  ev.urgentCall = urgentCall;
  ev.flashSnap  = flashSnap;
  xQueueSend(alertQueue, &ev, 0);
  Serial.println("[ALERT] " + msg);
}

int computeBattPct(float v) {
  if (v <= BATT_MIN_V) return 0;
  if (v >= BATT_MAX_V) return 100;
  return (int)(((v - BATT_MIN_V) / (BATT_MAX_V - BATT_MIN_V)) * 100.0f);
}

void setBackupAir(bool on, bool manual) {
  telemetry.backupAirOn = on;
  if (manual) telemetry.manualAirLock = on;
  digitalWrite(PIN_RELAY_AIR, on ? (RELAY_ACTIVE_LOW ? LOW : HIGH) : (RELAY_ACTIVE_LOW ? HIGH : LOW));
}

String buildTelemetryJson() {
  char buf[800];
  snprintf(buf, sizeof(buf),
    "{\"id\":\"%s\",\"t\":%.1f,\"bv\":%.2f,\"bp\":%d,\"bhrs\":%.1f,\"ct\":%d,\"pump\":%d,"
    "\"low\":%d,\"air\":%d,\"airFault\":%d,\"rain\":%d,\"surv\":%d,\"pz\":%d,\"feedSat\":%u,\"cam\":%.1f,\"camOk\":%d,\"blobs\":%d,\"pred\":%d,\"snapId\":%lu,"
    "\"rssi\":%d,\"ngn\":%.0f,\"outages\":%lu,\"ml\":\"%s\",\"mlc\":%u,\"mls\":%.2f,\"sta\":%d,\"stai\":\"%s\","
    "\"fpk\":%d,\"cpk\":%.1f,\"wgr\":%.1f,\"sd\":%d,\"tOk\":%d,\"epoch\":%lu,\"hr\":%d}",
    DEVICE_ID, telemetry.tempC, telemetry.battV, telemetry.battPct, telemetry.battHoursLeft,
    telemetry.ctEnergy, telemetry.pumpRunning ? 1 : 0,
    telemetry.waterLow ? 1 : 0, telemetry.backupAirOn ? 1 : 0,
    telemetry.airPumpFault ? 1 : 0, telemetry.rainDetected ? 1 : 0,
    telemetry.survivalMode ? 1 : 0, telemetry.piezoEnergy, telemetry.feedSatiation, telemetry.camMotionPct,
    telemetry.camHealthy ? 1 : 0, telemetry.stillBlobCount,
    telemetry.predatorAlert ? 1 : 0, (unsigned long)telemetry.alertSnapId,
    telemetry.rssi, telemetry.airtimeNgn,
    (unsigned long)telemetry.outageCount, telemetry.mlState.c_str(),
    telemetry.mlConf, telemetry.mlScore,
    staConnected() ? 1 : 0, WiFi.localIP().toString().c_str(),
    feedPeakPiezo, feedPeakCam, telemetry.waterGreenPct,
    sdReady ? 1 : 0, tempSensorCount > 0 ? 1 : 0,
    (unsigned long)pondEpoch(), pondHour());
  return String(buf);
}

// ======================= CAMERA & VISION =======================
void configureCameraSensor(sensor_t* s) {
  if (!s) return;
  // Stabilize AEC/AGC/AWB for outdoor Nigerian pond lighting (OV3660 & OV2640)
  s->set_exposure_ctrl(s, 1);
  s->set_aec2(s, 1);
  s->set_ae_level(s, 0);
  s->set_gain_ctrl(s, 1);
  s->set_agc_gain(s, 0);
  s->set_whitebal(s, 1);
  s->set_awb_gain(s, 1);
  s->set_bpc(s, 1);
  s->set_wpc(s, 1);
  s->set_lenc(s, 1);
  if (s->id.PID == OV3660_PID) {
    s->set_vflip(s, 1);
    s->set_brightness(s, 1);
    s->set_saturation(s, -1);
  }
}

bool initCamera() {
  bool hasPsram = psramFound();
  grayW = hasPsram ? 320 : 160;
  grayH = hasPsram ? 240 : 120;

  camera_config_t cfg = {};
  cfg.ledc_channel = LEDC_CHANNEL_0; cfg.ledc_timer = LEDC_TIMER_0;
  cfg.pin_d0 = Y2_GPIO_NUM; cfg.pin_d1 = Y3_GPIO_NUM; cfg.pin_d2 = Y4_GPIO_NUM; cfg.pin_d3 = Y5_GPIO_NUM;
  cfg.pin_d4 = Y6_GPIO_NUM; cfg.pin_d5 = Y7_GPIO_NUM; cfg.pin_d6 = Y8_GPIO_NUM; cfg.pin_d7 = Y9_GPIO_NUM;
  cfg.pin_xclk = XCLK_GPIO_NUM; cfg.pin_pclk = PCLK_GPIO_NUM;
  cfg.pin_vsync = VSYNC_GPIO_NUM; cfg.pin_href = HREF_GPIO_NUM;
  cfg.pin_sccb_sda = SIOD_GPIO_NUM; cfg.pin_sccb_scl = SIOC_GPIO_NUM;
  cfg.pin_pwdn = PWDN_GPIO_NUM; cfg.pin_reset = RESET_GPIO_NUM;
  cfg.xclk_freq_hz = 20000000;
  cfg.pixel_format = PIXFORMAT_GRAYSCALE;
  cfg.frame_size   = hasPsram ? FRAMESIZE_QVGA : FRAMESIZE_QQVGA;
  cfg.jpeg_quality = 12;
  cfg.fb_count     = hasPsram ? 2 : 1;
  cfg.fb_location  = hasPsram ? CAMERA_FB_IN_PSRAM : CAMERA_FB_IN_DRAM;
  cfg.grab_mode    = CAMERA_GRAB_LATEST;

  if (esp_camera_init(&cfg) != ESP_OK) {
    Serial.println("[CAM] Init failed; continuing without camera.");
    telemetry.camHealthy = false;
    return false;
  }

  configureCameraSensor(esp_camera_sensor_get());
  // Discard 3 warmup frames so AEC/AWB settle before baseline capture
  for (int i = 0; i < 3; ++i) {
    camera_fb_t* fb = esp_camera_fb_get();
    if (fb) esp_camera_fb_return(fb);
    vTaskDelay(pdMS_TO_TICKS(60));
  }
  camFailCount = 0;
  telemetry.camHealthy = true;
  return true;
}

bool recoverCamera() {
  if (millis() - lastCamRetryMs < 30000) return false;
  lastCamRetryMs = millis();
  Serial.println("[CAM] Attempting brownout/frame-drop recovery...");
  esp_camera_deinit();
  vTaskDelay(pdMS_TO_TICKS(150));
  camReady = initCamera();
  return camReady;
}

void saveAlertSnapshot(bool useFlash) {
  if (!camReady || telemetry.survivalMode) return;
  if (camMutex && xSemaphoreTake(camMutex, pdMS_TO_TICKS(150)) != pdTRUE) return;
  sensor_t* s = esp_camera_sensor_get();
  if (!s || s->set_pixformat(s, PIXFORMAT_JPEG) != 0) {
    if (camMutex) xSemaphoreGive(camMutex);
    return;
  }
  if (useFlash) { digitalWrite(PIN_FLASH_LED, HIGH); vTaskDelay(pdMS_TO_TICKS(180)); }
  camera_fb_t* fb = esp_camera_fb_get();
  if (useFlash) digitalWrite(PIN_FLASH_LED, LOW);
  if (fb) {
    // Store latest alert snapshot in PSRAM so /alert.jpg serves phone immediately (even without SD)
    if (fb->len <= 65536) {
      if (!alertJpgBuf) alertJpgBuf = psramFound() ? (uint8_t*)ps_malloc(65536) : (uint8_t*)malloc(65536);
      if (alertJpgBuf) {
        memcpy(alertJpgBuf, fb->buf, fb->len);
        alertJpgLen = fb->len;
        telemetry.alertSnapId++;
        pendingSnapUpload = true;  // commsTask uploads it to the cloud relay when online
      }
    }
    if (sdReady) {
      char path[40];
      snprintf(path, sizeof(path), "/alert_%05lu.jpg", (unsigned long)(++snapCounter));
      File f = SD_MMC.open(path, FILE_WRITE);
      if (f) { f.write(fb->buf, fb->len); f.close(); }
    }
    esp_camera_fb_return(fb);
  } else {
    camFailCount++;
  }
  s->set_pixformat(s, PIXFORMAT_GRAYSCALE);
  if (camMutex) xSemaphoreGive(camMutex);
}

void runVisionAnalysis() {
  if (telemetry.survivalMode) return;
  if (!camReady) {
    recoverCamera();
    return;
  }
  if (camMutex && xSemaphoreTake(camMutex, pdMS_TO_TICKS(80)) != pdTRUE) return;
  camera_fb_t* fb = esp_camera_fb_get();
  if (!fb) {
    camFailCount++;
    if (camFailCount >= 3) {
      telemetry.camHealthy = false;
      recoverCamera();
    }
    if (camMutex) xSemaphoreGive(camMutex);
    return;
  }
  camFailCount = 0;
  telemetry.camHealthy = true;

  size_t expectedLen = (size_t)(grayW * grayH);
  size_t len = min(expectedLen, fb->len);
  if (!prevGray || !blobPrev) {
    if (!prevGray) prevGray = psramFound() ? (uint8_t*)ps_malloc(expectedLen) : (uint8_t*)malloc(expectedLen);
    if (!blobPrev) blobPrev = psramFound() ? (uint8_t*)ps_malloc(expectedLen) : (uint8_t*)malloc(expectedLen);
    if (prevGray && blobPrev) {
      memcpy(prevGray, fb->buf, len);
      memcpy(blobPrev, fb->buf, len);
      lastBlobRefresh = millis();
    }
  } else {
    uint32_t changed = 0, sampled = 0;
    size_t startIdx = (size_t)(len * 0.15f); // mask top 15% sky/wall
    for (size_t i = startIdx; i < len; i += 4) {
      if (abs((int)fb->buf[i] - (int)prevGray[i]) > 22) changed++;
      sampled++;
    }
    telemetry.camMotionPct = sampled ? (100.0f * changed / sampled) : 0.0f;

    // Persistent bright-blob check against rolling 5-min baseline (fixes sun-drift!)
    int brightStill = 0;
    for (size_t i = startIdx; i < len; i += 16) {
      if (fb->buf[i] > 195 && abs((int)fb->buf[i] - (int)blobPrev[i]) < 10) brightStill++;
    }
    telemetry.stillBlobCount = brightStill / 8;
    if (millis() - lastBlobRefresh > BLOB_REFRESH_MS) {
      memcpy(blobPrev, fb->buf, len);
      lastBlobRefresh = millis();
    }
    memcpy(prevGray, fb->buf, len);
  }
  esp_camera_fb_return(fb);
  if (camMutex) xSemaphoreGive(camMutex);

  // Sharp predator / intruder perimeter trigger when bank motion spikes without full-pond splash
  if (telemetry.camMotionPct >= 18.0f && (millis() - lastPredAlertMs > 90000)) {
    lastPredAlertMs = millis();
    telemetry.predatorAlert = true;
    saveAlertSnapshot(false);
    enqueueAlert(USE_PIDGIN_SMS
      ? "SHARP ALERT! Animal or person dey pond side. Check picture inside AquaGuard app!"
      : "PREDATOR/INTRUDER ALERT! Movement near pond. Snapshot captured for AquaGuard app.",
      false, false);
  } else if (telemetry.camMotionPct < 8.0f) {
    telemetry.predatorAlert = false;
  }
}

// ======================= COMMAND HANDLER (Shared by MQTT + Incoming SMS) =======================
void executeCommand(String cmd) {
  cmd.trim(); cmd.toLowerCase();
  Serial.println("[CMD] " + cmd);
  if (cmd == "air_on" || cmd == "air on") {
    setBackupAir(true, true);
    enqueueAlert("OK Pond 1: Backup Air turned ON manually.", false, false);
  } else if (cmd == "air_off" || cmd == "air off") {
    setBackupAir(false, false);
    enqueueAlert("OK Pond 1: Backup Air turned OFF.", false, false);
  } else if (cmd == "snap") {
    saveAlertSnapshot(false);
  } else if (cmd == "status") {
    String s = "Pond1 Temp:" + String(telemetry.tempC,1) + "C Pump:" +
      (telemetry.pumpRunning ? "ON" : "OFF") + " Water:" +
      (telemetry.waterLow ? "LOW" : "OK") + " Batt:" + String(telemetry.battPct) + "%";
    if (staConnected() && mqttWifi.connected()) mqttWifi.publish(TOPIC_TELEMETRY.c_str(), buildTelemetryJson().c_str());
    else if (mqtt.connected()) mqtt.publish(TOPIC_TELEMETRY.c_str(), buildTelemetryJson().c_str());
    if (cfgUseModem) modem.sendSMS(cfgPhone.c_str(), s.c_str());
  }
}

// ======================= SIM800L: SMS, USSD *310#, GPRS & MQTT =======================
void sendFlashAndSms(const char* msg, bool doFlash) {
  if (!cfgUseModem) return;  // Wi-Fi-only Lite unit: no modem, alerts go to cloud only
  if (millis() - lastSmsSentMs < SMS_COOLDOWN_MS) return;
  lastSmsSentMs = millis();
  if (doFlash) {
    simSerial.printf("ATD%s;\r\n", cfgPhone.c_str());
    vTaskDelay(pdMS_TO_TICKS(8000));
    simSerial.println("ATH");
    vTaskDelay(pdMS_TO_TICKS(800));
  }
  modem.sendSMS(cfgPhone.c_str(), msg);
}

void pollIncomingSms() {
  simSerial.println("AT+CMGF=1");
  vTaskDelay(pdMS_TO_TICKS(150));
  simSerial.println("AT+CMGL=\"REC UNREAD\"");
  vTaskDelay(pdMS_TO_TICKS(600));
  String resp = "";
  while (simSerial.available()) resp += (char)simSerial.read();
  if (resp.indexOf("+CMGL:") >= 0) {
    String lower = resp; lower.toLowerCase();
    if (lower.indexOf("air on") >= 0)       executeCommand("air on");
    else if (lower.indexOf("air off") >= 0) executeCommand("air off");
    else if (lower.indexOf("status") >= 0)  executeCommand("status");
    else if (lower.indexOf("snap") >= 0)    executeCommand("snap");
    simSerial.println("AT+CMGD=1,4"); // Delete read SMS so SIM memory never fills up
    vTaskDelay(pdMS_TO_TICKS(300));
  }
}

void checkNigeriaAirtime() {
  String res = modem.sendUSSD("*310#");
  // Extract first floating-point Naira value found after "N" or "NGN"
  int nIdx = res.indexOf('N');
  if (nIdx >= 0) {
    String num = "";
    for (int i = nIdx + 1; i < (int)res.length(); i++) {
      char c = res[i];
      if ((c >= '0' && c <= '9') || c == '.') num += c;
      else if (num.length() > 0 && c != ',') break;
    }
    if (num.length() > 0) {
      telemetry.airtimeNgn = num.toFloat();
      if (telemetry.airtimeNgn >= 0 && telemetry.airtimeNgn < AIRTIME_MIN_NGN) {
        enqueueAlert("ALERT Pond 1: SIM airtime LOW (N" + String(telemetry.airtimeNgn, 0) + "). Recharge soon!", false, false);
      }
    }
  }
}

int getGsmHour() {
  int yr, mo, dy, hr = -1, mn, sc; float tz;
  if (modem.getNetworkTime(&yr, &mo, &dy, &hr, &mn, &sc, &tz)) return hr;
  return -1;
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String cmd;
  for (unsigned int i = 0; i < length; i++) cmd += (char)payload[i];
  executeCommand(cmd);
}

bool ensureGprsAndMqtt();  // forward declaration (defined below)

bool ensureWifiMqtt() {
  if (!staConnected()) return false;
  mqttWifi.setServer(cfgBroker.c_str(), MQTT_PORT);
  mqttWifi.setCallback(mqttCallback);
  if (mqttWifi.connected()) return true;
  String cid = String("AGW-") + DEVICE_ID;
  bool ok = cfgMqttUser.length()
    ? mqttWifi.connect(cid.c_str(), cfgMqttUser.c_str(), cfgMqttPass.c_str())
    : mqttWifi.connect(cid.c_str());
  if (ok) mqttWifi.subscribe(TOPIC_CMD.c_str());
  return ok;
}

// Prefer farmhouse-WiFi -> cloud MQTT (free, works over HTTPS-era brokers with auth).
// Fall back to GPRS modem MQTT only when Wi-Fi is down and a modem is fitted.
bool rawPublish(const String& topic, const String& payload);      // MQTT only (defined below)
bool httpRelayPost(const String& topic, const String& payload);   // HTTP relay (defined below)
void queueStore(const String& topic, const String& payload);      // SD store-and-forward

bool publishCloud(const String& topic, const String& payload) {
  if (cfgRelayUrl.length() && staConnected() && httpRelayPost(topic, payload)) return true;
  if (rawPublish(topic, payload)) return true;
  queueStore(topic, payload);  // offline: persist to SD, flushQueue() retries later
  return false;
}

bool rawPublish(const String& topic, const String& payload) {
  if (staConnected() && ensureWifiMqtt()) return mqttWifi.publish(topic.c_str(), payload.c_str());
  if (cfgUseModem && ensureGprsAndMqtt()) return mqtt.publish(topic.c_str(), payload.c_str());
  return false;
}

bool ensureGprsAndMqtt() {
  if (!cfgUseModem) return false;
  if (millis() < nextGprsTryMs) return mqtt.connected();
  if (!modem.isGprsConnected()) {
    telemetry.gprsConnected = modem.gprsConnect(cfgApn.c_str(), "", "");
    if (!telemetry.gprsConnected) {
      // Exponential backoff: 1m -> 5m -> 15m
      gprsBackoffMs = (gprsBackoffMs < 300000) ? 300000 : 900000;
      nextGprsTryMs = millis() + gprsBackoffMs;
      return false;
    }
    gprsBackoffMs = 60000; // reset on success
  }
  telemetry.rssi = modem.getSignalQuality();
  if (!mqtt.connected()) {
    mqtt.setServer(cfgBroker.c_str(), MQTT_PORT);
    String cid = String("AG-") + DEVICE_ID;
    bool ok = strlen(MQTT_USER) ? mqtt.connect(cid.c_str(), MQTT_USER, MQTT_PASS) : mqtt.connect(cid.c_str());
    telemetry.mqttConnected = ok;
    if (ok) mqtt.subscribe(TOPIC_CMD.c_str());
    else nextGprsTryMs = millis() + 60000;
  }
  return mqtt.connected();
}

// ======================= HTTP RELAY + STORE-AND-FORWARD + WATER COLOUR =======================
String jsonEscape(const String& s) {
  String o = s;
  o.replace(String((char)92), String((char)92) + String((char)92));  // backslash
  o.replace(String((char)34), String((char)92) + String((char)34));  // quote
  o.replace(String((char)10), " ");
  o.replace(String((char)13), " ");
  return o;
}

// POST to the cloud relay (webapp/relay-server.ps1). The relay replies with one
// pending command (or "none"), executed immediately — instant remote control
// without a separate polling connection.
bool httpRelayPost(const String& topic, const String& payload) {
  if (!cfgRelayUrl.length() || !staConnected()) return false;
  HTTPClient http;
  String url = cfgRelayUrl + (topic == TOPIC_ALERT ? "/alert" : "/ingest");
  http.begin(httpWifiClient, url);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(8000);
  String body = "{\"topic\":\"" + jsonEscape(topic) + "\",\"payload\":\"" + jsonEscape(payload) + "\"}";
  int code = http.POST(body);
  bool ok = (code > 0 && code < 400);
  String resp = ok ? http.getString() : "";
  http.end();
  if (!ok) return false;
  resp.trim();
  if (resp.length() && resp != "none" && resp != "ok") executeCommand(resp);
  return true;
}

void queueStore(const String& topic, const String& payload) {
  if (!sdReady) return;
  String p = payload;
  p.replace(String((char)10), " ");
  p.replace(String((char)13), " ");
  p.replace(String((char)9), " ");
  File f = SD_MMC.open("/queue.txt", FILE_APPEND);
  if (f) { f.print(topic); f.print("\t"); f.print(p); f.print("\n"); f.close(); }
}

// Retry queued messages (oldest first). Keeps any unsent remainder in the file.
void flushQueue(int maxTry = 10) {
  if (!sdReady) return;
  File f = SD_MMC.open("/queue.txt", FILE_READ);
  if (!f) return;
  String all = f.readString();
  f.close();
  if (!all.length()) return;
  String lines[64];
  int n = 0, idx = 0;
  while (idx < (int)all.length() && n < 64) {
    int nl = all.indexOf('\n', idx);
    if (nl < 0) break;
    String ln = all.substring(idx, nl);
    if (ln.indexOf('\t') > 0) lines[n++] = ln;  // keep only well-formed topic<TAB>payload
    idx = nl + 1;
  }
  int sent = 0, firstFail = -1;
  for (int i = 0; i < n && sent < maxTry; i++) {
    int tab = lines[i].indexOf('\t');
    String tp = lines[i].substring(0, tab), pl = lines[i].substring(tab + 1);
    bool ok = (cfgRelayUrl.length() && staConnected() && httpRelayPost(tp, pl)) || rawPublish(tp, pl);
    if (ok) sent++; else { firstFail = i; break; }
  }
  int keepFrom = (firstFail >= 0) ? firstFail : sent;
  if (keepFrom > 0 || sent > 0) {
    File w = SD_MMC.open("/queue.txt", FILE_WRITE);
    if (w) { for (int i = keepFrom; i < n; i++) { w.print(lines[i]); w.print("\n"); } w.close(); }
  }
}

void uploadPendingSnapshotHttp() {
  if (!pendingSnapUpload) return;
  pendingSnapUpload = false;
  if (!cfgRelayUrl.length() || !staConnected()) return;
  if (!alertJpgBuf || !alertJpgLen) return;
  HTTPClient http;
  http.begin(httpWifiClient, cfgRelayUrl + "/snapshot");
  http.addHeader("Content-Type", "image/jpeg");
  http.setTimeout(20000);
  http.POST(alertJpgBuf, alertJpgLen);
  http.end();
}

// Daily midday colour snapshot: % of pixels where green dominates (algae trend).
// Appends epoch,greennessPct,avgR,avgG,avgB to /water.csv for offline analysis.
void analyzeWaterColour() {
  if (!camReady || telemetry.survivalMode) return;
  if (camMutex && xSemaphoreTake(camMutex, pdMS_TO_TICKS(300)) != pdTRUE) return;
  sensor_t* s = esp_camera_sensor_get();
  if (!s || s->set_pixformat(s, PIXFORMAT_RGB565) != 0) { if (camMutex) xSemaphoreGive(camMutex); return; }
  camera_fb_t* fb = esp_camera_fb_get();
  if (fb) {
    uint16_t* px = (uint16_t*)fb->buf;
    size_t n = fb->len / 2;
    uint32_t green = 0, total = 0;
    long sumR = 0, sumG = 0, sumB = 0;
    for (size_t i = 0; i < n; i += 16) {
      uint16_t v = px[i];
      int r = ((v >> 11) & 0x1f) * 255 / 31, g = ((v >> 5) & 0x3f) * 255 / 63, b = (v & 0x1f) * 255 / 31;
      sumR += r; sumG += g; sumB += b; total++;
      if (g > r && g >= b) green++;
    }
    if (total) {
      telemetry.waterGreenPct = 100.0f * (float)green / (float)total;
      if (sdReady) {
        File wf = SD_MMC.open("/water.csv", FILE_APPEND);
        if (wf) { wf.printf("%lu,%.1f,%d,%d,%d\n", (unsigned long)pondEpoch(), telemetry.waterGreenPct, (int)(sumR / total), (int)(sumG / total), (int)(sumB / total)); wf.close(); }
      }
    }
    esp_camera_fb_return(fb);
  }
  s->set_pixformat(s, PIXFORMAT_GRAYSCALE);
  if (camMutex) xSemaphoreGive(camMutex);
}

// ======================= CORE 1: REAL-TIME SAFETY LOOP =======================
void safetyTask(void* param) {
  esp_task_wdt_add(NULL);
  uint32_t outageStart = 0, floatStart = 0, lastTemp = 0, lastPanic = 0, backupStartMs = 0, lastAirFaultMs = 0;
  float prevTempC = telemetry.tempC;
  float lastPiezoRms = 0.0f;
  int   lastPiezoImp = 0;
  for (;;) {
    esp_task_wdt_reset();

    // 1. SCT-013 AC CT Clamp (60ms covers 3 full 50Hz cycles in Nigeria)
    int ctMin = 4095, ctMax = 0;
    uint32_t t0 = millis();
    while (millis() - t0 < 60) {
      int v = analogRead(PIN_CT_ADC);
      if (v < ctMin) ctMin = v;
      if (v > ctMax) ctMax = v;
    }
    telemetry.ctEnergy = ctMax - ctMin;
    bool nowPump = (telemetry.ctEnergy > cfgCtThresh);
    if (telemetry.pumpRunning && !nowPump) telemetry.outageCount++;
    telemetry.pumpRunning = nowPump;

    if (!nowPump) {
      if (outageStart == 0) outageStart = millis();
      if (millis() - outageStart > OUTAGE_DELAY_MS && !telemetry.backupAirOn) {
        setBackupAir(true, false);
        backupStartMs = millis();
        enqueueAlert(USE_PIDGIN_SMS
          ? "ALERT Pond 1: NEPA/Pump don OFF! Backup Air ON. Temp " + String(telemetry.tempC, 1) + "C"
          : "ALERT Pond 1: Power/Pump OFF. Backup air ON. Temp " + String(telemetry.tempC, 1) + "C",
          true, true);
      }
    } else {
      outageStart = 0;
      backupStartMs = 0;
      telemetry.airPumpFault = false;
      if (telemetry.backupAirOn && !telemetry.manualAirLock) setBackupAir(false, false);
    }

    // 2. ZP2508 Float Switch debounce
    bool rawLow = (digitalRead(PIN_FLOAT_SW) == HIGH);
    if (rawLow) {
      if (floatStart == 0) floatStart = millis();
      if (millis() - floatStart > FLOAT_DELAY_MS && !telemetry.waterLow) {
        telemetry.waterLow = true;
        enqueueAlert(USE_PIDGIN_SMS
          ? "ALERT Pond 1: Water level don DROP! Check leak sharp-sharp."
          : "ALERT Pond 1: Low water level detected. Check for leaks.",
          true, true);
      }
    } else {
      floatStart = 0;
      telemetry.waterLow = false;
    }

    // 3. 27mm Piezo burst (120ms): peak-to-peak, RMS, impulse count + TinyML
    int pMin = 4095, pMax = 0, pImpulses = 0;
    uint32_t pCount = 0;
    double pSum = 0.0, pSqSum = 0.0;
    int prevV = analogRead(PIN_PIEZO_ADC);
    t0 = millis();
    while (millis() - t0 < 120) {
      int v = analogRead(PIN_PIEZO_ADC);
      if (v < pMin) pMin = v;
      if (v > pMax) pMax = v;
      pSum += v;
      pSqSum += (double)v * (double)v;
      if (abs(v - prevV) > 90) pImpulses++;
      prevV = v;
      pCount++;
    }
    telemetry.piezoEnergy = pMax - pMin;
    if (pCount > 0) {
      double mean = pSum / pCount;
      double var = (pSqSum / pCount) - (mean * mean);
      lastPiezoRms = (float)sqrt(var > 0.0 ? var : 0.0);
    } else {
      lastPiezoRms = 0.0f;
    }
    lastPiezoImp = pImpulses;

    // Acoustic Rain vs Fish Splash filter + Closed-Loop Backup Air Vibration Check
    telemetry.rainDetected = (pImpulses >= 36 && telemetry.piezoEnergy < PIEZO_PANIC_THRESH);
    telemetry.feedSatiation = (uint8_t)constrain((int)(100 - (telemetry.piezoEnergy / 4)), 5, 100);
    if (telemetry.backupAirOn && backupStartMs > 0 && millis() - backupStartMs > 15000) {
      if (lastPiezoRms < 10.0f) {
        telemetry.airPumpFault = true;
        if (millis() - lastAirFaultMs > 180000) {
          lastAirFaultMs = millis();
          enqueueAlert(USE_PIDGIN_SMS
            ? "URGENT Pond 1: Backup air pump ON but NO bubbles! Check hose."
            : "URGENT Pond 1: Backup air ON but no vibration detected. Check air hose!",
            true, false);
        }
      } else {
        telemetry.airPumpFault = false;
      }
    }

    // Feeding-window peaks: reset when a feed hour starts, track only inside it.
    {
      int phr = pondHour();
      bool fw = (phr >= 0 && (phr == cfgFeed1Hr || phr == cfgFeed2Hr));
      if (fw && !inFeedWindow) { feedPeakPiezo = 0; feedPeakCam = 0.0f; }
      inFeedWindow = fw;
      if (fw) {
        if (telemetry.piezoEnergy > feedPeakPiezo) feedPeakPiezo = telemetry.piezoEnergy;
        if (telemetry.camMotionPct > feedPeakCam)  feedPeakCam   = telemetry.camMotionPct;
      }
    }
    if (!telemetry.rainDetected && telemetry.piezoEnergy > PIEZO_PANIC_THRESH && millis() - lastPanic > 600000) {
      lastPanic = millis();
      enqueueAlert("ALERT Pond 1: Heavy splashing/thrashing detected!", false, true);
    }

    // 4. Temp + Battery + Survival Mode + On-Device TinyML every 10s
    if (millis() - lastTemp > 10000) {
      lastTemp = millis();
      tempSensor.requestTemperatures();
      tempSensorCount = tempSensor.getDeviceCount();
      float t = tempSensor.getTempCByIndex(0);
      float tempDelta = 0.0f;
      if (t > -40.0f && t < 80.0f) {
        tempDelta = t - prevTempC;
        prevTempC = t;
        telemetry.tempC = t;
      }

      telemetry.battV   = (analogRead(PIN_BATT_ADC) / 4095.0f) * 3.3f * 5.0f;
      telemetry.battPct = computeBattPct(telemetry.battV);
      float drainWatts = telemetry.survivalMode ? 0.55f : (telemetry.backupAirOn ? 5.2f : 2.8f) + (telemetry.rssi < -85 ? 0.6f : 0.0f);
      telemetry.battHoursLeft = max(0.2f, (telemetry.battPct / 100.0f) * (36.0f / drainWatts));

      if (telemetry.battV > 2.0f && telemetry.battV < BATT_SURVIVAL_V) {
        telemetry.survivalMode = true;
        if (wifiActive) { WiFi.disconnect(true); WiFi.softAPdisconnect(true); wifiActive = false; }
      } else if (telemetry.battV > BATT_LOW_V + 0.3f) {
        telemetry.survivalMode = false;
        if (!wifiActive) {
          WiFi.mode(cfgStaSsid.length() ? WIFI_AP_STA : WIFI_AP);
          WiFi.softAP(AP_SSID, apPass());
          if (cfgStaSsid.length()) WiFi.begin(cfgStaSsid.c_str(), cfgStaPass.c_str());
          wifiActive = true;
        }
      }

      if (telemetry.tempC > TEMP_HIGH_C || telemetry.tempC < TEMP_LOW_C)
        enqueueAlert("ALERT Pond 1: Temp " + String(telemetry.tempC, 1) + "C unsafe!", false, false);
      if (telemetry.battV > 2.0f && telemetry.battV < BATT_LOW_V)
        enqueueAlert("ALERT Pond 1: Battery LOW (" + String(telemetry.battV, 2) + "V / " + String(telemetry.battPct) + "%)", false, false);

      PondMlFeatures mlFeat = {};
      mlFeat.piezoPeakToPeak = telemetry.piezoEnergy;
      mlFeat.piezoRms        = lastPiezoRms;
      mlFeat.piezoImpulses   = lastPiezoImp;
      mlFeat.tempC           = telemetry.tempC;
      mlFeat.tempDeltaC      = tempDelta;
      mlFeat.waterLow        = telemetry.waterLow;
      mlFeat.pumpRunning     = telemetry.pumpRunning;
      mlFeat.battV           = telemetry.battV;
      mlFeat.camMotionPct    = telemetry.camMotionPct;
      mlFeat.camAvailable    = (camReady && telemetry.camHealthy && !telemetry.survivalMode);

      PondMlResult mlRes = pondMl.infer(mlFeat);
      telemetry.mlState = mlRes.stateLabel;
      telemetry.mlConf  = mlRes.confidencePct;
      telemetry.mlScore = mlRes.anomalyScore;
      if (mlRes.shouldAlert) {
        char mlMsg[160];
        PondTinyMl::formatSmsAlert(mlRes, mlFeat, USE_PIDGIN_SMS, mlMsg, sizeof(mlMsg));
        enqueueAlert(String(mlMsg), mlRes.state == ML_STATE_HYPOXIA_OR_FAULT, mlFeat.camAvailable);
      }
    }

    // 5. Status LEDs
    digitalWrite(PIN_LED_GREEN, (!telemetry.waterLow && telemetry.pumpRunning && !telemetry.survivalMode));
    digitalWrite(PIN_LED_AMBER, (telemetry.backupAirOn || telemetry.survivalMode));
    digitalWrite(PIN_LED_RED,   (telemetry.waterLow || telemetry.alertActive));

    // Adaptive sampling: fast loop while something suspicious is happening, slow otherwise.
    bool excited = (lastPiezoImp > 20 || telemetry.camMotionPct > 10.0f || telemetry.mlState == "PANIC" || telemetry.backupAirOn);
    vTaskDelay(pdMS_TO_TICKS(excited ? 250 : 700));
  }
}

// ======================= LOCAL WI-FI WEB APP + SETTINGS =======================
void setupWebServer() {
  server.on("/", HTTP_GET, []() {
    String html = "<!DOCTYPE html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'>"
      "<style>body{font-family:sans-serif;background:#090d13;color:#f8fafc;padding:18px;}"
      ".card{background:#151c26;border:1px solid #334155;border-radius:16px;padding:16px;margin:12px 0;}"
      "input{width:100%;padding:8px;margin:4px 0 10px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;}"
      "b{color:#14d8cb;}button{background:#0e9f96;color:#fff;border:0;padding:10px 18px;border-radius:99px;font-weight:600;}</style>"
      "<script>async function upd(){const d=await (await fetch('/api')).json();"
      "document.getElementById('s').innerHTML="
      "`Temp: <b>${d.t}°C</b> | Pump: <b>${d.pump?'ON':'OFF'}</b><br>"
      "Water: <b>${d.low?'LOW!':'OK'}</b> | Batt: <b>${d.bv}V (${d.bp}%)</b><br>"
      "Piezo: <b>${d.pz}</b> | Cam: <b>${d.cam}%</b> (${d.camOk?'OK':'OFF'}) | Blobs: <b>${d.blobs}</b><br>"
      "TinyML: <b>${d.ml} (${d.mlc}%)</b> | Risk: <b>${d.mls}</b><br>"
      "RSSI: <b>${d.rssi}</b> | Airtime: <b>N${d.ngn}</b> | Outages: <b>${d.outages}</b><br>House-WiFi STA: <b>${d.sta?'ON '+d.stai:'OFF (AP only)'}</b>`;try{const g=await (await fetch('/diag')).json();const el=document.getElementById('diag');if(el)el.innerHTML=`Temp sensor: <b>${g.tempOk?'OK '+g.tempC+'C':'MISSING?'}</b> | Camera: <b>${g.camOk?'OK':'OFF'}</b> | SD: <b>${g.sd?'OK':'none'}</b><br>CT threshold: <b>${g.ct}</b> (now ${g.ctE}) | Water green: <b>${g.wgr}%</b><br>Feed peaks piezo/cam: <b>${g.fpk} / ${g.cpk}%</b> | Clock hour: <b>${g.hr<0?'none':g.hr}</b>`;}catch(e){}}setInterval(upd,2500);window.onload=upd;</script></head>"
      "<body><h2>AquaGuard NG-1</h2><div class='card' id='s'>Loading...</div>"
      "<form action='/toggle' method='POST'><button>Toggle Backup Air</button></form>"
      "<div class='card'><h3>Settings (Saved to Flash)</h3><form action='/save' method='POST'>"
      "Phone (+234...):<input name='phone' value='" + cfgPhone + "'>"
      "APN (modem only):<input name='apn' value='" + cfgApn + "'>"
      "House Wi-Fi SSID (blank = AP-only):<input name='ssid' value='" + cfgStaSsid + "'>"
      "House Wi-Fi Password:<input name='wpass' type='password' value='" + cfgStaPass + "'>"
      "MQTT Broker:<input name='broker' value='" + cfgBroker + "'>"
      "Cloud Relay URL (blank = MQTT only):<input name='relay' value='" + cfgRelayUrl + "'>"
      "MQTT User:<input name='muser' value='" + cfgMqttUser + "'>"
      "MQTT Password:<input name='mpass' type='password' value='" + cfgMqttPass + "'>"
      "Telemetry Interval (seconds):<input name='mint' type='number' value='" + String(cfgMqttIntervalSec) + "'>"
      "Use SIM Modem (1=yes, 0=Wi-Fi-only Lite):<input name='modem' type='number' value='" + String(cfgUseModem ? 1 : 0) + "'>"
      "New AP Password (blank = keep current):<input name='appass' type='password' placeholder='unchanged'>"
      "CT Threshold:<input name='ct' type='number' value='" + String(cfgCtThresh) + "'>"
      "Feed Hour 1 (0-23):<input name='f1' type='number' value='" + String(cfgFeed1Hr) + "'>"
      "Feed Hour 2 (0-23):<input name='f2' type='number' value='" + String(cfgFeed2Hr) + "'>"
      "<button>Save Settings</button></form></div>"
      "<div class='card'><h3>Self-Test & Calibration</h3><div id='diag'>Loading...</div>"
      "<div style='margin-top:6px;font-size:12px;color:#94a3b8'>CT cal result: " + lastCalMsg + "</div>"
      "<form action='/calct' method='POST'><button>Calibrate CT (pump ON)</button></form>"
      "<p><a href='/logs' style='color:#14d8cb'>Download logs.csv</a> | <a href='/alerts' style='color:#14d8cb'>Alert photos list (JSON)</a></p></div>"
      "</body></html>";
    server.send(200, "text/html", html);
  });
  server.on("/api", HTTP_GET, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.send(200, "application/json", buildTelemetryJson());
  });
  server.on("/cam.jpg", HTTP_GET, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    if (!camReady || telemetry.survivalMode) {
      server.send(503, "text/plain", "Camera unavailable");
      return;
    }
    if (camMutex && xSemaphoreTake(camMutex, pdMS_TO_TICKS(250)) != pdTRUE) {
      server.send(503, "text/plain", "Camera busy");
      return;
    }
    sensor_t* s = esp_camera_sensor_get();
    if (!s || s->set_pixformat(s, PIXFORMAT_JPEG) != 0) {
      if (camMutex) xSemaphoreGive(camMutex);
      server.send(500, "text/plain", "JPEG mode error");
      return;
    }
    vTaskDelay(pdMS_TO_TICKS(40));
    camera_fb_t* fb = esp_camera_fb_get();
    if (fb) {
      server.send_P(200, "image/jpeg", (const char*)fb->buf, fb->len);
      esp_camera_fb_return(fb);
    } else {
      camFailCount++;
      server.send(500, "text/plain", "Capture failed");
    }
    s->set_pixformat(s, PIXFORMAT_GRAYSCALE);
    if (camMutex) xSemaphoreGive(camMutex);
  });
  server.on("/alert.jpg", HTTP_GET, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    if (!alertJpgBuf || alertJpgLen == 0) {
      server.send(404, "text/plain", "No alert snapshot yet");
      return;
    }
    server.send_P(200, "image/jpeg", (const char*)alertJpgBuf, alertJpgLen);
  });
  server.on("/toggle", HTTP_POST, []() { setBackupAir(!telemetry.backupAirOn, true); server.sendHeader("Location", "/"); server.send(303); });
  server.on("/save", HTTP_POST, []() {
    if (server.hasArg("phone")) cfgPhone    = server.arg("phone");
    if (server.hasArg("apn"))   cfgApn      = server.arg("apn");
    if (server.hasArg("ct"))    cfgCtThresh = server.arg("ct").toInt();
    if (server.hasArg("f1"))    cfgFeed1Hr  = server.arg("f1").toInt();
    if (server.hasArg("f2"))    cfgFeed2Hr  = server.arg("f2").toInt();
    if (server.hasArg("ssid"))   cfgStaSsid  = server.arg("ssid");
    if (server.hasArg("wpass"))  cfgStaPass  = server.arg("wpass");
    if (server.hasArg("broker")) cfgBroker   = server.arg("broker");
    if (server.hasArg("muser"))  cfgMqttUser = server.arg("muser");
    if (server.hasArg("mpass"))  cfgMqttPass = server.arg("mpass");
    if (server.hasArg("mint")) { cfgMqttIntervalSec = server.arg("mint").toInt(); if (cfgMqttIntervalSec < 10) cfgMqttIntervalSec = 10; }
    if (server.hasArg("modem"))  cfgUseModem = server.arg("modem").toInt() != 0;
    if (server.hasArg("relay"))  cfgRelayUrl = server.arg("relay");
    if (server.hasArg("appass") && server.arg("appass").length()) cfgApPass = server.arg("appass");
    saveSettings();
    // Apply Wi-Fi changes immediately; reconnecting runs in the background in commsTask.
    if (cfgStaSsid.length()) { WiFi.mode(WIFI_AP_STA); WiFi.begin(cfgStaSsid.c_str(), cfgStaPass.c_str()); }
    else { WiFi.disconnect(true); WiFi.mode(WIFI_AP); }
    WiFi.softAP(AP_SSID, apPass());  // re-apply possibly-changed AP password
    server.sendHeader("Location", "/");
    server.send(303);
  });
  // Self-test diagnostics for installers
  server.on("/diag", HTTP_GET, []() {
    char b[512];
    snprintf(b, sizeof(b),
      "{\"tempOk\":%d,\"tempC\":%.1f,\"camOk\":%d,\"sd\":%d,\"sta\":%d,\"stai\":\"%s\",\"modem\":%d,\"relay\":\"%s\",\"ct\":%d,\"ctE\":%d,\"epoch\":%lu,\"hr\":%d,\"wgr\":%.1f,\"fpk\":%d,\"cpk\":%.1f}",
      tempSensorCount > 0 ? 1 : 0, telemetry.tempC, telemetry.camHealthy ? 1 : 0, sdReady ? 1 : 0,
      staConnected() ? 1 : 0, WiFi.localIP().toString().c_str(), cfgUseModem ? 1 : 0, cfgRelayUrl.c_str(),
      cfgCtThresh, telemetry.ctEnergy, (unsigned long)pondEpoch(), pondHour(), telemetry.waterGreenPct,
      feedPeakPiezo, feedPeakCam);
    server.send(200, "application/json", b);
  });
  // CT calibration: run with the pump ON, clamp on ONE wire. Learns threshold as 60% of peak-peak.
  server.on("/calct", HTTP_POST, []() {
    int mn = 4095, mx = 0;
    uint32_t t0 = millis();
    while (millis() - t0 < 5000) { int v = analogRead(PIN_CT_ADC); if (v < mn) mn = v; if (v > mx) mx = v; }
    int pp = mx - mn;
    if (pp > 30) {
      cfgCtThresh = max(20, (int)(pp * 0.6f));
      saveSettings();
      lastCalMsg = "CT learned peak-peak " + String(pp) + " -> threshold " + String(cfgCtThresh);
    } else {
      lastCalMsg = "CT signal too low (" + String(pp) + ") - pump ON? clamp on ONE wire?";
    }
    server.sendHeader("Location", "/");
    server.send(303);
  });
  // Alert snapshot gallery: JSON list of /alert_*.jpg on SD, then /alertfile?f=NAME to download one
  server.on("/alerts", HTTP_GET, []() {
    String out = "[";
    bool first = true;
    if (sdReady) {
      File root = SD_MMC.open("/");
      if (root) {
        while (true) {
          File e = root.openNextFile();
          if (!e) break;
          String nm = e.name();
          int sl = nm.lastIndexOf('/');
          if (sl >= 0) nm = nm.substring(sl + 1);
          if (nm.startsWith("alert_") && nm.endsWith(".jpg")) {
            if (!first) out += ",";
            first = false;
            out += "{\"f\":\"" + nm + "\",\"s\":" + String((int)e.size()) + "}";
          }
          e.close();
        }
        root.close();
      }
    }
    out += "]";
    server.send(200, "application/json", out);
  });
  server.on("/alertfile", HTTP_GET, []() {
    if (!sdReady || !server.hasArg("f")) { server.send(404, "text/plain", "no file"); return; }
    String nm = server.arg("f");
    int sl = nm.lastIndexOf('/');
    if (sl >= 0) nm = nm.substring(sl + 1);
    if (!nm.startsWith("alert_") || !nm.endsWith(".jpg")) { server.send(400, "text/plain", "bad name"); return; }
    File f = SD_MMC.open("/" + nm, FILE_READ);
    if (!f) { server.send(404, "text/plain", "missing"); return; }
    server.streamFile(f, "image/jpeg");
    f.close();
  });
  server.on("/logs", HTTP_GET, []() {
    if (!sdReady) { server.send(503, "text/plain", "no sd"); return; }
    File f = SD_MMC.open("/logs.csv", FILE_READ);
    if (!f) { server.send(404, "text/plain", "no logs yet"); return; }
    server.streamFile(f, "text/csv");
    f.close();
  });
  server.begin();
}

// ======================= CORE 0: MQTT, SMS, USSD, FEED CHECK, CAMERA & SD =======================
void commsTask(void* param) {
  esp_task_wdt_add(NULL);
  uint32_t lastMqtt = 0, lastCam = 0, lastCsv = 0, lastSmsPoll = 0, lastUssd = 0, lastStaTry = 0;
  uint32_t lastQueueTry = 0, lastHourTry = 0;
  String lastPubSig = "init";
  AlertEvent ev;

  if (cfgUseModem) modem.restart();
  mqtt.setServer(cfgBroker.c_str(), MQTT_PORT);
  mqtt.setCallback(mqttCallback);
  mqttWifi.setServer(cfgBroker.c_str(), MQTT_PORT);
  mqttWifi.setCallback(mqttCallback);

  for (;;) {
    esp_task_wdt_reset();
    if (wifiActive) { server.handleClient(); ArduinoOTA.handle(); }
    if (mqtt.connected()) mqtt.loop();
    if (mqttWifi.connected()) mqttWifi.loop();
    // House-WiFi station reconnect in the background (never blocks safety/camera paths)
    if (wifiActive && cfgStaSsid.length() && !staConnected() && millis() - lastStaTry > 30000) {
      lastStaTry = millis();
      WiFi.begin(cfgStaSsid.c_str(), cfgStaPass.c_str());
    }

    if (xQueueReceive(alertQueue, &ev, 0) == pdTRUE) {
      if (ev.flashSnap) saveAlertSnapshot(true);
      publishCloud(TOPIC_ALERT, String(ev.text));
      if (cfgUseModem) sendFlashAndSms(ev.text, ev.urgentCall);
    }

    if (cfgUseModem && millis() - lastSmsPoll > SMS_POLL_MS) {
      lastSmsPoll = millis();
      pollIncomingSms();
    }

    // Event-driven publish: immediately on state change, else every cfgMqttIntervalSec.
    {
      String sig = String(telemetry.pumpRunning ? 1 : 0) + "," + String(telemetry.waterLow ? 1 : 0) + "," +
                   String(telemetry.backupAirOn ? 1 : 0) + "," + String(telemetry.predatorAlert ? 1 : 0) + "," +
                   telemetry.mlState + "," + String(telemetry.tempC, 0);
      bool due = (millis() - lastMqtt > (uint32_t)cfgMqttIntervalSec * 1000UL);
      if (due || sig != lastPubSig) {
        lastMqtt = millis();
        lastPubSig = sig;
        publishCloud(TOPIC_TELEMETRY, buildTelemetryJson());
      }
    }

    // Hourly background tasks: cache GSM hour, feeding verdict, daily water colour.
    if (millis() - lastHourTry > 60000) {
      lastHourTry = millis();
      if (cfgUseModem) cachedGsmHour = getGsmHour();
      int hr = pondHour();
      if (hr >= 0 && hr != lastFeedCheckHr && (hr == (cfgFeed1Hr + 1) % 24 || hr == (cfgFeed2Hr + 1) % 24)) {
        lastFeedCheckHr = hr;  // peaks were tracked inside the feed window (safetyTask)
        if (feedPeakPiezo < PIEZO_FEED_MIN && feedPeakCam < CAM_FEED_MIN_PCT) {
          enqueueAlert(USE_PIDGIN_SMS
            ? "HEALTH ALERT Pond 1: Fish no chop well today! Check water/pH before next feed."
            : "HEALTH ALERT Pond 1: Low feeding activity detected. Check water quality.",
            false, true);
        }
      }
      if (hr == 12 && pondEpoch() && (int)(pondEpoch() / 86400) != lastWaterCheckHr) {
        lastWaterCheckHr = (int)(pondEpoch() / 86400);
        analyzeWaterColour();
      }
    }

    uploadPendingSnapshotHttp();
    if (sdReady && millis() - lastQueueTry > 60000) {
      lastQueueTry = millis();
      if (staConnected() || cfgUseModem) flushQueue(10);
    }

    if (cfgUseModem && (millis() - lastUssd > USSD_INTERVAL_MS || lastUssd == 0)) {
      lastUssd = millis();
      checkNigeriaAirtime();
    }

    {
      uint32_t camMs = (telemetry.predatorAlert || telemetry.camMotionPct > 10.0f) ? 2000 : 5000;
      if (millis() - lastCam > camMs) { lastCam = millis(); runVisionAnalysis(); }
    }

    if (sdReady && millis() - lastCsv > 60000) {
      lastCsv = millis();
      File f = SD_MMC.open("/logs.csv", FILE_APPEND);
      if (f) {
        unsigned long ts = pondEpoch() ? (unsigned long)pondEpoch() : millis() / 1000;
        f.printf("%lu,%.1f,%.2f,%d,%d,%d,%.1f,%d,%d,%d,%s,%u\n",
          ts, telemetry.tempC, telemetry.battV, telemetry.battPct,
          telemetry.ctEnergy, telemetry.piezoEnergy, telemetry.camMotionPct,
          telemetry.stillBlobCount, telemetry.pumpRunning ? 1 : 0, telemetry.waterLow ? 1 : 0,
          telemetry.mlState.c_str(), telemetry.mlConf);
        f.close();
      }
    }
    vTaskDelay(pdMS_TO_TICKS(50));
  }
}

// ======================= SETUP & LOOP =======================
void setup() {
  Serial.begin(115200);
  loadSettings();
  simSerial.begin(9600, SERIAL_8N1, PIN_SIM_RX, PIN_SIM_TX);
  alertQueue = xQueueCreate(8, sizeof(AlertEvent));
  camMutex   = xSemaphoreCreateMutex();

  pinMode(PIN_FLOAT_SW, INPUT_PULLUP);
  pinMode(PIN_RELAY_AIR, OUTPUT); digitalWrite(PIN_RELAY_AIR, RELAY_ACTIVE_LOW ? HIGH : LOW);  // relay OFF
  pinMode(PIN_LED_GREEN, OUTPUT); pinMode(PIN_LED_AMBER, OUTPUT); pinMode(PIN_LED_RED, OUTPUT);
  pinMode(PIN_FLASH_LED, OUTPUT); digitalWrite(PIN_FLASH_LED, LOW);

  tempSensor.begin();
  camReady = initCamera();
  sdReady  = SD_MMC.begin("/sdcard", true);
  if (sdReady && !SD_MMC.exists("/logs.csv")) {
    File f = SD_MMC.open("/logs.csv", FILE_WRITE);
    if (f) { f.println("epoch,tempC,battV,battPct,ct,piezo,camMotion,blobs,pumpOn,waterLow,mlState,mlConf"); f.close(); }
  }

  // AP always on: farmer connects directly at the pond (works fully offline).
  // STA additionally joins the farmhouse router when configured -> cloud MQTT.
  WiFi.mode(cfgStaSsid.length() ? WIFI_AP_STA : WIFI_AP);
  WiFi.softAP(AP_SSID, apPass());
  if (cfgStaSsid.length()) WiFi.begin(cfgStaSsid.c_str(), cfgStaPass.c_str()); // non-blocking
  if (cfgStaSsid.length()) configTime(0, 0, "pool.ntp.org", "time.google.com"); // UTC; pondHour() adds +1 (Nigeria)
  ArduinoOTA.begin();  // OTA over pond AP / house LAN (installer laptop on same Wi-Fi)
  setupWebServer();

  esp_task_wdt_init(10, true);
  esp_task_wdt_add(NULL);

  xTaskCreatePinnedToCore(safetyTask, "Safety", 4096, NULL, 2, NULL, 1);
  xTaskCreatePinnedToCore(commsTask,  "Comms",  10240, NULL, 1, NULL, 0);
  Serial.println("AquaGuard NG-1 v2.0 Ready.");
}

void loop() {
  esp_task_wdt_reset();
  vTaskDelay(pdMS_TO_TICKS(1000));
}
