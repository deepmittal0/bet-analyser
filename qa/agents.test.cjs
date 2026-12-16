'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const C = require('../ext/casino');
const B = require('../ext/benchmark');
const {originals} = require('../game-registry.json');
const context = {window:{}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../ext/catalog.js','utf8'),context);
assert.equal(new Set(originals.map(x=>x.id)).size,32);
for (const [i, {id,name,family,guide}] of originals.entries()) {
  assert.deepEqual(Array.from(context.window.GameCatalog[i]),[name,id,family,guide]);
  assert.equal(C.describe(id).title,name);
  const sample = C.run(id,100000,42);
  assert(Math.abs(sample.observed-sample.theoretical)<.007,id);
}
const dice = B.simulate('dice');
assert.deepEqual(dice,B.simulate('dice',42));
assert.equal(new Set(dice.trials.map(t=>t.seed)).size,100);
assert.equal(dice.count,100000);
assert.equal(dice.scores[0].brier,.25);
assert.equal(dice.scores[0].balanced,.5);
assert.equal(dice.scores[0].accuracy,dice.positives/dice.count);
assert.equal(B.csv(dice).trim().split('\n').length,601);
assert.notEqual(dice.positives,B.simulate('dice',4294967295).positives);
for (const row of dice.scores) {
  assert(Math.abs(row.balanced-.5)<.015);
  assert(Math.abs(row.delta-row.accuracy+dice.scores[0].accuracy)<1e-12);
  assert(row.interval[0]<=row.delta && row.interval[1]>=row.delta);
}
for (const seed of [null, NaN, -1, 4294967296, .25]) assert.throws(()=>B.simulate('dice',seed));
assert.throws(()=>B.simulate('constructor'));
assert.throws(()=>B.replay('W'.repeat(50)));
assert.throws(()=>B.replay('WL'.repeat(1001)));
assert.throws(()=>B.replay('WL'.repeat(100)+'X'));
const mixed = B.replay('W'.repeat(50)+'L'.repeat(15)+'W');
assert.equal(mixed.count,16);
assert.equal(mixed.trials[0].prior,51/52);
assert.equal(mixed.scores[0].accuracy,1/16);
assert.equal(mixed.scores[0].balanced,.5);
assert.equal(B.replay('L'.repeat(100)).scores[0].balanced,null);
// Opposite held-out labels must be scored against identical prior forecasts.
const first = B.replay('WL'.repeat(25)+'W');
const other = B.replay('WL'.repeat(25)+'L');
for (const [i,r] of first.scores.entries()) {
  assert.equal(r.accuracy+other.scores[i].accuracy,1);
  assert(Math.abs(Math.sqrt(r.brier)+Math.sqrt(other.scores[i].brier)-1)<1e-12);
}
const pattern = B.replay('W, L '.repeat(250));
assert.equal(pattern.scores.at(-1).balanced,1);
assert.equal(pattern.scores[0].balanced,.5);
const rare = B.simulate('cases');
assert(rare.scores[0].accuracy>.9 && rare.scores[0].balanced===.5);
console.log('32 demos, 100-run benchmark, error handling, score timing, rare events and artificial control passed.');
