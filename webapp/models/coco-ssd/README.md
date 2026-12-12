# ELLA Pond COCO-SSD detector

Pretrained **SSDLite MobileNetV2** object detector, served locally so the pond
camera works without internet. It detects 80 everyday object classes, including:

- `person` → **human intruder** alert
- `bird`, `dog`, `cat`, `cow`, `horse`, `sheep`, `elephant`, `bear`, `zebra`,
  `giraffe` → **predator / animal** alert
- any other confident object (laptop, chair, car, food…) → **not a pond photo**

It does **not** classify water quality. Green algae, muddy water and surface
foam are handled by the offline colour/texture analyzer in `ai-engine.js`
(`analyzeWaterLook`). A custom 5-class trained model can still be enabled with
`?custommodel` in the URL.

## Files

| File | Size | Purpose |
|------|------|---------|
| `model.json` | 515 KB | graph + weights manifest |
| `group1-shard1of5` … `group1-shard5of5` | 16.0 MB | quantised weights |
| `../vendor/coco-ssd.min.js` | 9 KB | TensorFlow.js COCO-SSD API |
| `../vendor/tf.min.js` | 1.4 MB | TensorFlow.js runtime |

Loaded by `webapp/vision-model.js`:

```js
cocoSsd.load({ base: 'lite_mobilenet_v2', modelUrl: './models/coco-ssd/model.json' })
```

## Source and licence

- Model: <https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd>
- Weights: `https://storage.googleapis.com/tfjs-models/savedmodel/ssdlite_mobilenet_v2/`
- Licence: Apache-2.0

To refresh the weights, download `model.json` and the five
`group1-shard*of5` files into this folder.
