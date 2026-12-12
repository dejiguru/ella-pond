# AquaGuard NG-1 ("The Pebble") — Complete Schematic & Pinout

**Single-MCU Architecture:** `ESP32-S3 N16R8 CAM` (`OV3660`) + `SIM800L` Blue EVB + `2× 18650` UPS + Single `PG9` Umbilical Sensor Cable.

---

## 1. Power Distribution Schematic

```text
  [Optional 12V Solar / Adapter]
        |  (via Amber SP13 IP67 Port)
        v
  [CC/CV charger buck set to 8.4V / ~2A]  <-- REQUIRED. A BMS is protection
        |                                    only, it does NOT charge the pack.
        v                                    Never connect 12V to a 2S pack.
  [2S 20A BMS] <---> [2x 18650 Li-ion Pack (7.4V nom / 8.4V max)]
        |
        v  (VBAT+ / GND)
  [LM2596 Buck Converter]  -- adjust blue trimpot to EXACTLY 5.0V BEFORE connecting ESP32!
        |
        +---> [5.0V Rail] ---> ESP32-S3 CAM (5V pin)
        |                 ---> SIM800L Blue EVB (5V pin)  [+ 2200uF 16V cap across 5V & GND!]
        |                 ---> LM358 100x Gain Amp (VCC)
        |                 ---> KY-019 1-Ch Relay (VCC)
        |
        +---> [GND Bus]   ---> Shared GND for ALL boards, sensors, & battery (-)
```

> **CRITICAL — CHARGER:** Between the 12V source and the BMS, fit a CC/CV buck (a second LM2596 module) set to **8.4V** with current limit ~2A, or a dedicated 2S charger board. The BMS alone will not charge the cells, and 12V applied directly can destroy the pack. Use a multimeter to tune the `LM2596` trimpot to **`5.00 V`** *before* plugging in the `ESP32-S3` or `SIM800L`! Solder the **`2200 µF` capacitor** directly across `SIM800L 5V` and `GND` (respect `+`/`−` polarity) so 2A GSM calls never cause brownouts.

---

## 2. Complete Pin-to-Pin Wiring Table (`ESP32-S3 N16R8 CAM`)

*(Camera + PSRAM + microSD already occupy GPIOs `4–18`, `38–40`, `47–48` on standard ESP32-S3-CAM boards — the pins below use **free GPIOs**; verify silkscreen labels on your exact board variant! **WARNING:** GPIO19/20 are the ESP32-S3 native USB pins and GPIO3 is a boot-strapping pin — on boards where USB-C programming matters, move float (19), relay (20) and battery sense (3) to free non-strapping GPIOs and override in firmware with `-DPIN_FLOAT_SW=.. -DPIN_RELAY_AIR=.. -DPIN_BATT_ADC=..`.)*

| Module / Part | Module Pin | Connects To | Extra Component / Note |
| :--- | :--- | :--- | :--- |
| **`SIM800L` (Blue EVB)** | `5V` | `LM2596` `+5.0V` | `+ 2200 µF` cap across `5V`–`GND` |
| | `GND` | Shared `GND` | |
| | `TXD` | **`GPIO 44`** (`U0RXD` / alt `GPIO 2`) | Serial1 RX on ESP32-S3 |
| | `RXD` | **`GPIO 43`** (`U0TXD` / alt `GPIO 1`) | Serial1 TX on ESP32-S3 |
| **`DS18B20` Temp** *(PG9 #1 umbilical)* | `RED` (`VCC`) | `ESP32-S3` **`3.3V`** | |
| | `BLACK` (`GND`) | Shared `GND` | |
| | `YELLOW` (`DATA`) | **`GPIO 21`** | **`4.7 kΩ` resistor** between `DATA` & `3.3V` |
| **`ZP2508` Float** *(PG9 #1 umbilical)* | Wire 1 | **`GPIO 19`** | Uses `INPUT_PULLUP` in code (no resistor!) |
| | Wire 2 | Shared `GND` | `LOW` = water OK, `HIGH` = leak/low |
| **`27 mm` Piezo** *(PG9 #1 umbilical)* | Brass (`−`) | Shared `GND` | Coat disc in silicone/epoxy before submerging! |
| | Center (`+`) | `100 nF` series cap → `LM358` **`IN+`** node | `1 MΩ` from IN+ node → `GND` (input bias/leak path) |
| **`LM358` 100× Amp** | `VCC` / `GND` | `+5.0V` / `GND` | Non-inverting gain ~100× (feedback network OUT→IN−) |
| | `OUT` | **`10 µF`** series cap → ADC bias node | AC coupling keeps the ADC centred (below) |
| | ADC bias node | **`2× 10 kΩ`** divider `3.3V → node → GND`, node → **`GPIO 1`** (`ADC1_CH0`) | Node rests at 1.65V; signal swing stays `< 3.3V` — never DC-couple a 100× biased amp into the ADC |
| **`SCT-013-000` CT** *(PG9 #2)* | Wire 1 | **`GPIO 2`** (`ADC1_CH1`) | Clip around **ONE** live AC wire (never both!) |
| | Wire 2 | Shared `GND` | **Burden `68 Ω`** across the CT secondary + bias divider `2× 10 kΩ` (3.3V → node → GND, node = 1.65V) feeding GPIO2 through the burden, `10 µF` node→GND, clamp diodes `1N4148` from node to 3.3V and to GND. Then calibrate threshold with the device page **Calibrate CT** button (pump ON) — do not trust the 120-count default |
| **Battery Monitor** *(Blue `0–25V` Module)* | `VOL` / `GND` | `2× 18650` `+` / `−` | 5:1 divider for automatic low-battery SMS |
| | `SIG` / `GND` | **`GPIO 3`** (`ADC1_CH2`) / `GND` | Leave `VCC` pin unconnected |
| **`KY-019` 1-Ch Relay** | `VCC` / `GND` | `+5.0V` / `GND` | |
| | `IN` | **`GPIO 20`** | Drives backup air pump. **Many relay modules are active-LOW** — bench-test the exact module; if logic is inverted, rebuild firmware with `-DRELAY_ACTIVE_LOW=1` |
| | `COM` / `NO` *(green term)* | `12V` Battery `+` / Pump `+` *(PG9 #3)* | Pump `−` returns to Battery `−` |
| **Status LEDs** *(glow-through)* | Green Anode (`+`) | **`GPIO 45`** | via **`220–330 Ω`** resistor → LED → `GND` |
| | Amber Anode (`+`) | **`GPIO 46`** | via **`220–330 Ω`** resistor → LED → `GND` |
| | Red Anode (`+`) | **`GPIO 41`** | via **`220–330 Ω`** resistor → LED → `GND` |
| **White Night-Flash LED** | Anode (`+`) | **`GPIO 42`** | via `220 Ω` (or NPN transistor for max brightness) |

---

## 3. Single `PG9 #1` Umbilical Cable Wire Map (5-Core Shielded)
1. **Red:** `3.3V` (`DS18B20` VCC)
2. **Black (Shield):** Shared `GND` (`DS18B20` + Float + Piezo)
3. **Yellow:** `DS18B20` `DATA`
4. **Cyan/Blue:** `ZP2508` Float Switch signal
5. **Purple/White (twisted pair):** `27 mm` Piezo `+` signal

*(Route through `PG9 #1` with a **gravity drip-loop** straight into the bottom of the `40 mm` PVC pipe holding `sensor_pebble`.)*

---

## 4. Connectivity Modes (Firmware v2.1)

The ESP32-S3 runs **AP + STA simultaneously** (`WiFi.mode(WIFI_AP_STA)`):

- **AP (always on):** broadcasts `AquaGuard-Pond1` — farmer connects directly at the pond (`http://192.168.4.1`), works fully offline. No router needs mounting beside the product.
- **STA (when configured):** joins the farmhouse router (SSID/password set on the `192.168.4.1` settings page, saved to flash) and publishes telemetry/alerts to the MQTT broker over house internet. The phone app can then also use a cloud relay (`?cloud=https://…`, exposes the same `/api` JSON + `/alert.jpg`).

**Lite (Wi-Fi only):** omit the `SIM800L`, its 2200 µF cap and antenna feed-through entirely. On the settings page set `Use SIM Modem = 0`. Nothing else in the pin table changes.

**Pro (4G):** plug the optional modem board into the space occupied by the SIM800L above, with these differences vs the SIM800L rows:

| A7670E core board (EMEA/LASE) | Connection |
| :--- | :--- |
| `VIN` / `VBAT` | **3.8V rail, 2A+ capable** (or 5V-in variant with onboard regulator — verify board pinout; never feed bare 5V to a VBAT-only board) + 2200 µF cap |
| `TXD` / `RXD` | ESP32 `GPIO 44` / `GPIO 43` (UART 3.3V TTL) |
| `PWRKEY` | Free GPIO via NPN transistor, pulse HIGH ~1s at boot |
| Antenna | IPEX/U.FL pigtail through enclosure (keep the SMA feed-through hole) |
| SIM | Nano-SIM slot on core board (side-push variant preferred inside enclosure) |

Firmware modem selection: `TINY_GSM_MODEM_SIM800` (SIM800L) or the A7672X/A7670 driver for the LTE board — verify on the bench before production. AP+STA shares one radio/channel, and survival mode (`< 6.2V`) disconnects both AP and STA to save power.
