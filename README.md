<img src="ext/icons/128.png" width="72" alt="Bet Analyser logo">

# Bet Analyser

A free, offline Chrome side panel for practising probability and exploring historical football forecasts. **Simulation only. No real money, live casino integration, or guaranteed predictions.**

## Install in desktop Chrome

1. [Download the extension ZIP](downloads/Bet-Analyser-Chrome.zip?raw=true) and extract it.
2. Open `chrome://extensions` in desktop Chrome (116 or later) and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Pin **Bet Analyser** using the Extensions menu, then click its icon to open the side panel.

You can also download this repository as a ZIP and choose its **ext** folder in step 3. Do not select a ZIP file directly. No account, payment, API key, or Chrome Web Store install is required. Desktop Chrome extensions do not run in Chrome for iPhone.

## What's inside

- **Games:** Run eight fictional demos with reproducible seeds. Compare event rates with theory and test whether a streak is surprising under an independent toy model. The 32-game index also lists games for reference; only eight are simulated.
- **Football:** Try fictional fixtures or import one league’s historical results. Forecast using an independent Poisson model, rewind the cutoff date, and compare Brier score and log loss against a league-frequency baseline.
- **Notebook:** Save, remove or export analyses locally. No browsing access, credentials, telemetry or remote model connection.

The demos are educational approximations, not replicas of any casino's odds, rules or payouts. This is an offline statistical tool, not an Astra-powered agent. See the [privacy notice](ext/privacy.html) and [game reference index](game-registry.json).

## Checks

```sh
node casino.test.cjs
node qa/validate.cjs
```

The seeded test runs 100,000 trials per game and checks theory, repeatability and streak calculations. Package tests verify the manifest, icons and football cutoff behavior. You can preview the panel UI with a local static server serving `ext`. The project is distributed as an unpacked extension, not through the Chrome Web Store.
