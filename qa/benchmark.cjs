'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {originals} = require('../game-registry.json');
const B = require('../ext/benchmark');
const C = require('../ext/casino');
const write = (file, text) => fs.writeFileSync(path.join(__dirname, '../data', file), text);
const seed = 42;
const fmt = x => x.toFixed(7);
const summary = ['demo,seed,runs,warmup_per_run,total_scored,theory,events,agent,accuracy,balanced_accuracy,brier,delta_vs_base,lower95,upper95'];
const byRun = ['demo,run,seed,events,base_correct,ensemble_correct'];
const seeds = new Set();
for (const {id} of originals) {
  const result = B.simulate(id, seed);
  for (const s of result.scores) {
    summary.push([id,seed,result.trials.length,result.warmup,result.count,fmt(result.trials[0].prior),
      result.positives,s.name,...[s.accuracy,s.balanced,s.brier,s.delta,...s.interval].map(fmt)].join(','));
  }
  result.trials.forEach((t,i) => {
    if (seeds.has(t.seed)) throw Error('Repeated run seed');
    seeds.add(t.seed);
    byRun.push([id,i+1,t.seed,t.positives,...[t.rows[0],t.rows.at(-1)].map(r=>r.tp+r.tn)].join(','));
  });
  console.log(id, 'accuracy, balanced accuracy, Brier:', ...['accuracy','balanced','brier'].map(k=>fmt(result.scores.at(-1)[k])));
}
write('scores.csv', summary.join('\n')+'\n');
write('runs.csv', byRun.join('\n')+'\n');
const history = (id, key) => Array.from(C.sample(id,500,key), x=>x?'W':'L').join('');
const examples = [
  ['Independent coin',history('flip',97)],
  ['Rare event',history('cases',82)],
  ['Artificial alternating pattern','WL'.repeat(250)]
];
write('example-histories.json', JSON.stringify(examples,null,2)+'\n');
console.log('Distinct seeds:',seeds.size);
