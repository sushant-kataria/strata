import {test} from 'node:test';
import assert from 'node:assert/strict';
import {explainChecks,review} from '../lib/review.js';
import handler,{candles} from '../api/candles.js';
const q={fast:2,slow:1,hist:.1,rsi:45,z:2.3,vol:1,bounce:true};
test('explanations retain precise threshold boundaries and concurrent blockers',()=>{
 assert.deepEqual(explainChecks(q,.01,.02,.15,3,.001),['','','','']);
 const a=explainChecks({...q,hist:-.01,z:2.30001,bounce:false},.1,-.2,.1499,3,-.159);
 assert(a.every(Boolean));assert.match(a[0],/MACD.*2.3.*breakout/);assert.match(a[3],/-0.159/)
});
test('rank by cleared checks then forecast, retain market blocks and expire old observations',()=>{
 const s={events:[],positions:{},cooldown:{},watch:[{t:1}]};
 const coin=(id,net,gates)=>({id,symbol:id,signal:{net,gates},reason:gates.find(Boolean)});
 review(s,[coin('A',.7,['one','two']),coin('B',.4,['one']),coin('C',.5,['one']),{id:'D',reason:'Unavailable'}],'Defensive market filter',86400001);
 assert.deepEqual(s.finalists.map(a=>a.id),['C','B','A','D']);
 assert.equal(s.watch.length,1);assert.equal(s.watch[0].passed,3);assert.equal(s.watch[0].blocked,true);
 assert.equal(s.finalists[3].passed,null)
});
test('chart candles reject malformed and future data and use close times, including current quote',()=>{
 const rows=[[60,1,1,1,2],[120,1,1,1,0],[180,1,1,1,'1.2'],[240,1,1,1,20]];
 assert.deepEqual(candles({result:{PAIR:rows}},195000,1),[[120000,2],[195000,1.2]]);
 assert.deepEqual(candles({error:['pair']},195000,1),[])
});
test('invalid chart inputs never reach a provider',async()=>{
 let code;const res={status(n){code=n;return this},json(){}};
 for(const symbol of ['../x','FOO&bar','', ['BTC']]){
  await handler({method:'GET',query:{symbol,step:'5'}},res);assert.equal(code,400)
 }
});

