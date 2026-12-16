'use strict';
const assert=require('node:assert/strict');
const {run}=require('./ext/casino.js');
const ids=['dice','mines','keno','limbo','plinko','blackjack','hilo','crash'];
for(const id of ids) {
  const r=run(id,100000,42,'W, L, L, W, L');
  assert.deepEqual(r,run(id,100000,42,'WLLWL'));
  assert.equal(r.trials,100000);
  assert.equal(r.observedLongest,2);
  assert(r.streakTail>=0&&r.streakTail<=1);
  assert(Math.abs(r.observed-r.theoretical)<.007,id+' Monte Carlo deviation too large');
  console.log(id,r.count,r.theoretical.toFixed(6),r.observed.toFixed(6));
}
assert.equal(run('dice',1,0,'LL').streakTail,.25);
assert.equal(run('dice',1,0,'LLW').streakTail,.375);
assert.equal(run('dice',1,0,'WW').streakTail,1);
assert.equal(run('dice',1,0).streakTail,null);
assert.equal(run('dice',1,0).observedLongest,null);
assert.throws(()=>run('dice',1,0,'lol'),/only W and L/);
assert.throws(()=>run('dice',0,0),/rounds/);
assert.throws(()=>run('dice',2,-1),/seed/);
assert.throws(()=>run('__proto__',2,0),/supported/);
assert.throws(()=>run('dice',10,0,'L'.repeat(2001)),/at most/);
console.log('CasinoLab 8-model checks passed, including seeded repeatability and exact streak cases.');
