import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import handler from '../api/market.js';

const src=['stocks','crypto','model'].map(k=>readFileSync(new URL('../public/'+k+'.js',import.meta.url),'utf8')).join('\n');
const setup=new Function('cc',src+`
switchData(cc);
return {fresh,worth,advance,ideas,data,
 truncated(s) {
  const full=data;
  data={dates:full.dates.slice(0,s.i+1),stocks:Object.fromEntries(Object.entries(full.stocks).map(([k,v])=>[k,v.slice(0,s.i+1)]))};
  const a=ideas(s);
  data=full;
  return a;
 }};
`);
for(const cc of [false,true]) for(const seed of [false,true]) {
 test((cc?'crypto':'stocks')+(seed?' basket':' cash'),()=>{
  const {fresh,worth,ideas,advance,data,truncated}=setup(cc);
  const s=fresh(100000,seed,seed?undefined:60),base=worth(s),from=data.dates[s.i];
  assert.ok(Object.values(data.stocks).every(v=>v.length===data.dates.length&&v.flat().every(x=>Number.isFinite(x)&&x>0)));
  let count=0;
  while(s.i<data.dates.length-1){
   const proposed=ideas(s),p=proposed[0],cash=s.cash,i=s.i;
   if(i%20===0)assert.deepEqual(truncated(s),proposed);
   advance(s,p.q?p:null,'Autopilot');
   const a=s.log[0];
   assert.equal(s.i,i+1);assert.ok(s.cash>=0);assert.equal(s.points.at(-1).v,worth(s));
   if(a.q){
    const raw=data.stocks[a.t][s.i][0];
    const fill=+(raw*(1+Math.sign(a.q)*(cc?.002:.0005))).toFixed(cc?5:2);
    assert.equal(a.price,fill);assert.ok(Math.abs((cash-s.cash)-a.price*a.q)<.006);
    if(a.q>0)assert.ok(s.cash>=s.points.at(-2).v*s.reserve/100-.005);
    count++;
   }else assert.equal(cash,s.cash);
   assert.ok(Object.values(s.lots).every(l=>l.q>0&&l.cost>0));
  }
  assert.ok(count>0);
  console.log({from,base,end:worth(s),count,returnPct:((worth(s)/base-1)*100).toFixed(2)});
 });
}
test('No credentials disables personal stock feed',async()=>{
 for(const key of ['APCA_API_KEY_ID','APCA_API_SECRET_KEY','ALPACA_API_KEY_ID','ALPACA_API_SECRET_KEY','STRATA_ACCESS_CODE'])delete process.env[key];
 let body;
 await handler({query:{asset:'stocks',kind:'quotes'},method:'GET',headers:{}},{setHeader(){},json(x){body=x}});
 assert.equal(body.error,'setup')
});
