# AquaGuard cloud relay (optional)

The phone app works **fully offline** against the pond unit's own Wi-Fi AP
(`http://192.168.4.1/api`, `alert.jpg`, `cam.jpg`). A cloud relay is only needed
so the farmer can see the pond from home/town.

## Device side (firmware v2.1)

- ESP32-S3 runs **AP+STA**: its own AP at the pond always works; the station
  joins the farmhouse router and publishes MQTT to the configured broker
  (settings page at `192.168.4.1`: broker host, user, password, interval).
- Topics: telemetry `aquaguard/<device>/telemetry`, alerts
  `aquaguard/<device>/alert`, commands `aquaguard/<device>/cmd`
  (`air on`, `air off`, `snap`, `status`).
- Over Wi-Fi the ESP32 can use authenticated/TLS brokers — prefer a private
  broker over the old public-broker default.

## App side

Open the app once with a relay URL, e.g.

```text
index.html?cloud=https://your-relay.example.com
```

The URL is saved in `localStorage` (`ag_cloud_url`). The app always tries the
local AP first; if unreachable it falls back to the relay. The relay must expose:

| Endpoint | Content |
| :--- | :--- |
| `GET /api` | Same JSON shape as the device's `/api` (keys `t`, `bv`, `ct`, `pz`, `cam`, `pred`, `snapId`, …) |
| `GET /alert.jpg` | Latest alert snapshot JPEG |
| `GET /cam.jpg` | Latest camera JPEG |

Any tiny HTTP relay that subscribes to the MQTT topics and serves those three
routes satisfies the contract. Until a relay is configured, the app is
local-AP only and needs no internet at all (Tailwind, fonts, TensorFlow.js and
the COCO-SSD detector are all vendored under `vendor/`).
