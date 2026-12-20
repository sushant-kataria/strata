// Pass an NDJSON file of [symbol, [startSeconds,open,high,low,close,volume][]] pairs grouped per line.
import {readFileSync} from 'node:fs';
import {signal31,net,horizon,factors} from '../lib/regimes.js';
const symbols=readFileSync(process.argv[2],'utf8').trim().split('\n').flatMap(l=>JSON.parse(l));
const events=process.argv[3]?JSON.parse(readFileSync(process.argv[3],'utf8')):[];
const result={};
for(const [symbol,bars] of symbols){
 const f=factors(bars);
 for(const e of events.filter(e=>e.symbol===symbol)){
  const prefix=bars.filter(r=>(r[0]+900)*1000<=e.time);
  const a=signal31(prefix);
  console.log(symbol,e.side,a.mode,a.candle,a.trigger||'—',a.rsi,a.volume,a.net,a.reason)
 }
 let next=0;
 for(const q of f){
  if(!q.trigger||q.i<240||q.i+horizon>=bars.length||q.i<next)continue;
  const a=signal31(bars.slice(0,q.i+1));
  if(a.reason)continue;
  const gross=(bars[q.i+horizon][4]/bars[q.i+1][1]-1)*100;
  (result[q.mode]??=[]).push(net(gross));next=q.i+horizon;
 }
}
result.Total=Object.values(result).flat();
for(const [mode,r] of Object.entries(result))console.log(mode,{n:r.length,positive:r.filter(x=>x>0).length,averageNetPct:r.length?r.reduce((s,v)=>s+v,0)/r.length:null})

