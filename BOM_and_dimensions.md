# Nigeria Aquaculture Life-Support Hub — Dimensions & BOM

**FX Reference:** ₦1,450 / $1 USD (2026 Nigeria market midpoint)

## 1. Single-MCU vs. Dual-MCU Note (`ESP32-S3 CAM` vs. `ESP32-CAM`)
- **Can you use ONE ESP32?** **Yes — use the `ESP32-S3 N16R8 CAM` (~₦30,000)** instead of the older AI-Thinker `ESP32-CAM` (~₦15,000–₦21,000).
  - The older AI-Thinker `ESP32-CAM` uses almost all its GPIOs for the camera + PSRAM + microSD, leaving only ~2–3 free pins (not enough for SIM800L + DS18B20 + CT clamp + float switch + piezo + relay + LEDs + silence switch).
  - The **`ESP32-S3 N16R8 CAM`** exposes plenty of free GPIOs + 2× hardware UARTs + USB-C (no external `ESP32-CAM-MB` programmer needed!), so **one board runs everything** cleanly and draws half the idle power.

## 2. Component Physical Dimensions & Nigerian Prices

| Component | Dimensions (mm) | Est. Price (NGN) | Est. Price (USD) | Mounting / Notes |
| :--- | :--- | :--- | :--- | :--- |
| **ESP32-S3 N16R8 CAM** *(single-MCU)* | `57–63 × 28.3` (25.4 mm pin pitch) | ₦30,000 | ~$20.70 | Hub360; mounts on lid/internal shelf |
| *(Alt: AI-Thinker ESP32-CAM + ESP32 DevKit)* | `40.5 × 27 × 4.5` + `52 × 28.5` | ₦15k–₦21k + ₦4.5k | ~$13.50–$17.60 | Requires UART link between boards |
| **SIM800L GSM + Antenna** | `25.0 × 23.0 × 4–10` | ₦13,000 | ~$8.95 | Hub360; add 2200 µF cap + 6.5 mm SMA hole |
| **LM2596 DC-DC Buck Converter** | `43.2 × 21.0 × 14.0` | ₦2,000–₦3,000 | ~$1.70 | Steps 12V to 4.0V/5V |
| **1-Channel Relay Module (12V/5V)** | `50.0 × 26.0 × 19.0` | ₦3,000–₦4,000 | ~$2.40 | Switches 12V DC air pump + siren |
| **SCT-013-000 Split-Core CT Clamp** | `57 × 32 × 21` (external) | ₦17,000 | ~$11.70 | Clips onto AC pump wire; PG9 gland |
| **DS18B20 Waterproof Temp Probe** | `6 mm × 50 mm` SS tip | ₦1,700 | ~$1.15 | Marine-epoxy seal crimp; PG7 gland |
| **Water Level Float Switch** | `~25 × 75` (in 40 mm PVC pipe) | ₦8,000 | ~$5.50 | Inside `stilling_pipe_cap.stl`; PG7 gland |
| **Piezo Acoustic Feeding Sensor + Preamp** | `27 mm` disc + `~30 × 20` preamp | ₦3,000–₦5,000 | ~$2.75 | Waterproofed piezo in PVC pipe; PG7 gland |
| **12V Piezo Siren + 3× 5 mm LEDs + Toggle** | Siren `~50 × 45`; LED `5.2 mm`; Switch `12.2 mm` | ₦3,000 | ~$2.05 | Mounted on lid / external side |
| **3× PG7 + 3× PG9 Cable Glands** | Drill holes: PG7 `12.7 mm`, PG9 `15.4 mm` | ₦2,500 | ~$1.70 | Bottom wall ONLY (drip-loop) |
| **50W–100W Solar + PWM + 12V 20–30Ah Battery** | Farmhouse roof-mounted | ₦64,000–₦90,000 | ~$44–$62 | Kept at farmhouse to prevent theft |
| **12V DC Pond Air Pump + Airstone/Airlift** | External pondside | ₦25,000 | ~$17.25 | Driven by relay on outage/alert |

## 3. 3D-Printable CAD Files (`cad/`)
- `enclosure.scad`: Parametric OpenSCAD source (`180 × 135 × 68 mm` base, `3 mm` wall, `M4` corner bosses, `PG7`/`PG9` bottom gland holes, `ESP32-CAM` rain hood, `40 mm` PVC stilling pipe cap).
- `hub_base.stl`: Main enclosure body with mounting ears and internal PCB standoffs.
- `hub_lid_cam_hood.stl`: Overlapping lid with integrated rain/sun hood for the camera lens.
- `stilling_pipe_cap.stl`: Cap for a 40 mm PVC pipe to shield the float switch, `DS18B20`, and piezo sensor from catfish/snails.

**Recommended Print Settings:** PETG or ASA (for UV & Nigerian heat resistance), `0.2 mm` layer height, `3–4` perimeters, `25%–30%` gyroid infill, seal camera window with clear acrylic + neutral-cure silicone.

## 4. Product Tiers — Lite (Wi-Fi only) vs Pro (4G)

Farmers who buy AquaGuard use smartphones/apps, not SMS. The SIM800L is therefore **optional**, not standard:

| Tier | Connectivity | Modem cost | Farmer experience |
| :--- | :--- | :--- | :--- |
| **Lite** | ESP32-S3 **AP+STA**: own `AquaGuard-Pond1` Wi-Fi at the pond + joins farmhouse router → cloud MQTT over house internet | **₦0** (no modem, no SIM, no monthly airtime) | Live at the pond always; remote from anywhere when pond is within farmhouse Wi-Fi range |
| **Pro** | Lite connectivity **plus** socketed **A7670E core board** (EMEA/LASE variant, LTE Cat-1 B1/B3/B5/B7/B8/B20 + 2G fallback) | ₦20–28k landed in batches of 10+ (AliExpress $10.51–13.65 core board; buy the *with-LTE-antenna* variant, skip GPS/FASE) | Works from anywhere with mobile coverage, no Wi-Fi mounting at the pond |

Notes:
- Lite firmware: set `Use SIM Modem = 0` on the `http://192.168.4.1` settings page — all SIM800L paths are skipped, alerts go to the cloud only. Safety automation (backup air, low-water) runs on-device regardless of connectivity.
- Pro modem needs a **3.8V / 2A+ rail** (not direct 5V unless the core-board variant has an onboard regulator — check its pinout), IPEX antenna, and a PWRKEY pulse from a free GPIO. Do **not** buy LilyGO T-Call boards (they include a second ESP32) or SIM7600E-H (Cat-4, ₦90k+ landed).
- Avoid China-band LTE parts (A7680C, EC200U-CN, EG800AK-CN): they lack B20 (800 MHz) rural coverage in Nigeria.
- Set Lite telemetry interval to ~900s (`mint` in settings) to cut power/data; alerts publish immediately.
