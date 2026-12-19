import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/market.js';

const key='example-id',secret='example-secret',access='example-access';
const symbols=['NVDA','AAPL','MSFT','GOOGL','AMZN','META','TSLA','AMD','SPY'];
function config(){
 delete process.env.ALPACA_API_KEY_ID;
 delete process.env.ALPACA_API_SECRET_KEY;
 process.env.APCA_API_KEY_ID=key;
 process.env.APCA_API_SECRET_KEY=secret;
 process.env.STRATA_ACCESS_CODE=access;
}
async function run(kind='quotes',code=access){
 let status=200,body;
 const response={status(n){status=n;return this},setHeader(){},json(x){body=x}};
 await handler({query:{asset:'stocks',kind},method:'GET',headers:{'x-strata-access':code}},response);
 for(const s of [key,secret,access])assert(!JSON.stringify(body).includes(s));
 return {status,body}
}
function simulate(t,open=true){
 return t.mock.method(globalThis,'fetch',async(input,options)=>{
  const u=new URL(input);
  assert.equal(options.headers['APCA-API-KEY-ID'],key);
  assert.equal(options.headers['APCA-API-SECRET-KEY'],secret);
  assert.equal(options.method||'GET','GET');
  if(u.hostname==='paper-api.alpaca.markets'){
   assert.equal(u.pathname,'/v2/clock');
   return Response.json({is_open:open,next_open:'2026-12-21T09:30:00-05:00'})
  }
  assert.equal(u.hostname,'data.alpaca.markets');
  assert.equal(u.searchParams.get('feed'),'iex');
  assert.deepEqual(u.searchParams.get('symbols').split(','),symbols);
  const all=fn=>Object.fromEntries(symbols.map(t=>[t,fn()]));
  if(u.pathname==='/v2/stocks/quotes/latest')return Response.json({quotes:all(()=>({bp:100,ap:101,t:new Date().toISOString()}))});
  assert.equal(u.pathname,'/v2/stocks/bars');
  return Response.json({bars:all(()=>Array.from({length:162},(_,i)=>({t:new Date(Date.now()-(162-i)*86400000).toISOString(),o:100,c:105})))})
 })
}
test('The private quote feed checks the access code before requesting prices',async t=>{
 config();const mock=simulate(t);
 assert.equal((await run('quotes','wrong')).status,401);
 assert.equal(mock.mock.callCount(),0)
});
test('A closed session shows the next open and no actionable prices',async t=>{
 config();simulate(t,false);
 const {body}=await run();
 assert.equal(body.open,false);assert.equal(body.quotes,undefined);
 assert.equal(body.nextOpen,Date.parse('2026-12-21T14:30:00Z'));
 assert.equal((await run('history')).body.dates.length,160)
});
test('Only clock and IEX reads are made with a valid code',async t=>{
 config();const mock=simulate(t);
 const {body}=await run();
 assert.equal(body.open,true);assert.equal(body.quotes.SPY.bid,100);assert.equal(body.quotes.MSFT.ask,101);
 assert.equal(mock.mock.callCount(),2)
});
test('Rejected broker credentials return no underlying provider details',async t=>{
 config();t.mock.method(globalThis,'fetch',async()=>new Response(secret,{status:403}));
 assert.deepEqual(await run(),{status:503,body:{error:'credentials'}})
});
test('ALPACA-prefixed production credentials work for both quotes and history',async t=>{
 config();simulate(t);
 delete process.env.APCA_API_KEY_ID;
 delete process.env.APCA_API_SECRET_KEY;
 process.env.ALPACA_API_KEY_ID=key;
 process.env.ALPACA_API_SECRET_KEY=secret;
 assert.equal((await run('quotes','wrong')).status,401);
 assert.equal((await run()).body.quotes.SPY.bid,100);
 assert.equal((await run('history')).body.dates.length,160);
});
test('Incomplete pairs from different prefixes never get mixed',async t=>{
 config();const mock=simulate(t);
 delete process.env.APCA_API_SECRET_KEY;
 process.env.ALPACA_API_SECRET_KEY=secret;
 assert.equal((await run()).body.error,'setup');
 assert.equal(mock.mock.callCount(),0);
});
