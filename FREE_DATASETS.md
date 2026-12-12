# Free Aquaculture Datasets for TinyML / Edge Impulse (AquaGuard NG-1)

Since no single public dataset contains *every* Nigerian catfish pond signal, combine **one acoustic**, **one surface-vision**, and **one IoT telemetry** dataset — then fine-tune with CSV/JPEG/audio logs recorded straight onto your Pebble's `microSD` card.

---

## 1. Acoustic / Hydrophone Feeding Datasets (`27 mm` Piezo + `LM358`)
| Dataset | What It Contains | Source |
| :--- | :--- | :--- |
| **MRS-FFIA** *(Multimodal Fish Feeding Intensity Assessment)* | Hydrophone audio & mel-spectrograms labeled by **feeding intensity** (none / weak / medium / strong) | [Mendeley Data (Part 1)](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEfOd51D22-HQo8miv9IoE_elJ_ok-2trlQ8MCLlSlPcmxLc4LYSDwf6tR9GS781S552a22kGvHwv9jV3cNVwUo0Tv81biM5GzWn-HjS_0SzCerKH6bo1pJpeIZaei3b1A0Znei6g==) · [Mendeley Data (Part 2)](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEODB273dfK8OkhvWnCDpOR-WK3xFSVrfjUiQApgMDVTbs1aOd1S20YQ6aI63jjwjaPOI61TkFDfxnIbQeOMdDIRovAD-CbenVYwbKHmoHB4nH_vrbwOvyDiT8BgS47hj2b7OMNdQ==) · [Zenodo](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFxC_OPGgvYKpK5jGH6yJq9kdvEkwSCT1qSSLtvddesz0JC7XwUPFECe4HQPOvNbOvUWCGJoXJo4Mfdzph2UjwlA3kHVBCSX-35Xpkc699UlHoxAyo4PUnw==) |
| **Fish Sound Detector** *(Mote / Axiom)* | Labeled hydrophone recordings, spectrograms, and Python annotation scripts | [GitHub (`axiom-data-science/project-classify-fish-sounds`)](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFAoByvlAQm6z-rbw44F8OopVg5NYf_moI4ZlKyvZJvyeLV3OArITfO-vdhTc6P0Uz9sKDU7FSo35Ki0p7xtRaD_0soby4Ny7Wli6TvNqpG9hHuuzvrHQvFAjz36ZbheteWc0Td8Hr-6XpagTwOCRrz-eLVIto34=) |
| **GLUBS** *(Global Library of Underwater Biological Sounds)* | Reference biological underwater audio for separating fish sounds from background noise | [Zenodo](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGpIu0jR18wCSLJ6oUU2in7PChMlHraRC_6fPS44Wi9cpxIYae_Q7BSIsAh2i_3NwYsLq3dDCdeLh-RI4DH-PqJ8keLk7bbXkXI_yWd7sW8ZnWVURICz6lMGg==) |

---

## 2. Overhead Surface Vision Datasets (`ESP32-S3` `OV3660` Camera)
| Dataset | Classes / Use Case | Source |
| :--- | :--- | :--- |
| **`dead fish 3`** | Annotated `fish-alive` vs. `fish-dead` images for mortality alerts | [Roboflow Universe](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE4JUXOdKlDUGMk8_KHPTqmWdlRhUr7RzoLfliGHX26DDvz7SjqjTY9xNqzonq6I8CudZp_HOxVSgG_aGRiazslQ-CDip1DLpvmgKOM85DVxlC5sS4Dz5IDWnjksfbCFk_MKtApYhZAzgsAwSxV4r3UTA==) |
| **`floating-dead-fish`** | Surface-floating dead fish detection for pond cameras | [Roboflow Universe](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG6yhlY0wYG5qf6g0M8A0flzKYu3gud25qR_0VzwKur0g5aqxGVkZTgWcSk71OMBzn46U_Q_8a_bG9cK66C8s0dnqEzdvlypQ63jzzjaV_mrfHjivuufRvdPi) |
| **`Fish Feeding 500`** | Overhead feeding frenzy vs. calm/low-activity states | [Roboflow Universe](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQERUTcIgm1QPzIf7dDD99JhI7PKqd5-umWUY5J-q-lW0Ez4ikO9x_-s815VmgMezx1FimH7JonXcDwtVHAkvCoQQlZc7to3wZoZYjYgtzd2oZu0gqvCKFKMm9QMuvmAJNk9wOnddMBxfGtEDRaVeAJwIICYPz9izm2ZA6A=) |
| **`Aquaculture Dataset`** | Multi-species aquaculture images (tilapia, carp, etc.) | [Roboflow Universe](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQErFj1pZq9X0sdpRCMXoKdV21TI9KV9Y-nicj0uY2TSaXUBRoiLzmi5OIfUinbpKmvH7aD8LjY0RPgLbxSNt3tQ_0qEYrZl_fTLwIVK_2evlV38RvyjdShxlR_0qEYrZl_fTLwIVK_2evlV38RvyjdShxlR_0qEYrZl_fTLwIVK_2evlV38RvyjdShxlR_0qEYrZl_fTLwIVK_2evlV38RvyjdShxlR) |

*(Note: verify Roboflow export format — **TensorFlow Lite / FOMO** works best on `ESP32-S3` via Edge Impulse.)*

---

## 3. Catfish & IoT Water-Quality Tabular Datasets
| Dataset | Parameters | Source |
| :--- | :--- | :--- |
| **NRF Aquaponics Catfish Dataset** | Catfish-specific IoT monitoring data | [Kaggle](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEHViaLYyYEQYYiY_lJEaiSwUAsE7HANmEhco98jyyuN7OQmenznneH7Gb47hCMRMHFMtmmczoQqOkYmcSz9t7eFpjo6SDNQ73Av1wVFoyg6Kprm4AKpKS0wg9xDGFnBTCW-iYuLyrgPmTkHktecstrLZ9xfYHJQ5xfU03jMJSjOiWj) |
| **A Simple Dataset of Aquaponic Fish Pond IoT** | 3-month ESP8266 time-series (`pH`, `TDS`, water `temp`) | [Kaggle](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHFywmn4k-Q3x1vP4QhrLgsQrG7oJ8EsumERYAXQGOy6BNmf9acq1P2Cih7qwxE9SYRm1ksNpRY827N7VI4G96icVgGxFe7125nfEIF5lfRE7nxAlL1EntWVb6-bedexNbqI_GLx_TnQxsZo5SirCQ62vZgfsKweQ==) |
| **Real-Time Pond Water Dataset** | Small/medium fish-pond physical water telemetry | [Kaggle](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEZUKHFFxyv-OOGdIBr3Fn0N8ggeVA_AifDEdMuO9-8pKxu0GsgRhrlPBjEgREoDR6RCgyaZUT8MhOmFEpgT32DfrAgNtv5Nj6mjUg7NQKNwRk4pt7iZfxQQQwhBUUzuiuox6Nwn3ASBP9U7_ZcHWjLT-G9E-ElSk9UmS5qHGE4RWi4x8t1gGqKU222oDP8doIhEw==) |

---

## 4. Recommended TinyML Pipeline (Free)
1. **Baseline (v1):** Flash `firmware/aquaguard_ng1.ino` — it automatically logs CSV sensor telemetry (`/logs.csv`) + alert JPEGs (`/img_*.jpg`) onto the `microSD` card.
2. **Pre-train:** Upload **MRS-FFIA** (audio) + **`floating-dead-fish`** / **`Fish Feeding 500`** (images) to **Edge Impulse** (free tier).
3. **Fine-tune:** Add 2–3 weeks of your own Nigerian pond logs & images from the `microSD` card, quantize to **int8**, export as an Arduino library, and drop straight into `aquaguard_ng1.ino` (`ESP32-S3` `ESP-NN` runs it locally with zero internet!).
