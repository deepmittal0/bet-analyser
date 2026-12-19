/* Read only previously fetched public inputs; raw third-party datasets are not committed. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const A=require('../ext/analytics'),S=require('../ext/sports');
const d=process.argv[2];if(!d)throw Error('Pass directory containing normalized public inputs');
const get=n=>fs.readFileSync(path.join(d,n),'utf8'),json=n=>JSON.parse(get(n));
const integers=(name,min,max)=>{const a=get(name).trim().split(/\s+/).map(Number);assert.equal(a.length,1000);assert(a.every(v=>Number.isInteger(v)&&v>=min&&v<=max));return a;};
const football=S.parse(get('football-normalized.csv')).data,races=A.parseRaces(json('f1-normalized.json'));
const random=integers('random.txt',0,36),mines=integers('mines.txt',1,25);
const tele=A.telemetry(json('telemetry.json'));
const out={
 timestamp:new Date().toISOString(),
 sources:{roulette:'https://www.random.org/integers/?num=1000&min=0&max=36&col=1&base=10&format=plain&rnd=new',mines:'https://www.random.org/integers/?num=1000&min=1&max=25&col=1&base=10&format=plain&rnd=new',football:'https://www.football-data.co.uk/mmz4281/2425/E0.csv',f1:'https://api.jolpi.ca/ergast/f1/2024/results/?limit=100&offset=0 (offsets 0–400)',telemetry:'https://api.openf1.org/v1/car_data?session_key=9158&driver_number=1 (09:35–09:36 UTC, FP1 Singapore 2023)'},
 roulette:A.report(18/37,random.filter(x=>A.RED.has(x)).length,random.length),
 mines:A.report(22/25,mines.filter(x=>x>3).length,mines.length),
 football:{matches:football.length,...A.footballBacktest(football)},
 f1:{races:races.length,...A.f1Backtest(races)},
 telemetry:{samples:tele.samples,driver:tele.driver,maxSpeed:tele.maxSpeed,meanSpeed:tele.meanSpeed,distanceM:tele.distanceM},
 local:{roulette:A.simulateRoulette(37),mines:A.simulateMines(25,3,4)},
 limitations:['Random.org samples are independent online random draws mapped to toy outcomes, not casino observations or a test of a gambling operator.','Football and F1 test splits are historical and small; no real-world future guarantees.','Optional telemetry is a separate practice session; no live prediction.']
};
console.log(JSON.stringify(out,null,2));
