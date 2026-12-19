const coins=['BTC','ETH','SOL','LTC','BCH','AVAX'],tickers=['NVDA','AAPL','MSFT','GOOGL','AMZN','META','TSLA','AMD','SPY'];
const day=t=>new Date(t).toISOString().slice(0,10);
async function raw(url,headers={}){
 const r=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error(r.status===401||r.status===403?'credentials':'unavailable');
 return r.json()
}
function paperAuth(env){
 for(const prefix of ['APCA','ALPACA']){
   const id=env[prefix+'_API_KEY_ID']?.trim(),secret=env[prefix+'_API_SECRET_KEY']?.trim();
   if(id&&secret)return {'APCA-API-KEY-ID':id,'APCA-API-SECRET-KEY':secret};
 }
 return null;
}
async function market(crypto,hist,auth){
 let set=crypto?coins:tickers, quotes={},open=true,bars={},today=day(Date.now());
 if(crypto){
   await Promise.all(coins.map(async t=>{
     const pair=(t==='BTC'?'XBT':t)+'USD',url='https://api.kraken.com/0/public/'+(hist?'OHLC?interval=1440&':'Spread?')+'pair='+pair;
     let r=await raw(url),rows=Object.values(r.result).find(Array.isArray);
     if(hist)bars[t]=Object.fromEntries(rows.slice(-170).map(b=>[day(+b[0]*1000),[+b[1],+b[4]]]));
     else {const [time,bid,ask]=rows.at(-1);quotes[t]={time:time*1000,bid:+bid,ask:+ask}}
   }))
 }else{
   const root='https://data.alpaca.markets/v2/stocks/',q='?feed=iex&symbols='+set.join(',');
   if(hist){
     const r=await raw(root+'bars'+q+'&timeframe=1Day&adjustment=split&limit=10000&start='+day(Date.now()-86400000*270),auth);
     for(let t of set)bars[t]=Object.fromEntries(r.bars[t].map(b=>[b.t.slice(0,10),[b.o,b.c]]))
   }else{
     const [clock,r]=await Promise.all([raw('https://paper-api.alpaca.markets/v2/clock',auth),raw(root+'quotes/latest'+q,auth)]);
     if(typeof clock.is_open!=='boolean')throw Error('unavailable');
     open=clock.is_open;
     if(!open)return {open:false,nextOpen:Date.parse(clock.next_open)||null,now:Date.now()};
     for(let t of set){let b=r.quotes[t];if(!b)throw Error();quotes[t]={bid:b.bp,ask:b.ap,time:Date.parse(b.t)}}
   }
 }
 if(!hist)return {quotes,open,now:Date.now()};
 const dates=Object.keys(bars[set[0]]).sort().filter(d=>d<today&&set.every(t=>bars[t][d]?.every(v=>Number.isFinite(v)&&v>0))).slice(-160);
 if(dates.length<60||Date.now()-Date.parse(dates.at(-1))>6*86400000)throw Error();
 return {dates,stocks:Object.fromEntries(set.map(t=>[t,dates.map(d=>bars[t][d])]))}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const {asset,kind}=req.query;
 if(req.method!=='GET'||!['stocks','crypto'].includes(asset)||!['history','quotes'].includes(kind))return res.status(400).json({error:'bad-request'});
 const auth=asset==='stocks'?paperAuth(process.env):null;
 if(asset==='stocks'){
   if(!auth||!process.env.STRATA_ACCESS_CODE)return res.json({error:'setup'});
   if(req.headers['x-strata-access']!==process.env.STRATA_ACCESS_CODE)return res.status(401).json({error:'locked'});
 }
 try{return res.json(await market(asset==='crypto',kind==='history',auth))}
 catch(err){return res.status(503).json({error:asset==='stocks'&&err.message==='credentials'?'credentials':'unavailable'})}
}
