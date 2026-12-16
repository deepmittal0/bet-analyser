// One-step-ahead evaluation. Agents see only completed W/L outcomes.
(function (root) {
  'use strict';
  const C = typeof module === 'object' ? require('./casino.js') : root.CasinoLab;
  const names = ['Base rate', 'Frequency', 'Recent 20', 'Transitions', 'Last three', 'Ensemble'];
  const warmup = 50, scored = 1000, runs = 100;
  const smooth = (wins, total) => (wins + 1) / (total + 2);

  function agents() {
    let n = 0, wins = 0, recent = 0, bits = 0;
    const ring = new Uint8Array(20);
    const seen = new Uint32Array(10), hits = new Uint32Array(10);
    const weights = [1, 1, 1, 1];
    function predict() {
      const global = smooth(wins, n);
      const estimate = index => (hits[index] + 8 * global) / (seen[index] + 8);
      const ps = [global, smooth(recent, Math.min(n, 20)), estimate(bits & 1), estimate(2 + bits)];
      let weighted = 0, total = 0;
      for (let j = 0; j < weights.length; j++) {
        weighted += weights[j] * ps[j];
        total += weights[j];
      }
      return [...ps, weighted / total];
    }
    function learn(y, ps) {
      let sum = 0;
      for (let j = 0; j < weights.length; j++) {
        weights[j] *= Math.exp(-((ps[j] - y) ** 2));
        sum += weights[j];
      }
      // A small share keeps previously weak agents responsive to changes.
      for (let j = 0; j < weights.length; j++) weights[j] = .99 * weights[j] / sum + .01 / 4;
      if (n >= 1) { seen[bits & 1]++; hits[bits & 1] += y; }
      if (n >= 3) { seen[2 + bits]++; hits[2 + bits] += y; }
      bits = ((bits << 1) | y) & 7;
      recent += y - ring[n % 20];
      ring[n % 20] = y;
      wins += y;
      n++;
    }
    return {predict, learn};
  }

  // The theory baseline is known for demos. Freeze a training-only estimate for user histories.
  function evaluate(outcomes, theory, seed = null) {
    if (outcomes.length <= warmup) throw Error('Enter at least 51 W/L outcomes in time order.');
    const state = agents();
    const rows = names.map(name => ({name, tp:0, tn:0, squared:0}));
    let positives = 0, prior = theory;
    for (let i = 0; i < outcomes.length; i++) {
      const ps = state.predict();
      if (i === warmup && prior == null) prior = ps[0];
      const y = outcomes[i];
      if (i >= warmup) {
        positives += y;
        for (let j = 0; j < rows.length; j++) {
          const p = j ? ps[j-1] : prior;
          if (p >= 0.5) rows[j].tp += y;
          else rows[j].tn += 1 - y;
          rows[j].squared += (p - y) ** 2;
        }
      }
      state.learn(y, ps);
    }
    return {seed, prior, count:outcomes.length - warmup, positives, rows};
  }

  function metrics(row, count, positives) {
    const negatives = count - positives;
    return {
      accuracy:(row.tp + row.tn) / count,
      balanced:positives && negatives ? (row.tp / positives + row.tn / negatives) / 2 : null,
      brier:row.squared / count
    };
  }

  function summarize(id, trials) {
    const count = trials.reduce((n, t) => n + t.count, 0);
    const positives = trials.reduce((n, t) => n + t.positives, 0);
    const scores = names.map((name, j) => {
      const total = {tp:0, tn:0, squared:0};
      const gaps = trials.map(t => {
        const r = t.rows[j], b = t.rows[0];
        total.tp += r.tp;
        total.tn += r.tn;
        total.squared += r.squared;
        return (r.tp + r.tn - b.tp - b.tn) / t.count;
      });
      const delta = gaps.reduce((s, x) => s+x, 0) / gaps.length;
      const ss = gaps.reduce((s, x) => s+(x-delta)**2, 0);
      // Paired t interval over 100 equal-sized seeded runs (99 df), descriptive only.
      const half = gaps.length === runs ? 1.9842 * Math.sqrt(ss / (runs * (runs-1))) : null;
      return {name, ...metrics(total,count,positives), delta,
        interval:half == null ? null : [delta-half, delta+half]};
    });
    return {id, count, positives, scores, trials, warmup};
  }

  function simulate(id, seed = 42) {
    const {theoretical} = C.describe(id);
    if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw Error('Use an integer seed from 0 to 4294967295.');
    // Offset each game so equivalent event probabilities do not reuse the same stream.
    let offset = 0;
    for (const ch of id) offset = (Math.imul(offset, 31) + ch.charCodeAt(0)) >>> 0;
    const trials = Array.from({length:runs}, (_, i) => {
      const key = (seed + offset + Math.imul(i, 0x9e3779b9)) >>> 0;
      return evaluate(C.sample(id, warmup + scored, key), theoretical, key);
    });
    return {...summarize(id, trials), seed};
  }

  function replay(history) {
    const h = C.getHistory(history);
    return summarize('history', [evaluate(Uint8Array.from(h, c => Number(c === 'W')))]);
  }

  function csv(result) {
    const lines = ['source,run,seed,prior,warmup,scored,events,agent,true_W,true_L,accuracy,balanced_accuracy,brier'];
    result.trials.forEach((t,i) => {
      for (const r of t.rows) {
        const m = metrics(r,t.count,t.positives);
        lines.push([result.id,i+1,t.seed,t.prior,warmup,t.count,t.positives,r.name,r.tp,r.tn,
          m.accuracy,m.balanced,m.brier].join(','));
      }
    });
    return lines.join('\n') + '\n';
  }
  const api = {simulate,replay,csv};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Benchmark = api;
})(globalThis);
