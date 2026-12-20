<div align="center">

<img src="ext/icons/128.png" width="96" alt="Bet Analyser logo">

# BET ANALYSER

**Offline probability research · Sports replay analytics · Computer vision**

![Version](https://img.shields.io/badge/version-2.0-24c98b?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Chrome-4285F4?style=flat-square)
![Runtime](https://img.shields.io/badge/runtime-local-24c98b?style=flat-square)
![Mode](https://img.shields.io/badge/mode-simulation_only-555?style=flat-square)

[Installation](#install-in-desktop-chrome) · [Replay analytics](#version-20--replay-analytics) · [Architecture](#architecture) · [Benchmarks](#test-the-80-claim) · [Testing](#reproduce-and-check)

</div>

---

A free, offline Chrome side panel for practising probability, exploring historical sports forecasts and reviewing local video tracks. **Simulation only. No real money, live casino integration, or guaranteed predictions.**

## Replay showcase

| Module | Analytical focus | Evidence |
| --- | --- | --- |
| Roulette | Exact pocket probabilities and optional ball tracking | Monte Carlo and public random samples |
| Mines | Conditional tile probabilities and survival | Fictional board simulations |
| Football | Historical match forecasts and YOLO review | Chronological held-out matches |
| Formula 1 | Grid, driver form and telemetry | Historical race backtest |

## Architecture

```mermaid
flowchart LR
    A[Local inputs] --> B[Validation]
    B --> C[Specialist analysis]
    C --> D[Evidence and abstention]
    D --> E[Local report]
    F[Historical outcomes] --> G[Frequency]
    F --> H[Recent 20]
    F --> I[Transitions]
    F --> J[Last three]
    G --> K[Adaptive ensemble]
    H --> K
    I --> K
    J --> K
    K --> E
```

The statistical ensemble updates its weights after observed outcomes. Replay modules use separate domain-specific methods. An LLM explanation layer is a proposed concept, not a requirement or an implemented remote service.

## Benchmark at a glance

| 3,200 simulation runs | 3.2 million scored events | 32 teaching demos |
| :---: | :---: | :---: |
| 69.01% ensemble accuracy | 69.20% baseline accuracy | 50.00% balanced accuracy |

The baseline outperformed the ensemble on average. These results do not establish a betting advantage.

## Version 2.0 — Replay analytics

Four new modules in the **Replay** tab combine specialist agents, exact probability, learned sports forecasts, video tracking and reproducible evaluation.

- **Roulette** — European/American pocket and color probabilities, 100,000 simulated draws and an optional calibrated fixed-camera ball tracker.
- **Mines** — interactive fictional 25-tile board, conditional probabilities and cumulative survival, with independent conditional and sequential simulations.
- **Football** — historical Poisson/softmax ensemble, time-cutoff training, held-out comparison, remaining-time/next-goal scenario and optional YOLO video review.
- **Formula 1** — grid and past-form softmax model, chronological backtest, driver/team history, gap projection, official-format speed telemetry and local driver portraits.
- **Agent pipeline** — input validation, specialist analysis, evidence/abstention and reporting. Learning is local numerical modelling, with no remote LLM or betting connection.

See the [Replay lab documentation](docs/replay-lab.md) for model requirements, data formats, commands, limitations and video tracking setup.

### Measured public-source evaluation

| Test | Observed | Reference |
| --- | ---: | ---: |
| 1,000 online draws mapped to roulette red | 47.50% | 48.65% theoretical |
| 1,000 online draws mapped to first Mines safe tile | 89.70% | 88.00% theoretical |
| English Premier League 2024/25, 99 held-out matches | 47.47% top-1, 1.0054 log loss | Poisson 45.45%, 1.0050 log loss |
| 2024 F1, eight held-out races | 37.50% top-1, 2.0506 log loss | Grid baseline 50.00%, 2.1389 log loss |
| OpenF1 Singapore FP1 telemetry, 220 samples | 282 km/h peak | recorded speed field |

The [benchmark JSON](data/analytics-online-results.json) includes Brier scores, source URLs, sample counts, Wilson intervals and the local Monte Carlo results. Public random-number samples are not casino rounds. Sports estimates are uncalibrated for live use; F1 accuracy was worse than the grid baseline in this small test. No predictive advantage or profit was established.

Actual optional video smoke tests used short research clips: football 20 sampled frames / 128 detections; F1 12 sampled frames / 12 detections at a low threshold; roulette heuristic 28 of 86 sampled frames with one candidate. These counts are not detection accuracy or identity guarantees. No original clips or model weights are redistributed.

## Install in desktop Chrome

1. [Download the extension ZIP](downloads/Bet-Analyser-Chrome.zip?raw=true) and extract it.
2. Open `chrome://extensions` in desktop Chrome (116 or later) and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Pin **Bet Analyser** using the Extensions menu, then click its icon to open the side panel.

You can also download this repository as a ZIP and choose its **ext** folder in step 3. Do not select a ZIP file directly. No account, payment, API key, or Chrome Web Store install is required. Desktop Chrome extensions do not run in Chrome for iPhone.

## Test the 80% claim

Select **Games → Dice → Test 5 agents over 100 runs**. Change the game to **Cases** to see why a high raw score can be misleading. Under **Agents**, choose **Artificial pattern** to see a deliberately predictable sequence. Choose **Replay a W/L history** to score 51–2,000 completed outcomes in chronological order. Use a consistent definition of W throughout.

Version 1.1.0 compares five statistical agents with the known event probability in 32 independent-round teaching models. Each seeded run trains on 50 outcomes, then scores 1,000 forecasts, predicting before updating. The same outcomes are scored for every agent. With 100 runs per demo and seed 42, that gives **3,200 runs and 3.2 million scored events**. Results below are equal-weight averages across demos.

| Forecast | Accuracy | Balanced accuracy | Brier score ↓ |
|---|---:|---:|---:|
| Base rate | 69.20% | 50.00% | 0.19359 |
| Frequency | 69.11% | 50.01% | 0.19417 |
| Recent 20 | 67.50% | 49.99% | 0.20208 |
| Transitions | 69.05% | 50.01% | 0.19464 |
| Last three | 68.77% | 50.00% | 0.19629 |
| Ensemble | 69.01% | 50.00% | 0.19482 |

**No agent reached 80% balanced accuracy on any independent demo.** In the Blackjack example the event is a natural opening. Predicting its absence on every round gets 95,218 out of 100,000 right and misses every natural. Balanced accuracy averages the fraction of W detected and the fraction of L detected, giving this strategy 50%. Brier score averages squared probability errors. No payouts or profits are measured.

### How the agents work

Frequency estimates the overall rate, Recent 20 uses a moving window, and the two conditional agents track what followed the last one or three events. The ensemble adapts their weights after each outcome using squared error. Probabilities of 0.5 or more count as W. Agents never receive the seed. The known base rate is a separate reference. For history replay, that reference is frozen at (first 50 W count + 1) / 52. The artificial control alternates W and L on purpose.

- [scores.csv](data/scores.csv) contains per-demo metrics and approximate 95% paired t intervals for the accuracy difference from baseline across 100 runs. Values are fractions. Intervals describe simulation variability, with no correction for multiple comparisons.
- [runs.csv](data/runs.csv) contains each derived seed, event count and correct classifications for the baseline and ensemble. The panel’s **Export CSV** includes all agents for the selected test.
- [example-histories.json](data/example-histories.json) contains three synthetic sequences for replay. Copy only the W/L string.
- [game-registry.json](game-registry.json) contains the guides, model IDs and source links. The [public listing](https://stake.com/casino/group/stake-originals?sort=popular) showed 31 matching titles. Zoo is a fictional extra retained from the earlier index. Third-party games and every variation of the listed games are outside this collection.

These examples use simplified events and invented parameters. See the provider’s [event descriptions](https://stake.com/provably-fair/game-events) and [verification overview](https://stake.com/provably-fair/implementation). A later seed disclosure can help verify a completed round. Past results cannot identify the next independent draw. The lab has no live connection to Stake.

## Other features

- **Games** includes searchable guides, reproducible single runs and an exact streak calculation under each independent model.
- **Football** supports fictional fixtures and historical CSVs, with a Poisson forecast, date cutoff and rolling backtest.
- **Notebook** stores selected summaries on this device and exports JSON. No browsing access, credentials, telemetry or remote model calls. See [privacy](ext/privacy.html).

## Reproduce and check

Run from the project root with Node.js 18+ and Python 3.9+. The extension itself needs no build step.

```sh
node qa/catalog.cjs
node casino.test.cjs
node qa/agents.test.cjs
node qa/validate.cjs
node qa/analytics.test.cjs
node qa/benchmark.cjs
python3 qa/package.py
```

The catalog and benchmark commands regenerate the guide and data files. The package command rebuilds the ZIP and checks its contents against the extension files. For an optional browser integration check, run `python3 qa/browser.py` with Python Playwright and an extension-capable Chromium installed.
