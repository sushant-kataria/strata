import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialize,settle,record,adjust,closedTrade,learn,report,metrics} from '../lib/learning.js';
import {hour,minute,empty} from '../lib/crypto-engine.js';
import {restore,persist,dashboard} from '../api/autopilot.js';
import {scan31,create31} from '../lib/adaptive.js';
import {seed} from '../lib/training-seed.js';
const t=Date.UTC(2026,11,20,10,30);
function coin(why='Not enough volume',id='101',mode='Trend'){
 return {id,symbol:'T1',price:100,edge:.42,adaptive:{time:t,close:100,trigger:'EMA pullback',mode,candle:'Up candle'},reason:why}
}
function observe(log,c,at=t){
 c.adaptive.time=at;
 adjust(log,c);record(log,[c],at,at,'Mixed')
}
const marks=(price=99)=>new Map([['101',{symbol:'T1',price}]]);
test('training replay stays separate from live validation, never initializes before its cutoff',()=>{
 assert.equal(initialize(seed.end-1).models.Trend.n,0);
 const a=initialize(t),b=initialize(t);
 assert.equal(report(a).training.n,394);assert.equal(a.trained,0);
 assert.equal(a.models.Trend.active,false);
 a.models.Trend.weights[0]=1;
 assert.notDeepEqual(a.models.Trend.weights,b.models.Trend.weights)
});
test('every new eligible forecast is stored but overlapping predictions do not multiply the evidence',()=>{
 const log=initialize(t);
 observe(log,coin());observe(log,coin(),t+5*minute);observe(log,coin(''),t+10*minute);
 assert.deepEqual(log.pending.map(r=>r.sample),[false,false,true]);
 const original=structuredClone(log.models.Trend);
 const at=t+4*hour;
 settle(log,marks(),at-1,at);
 assert.deepEqual(log.models.Trend,original);
 settle(log,marks(),at+10*minute,at+10*minute);
 assert.equal(log.pending.length,0);assert.equal(log.trained,1);assert.equal(log.recent.length,3);
 assert.notDeepEqual(log.models.Trend.weights,original.weights);
 assert.equal(log.lessons[0].bought,true);
 assert.ok(log.lessons[0].actual< -1.49);
 settle(log,marks(130),at+15*minute,at+15*minute);
 assert.equal(log.trained,1)
});
test('skipped candidates can train, stale or mismatched marks expire and unavailable forecasts cannot train',()=>{
 const log=initialize(t);
 observe(log,coin());observe(log,coin('missing','102'));
 const gap=coin('bad price','103');gap.adaptive.close=90;observe(log,gap);
 const none=coin('cash','104','Downtrend');none.edge=null;observe(log,none);
 assert.equal(log.total,2);
 let at=t+4*hour;settle(log,new Map(),at,at);
 assert.equal(log.pending.length,2);
 settle(log,marks(102),at,at);
 assert.ok(log.lessons[0].actual>1.49);assert.equal(log.lessons[0].bought,false);
 at+=13*minute;settle(log,new Map([['102',{symbol:'T1',price:155}]]),at,at);
 assert.equal(log.trained,1);assert.equal(log.expired,1)
});
function promote(log,n=12,distinct=true){
 for(let i=0;i<n;i++){
  const time=t+i*4*hour;
  learn(log,{t:time,mode:'Trend',id:String(distinct?i%4:1),setup:'EMA pullback',raw:.45,trial:.05},0,time+4*hour)
 }
}
test('promotion needs prospective data and breadth, falls back automatically after deterioration or inactivity',()=>{
 const log=initialize(t);promote(log,11);assert.equal(log.models.Trend.active,false);
 const narrow=initialize(t);promote(narrow,13,false);assert.equal(narrow.models.Trend.active,false);
 const good=initialize(t);promote(good);
 assert.equal(good.models.Trend.active,true);
 const expired=structuredClone(good);
 settle(expired,new Map(),t+40*24*hour,t+40*24*hour);
 assert.equal(expired.models.Trend.active,false);
 const c=coin();adjust(good,c);assert.equal(c.edge,c.trial);assert.notEqual(c.edge,c.original);
 for(let i=12;i<26;i++)learn(good,{t:t+i*4*hour,mode:'Trend',id:'B',setup:'pullback',raw:1,trial:.5},1,t+(i+1)*4*hour);
 assert.equal(good.models.Trend.active,false);
 assert.equal(good.changes.length,2);
 assert.equal(metrics(good.models.Trend).use,false);
 const d=coin();adjust(good,d);assert.equal(d.original,d.edge)
});
test('partial proceeds count once, losses reduce sizing and recovery restores the existing cap',()=>{
 const log=initialize(t);
 for(let i=0;i<4;i++){
  const p={mode:'Range',initial:100};
  closedTrade(log,p,{value:54,time:t},true);
  assert.equal(log.models.Range.closed.length,i);
  closedTrade(log,p,{value:44,time:t},false)
 }
 assert.equal(log.models.Range.size,.5);assert.deepEqual(log.models.Range.closed,[-2,-2,-2,-2]);
 closedTrade(log,{mode:'Range',initial:100},{value:110,time:t},false);
 assert.equal(log.models.Range.size,1)
});
test('state survives a server restart and the public snapshot excludes internal weights',()=>{
 const x=restore(empty());x.adaptive.learning=initialize(t);observe(x.adaptive.learning,coin());
 const y=restore(JSON.parse(JSON.stringify(persist(x))));
 assert.deepEqual(y.adaptive.learning,x.adaptive.learning);
 const d=dashboard(y).adaptive.learning;
 assert.equal(d.waiting,1);assert.equal(d.models[0].weights,undefined);assert.equal(d.pending[0].reason,'Not enough volume')
});
const market=now=>({info:{time:now/1000},data:Array.from({length:100},(_,i)=>({rank:i+1,id:String(100+i),symbol:i?'T'+i:'BTC',name:'Sample '+i,price_usd:100,percent_change_1h:1,percent_change_24h:i%2?2:-1,percent_change_7d:1,volume24:2e8,market_cap_usd:5e9}))});
test('an active correction changes an actual entry, rejected signals remain measurable, and rescanning cannot duplicate data',async()=>{
 const at=t+48*hour,s=create31();s.learning=initialize(t);promote(s.learning);
 const c=coin('');s.board=[c];Object.assign(c.adaptive,{time:at,atr:1,gross:.8,model:'Ridge regression',reason:''});
 const miss=async()=>{throw Error('offline')};
 const a=await scan31(s,market(at),at,{},null,miss);
 assert.equal(a.trades,0);assert.match(a.board.find(c=>c.id==='101').reason,/Learned/);
 assert.equal(a.learning.pending.length,1);assert.equal(a.paper.length,1);
 assert.equal(await scan31(a,market(at),at,{},null,miss),a);
 s.learning=initialize(t);
 const b=await scan31(s,market(at),at,{},null,miss);
 assert.equal(b.trades,1);assert.equal(b.learning.pending[0].bought,true);
 s.learning.models.Trend.active=true;s.learning.models.Trend.weights=[.5,0,0];
 c.adaptive.reason='No confirmed candle setup';
 const d=await scan31(s,market(at),at,{},null,miss);assert.equal(d.trades,0)
});
