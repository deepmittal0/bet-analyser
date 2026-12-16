(function(root) {
  'use strict';
  const DAY=86400000, PRIOR=5;
  function csv(text) {
    let rows=[], row=[], field='', quoted=false;
    text=String(text).replace(/^\uFEFF/,'');
    for(let i=0;i<text.length;i++){
      let c=text[i];
      if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}
      else if(!quoted&&(c===','||c==='\n'||c==='\r')) {
        row.push(field.trim()); field='';
        if(c!==','){if(c==='\r'&&text[i+1]==='\n')i++; if(row.some(Boolean))rows.push(row); row=[];}
      }else field+=c;
    }
    if(quoted) throw Error('The CSV has an unclosed quoted field.');
    row.push(field.trim()); if(row.some(Boolean))rows.push(row);
    return rows;
  }
  function date(s){
    let m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s),a=m&&[+m[1],+m[2],+m[3]];
    if(!a && (m=/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(s)))a=[+m[3]+(m[3].length===2?(+m[3]>=70?1900:2000):0),+m[2],+m[1]];
    if(!a||a[0]<1900||a[0]>2100)return NaN;
    let ms=Date.UTC(a[0],a[1]-1,a[2]);let d=new Date(ms);
    return d.getUTCMonth()===a[1]-1&&d.getUTCDate()===a[2]?ms:NaN;
  }
  const iso=ms=>new Date(ms).toISOString().slice(0,10);
  function parse(text){
    const rows=csv(text), header=(rows.shift()||[]).map(x=>x.toLowerCase());
    const cols=[['date'],['hometeam','home'],['awayteam','away'],['fthg','home_goals'],['ftag','away_goals']].map(names=>header.findIndex(x=>names.includes(x)));
    if(cols.includes(-1))throw Error('Required columns: Date, HomeTeam, AwayTeam, FTHG, FTAG.');
    const j=header.indexOf('div'), divs=new Set(), data=[], seen=new Map();let rejected=0,duplicates=0;
    for(const row of rows){
      const [ds,h,a,xg,yg]=cols.map(i=>row[i]||'');let t=date(ds),x=Number(xg),y=Number(yg);
      if(!Number.isFinite(t)||!h||!a||h.toLowerCase()===a.toLowerCase()||!/^[0-9]{1,2}$/.test(xg)||!/^[0-9]{1,2}$/.test(yg)||x>25||y>25){rejected++;continue;}
      if(j>=0&&row[j])divs.add(row[j]);
      const key=[t,h.toLowerCase(),a.toLowerCase()].join('|'), score=x+'-'+y;
      if(seen.has(key)){if(seen.get(key)!==score)throw Error('Conflicting scores found for '+h+' vs '+a+' on '+iso(t)+'.'); duplicates++;continue;}
      seen.set(key,score);data.push({t,h,a,x,y});
    }
    if(divs.size>1)throw Error('Use one competition per file. Multiple Div codes were found.');
    if(data.length<20)throw Error('At least 20 completed matches from one competition are needed.');
    return {data:data.sort((a,b)=>a.t-b.t),rejected,duplicates};
  }
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  function pois(lambda){
    let p=[Math.exp(-lambda)];
    for(let i=1;i<=20;i++)p.push(p[i-1]*lambda/i);
    return p;
  }
  function distribution(lh,la){
    const a=pois(lh),b=pois(la),p=[0,0,0],cells=[];let total=0, over=0, both=0;
    for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
      const v=a[i]*b[j];total+=v;p[i>j?0:i===j?1:2]+=v;
      if(i+j>=3)over+=v;if(i&&j)both+=v;cells.push({i,j,p:v});
    }
    return {p:p.map(x=>x/total),over:over/total,both:both/total,scores:cells.sort((x,y)=>y.p-x.p).slice(0,4).map(x=>({...x,p:x.p/total}))};
  }
  function forecast(data,h,a,t){
    if(!h||!a||h===a||!Number.isFinite(t)) throw Error('Choose two different teams and a valid match date.');
    const hist=data.filter(m=>m.t<t&&t-m.t<=730*DAY);
    if(hist.length<20)throw Error('Fewer than 20 league matches before that date. Use a later date or more history.');
    const home=hist.filter(m=>m.h===h), away=hist.filter(m=>m.a===a);
    if(home.length<3||away.length<3)throw Error('Not enough venue history: each team needs at least 3 home or away results in its relevant split.');
    const avg=f=>hist.reduce((s,m)=>s+f(m),0)/hist.length,
      H=Math.max(.2,avg(m=>m.x)), A=Math.max(.2,avg(m=>m.y));
    const wavg=(arr,k,base)=>{
      let v=base*PRIOR,w=PRIOR;
      for(const m of arr){let wt=Math.pow(2,-(t-m.t)/DAY/180);w+=wt;v+=wt*m[k];}
      return v/w;
    };
    const hr=wavg(home,'x',H)/H, ar=wavg(away,'y',A)/A,
      hc=wavg(home,'y',A)/A, ac=wavg(away,'x',H)/H;
    const lh=clamp(H*hr*ac,.12,5),la=clamp(A*ar*hc,.12,5);
    const res=distribution(lh,la), scenarios=[];
    for(const x of [.85,1.15])for(const y of [.85,1.15])scenarios.push(distribution(lh*x,la*y).p);
    const bands=res.p.map((_,i)=>[Math.min(...scenarios.map(p=>p[i])),Math.max(...scenarios.map(p=>p[i]))]);
    const base=[1,1,1];hist.forEach(m=>base[m.x>m.y?0:m.x===m.y?1:2]++);
    return {...res,bands,lh,la,H,A,hr,ar,hc,ac,n:hist.length,nh:home.length,na:away.length,
      latest:hist.at(-1).t,baseline:base.map(x=>x/(hist.length+3)),stale:(t-hist.at(-1).t)/DAY>60};
  }
  function backtest(data,limit=100){
    let count=0, skip=0, bs=0,bb=0,ls=0,lb=0,start=null,end=null;
    for(const m of data.slice(-limit)){
      let r;try{r=forecast(data,m.h,m.a,m.t);}catch{skip++;continue;}
      const k=m.x>m.y?0:m.x===m.y?1:2;count++;if(start===null)start=m.t;end=m.t;
      bs+=r.p.reduce((s,x,i)=>s+(x-(k===i?1:0))**2,0);
      bb+=r.baseline.reduce((s,x,i)=>s+(x-(k===i?1:0))**2,0);
      ls-=Math.log(Math.max(1e-12,r.p[k]));lb-=Math.log(Math.max(1e-12,r.baseline[k]));
    }
    return {count,skip,start,end,brier:bs/count,baseBrier:bb/count,log:ls/count,baseLog:lb/count};
  }
  function demo(){
    const teams=['Westbridge','Riverside','Northport','Oldford','Kingsbay','Southfield','Oakmere','Albion Park'];
    const power=[1.55,1.28,1.1,.95,.9,.85,.7,.68];
    let seed=249;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function sample(l){let u=rnd(),sum=0;for(const [i,v] of pois(l).entries()){sum+=v;if(u<=sum)return i;}return 20;}
    let rows=['Date,HomeTeam,AwayTeam,FTHG,FTAG'],begin=Date.UTC(2025,5,1);
    for(let round=0;round<4;round++){
      for(let i=0;i<teams.length;i++)for(let j=0;j<teams.length;j++)if(i!==j){
        let t=begin+(round*112+(i*8+j)*1.65)*DAY;
        rows.push([iso(t),teams[i],teams[j],sample(1.55*power[i]/power[j]),sample(1.15*power[j]/power[i])].join(','));
      }
    }
    return rows.join('\n');
  }
  function compare(values){
    if(values.some(x=>!Number.isFinite(x)||x<=1))throw Error('Enter all three decimal odds greater than 1.');
    const raw=values.map(x=>1/x),sum=raw.reduce((a,b)=>a+b,0);
    return {market:raw.map(x=>x/sum),margin:sum-1};
  }
  const api={parse,date,iso,forecast,backtest,demo,compare,distribution,DAY};
  if(typeof module==='object')module.exports=api;else root.Matchroom=api;
})(typeof window==='undefined'?null:window);
