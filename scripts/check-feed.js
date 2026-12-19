// Only report diagnostic states in production build logs. No API values or market data.
import handler from '../api/market.js';

async function check(kind) {
 const req={method:'GET',query:{asset:'stocks',kind},headers:{'x-strata-access':process.env.STRATA_ACCESS_CODE}};
 const res={setHeader(){},status(){return this},json(value){return value}};
 return handler(req,res);
}
if(process.env.VERCEL_ENV==='production'){
 try {
  const q=await check('quotes');
  if(q.error==='setup'){
   console.log('US feed disabled. Production setup incomplete.');
  }else if(q.error){
   console.log(q.error==='credentials'?'Alpaca rejected access.':'US feed verification unavailable.');
  }else{
   const h=await check('history');
   const bars=h.dates?.length>=60 && Object.keys(h.stocks||{}).length===9;
   const quotes=q.open && Object.keys(q.quotes||{}).length===9 && Object.values(q.quotes).every(a=>a.bid>0&&a.ask>=a.bid&&q.now-a.time<60000&&q.now>=a.time-5000);
   console.log('US feed check |',bars?'history verified':'history unavailable','|',!q.open?'market closed':quotes?'fresh quotes verified':'quotes incomplete or stale');
  }
 }catch{console.log('US feed check unavailable.')}
}
