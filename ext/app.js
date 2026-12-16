'use strict';
const $=id=>document.getElementById(id), S=window.Matchroom, C=window.CasinoLab;
const pct=v=>(100*v).toFixed(2)+'%', el=(t,txt,cls)=>{const a=document.createElement(t);if(txt!==undefined)a.textContent=txt;if(cls)a.className=cls;return a;};
const demoGames=window.GameCatalog.slice().sort((a,b)=>a[0].localeCompare(b[0]));
for(const [name,id] of demoGames)$('game').append(new Option(name,id));
$('game').value='dice';
let gameNote='',sportNote='',history=[],rows=S.parse(S.demo()).data,source='Synthetic data · fictional teams';
const storeKey='bet-analyser-notebook';
const db=globalThis.chrome?.storage?.local;
const getAll=async()=>{try{return db?(await db.get(storeKey))[storeKey]||[]:JSON.parse(localStorage.getItem(storeKey)||'[]');}catch{return [];}};
const persist=async values=>{if(db)await db.set({[storeKey]:values});else localStorage.setItem(storeKey,JSON.stringify(values));};
function stat(box,name,value){const n=el('div',undefined,'metric');n.append(el('strong',value),el('small',name));box.append(n);}
function metricBox(){return el('div',undefined,'metrics');}
function err(target,e){target.replaceChildren(el('p',String(e.message||e),'error'));}
function p(target,s){target.append(el('p',s));}
for(const btn of document.querySelectorAll('[data-view]'))btn.addEventListener('click',()=>{
  for(const b of document.querySelectorAll('[data-view]')){let yes=b===btn;b.setAttribute('aria-pressed',String(yes));$(b.dataset.view).hidden=!yes;}
  if(btn.dataset.view==='notes')renderNotes();
  window.scrollTo(0,0);
});
function catalog(){
  const q=$('lookup').value.trim().toLowerCase(), target=$('catalog');target.replaceChildren();
  for(const [name,id,family,guide] of demoGames){
    if(![name,family,guide].join(' ').toLowerCase().includes(q))continue;
    const li=el('li'), b=el('button',name,'link');
    b.type='button';
    b.addEventListener('click',()=>{
      $('game').value=id;
      changeGame();
      window.scrollTo(0,0);
      $('game').focus({preventScroll:true});
    });
    li.append(b, el('small',family.replaceAll('-',' ')));
    target.append(li);
  }
  if(!target.children.length)target.append(el('li','No matching games.'));
}
$('lookup').addEventListener('input',catalog);catalog();
function changeGame(){
  const id=$('game').value;
  $('guide').textContent=demoGames.find(row=>row[1]===id)[3];
  $('event-rule').textContent=C.describe(id).assumption;
  $('history').value='';
  if($('cf').checkValidity())runGame();
  else clearGame();
}
function clearGame(){
  $('game-result').replaceChildren();
  $('save-game').disabled=true;
  gameNote='';
}
$('game').addEventListener('change',changeGame);
$('cf').addEventListener('input',clearGame);
function runGame(){
  const root=$('game-result');root.replaceChildren();gameNote='';$('save-game').disabled=true;
  try{
    const stats=C.run($('game').value,$('rounds').value,$('seed').value,$('history').value);
    root.append(el('h2',stats.title+' results'));
    const box=metricBox();stat(box,'Theoretical event rate',pct(stats.theoretical));stat(box,'Simulated event rate',pct(stats.observed));
    stat(box,'Events observed',stats.count+' / '+stats.trials);stat(box,'Longest miss streak',String(stats.longest));root.append(box);
    if(stats.streakTail!==null)p(root,'Your history: '+stats.observedLongest+' consecutive misses at longest. Under this independent toy model, a streak at least that long appears in '+(stats.streakTail>0&&stats.streakTail<.00005?'less than 0.01%':pct(stats.streakTail))+' of samples of that length. One observed streak does not forecast the next round.');
    p(root,'Changing the seed changes the sample, not the theoretical rate.');
    gameNote=stats.title+' (seed '+$('seed').value+'): '+stats.trials+' fictional rounds; theory '+pct(stats.theoretical)+', simulated '+pct(stats.observed)+', longest miss streak '+stats.longest+'.';
    $('save-game').disabled=false;
  }catch(e){err(root,e);}
}
$('cf').addEventListener('submit',e=>{e.preventDefault();runGame();});
function loadTeams(){
  const teams=[...new Set(rows.flatMap(r=>[r.h,r.a]))].sort();
  for(const id of ['home','away'])$(id).replaceChildren(...teams.map(x=>new Option(x,x)));
  $('home').value=source.startsWith('Synthetic')?'Westbridge':teams[0];$('away').value=source.startsWith('Synthetic')?'Riverside':teams[1];
  $('date').value=S.iso(rows.at(-1).t+S.DAY);$('sport-status').textContent=source+' · '+rows.length+' results';$('backtest-result').replaceChildren();runSport();
}
$('csv').addEventListener('change',async e=>{
  try{const f=e.target.files[0];if(!f)return;if(f.size>5000000)throw Error('Select a CSV smaller than 5 MB.');const data=S.parse(await f.text());rows=data.data;source=f.name+(data.rejected?' · '+data.rejected+' invalid rows skipped':'');loadTeams();}catch(error){err($('sports-result'),error);sportNote='';$('save-sport').disabled=true;}
});
function runSport(){
  const root=$('sports-result');root.replaceChildren();sportNote='';$('save-sport').disabled=true;
  const h=$('home').value,a=$('away').value,t=S.date($('date').value);
  try{
    const f=S.forecast(rows,h,a,t);const box=metricBox();root.append(el('h2',h+' vs '+a));
    f.p.forEach((v,i)=>stat(box,[h,'Draw',a][i],pct(v)));
    stat(box,'Expected goals',f.lh.toFixed(2)+' / '+f.la.toFixed(2));root.append(box);
    p(root,'Latest eligible match: '+S.iso(f.latest)+'. '+f.nh+' home and '+f.na+' away results informed the team estimates.');
    p(root,'Home win sensitivity: '+pct(f.bands[0][0])+' to '+pct(f.bands[0][1])+' when both goal rates vary by ±15%. This is not a confidence interval.');
    if(f.stale)p(root,'History is stale: the most recent result is over 60 days before the cutoff.');
    sportNote=h+' vs '+a+' as of '+S.iso(t)+': '+f.p.map(pct).join(' / ')+' ('+source+').';$('save-sport').disabled=false;
  }catch(e){err(root,e);}
}
$('sf').addEventListener('submit',e=>{e.preventDefault();runSport();});
$('backtest').addEventListener('click',()=>{
  const target=$('backtest-result'),v=S.backtest(rows);target.replaceChildren();
  if(!v.count){p(target,'Not enough earlier results for a scored backtest.');return;}
  p(target,(source.startsWith('Synthetic')?'Synthetic data only · ':'')+v.count+' scored, '+v.skip+' skipped. Lower scores are better. Each match uses only earlier results.');
  const b=metricBox();stat(b,'Model Brier / league baseline',v.brier.toFixed(3)+' / '+v.baseBrier.toFixed(3));stat(b,'Model log loss / league baseline',v.log.toFixed(3)+' / '+v.baseLog.toFixed(3));target.append(b);
});
let saveQueue=Promise.resolve();
function save(s){
  if(!s)return;
  saveQueue=saveQueue.catch(()=>{}).then(async()=>{let all=await getAll();all.unshift({id:crypto.randomUUID(),text:s,date:new Date().toISOString()});await persist(all.slice(0,100));});
  return saveQueue;
}
function saveButton(id,fn){
  $(id).addEventListener('click',async()=>{const b=$(id),name=b.textContent;try{await save(fn());b.textContent='Saved';}catch{b.textContent='Could not save';}setTimeout(()=>{b.textContent=name;},1500);});
}
saveButton('save-game',()=>gameNote);saveButton('save-sport',()=>sportNote);
async function renderNotes(){
 const target=$('entries');target.replaceChildren();history=await getAll();
 if(!history.length){p(target,'No saved analyses yet.');return;}
 for(const n of history){const box=el('div');box.append(el('p',n.text));const b=el('button','Remove','quiet');b.type='button';b.addEventListener('click',async()=>{await saveQueue.catch(()=>{});await persist((await getAll()).filter(x=>x.id!==n.id));renderNotes();});box.append(b);target.append(box);}
}
$('export').addEventListener('click',async()=>{
 const a=el('a'),u=URL.createObjectURL(new Blob([JSON.stringify(await getAll(),null,2)],{type:'application/json'}));a.href=u;a.download='bet-analyser-notebook.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
});loadTeams();changeGame();
