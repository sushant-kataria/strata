import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cycle,restore,persist} from '../api/autopilot.js';
import {scan,empty,minute} from '../lib/crypto-engine.js';
import {create3,scan3,cadence} from '../lib/defensive.js';
import {analyse,parseBars} from '../lib/signals.js';
const t=Date.UTC(2026,11,19,9);
const quotes=(at,price=100)=>({info:{time:at/1000},data:Array.from({length:100},(_,i)=>({
 id:String(i+1),name:'Crypto '+i,rank:i+1,symbol:i===0?'BTC':'XYZ'+i,price_usd:price,
 percent_change_1h:1,percent_change_24h:i?4:1,percent_change_7d:5,volume24:2e8,market_cap_usd:2e9
}))});
const pass=async()=>({atr:1,net:1,close:100,reason:'',setup:'Pullback',checks:8,mean:1});
const miss=async()=>{throw Error('offline')};
test('2.0 holdings are migrated as-is and results share a common baseline including launch costs',async()=>{
 const legacy=scan(empty(),quotes(t),t),old=restore(legacy);
 const a=await cycle(old,t+cadence,async()=>quotes(t+cadence),pass);
 assert.deepEqual(a.two,legacy);
 assert.equal(a.three.trades,1);assert.equal(a.three.board.length,100);
 assert.equal(a.comparison.points[0][1],0);assert(a.comparison.points[0][2]<0);
 const b=await cycle(a,t+cadence*2,async()=>quotes(t+cadence*2,102),pass);
 assert.equal(b.comparison.points[1][3],2);
 assert.deepEqual(b.two,scan(legacy,quotes(t+cadence*2,102),t+cadence*2));
 assert.equal(b.three.trades,1);
 assert.deepEqual(restore(JSON.parse(JSON.stringify(persist(b)))),JSON.parse(JSON.stringify(b)));
 assert.equal(await cycle(b,t+cadence*2+500,miss,pass),b)
});
test('pausing one ledger never blocks the other or fabricates comparison results',async()=>{
 const old=restore(empty());old.three.enabled=false;
 const a=await cycle(old,t,async()=>quotes(t),pass);
 assert.equal(a.two.trades,3);assert.equal(a.three.scans,0);
 a.three.enabled=true;a.two.enabled=false;
 const b=await cycle(a,t+2*cadence,async()=>quotes(t+2*cadence),pass);
 assert.equal(b.two.scans,1);assert.equal(b.three.trades,1);assert.equal(b.comparison,null)
});
test('down market, extended rallies, missing technicals and poor estimates block buys',async()=>{
 for(const kind of ['bear','rally','missing','weak']){
  const feed=quotes(t);
  if(kind==='bear')feed.data[0].percent_change_1h=-3;
  if(kind==='rally')feed.data.forEach(c=>c.percent_change_24h=12);
  const lookup=kind==='missing'?miss:kind==='weak'?async()=>({...await pass(),reason:'Insufficient edge'}):pass;
  const a=await scan3(create3(),feed,t,{},lookup);
  assert.equal(a.trades,0);assert.equal(a.nav,100000)
 }
});
test('partial profit, trailing stop, proportional basis, fees and cooldown reconcile to cents',async()=>{
 const a=await scan3(create3(),quotes(t),t,{},pass);
 assert.equal(a.trades,1);assert(a.cash>=90000);
 const b=await scan3(a,quotes(t+cadence,105),t+cadence,{},pass);
 assert.equal(b.trades,2);assert.equal(b.positions['2'].trimmed,true);
 const c=await scan3(b,quotes(t+2*cadence,101),t+2*cadence,{},pass);
 assert.equal(c.trades,3);assert.deepEqual(c.positions,{});
 assert(c.cooldown['2']>t+30*minute);assert.equal(c.cash,c.nav);
 assert.equal(c.nav,100000+c.realized);assert(c.fees>25);
 assert.equal(c.realized,+c.events.reduce((n,e)=>n+e.pnl,0).toFixed(2))
});
test('bad snapshot or missing price cannot create new risk',async()=>{
 const a=await cycle(restore(empty()),t,async()=>quotes(t),pass);
 const b=await cycle(a,t+5*cadence,async()=>quotes(t),pass);
 assert.equal(b.three.problem,'stale');assert.equal(b.three.trades,1);
 assert.equal(b.comparison.points.length,1);
 const feed=quotes(t+6*cadence);feed.data[1].id='500';
 const c=await scan3(a.three,feed,t+6*cadence,{},pass);
 assert.equal(c.unpriced,1);assert.equal(c.trades,1)
});
test('only complete contiguous candles feed the walk-forward models',()=>{
 const bars=Array.from({length:720},(_,i)=>{
  const x=100+Math.sin(i/9)*2+Math.cos(i/27);
  return [t/1000+(i-719)*900,x,x+1,x-1,x+.1]
 });
 const response={result:{XBTUSD:bars,last:0}};
 const clean=parseBars(response,t);
 assert.equal(clean.length,719);
 const r=analyse(clean);
 assert.equal(r.asOf,t);assert.equal(r.cases,477);
 assert(Number.isFinite(r.net));assert(r.net<r.gross);
 bars[719][4]=1e6;
 assert.deepEqual(analyse(parseBars(response,t)),r);
 assert.throws(()=>parseBars(response,t+40*minute),/late/);
 bars[10][0]++;assert.throws(()=>parseBars(response,t),/invalid/)
});

import {mood,reducedRisk,parseSentiment} from '../lib/sentiment.js';
test('Bitcoin mood dampens sizing, never increases it, and fails conservatively',async()=>{
 const body={data:[{timestamp:t/1000,value:'50'}]};
 const normal=parseSentiment(body,t);
 assert.equal(reducedRisk(normal),false);
 assert(reducedRisk({value:20}));assert(reducedRisk({value:80}));
 assert.equal(await mood(normal,t+minute,miss),normal);
 assert.equal(await mood(normal,t+36*60*minute,miss),null);
 assert.throws(()=>parseSentiment(body,t-minute));
 assert.throws(()=>parseSentiment({data:[{timestamp:t/1000,value:101}]},t));
 const book=read=>scan3(create3(),quotes(t),t,{},pass,async()=>read);
 const a=await book(normal),b=await book({value:85}),c=await book(null);
 assert.equal(a.events[0].value,2*b.events[0].value);
 assert.equal(b.events[0].value,c.events[0].value)
});
test('duplicate tickers and sparse market breadth cannot cause spurious entries',async()=>{
 const feed=quotes(t);feed.data[1].symbol=feed.data[2].symbol;
 const a=await scan3(create3(),feed,t,{},pass);
 assert(!a.positions['2']&&!a.positions['3']);
 for(const c of feed.data.slice(15))c.volume24=0;
 const b=await scan3(create3(),feed,t,{},pass);
 assert.equal(b.trades,0);assert(b.note.includes('breadth'))
});

test('market-time cutoff ignores completed candles newer than the executable quote',async()=>{
 const bars=Array.from({length:300},(_,i)=>[t/1000+(i-299)*900,100,101,99,100,100,300,12]);
 const data={result:{BTCUSD:bars}},at=t-2*minute;
 assert.equal(parseBars(data,at).at(-1)[0]*1000,t-30*minute);
 bars.at(-2)[4]=999;
 assert.equal(parseBars(data,at).at(-1)[4],100);
 bars.at(-3)[7]=0;
 assert.throws(()=>parseBars(data,at),/inactive/);
 const observations=[];
 await scan3(create3(),quotes(at),t,{},async(_,cutoff)=>{observations.push(cutoff);return pass()},
  async(_,cutoff)=>{observations.push(cutoff);return null});
 assert.equal(observations.length,7);assert(observations.every(x=>x===at));
});
