import assert from 'node:assert/strict';
import {test} from 'node:test';
import {scan,empty,interval,hour,summary} from '../lib/crypto-engine.js';
import handler from '../api/autopilot.js';
const start=Date.UTC(2026,11,19,8);
function feed(t){
 return {info:{time:t/1000},data:Array.from({length:100},(_,i)=>({
  rank:i+1,id:String(i+10),name:'Sample '+i,symbol:i===0?'BTC':i===1?'USDT':'C'+i,price_usd:100+i,percent_change_1h:1,percent_change_24h:5,percent_change_7d:10,volume24:2e8,market_cap_usd:5e9
 }))}
}
test('top 100 scan skips pegs and low volume, respects cost and allocation',()=>{
 const d=feed(start);d.data[2].volume24=200;
 let s=scan(empty(),d,start);
 assert.equal(s.board.length,100);assert.equal(s.trades,3);
 assert(!s.positions['11']&&!s.positions['12']);assert.equal(s.cash,76004.8);assert(s.nav<100000);
 for(let i=1;i<8;i++)s=scan(s,feed(start+i*interval),start+i*interval);
 assert.equal(Object.keys(s.positions).length,10);assert(s.cash>=s.nav*.2);
 assert.equal(summary(s).training,undefined);
});
test('a duplicate, pause, stale, incomplete or malformed response cannot execute',()=>{
 const s=scan(empty(),feed(start),start);
 assert.equal(scan(s,feed(start),start+3000),s);
 const p={...s,enabled:false};
 assert.equal(scan(p,feed(start+hour),start+hour),p);
 assert.throws(()=>scan(s,feed(start),start+hour),/stale/);
 const bad=feed(start+hour);bad.data[0].price_usd=0;
 assert.throws(()=>scan(s,bad,start+hour),/invalid/);
 bad.data.shift();assert.throws(()=>scan(s,bad,start+hour),/incomplete/);
 assert.equal(s.trades,3)
});
test('loss exit preserves the ledger, enforces cooldown and never shorts',()=>{
 const s=scan(empty(),feed(start),start);
 const d=feed(start+interval);d.data[0].price_usd=85;
 const n=scan(s,d,start+interval);
 assert(!n.positions['10']);assert(n.cooldown['10']>start+hour);assert(n.realized<0);assert(n.cash>=0);
 assert.equal(n.events.filter(e=>e.side==='Sell').length,1);
 assert.equal(s.cash,76004.8);
});
test('fresh hourly outcomes activate KNN and gaps never create spurious training pairs',()=>{
 let s=empty();
 for(let i=0;i<=6;i++){const t=start+i*hour;s=scan(s,feed(t),t)}
 assert.equal(summary(s).model,'Momentum + KNN');
 const n=scan(s,feed(start+12*hour),start+12*hour);
 assert.equal(n.training.length,s.training.length);
});
test('untrusted clients cannot start or pause the runner',async()=>{
 let code;const res={setHeader(){},status(n){code=n;return this},json(){}};
 await handler({method:'POST',headers:{},body:{action:'pause'}},res);
 assert.equal(code,401)
});
