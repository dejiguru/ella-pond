# Test samples

Photos used by `model-test.html` → **Load 34 sample photos**. They are downloaded
from [picsum.photos](https://picsum.photos), which serves photos from Unsplash
under the [Unsplash licence](https://unsplash.com/license).

| File | Content | Expected result |
|------|---------|-----------------|
| `dog.jpg` | black puppy | Predator / animal |
| `person.jpg` | person by the water | Human intruder |
| `bird.jpg` | vulture in flight | Predator / animal |
| `laptop.jpg` | laptop on a desk | Not a pond photo |
| `sample-01.jpg` … `sample-30.jpg` | mixed random photos (people, animals, objects, landscapes) | detector + water AI mix |

`sample-03`, `sample-05` and `sample-26` contain people; `sample-15` is a cat;
`sample-09` is a laptop. Most other numbered photos are objects or landscapes
and should be rejected or read as water only when the colours really match.

Synthetic water samples (healthy, green algae, muddy, foam, grey wall) are drawn
in the browser by the test page, marked **SYNTHETIC**, and tested with the water
analyzer only — not the object detector.
