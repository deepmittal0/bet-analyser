# Replay lab v2.0

The extension runs completely locally. The companion Python tools are optional. The `Replay` tab combines four specialist agents, an input validator, an evidence review step and a report. These are deterministic orchestration steps, with a fitted softmax model for historical sports. No external LLM, credentials, betting-site access, real-money play or automated wagering.

| Module | Inputs | Actual implementation | Limits |
| --- | --- | --- | --- |
| Roulette | 37/38 pockets; optional calibrated video | Exact pocket/color rates; 100 × 1,000 independent draws; Wilson intervals; optional bright-ball annulus tracker / custom ONNX detector | Motion is descriptive. No reliable prediction of a future pocket. |
| Mines | 25 tiles, mine count, seed, safe tiles opened | Seeded board and reveals; conditional safe/mine rate; survival product; 100,000 conditional draws and 100,000 sequential survival trials | Every hidden tile has equal conditional odds. No location prediction. |
| Football | Results CSV, cutoff, score and minute; optional detection JSON | Existing venue Poisson model; fitted softmax calibrator; 50/50 blend; walk-forward time-split evaluation; constant-rate next-goal and match-result scenario; track IDs, pixel motion, closest visible spacing | No validated live next-goal model, automatic player identity, physical pitch calibration, injury/lineup or tactical quality measurement. |
| F1 | Historical normalized race results, starting grid and previous results; optional one-driver telemetry and local portrait | Race-level softmax trained from grid, historical wins, finishing form, team form and prior starts; separate grid baseline; held-out evaluation; linear gap scenario; actual speed and distance telemetry; track IDs, manual aliases | No validated live overtake or race-win model. Video pixel motion is not km/h; use timestamped official telemetry. |

The sports training layer uses cross-entropy gradient descent with L2 regularization and a fixed chronological split. Test group features incorporate results only from dates before each forecast. Football evaluates the final ~30% of eligible matches with fitted weights frozen, while historical inputs advance. F1 similarly freezes weights on the earlier 70% of races. The baseline is always reported. A video detector does not supply future outcome labels or hidden random state.

## Reproduce

```sh
node qa/analytics.test.cjs
python3 qa/package.py
# Optional public data requests, no gambling platform interaction
python3 tools/fetch_online.py research-inputs
python3 tools/online_inputs.py research-inputs
node qa/online.cjs research-inputs
```

The online results in [data/analytics-online-results.json](../data/analytics-online-results.json) are from real online random-number inputs and historical sports data. Re-fetching randomness changes the samples. Source data is not redistributed; the report records the exact inputs' sources and aggregate results. The 2024 racing result parser explicitly checks pagination for all 479 results and 24 races. OpenF1 telemetry comes from a separate 2023 practice session, not the races used in the backtest.

- [RANDOM.ORG HTTP interface](https://www.random.org/clients/http/api/) — two 1,000-draw samples mapped to roulette red and initial Mines safe-tile events. These are external draws, not observations from Stake or another casino.
- [Football-Data](https://www.football-data.co.uk/data.php) — 380 English Premier League 2024–25 final results. Odds columns discarded.
- [Jolpica](https://github.com/jolpica/jolpica-f1/blob/main/docs/endpoints/results.md) — 2024 race results and grid positions.
- [OpenF1](https://openf1.org/docs/) — 2023 Singapore FP1, driver #1, 09:35–09:36 UTC, 220 speed samples.

## Optional computer vision

Install Python 3.10+ and the optional dependencies. You must separately obtain a compatible, appropriately licensed ONNX model; this repository does not distribute model weights or input clips.

```sh
python3 -m pip install -r tools/requirements-vision.txt
python3 tools/vision.py match.mp4 tracks.json --model yolov8.onnx --mode football --step 3
python3 tools/vision.py race.mp4 tracks.json --model yolov8.onnx --mode f1 --threshold 0.35 --step 3
python3 tools/roulette_track.py spin.mp4 tracks.json --ellipse 313 288 310 162 --radius 9 --band 0.14
python3 qa/vision_test.py
```

The ellipse coordinates are example image pixels and must be adjusted for your clip. Use `--start`, `--end`, and `--crop X Y W H` for the YOLO runner. If a detector uses a custom class list, pass `--classes '{"0":"ball"}'` or an appropriate mapping. Standard raw YOLOv8 output and a three-head NHWC distributional output format are supported. NMS-exported and unsupported models are rejected. A generic COCO model recognizes classes, not a specific player or driver. Custom sports-trained models may be required for distant balls, close packs of cars, occlusions and fast motion.

In Replay, load the original video and matching JSON. The overlay uses the original image dimensions, timestamps, per-class NMS, IoU IDs and image-plane center differences. The optional label JSON can look like `{"1":"Driver A","2":"Team B"}`. This is human-supplied identity, not biometric identification. Use trusted telemetry for speed in km/h. The annulus tracker rejects ambiguous bright candidates and reports weak coverage rather than guessing at a pocket; the reported confidence field is a detection flag, not a calibrated score.

### Normalized race import

```json
[
  {"date":"2024-01-01","name":"Fictional GP 1","entries":[
    {"driver":"A","team":"Team A","grid":1,"finish":2},
    {"driver":"B","team":"Team B","grid":2,"finish":1}
  ]},
  {"date":"2024-01-08","name":"Fictional GP 2","entries":[
    {"driver":"A","team":"Team A","grid":2,"finish":1},
    {"driver":"B","team":"Team B","grid":1,"finish":2}
  ]}
]
```

The UI supplies a fictional 24-race demonstration by default. A trained F1 evaluation needs at least 12 races; forecasts from fewer than eight prior races fall back to the grid baseline. Use `tools/online_inputs.py` to produce the real 2024 input. The telemetry import expects OpenF1-style JSON including `date`, `driver_number` and `speed`. Gaps over two seconds are not integrated in estimated distance.

## Evidence and next work

- No signal for independent casino games. Even a perfectly fair probability cannot determine the next hidden outcome. Wilson intervals describe Monte Carlo sampling spread only.
- Future sports work needs larger multi-season training, external season-level validation, uncertainty calibration and time-aligned event/telemetry streams. Compare against simple baselines before interpreting model scores.
- Player labels, driver portraits, and metric-space calibration must come from trusted input. The overlay can abstain. Detection counts do not establish tracking accuracy.
- No live website automation or actual betting is implemented.
