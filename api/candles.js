// Read-only public market data. Historical chart data only. Last candle may still be in progress.
export function candles(payload,now,interval,full=false){
 if(payload.error?.length)return [];
 const series=Object.values(payload.result||{}).find(Array.isArray);
 if(!series?.length)return [];
 const points=[];
 for(const r of series){
  if(!Array.isArray(r))continue;
  const start=Number(r[0])*1000,close=Number(r[4]);
  if(!Number.isSafeInteger(start)||start<=0||start>now||!Number.isFinite(close)||close<=0)continue;
  const end=Math.min(now,start+interval*60000);
  if(points.length&&end<=points.at(-1)[0])continue;
  if(!full){points.push([end,close]);continue}
  const [o,h,l]=r.slice(1,4).map(Number),volume=+r[6];
  if(![o,h,l].every(n=>Number.isFinite(n)&&n>0)||h<Math.max(o,close)||l>Math.min(o,close)||!Number.isFinite(volume)||volume<0)continue;
  points.push([end,close,o,h,l,volume,start])
 }
 return points.slice(-721)
}
export default async function handler(req,res){
 const {symbol,step,ohlc,part}=req.query;
 if(req.method!=='GET')return res.status(405).json({error:'method'});
 if(typeof symbol!=='string'||!/^[A-Z0-9]{2,12}$/.test(symbol)||!['1','5','15','60','240','1440'].includes(step))
  return res.status(400).json({error:'pair'});
 const pair=({BTC:'XBT',DOGE:'XDG'})[symbol]||symbol;
 try{
  const r=await fetch('https://api.kraken.com/0/public/OHLC?interval='+step+'&pair='+pair+'USD',
    {signal:AbortSignal.timeout(6800),cache:'no-store',redirect:'error'});
  if(!r.ok)throw Error('provider');
  const payload=await r.json(),now=Date.now(),points=candles(payload,now,+step,ohlc==='1');
  if(!points.length)return res.status(404).json({error:'no-series'});
  res.setHeader('Cache-Control','public, max-age=0, s-maxage=12, stale-while-revalidate=5');
  return res.json({symbol,step:+step,at:now,points:part==='first'?points.slice(-720,-360):part==='last'?points.slice(-360):points})
 }catch{return res.status(503).json({error:'provider'})}
}
