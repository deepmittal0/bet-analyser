<div align="center">

<img src="ext/icons/128.png" width="104" alt="Bet Analyser logo">

# Bet Analyser

**A local-first research lab for probability, sports forecasting and computer vision**

![Version](https://img.shields.io/badge/Release-v2.0.0-55e6a5?style=flat-square)
![Chrome](https://img.shields.io/badge/Desktop_Chrome-Manifest_V3-4285F4?style=flat-square)
![Runtime](https://img.shields.io/badge/Runtime-Offline-55e6a5?style=flat-square)
![Language](https://img.shields.io/badge/JavaScript-Python-4479A1?style=flat-square)
![Mode](https://img.shields.io/badge/Mode-Simulation_only-59636e?style=flat-square)

[**Download for Chrome**](downloads/Bet-Analyser-Chrome.zip?raw=true) · [Video showcase](#video-showcase) · [Architecture](#architecture) · [Results](#measured-public-source-evaluation) · [Documentation](docs/replay-lab.md) · [Tests](#reproduce-and-check)

</div>

---

Bet Analyser is a free, offline Chrome side panel for learning about probability and evaluating models against rigorous baselines. It combines Monte Carlo experiments, historical sports forecasts, local video tracking and a transparent numerical agent pipeline.

> **Research and simulation only.** The software does not place wagers, read live casino accounts or guarantee future outcomes. Fair-game draws remain unpredictable. All estimates need evidence, and the demo overlays are illustrative.

<div align="center">

| 4 replay modules | 32 teaching models | 3.2M scored events |
| :---: | :---: | :---: |
| **Roulette · Football · F1 · Mines** | **5 statistical agents** | **3,200 seeded runs (v1.1)** |

</div>

## Video showcase

Four animated previews of the project in a widescreen desktop presentation. Select a preview or its MP4 link to open the full video with its audio. These edits illustrate the research concepts and do not represent a live bookmaker integration or proof of predictive accuracy.

<table>
<tr>
<td width="50%" valign="top">
<h3>01 · Roulette</h3>
<a href="assets/demos/roulette.mp4?raw=true"><img src="assets/demos/roulette.gif" width="100%" alt="Animated roulette ball tracking and probability dashboard"></a>
<p>Wheel motion, ball candidate tracking, fair pocket and color rates, Monte Carlo validation.</p>
<a href="assets/demos/roulette.mp4?raw=true"><strong>Full video · MP4 ↗</strong></a>
</td>
<td width="50%" valign="top">
<h3>02 · Football</h3>
<a href="assets/demos/football.mp4?raw=true"><img src="assets/demos/football.gif" width="100%" alt="Animated football tracking, tactical overlays and forecasting dashboard"></a>
<p>YOLO player detection, local track IDs, shot and spacing analysis, historical match estimates.</p>
<a href="assets/demos/football.mp4?raw=true"><strong>Full video · MP4 ↗</strong></a>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<h3>03 · Formula 1</h3>
<a href="assets/demos/formula1.mp4?raw=true"><img src="assets/demos/formula1.gif" width="100%" alt="Animated Formula 1 replay and speed telemetry dashboard"></a>
<p>Car detection, driver metadata, historical grid model, speed telemetry and closing-gap scenarios.</p>
<a href="assets/demos/formula1.mp4?raw=true"><strong>Full video · MP4 ↗</strong></a>
</td>
<td width="50%" valign="top">
<h3>04 · Mines</h3>
<a href="assets/demos/mines.mp4?raw=true"><img src="assets/demos/mines.gif" width="100%" alt="Animated 25-tile Mines demo with changing conditional probabilities"></a>
<p>Fictional tile reveals, exact conditional odds, cumulative survival and independent trials.</p>
<a href="assets/demos/mines.mp4?raw=true"><strong>Full video · MP4 ↗</strong></a>
</td>
</tr>
</table>

The GIFs have no audio. Full-duration MP4s are included for the four demos. The desktop dashboard presentation differs from the production side-panel layout. See [media credits](assets/README.md).

## Architecture

![Original five-agent architecture graphic](assets/graphics/architecture.webp)

*Original v1.1 ensemble diagram. The optional LLM explanation layer is a proposal. The current extension performs local numerical analysis without remote LLM calls.*

The v2.0 Replay lab adds a separate specialist-analysis pipeline:

```mermaid
flowchart TD
    A[Video, CSV, telemetry or demo inputs] --> B[Input validation]
    B --> C{Replay module}
    C --> D[Roulette and Mines probability]
    C --> E[Football and F1 historical models]
    D --> F[Monte Carlo and exact reference]
    E --> G[Time-aware baseline comparison]
    F --> H[Evidence review and abstention]
    G --> H
    H --> I[Local report and replay dashboard]
```

| Component | Implementation |
| --- | --- |
| Browser application | Manifest V3, vanilla JavaScript, HTML and CSS |
| Numerical agents | Frequency, recent window, transitions, three-outcome history, adaptive ensemble |
| Probability engine | Seeded Monte Carlo, exact distributions, Wilson intervals |
| Sports models | Poisson rates, fitted softmax models and chronological backtests |
| Optional vision | Python, OpenCV and ONNX Runtime with user-supplied YOLO models |
| Persistence | Local Chrome storage, notebook and CSV/JSON exports |
| Validation | Node.js tests, optional Python vision tests, Chromium replay smoke test |

## Replay analytics · v2.0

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

Actual optional video smoke tests used short research clips: football 20 sampled frames / 128 detections; F1 12 sampled frames / 12 detections at a low threshold; roulette heuristic 28 of 86 sampled frames with one candidate. These counts are not detection accuracy or identity guarantees. The repository contains edited demonstration clips. Raw inputs and model weights are not included.

## Install in desktop Chrome

![Installation guide for desktop Chrome](assets/graphics/installation.webp)

*The original v1.1 installation graphic remains applicable to the v2.0 ZIP.*

1. [Download the extension ZIP](downloads/Bet-Analyser-Chrome.zip?raw=true) and extract it.
2. Open `chrome://extensions` in desktop Chrome (116 or later) and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Pin **Bet Analyser** using the Extensions menu, then click its icon to open the side panel.

You can also download this repository as a ZIP and choose its **ext** folder in step 3. Do not select a ZIP file directly. No account, payment, API key, or Chrome Web Store install is required. Desktop Chrome extensions do not run in Chrome for iPhone.

## Statistical benchmark · v1.1

![Historical benchmark: 3.2 million scored events and ensemble versus baseline](assets/graphics/benchmark.webp)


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

### How the statistical agents work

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

Run from the project root with Node.js 18+ and Python 3.10+ (optional Python vision tools). The extension itself needs no build step.

```sh
node qa/catalog.cjs
node casino.test.cjs
node qa/agents.test.cjs
node qa/validate.cjs
node qa/analytics.test.cjs
node qa/benchmark.cjs
python3 qa/package.py
# Optional vision tests after installing tools/requirements-vision.txt
python3 qa/vision_test.py
```

The catalog and benchmark commands regenerate the guide and data files. The package command rebuilds the ZIP and checks its contents against the extension files. For an optional browser integration check, run `python3 qa/browser.py` with Python Playwright and an extension-capable Chromium installed.
