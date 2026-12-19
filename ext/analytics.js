/* Offline probability, machine learning and replay agents. No network or wagering. */
(function(root){
'use strict';
const S=typeof module==='object'?require('./sports.js'):root.Matchroom;
const DAY=86400000;
const sum=x=>x.reduce((a,b)=>a+b,0);
function finite(x,lo,hi,name){if(typeof x!=='number'||!Number.isFinite(x)||x<lo||x>hi)throw Error('Invalid '+name);return x;}
function integer(x,lo,hi,name){finite(x,lo,hi,name);if(!Number.isInteger(x))throw Error('Invalid '+name);return x;}
function rng(seed){integer(seed,0,4294967295,'seed');let a=seed;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function report(p,count,n){const rate=count/n,z=1.96,mid=(rate+z*z/(2*n))/(1+z*z/n),half=z*Math.sqrt(rate*(1-rate)/n+z*z/(4*n*n))/(1+z*z/n);return {theory:p,count,n,observed:rate,wilson:[Math.max(0,mid-half),Math.min(1,mid+half)]};}
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
function roulette(pockets=37){integer(pockets,37,38,'pockets');return {pocket:1/pockets,red:18/pockets,black:18/pockets,green:(pockets-36)/pockets,pockets,signal:null};}
function mines(total,mines,revealed){integer(total,2,100,'tiles');integer(mines,1,total-1,'mines');integer(revealed,0,total-mines,'reveals');let survival=1;for(let j=0;j<revealed;j++)survival*=(total-mines-j)/(total-j);return {safe:(total-mines-revealed)/(total-revealed),mine:mines/(total-revealed),survival,hidden:total-revealed,safeRemaining:total-mines-revealed,signal:null};}
function simulateRoulette(pockets=37,runs=100,rounds=1000,seed=42){const a=roulette(pockets),r=rng(seed);integer(runs,1,1000,'runs');integer(rounds,1,10000,'rounds');if(runs*rounds>1e6)throw Error('At most one million draws');let red=0,black=0,green=0;for(let i=0;i<runs*rounds;i++){const v=Math.floor(r()*pockets);if(v===0||v===37)green++;else if(RED.has(v))red++;else black++;}return {...a,runs,rounds,stats:{red:report(a.red,red,runs*rounds),black:report(a.black,black,runs*rounds),green:report(a.green,green,runs*rounds)}};}
function simulateMines(total,count,k,runs=100,rounds=1000,seed=42){const a=mines(total,count,k),r=rng(seed);integer(runs,1,1000,'runs');integer(rounds,1,10000,'rounds');if(runs*rounds>1e6)throw Error('At most one million draws');let safe=0,survived=0;for(let i=0;i<runs*rounds;i++){// conditional board and independent sequential draws without replacement
 if(Math.floor(r()*a.hidden)>=count)safe++;let ok=true;for(let j=0;j<k;j++){if(Math.floor(r()*(total-j))<count){ok=false;break;}}if(ok)survived++;
}return {...a,runs,rounds,stats:{next:report(a.safe,safe,runs*rounds),survival:report(a.survival,survived,runs*rounds)}};}
const softmax=x=>{const m=Math.max(...x),a=x.map(y=>Math.exp(y-m));return a.map(y=>y/sum(a));};
const dot=(x,y)=>sum(x.map((v,i)=>v*y[i]));
// A discrete-choice neural model (one trainable linear layer + softmax).
// Fixed, bounded feature vectors and full-batch regularised gradient descent.
function fit(groups,{epochs=100,lr=.15,l2=.02}={}){
 if(!groups.length)throw Error('No earlier training groups');
 integer(epochs,1,500,'epochs');finite(lr,.001,1,'learning rate');finite(l2,0,1,'regularization');
 const n=groups[0].x[0].length,w=Array(n).fill(0);
 for(const g of groups){if(!Array.isArray(g.x)||g.x.length<2||!Number.isInteger(g.y)||g.y<0||g.y>=g.x.length||g.x.some(x=>x.length!==n||x.some(v=>!Number.isFinite(v))))throw Error('Invalid training group');}
 for(let e=0;e<epochs;e++){const grad=w.map(v=>l2*v);for(const g of groups){const p=softmax(g.x.map(x=>dot(w,x)));g.x.forEach((x,i)=>x.forEach((v,j)=>grad[j]+=(p[i]-(i===g.y?1:0))*v/groups.length));}w.forEach((_,i)=>w[i]-=lr*grad[i]);}
 return w;
}
function score(p,y){return {brier:sum(p.map((v,i)=>(v-(y===i?1:0))**2)),log:-Math.log(Math.max(1e-12,p[y])),correct:Number(p.indexOf(Math.max(...p))===y)};}
function aggregate(items){return {count:items.length,...Object.fromEntries(['brier','log','correct'].map(k=>[k,items.length?sum(items.map(v=>v[k]))/items.length:null]))};}
function blend(a,b,w=.5){return a.map((p,i)=>w*p+(1-w)*b[i]);}
function buildFootball(data){const groups=[];for(const m of data.slice(-1200)){try{const f=S.forecast(data,m.h,m.a,m.t);groups.push({t:m.t,h:m.h,a:m.a,y:m.x>m.y?0:m.x===m.y?1:2,x:footballX(f),base:f.p,league:f.baseline});}catch{/* early insufficient data */}}return groups;}
function footballX(f){return f.p.map((p,i)=>[Math.log(Math.max(p,1e-5)),i===0?1:0,i===1?1:0,i===2?1:0]);}
function footballForecast(data,h,a,cutoff){const f=S.forecast(data,h,a,cutoff),groups=buildFootball(data.filter(m=>m.t<cutoff));const base=f.p;let learned=null,model=base;
 if(groups.length>=30){const w=fit(groups);learned=softmax(footballX(f).map(x=>dot(w,x)));model=blend(base,learned);}
 return {...f,model,learned,training:groups.length,signal:null};}
function footballBacktest(data){const groups=buildFootball(data),split=Math.floor(groups.length*.7);if(split<30||groups.length-split<10)throw Error('Need more chronological matches for train/test');const cutoff=groups[split].t,train=groups.filter(g=>g.t<cutoff),test=groups.filter(g=>g.t>=cutoff);if(train.length<30||test.length<10)throw Error('Insufficient split');const w=fit(train);return {cutoff:S.iso(cutoff),training:train.length,model:aggregate(test.map(g=>score(blend(g.base,softmax(g.x.map(x=>dot(w,x)))),g.y))),poisson:aggregate(test.map(g=>score(g.base,g.y))),league:aggregate(test.map(g=>score(g.league,g.y)))};}
function footballLive(lh,la,minute,home,away){finite(lh,.01,10,'home expected goals');finite(la,.01,10,'away expected goals');finite(minute,0,90,'minute');integer(home,0,50,'home goals');integer(away,0,50,'away goals');const h=lh*(90-minute)/90,a=la*(90-minute)/90,total=h+a,no=Math.exp(-total);const dist=l=>{let p=[Math.exp(-l)];for(let j=1;j<40;j++)p.push(p[j-1]*l/j);return p;};const p=[0,0,0],hp=dist(h),ap=dist(a);hp.forEach((u,i)=>ap.forEach((v,j)=>{const k=home+i-away-j;p[k>0?0:k===0?1:2]+=u*v;}));return {result:p.map(v=>v/sum(p)),nextGoal:[total?(1-no)*h/total:0,total?(1-no)*a/total:0,no],expectedRemaining:[h,a],scenario:true};}
function parseRaces(raw){if(!Array.isArray(raw)||raw.length<2||raw.length>500)throw Error('Expected 2–500 races');const seen=new Set();const rows=raw.map(r=>{
 const date=S.date(r.date);if(!Number.isFinite(date)||typeof r.name!=='string'||!r.name||seen.has(r.date))throw Error('Invalid/duplicate race date');seen.add(r.date);
 if(!Array.isArray(r.entries)||r.entries.length<2||r.entries.length>30)throw Error('Invalid entries');
 const ids=new Set(),positions=new Set();const entries=r.entries.map(d=>{if(typeof d.driver!=='string'||!d.driver||ids.has(d.driver)||typeof d.team!=='string'||!d.team)throw Error('Invalid driver/team');ids.add(d.driver);integer(d.grid,0,30,'grid');integer(d.finish,1,30,'finish');if(positions.has(d.finish))throw Error('Duplicate finish');positions.add(d.finish);return {driver:d.driver,team:d.team,grid:d.grid,finish:d.finish};});
 if(!positions.has(1))throw Error('Race needs one winner');return {date:r.date,t:date,name:r.name,entries};}).sort((a,b)=>a.t-b.t);return rows;}
function raceGroups(rows){const drivers=new Map(),teams=new Map(),groups=[];function form(map,key){return map.get(key)||{n:0,w:0,finish:10};}
 function add(map,key,finish,n){const rec=form(map,key);map.set(key,{n:rec.n+1,w:rec.w+Number(finish===1),finish:(rec.finish*rec.n+finish)/(rec.n+1)});}
 function features(entries){return entries.map(e=>{const d=form(drivers,e.driver),t=form(teams,e.team),grid=e.grid||entries.length+1;return [1-grid/(entries.length+1),(d.w+1)/(d.n+10),1-d.finish/30,(t.w+1)/(t.n+20),d.n/(d.n+6)];});}
 for(const r of rows){const x=features(r.entries),p=softmax(x.map(v=>6*v[0]));groups.push({t:r.t,name:r.name,x,y:r.entries.findIndex(e=>e.finish===1),base:p,entries:r.entries});for(const e of r.entries){add(drivers,e.driver,e.finish);add(teams,e.team,e.finish);}}
 return groups;}
function f1Backtest(rows){const g=raceGroups(rows),split=Math.floor(g.length*.7);if(split<8||g.length-split<3)throw Error('At least 12 races required');const train=g.slice(0,split),test=g.slice(split),w=fit(train,{epochs:180,lr:.22});return {training:train.length,cutoff:S.iso(test[0].t),model:aggregate(test.map(r=>score(softmax(r.x.map(x=>dot(w,x))),r.y))),grid:aggregate(test.map(r=>score(r.base,r.y))),predictionCount:test.length};}
function f1Replay(rows,index){integer(index,0,rows.length-1,'race index');const groups=raceGroups(rows.slice(0,index+1)),r=groups.at(-1),train=groups.slice(0,-1);const w=train.length>=8?fit(train,{epochs:180,lr:.22}):null;const p=w?softmax(r.x.map(x=>dot(w,x))):r.base;const earlier=rows.slice(0,index);return {race:r.name,date:S.iso(r.t),training:train.length,learned:!!w,drivers:r.entries.map((e,i)=>({driver:e.driver,team:e.team,grid:e.grid,prob:p[i],priorWins:earlier.filter(r=>r.entries.some(d=>d.driver===e.driver&&d.finish===1)).length,priorStarts:earlier.filter(r=>r.entries.some(d=>d.driver===e.driver)).length})).sort((a,b)=>b.prob-a.prob),baseline:'grid softmax'};}
function projectedGap(gap,previousGap,seconds,horizon){finite(gap,0,10000,'gap');finite(previousGap,0,10000,'previous gap');finite(seconds,.1,600,'sample interval');finite(horizon,0,60,'horizon');const slope=(gap-previousGap)/seconds;return {closingRate:-slope,projectedGap:Math.max(0,gap+slope*horizon),scenario:true,signal:null};}
function telemetry(rows){if(!Array.isArray(rows)||rows.length<1||rows.length>100000)throw Error('Invalid telemetry');const values=rows.map(r=>({t:Date.parse(r.date),speed:finite(r.speed,0,500,'speed'),driver:integer(r.driver_number,1,999,'driver')}));if(values.some(r=>!Number.isFinite(r.t))||new Set(values.map(r=>r.driver)).size!==1)throw Error('Use one driver and valid timestamps');values.sort((a,b)=>a.t-b.t);let distance=0;for(let i=1;i<values.length;i++){const dt=(values[i].t-values[i-1].t)/1000;if(dt<=2)distance+=(values[i].speed+values[i-1].speed)/7.2*dt;}return {samples:values.length,driver:values[0].driver,maxSpeed:values.reduce((a,r)=>Math.max(a,r.speed),0),meanSpeed:sum(values.map(r=>r.speed))/values.length,distanceM:distance,values};}
// Deterministic specialist agents coordinate through typed inputs only.
function coordinate(type,input){
 const trace=[{agent:'Input validation',status:'started'}];let analysis;
 if(type==='roulette')analysis=simulateRoulette(input.pockets,100,1000,input.seed);
 else if(type==='mines')analysis=simulateMines(input.total,input.mines,input.revealed,100,1000,input.seed);
 else if(type==='football')analysis=footballForecast(input.data,input.home,input.away,input.cutoff);
 else if(type==='f1')analysis=f1Replay(input.data,input.index);
 else throw Error('Unknown module');
 trace[0].status='passed';trace.push({agent:type==='roulette'||type==='mines'?'Exact probability + Monte Carlo':'Historical features + learning',status:'complete'},{agent:'Evidence review',status:type==='roulette'||type==='mines'?'abstain: independent hidden outcomes':'estimate only; historical model'},{agent:'Report',status:'complete'});
 return {type,analysis,trace};
}
const api={roulette,mines,simulateRoulette,simulateMines,rng,report,fit,softmax,score,footballForecast,footballBacktest,footballLive,parseRaces,f1Backtest,f1Replay,projectedGap,telemetry,coordinate,RED};
if(typeof module==='object')module.exports=api;else root.Analytics=api;
})(typeof window==='undefined'?null:window);
