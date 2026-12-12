# TinyML calibration workflow (field data → weights)

The on-device classifier in `tinyml_pond.cpp` is a hand-tuned linear softmax
(7 features, 4 states: NORMAL / FEEDING / PANIC / HYPOXIA). Its weights are
starting guesses, not trained values. Use real pond logs to tune them:

1. **Collect data.** Flash field units (any tier). Download `logs.csv` from
   the device settings page (`/logs` endpoint) after 2–4 weeks, or collect
   cloud-relay `history.jsonl` files. Columns include piezo peak, camera
   motion, temp, pump/water flags, and the current ML state/confidence.
2. **Label events.** Mark known feeding windows (from `cfgFeed1Hr/2Hr`),
   known outages/low-water periods, and any keeper-confirmed panic events.
3. **Fit weights offline.** Replicate the feature normalization in
   `tinyml_pond.cpp` (piezo/500, rms/180, impulses/18, temp stress, flags,
   cam/10) in your favourite tool (Python/scikit-learn logistic regression
   is enough), train on the labeled rows, and export the 4×7 weight matrix
   plus 4 biases.
4. **Paste & flash.** Replace `kWeights` / `kBias` in `tinyml_pond.cpp`,
   recompile, and roll out over OTA (same firmware for Lite/Pro/existing
   boards). Keep the old weights in the commit history for rollback.
5. **Sanity-check on device.** Watch the `ml`/`mlc` fields in `/api` for a
   week against feeding times; PANIC should fire rarely and only during
   real thrashing, HYPOXIA mainly when pump is off + water low + hot.

Notes:
- The piezo EMA baseline in `infer()` already adapts per pond, which handles
  different pond sizes/pumps better than fixed thresholds.
- Do not train on demo/sample telemetry (`webapp/sample-telemetry.json`) —
  its fields (DO, pH, turbidity) do not come from the real sensors.
