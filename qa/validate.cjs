const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const base=path.join(__dirname,'../ext'),read=n=>fs.readFileSync(path.join(base,n),'utf8');
const m=JSON.parse(read('manifest.json'));
assert.equal(m.manifest_version,3);
assert.deepEqual(m.permissions.sort(),['sidePanel','storage']);
assert(!m.host_permissions&&!m.content_scripts&&!m.oauth2);
const html=read(m.side_panel.default_path),app=['app.js','lab.js','benchmark.js','events.js','casino.js','catalog.js','worker.js','sports.js'].map(read).join('\n');
for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g))assert(fs.existsSync(path.join(base,match[1])),match[1]);
for(const match of app.matchAll(/\$\('([^']+)'\)/g))assert(html.includes('id="'+match[1]+'"'),match[1]);
for(const [n,f] of Object.entries(m.icons)){
const b=fs.readFileSync(path.join(base,f));assert.equal(b.readUInt32BE(16),+n);assert.equal(b.readUInt32BE(20),+n);
}
const S=require('../ext/sports'),d=S.parse(S.demo()).data,t=d.at(-1).t+S.DAY;
const f=S.forecast(d,'Westbridge','Riverside',t);
assert(Math.abs(f.p.reduce((a,b)=>a+b,0)-1)<1e-12);
assert.deepEqual(f.p,S.forecast([...d,{t,h:'Westbridge',a:'Riverside',x:25,y:0}],'Westbridge','Riverside',t).p);
assert.equal(S.backtest(d).count,100);
assert.throws(()=>S.forecast(d,'Westbridge','Westbridge',t),/different/);
assert(!/https?:\/\/|fetch\(|XMLHttpRequest/.test(app));
console.log('Manifest, assets, privacy scope, football forecast/backtest and cutoff checks passed.');
