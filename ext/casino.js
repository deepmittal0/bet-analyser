/* Offline, fictional probability teaching models. No real game implementation or wagering. */
(function(root) {
  'use strict';
  const MAX_ROUNDS=100000, MAX_HISTORY=2000;
  function choose(n, k) {
    if (k<0 || n<k) return 0;
    let v=1;
    for(let i=1;i<=k;i++) v*=((n-i+1)/i);
    return v;
  }
  function random(seed) {
    let s=seed>>>0;
    return () => {
      s=(s+0x6D2B79F5)>>>0;
      let z=Math.imul(s^(s>>>15),1|s);
      z^=z+Math.imul(z^(z>>>7),61|z);
      return ((z^(z>>>14))>>>0)/4294967296;
    };
  }
  const int=(r,n)=>Math.floor(r()*n);
  const models={
    ...(typeof module==='object' ? require('./events.js') : root.ExtraEvents),
    dice: {
      title:'Dice', assumption:'Toy model: 100 equally likely faces labelled 1–100. W means the face is 50 or lower.',
      p:0.5, event:r=>int(r,100)<50
    },
    mines: {
      title:'Mines', assumption:'Toy model: 5 hidden hazards in 25 tiles, with a fresh board each round. W means the first two distinct reveals are safe.',
      p:(20/25)*(19/24), event:r=>int(r,25)<20&&int(r,24)<19
    },
    keno: {
      title:'Keno', assumption:'Toy model: 4 fixed picks from a pool of 20, then 5 unique draws. W means at least two matching numbers.',
      p: 1-(choose(16,5)+4*choose(16,4))/choose(20,5), event:r=>{
        let hits=0, remaining=4;
        for(let j=0;j<5;j++){if(int(r,20-j)<remaining){hits++;remaining--;}}
        return hits>=2;
      }
    },
    limbo: {
      title:'Limbo', assumption:'Toy model: one uniform draw U gives a fictional value 1/(1−U). W means reaching the demonstration threshold 3.',
      p:1/3, event:r=>1/(1-r())>=3
    },
    plinko: {
      title:'Plinko', assumption:'Toy model: eight independent, equally likely left/right steps. W means landing in the center bin (exactly four right steps).',
      p:70/256, event:r=>{
        let right=0;
        for(let j=0;j<8;j++)right+=int(r,2);
        return right===4;
      }
    },
    blackjack: {
      title:'Blackjack', assumption:'Toy model: two opening cards, sampled independently with replacement. W means one ace and one ten-value card (natural opening only).',
      p:8/169, event:r=>{
        const a=int(r,13),b=int(r,13);
        return (a===0&&b>=9)||(b===0&&a>=9);
      }
    },
    hilo: {
      title:'Hilo', assumption:'Toy model: the shown rank is 8; an independent draw is uniformly distributed over the 13 ranks, with ace high. W means strictly above 8; ties count as L.',
      p:6/13,event:r=>int(r,13)>6
    },
    crash: {
      title:'Crash', assumption:'Toy model: the fictional endpoint is 1/(1−U) for an independent uniform draw U. W means reaching level 2; this is a fixed educational event, not a cash-out recommendation.',
      p:0.5,event:r=>1/(1-r())>=2
    }
  };
  function asInt(value,lo,hi,msg){
    if(typeof value!=='number' && !/^\d+$/.test(String(value).trim()))throw Error(msg);
    const n=Number(value);
    if(!Number.isSafeInteger(n)||n<lo||n>hi)throw Error(msg);
    return n;
  }
  function getHistory(input){
    if(input==null)return '';
    if(typeof input!=='string'||input.length>12000||!/^[WL,\s]*$/i.test(input))throw Error('Use only W and L, with optional commas or spaces.');
    const h=input.toUpperCase().replace(/[,\s]/g,'');
    if(h.length>MAX_HISTORY)throw Error('History can contain at most 2,000 outcomes.');
    return h;
  }
  function longestLosses(history){
    let longest=0,run=0;
    for(const next of history){run=next==='L'?run+1:0;longest=Math.max(longest,run);}
    return longest;
  }
  // Exact absorbing-chain probability P(at least one streak of k Ls in n iid outcomes).
  function lossStreakTail(n,k,p){
    if(k===0)return 1;
    let prev=new Float64Array(k),next=new Float64Array(k),absorbed=0;prev[0]=1;
    for(let i=0;i<n;i++){
      let sum=0;
      for(let j=0;j<k;j++)sum+=prev[j];
      next[0]=sum*p;
      const q=1-p;
      for(let j=1;j<k;j++)next[j]=prev[j-1]*q;
      absorbed+=prev[k-1]*q;
      [prev,next]=[next,prev];
    }
    return Math.min(1,Math.max(0,absorbed));
  }
  function describe(id){
    if(!Object.prototype.hasOwnProperty.call(models,id))throw Error('Choose a supported simulation.');
    const {title,assumption,p}=models[id];
    return {title,assumption,theoretical:p};
  }
  function sample(id,rounds,seed){
    describe(id);
    rounds=asInt(rounds,1,MAX_ROUNDS,'Choose 1 to 100,000 rounds.');
    seed=asInt(seed,0,4294967295,'Choose an integer seed between 0 and 4,294,967,295.');
    const m=models[id],rng=random(seed);
    return Uint8Array.from({length:rounds},()=>Number(m.event(rng)));
  }
  function run(id,rounds,seed,history=''){
    const outcomes=sample(id,rounds,seed),m=models[id],h=getHistory(history);
    rounds=outcomes.length;
    let count=0,runL=0,longest=0;
    for(let i=0;i<rounds;i++){
      if(outcomes[i]){count++;runL=0;}
      else {runL++;longest=Math.max(longest,runL);}
    }
    const observedLongest=h?longestLosses(h):null;
    return {title:m.title,assumption:m.assumption,theoretical:m.p,observed:count/rounds,
      count,longest,observedLongest,streakTail:h?lossStreakTail(h.length,observedLongest,m.p):null,trials:rounds};
  }
  const api=Object.freeze({run,sample,describe,getHistory});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CasinoLab=api;
})(typeof window==='undefined'?null:window);
