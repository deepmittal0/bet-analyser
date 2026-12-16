'use strict';
(() => {
  const B = window.Benchmark;
  const scenario = $('scenario');
  const group = el('optgroup');
  group.label = 'Fictional demos';
  for (const [name,id] of demoGames) group.append(new Option(name,id));
  scenario.prepend(group);
  scenario.value = 'dice';
  let result, note;
  const points = v => (v > 0 ? '+' : '') + (100*v).toFixed(2);
  const balanced = v => v == null ? 'N/A' : pct(v);

  function reset() {
    result = note = null;
    $('report-card').hidden = true;
    $('report').replaceChildren();
  }
  function configure() {
    reset();
    const id = scenario.value;
    const history = id === 'history', demo = !history && id !== 'pattern';
    $('seed-field').hidden = $('test-seed').disabled = !demo;
    $('replay-field').hidden = $('sequence').disabled = !history;
    $('run-tests').textContent = demo ? 'Run 100 simulations' : 'Replay sequence';
    $('test-rule').textContent = demo ? C.describe(id).assumption : history
      ? 'Use one consistent event definition. The first 50 outcomes set the baseline. Use only W, L, spaces or commas.'
      : 'Positive control. This invented sequence alternates perfectly for 500 rounds, so the agents have a real pattern to learn.';
  }
  function render() {
    const root = $('report');
    const {id, count, positives, scores, trials, warmup} = result;
    const sim = result.seed != null;
    const title = sim ? C.describe(id).title + ' · seed ' + result.seed :
      id === 'pattern' ? 'Artificial pattern' : 'History replay';
    const base = scores[0], mix = scores.at(-1);
    root.append(el('div', title, 'kicker'), el('h2','Ensemble vs base rate'));
    const box = metricBox();
    stat(box, 'Balanced accuracy', balanced(mix.balanced));
    stat(box, 'Accuracy difference', points(mix.delta)+' pp');
    root.append(box);
    p(root, trials.length+' '+(sim?'runs':'sequence')+' · '+count.toLocaleString('en-US')+
      ' scored after '+warmup+' practice rounds each. W occurred '+pct(positives/count)+' of the time.');
    const callout = el('div',undefined,'callout');
    if (mix.balanced == null) {
      callout.textContent = 'Only one outcome appears in the scored sample. Balanced accuracy needs both W and L.';
    } else if (id === 'pattern') {
      callout.textContent = 'The alternating pattern is intentional. Success here only shows the agents can learn that pattern.';
    } else if (!sim) {
      callout.textContent = 'One historical sample cannot establish future performance. The baseline was fixed before scoring began.';
    } else if (base.accuracy >= .8) {
      callout.textContent = 'The baseline already reaches '+pct(base.accuracy)+' by always predicting '+
        (trials[0].prior >= .5?'W':'L')+'. Raw accuracy alone hides missed events.';
    } else {
      callout.textContent = 'These rounds are independent. Differences from the baseline can occur by chance. A balanced score of 50% is the chance benchmark.';
    }
    root.append(callout);
    const table = el('table');
    table.append(el('caption','All forecasts on the same rounds'));
    const head = table.createTHead().insertRow();
    for (const label of ['Agent','Accuracy','Balanced','Brier']) {
      const th = el('th',label);
      th.scope = 'col';
      head.append(th);
    }
    const body = table.createTBody();
    for (const s of scores) {
      const row = body.insertRow();
      const name = el('th',s.name);
      name.scope = 'row';
      row.append(name,el('td',pct(s.accuracy)),el('td',balanced(s.balanced)),el('td',s.brier.toFixed(4)));
    }
    root.append(table);
    const info = el('details');
    info.append(el('summary','Read the scores'));
    p(info,'Accuracy counts correct predictions. Balanced accuracy averages the correct rates for W and L. Brier measures mean squared probability error, where lower is better.');
    if (sim) {
      const [lo,hi] = mix.interval;
      p(info,'The ensemble accuracy difference has an approximate 95% interval of '+points(lo)+' to '+points(hi)+' percentage points (pp) across 100 paired runs. This describes simulation noise only.');
    }
    root.append(info);
    note = title+' · '+count+' scored. Ensemble '+pct(mix.accuracy)+', baseline '+pct(base.accuracy)+
      ', balanced '+balanced(mix.balanced)+', Brier '+mix.brier.toFixed(4)+'.';
  }

  function run() {
    reset();
    $('report-card').hidden = false;
    try {
      const id = scenario.value;
      if (id === 'pattern') result = {...B.replay('WL'.repeat(250)),id};
      else if (id === 'history') result = B.replay($('sequence').value);
      else result = B.simulate(id,$('test-seed').valueAsNumber);
      render();
    } catch (e) {
      result = note = null;
      err($('report'),e);
    }
    $('export-scores').disabled = $('save-test').disabled = !result;
  }
  $('compare').addEventListener('click',() => {
    scenario.value = $('game').value;
    $('test-seed').value = $('seed').checkValidity() ? $('seed').value : '42';
    configure();
    document.querySelector('[data-view="lab"]').click();
    run();
  });
  scenario.addEventListener('change',configure);
  $('test-form').addEventListener('input',reset);
  $('test-form').addEventListener('submit', e => {e.preventDefault();run();});
  $('export-scores').addEventListener('click',() => {
    if (!result) return;
    const a = el('a');
    const url = URL.createObjectURL(new Blob([B.csv(result)],{type:'text/csv'}));
    a.href = url;
    a.download = 'scores-'+result.id+'-'+(result.seed ?? 'replay')+'.csv';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  saveButton('save-test',()=>note);
  configure();
})();
