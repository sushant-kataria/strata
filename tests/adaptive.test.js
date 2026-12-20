import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pattern,factors,predictAt,net,signal31} from '../lib/regimes.js';
import {marketMode,create31,scan31,budget,mature} from '../lib/adaptive.js';
import {cycle,restore,persist} from '../api/autopilot.js';
import {minute,hour,empty} from '../lib/crypto-engine.js';
const start=Date.UTC(2026,11,20,9,1),step=5*minute;
const feed=(now,price=100)=>({info:{time:now/1000},data:Array.from({length:100},(_,i)=>({rank:i+1,id:String(100+i),symbol:i?'T'+i:'BTC',name:'Sample '+i,price_usd:i===1?price:100,percent_change_1h:1,percent_change_24h:i%2?2:-1,percent_change_7d:1,volume24:2e8,market_cap_usd:5e9}))});
const missing=async()=>{throw Error('offline')};
function ready(){
 const s=create31();
 s.board=[{id:'101',symbol:'T1',adaptive:{time:start-minute,close:100,mode:'Trend',model:'Ridge regression',atr:1,gross:1.2,reason:'',trigger:'EMA pullback',candle:'Up candle'}}];
 return s
}
test('candle classification distinguishes engulfing, doji and hammer shapes',()=>{
 const down=[1,12,13,9,10],up=[2,9,14,8,13];
 assert.equal(pattern(down,up),'Bullish engulfing');assert.equal(pattern(up,[3,14,15,7,8]),'Bearish engulfing');
 assert.equal(pattern(up,[3,10,10.1,6,9.5]),'Hammer shape');
 assert.equal(pattern(up,[3,10,12,9,10]),'Doji')
});
test('walk-forward estimates never use outcomes beyond the selected candle',()=>{
 const bars=Array.from({length:550},(_,i)=>{const v=100+.025*i+Math.sin(i/12);return [i*900,v,v+.5,v-.5,v+.2,1+Math.abs(Math.sin(i))]});
 const f=factors(bars),i=350;
 for(const mode of ['Breakout','Trend','Range']){
  f[i].mode=mode;
  const a=predictAt(f,bars,i);
  assert(Number.isFinite(a.gross)&&a.net<a.gross);
  assert.deepEqual(a,predictAt(f,bars.slice(0,f[i].i+1),i))
 }
 assert(Number.isFinite(signal31(bars).atr));
 assert(net(.50)<0);assert(net(.66)>.15)
});
test('flat, cautious and stress states control risk independently from model selection',()=>{
 assert.equal(marketMode({h:1,d:3},70,50),'Advancing');
 assert.equal(marketMode({h:0,d:0},43,50),'Mixed');
 assert.equal(marketMode({h:0,d:1},25,50),'Cautious');
 assert.equal(marketMode({h:-3,d:1},80,50),'Defensive');
 assert.equal(budget([]),.25);assert.equal(budget(Array(8).fill(-1)),0)
});
test('observation-only outcomes mature without a fill and stale results are excluded',()=>{
 const s=create31();s.paper=[{t:start,id:'101',price:100,mode:'Range'}];
 const by=new Map([['101',{price:102}]]);
 mature(s,by,start+3*hour);assert.equal(s.results.Range.length,0);
 mature(s,by,start+4*hour);assert.equal(s.results.Range.length,1);assert.equal(s.trades,0);
 s.paper=[{t:start,id:'101',price:100,mode:'Range'}];mature(s,by,start+5*hour);assert.equal(s.excluded,1)
});
test('adaptive sizing, partial sale, stop, and costs reconcile',async()=>{
 const a=await scan31(ready(),feed(start),start,{},null,missing);
 assert.equal(a.trades,1);assert(a.events[0].value<=1125);
 const b=await scan31(a,feed(start+step,105),start+step,{},null,missing);
 assert.equal(b.trades,2);assert.equal(b.positions['101'].trimmed,true);
 const c=await scan31(b,feed(start+2*step,101),start+2*step,{},null,missing);
 assert.equal(c.trades,3);assert.equal(c.cash,c.nav);assert.equal(c.nav,100000+c.realized);
 assert.equal(c.events[0].model,'Ridge regression')
});
test('stress, negative forward history, and imprecise quotes stop entries',async()=>{
 const s=ready(),market=feed(start);market.data[0].percent_change_1h=-3;
 assert.equal((await scan31(s,market,start,{},null,missing)).trades,0);
 assert.equal((await scan31(s,feed(start,105),start,{},null,missing)).trades,0);
 s.results.Trend=Array(9).fill(-1);
 const frozen=await scan31(s,feed(start),start,{},null,missing);
 assert.equal(frozen.trades,0);assert.equal(frozen.paper.length,1)
});
test('upgrade preserves legacy state, separate controls and common baselines',async()=>{
 const legacy={...empty(),parallel:persist(restore(empty())).parallel};
 const a=await cycle(restore(legacy),start,async()=>feed(start),missing);
 assert.equal(a.race.points.length,1);assert.equal(a.race.points[0][4],0);
 assert.equal(a.two.events[0].watchFrom,start);assert.equal(a.two.events[0].model,"Momentum");
 a.two.enabled=false;a.three.enabled=false;
 const b=await cycle(restore(persist(a)),start+step,async()=>feed(start+step),missing);
 assert.equal(b.adaptive.scans,2);assert.equal(b.two.scans,1);assert.equal(b.three.scans,1);
 assert.equal(b.race.points.length,1);
 assert.equal(await cycle(b,start+step,missing,missing),b)
});

import {followFills} from '../lib/crypto-engine.js';
test('live fill reviews use original quotes, both costs, and never substitute later marks',()=>{
 const s=ready();s.lastScan=s.marketTime=start;s.board[0].price=100;
 s.events=[{id:'101',side:'Buy',time:start,price:100.25},{id:'101',side:'Sell',time:start,price:99.75}];
 followFills(s,start);
 s.lastScan=s.marketTime=start+hour;followFills(s,s.lastScan);
 assert.equal(s.events[0].after1,-.4988);assert.equal(s.events[1].after1,0);
 s.board[0].price=120;s.lastScan=s.marketTime=start+4*hour+13*minute;followFills(s,s.lastScan);
 assert.equal(s.events[0].after1,-.4988);assert.equal(s.events[0].after4,undefined);
 assert.equal(s.nav,100000)
});
import {candles} from '../api/candles.js';
test('chart retains OHLC, volume and open time, rejects impossible wicks',()=>{
 const t=start/1000;
 const payload={result:{ABCUSD:[[t,100,102,95,99,100,33],[t+900,100,92,95,99,100,43]]}};
 assert.deepEqual(candles(payload,start+1800000,15,true),[[start+900000,99,100,102,95,33,start]])
});
