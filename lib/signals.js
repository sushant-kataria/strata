import {explainChecks} from "./review.js";
// Signal estimates come exclusively from completed 15-minute candles.
// A sample at i uses the next open through the close four bars later.
const avg=a=>a.reduce((v,x)=>v+x,0)/a.length;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const round=x=>+x.toFixed(3);
const smooth=(last,x,n)=>last+(x-last)*2/(n+1);
export function parseBars(payload,now,volume=false){
 if(payload.error?.length)throw Error('pair');
 const rows=Object.values(payload.result||{}).find(Array.isArray);
 if(!rows||rows.length<242)throw Error('history');
 // Kraken always includes the in-progress last candle.
 // CoinLore can trail the wall clock. Ignore later closes even if final now.
 const history=rows.slice(0,-1).filter(r=>(Number(r[0])+900)*1000<=now);
 if(history.length<240)throw Error('history');
 if(history.slice(-4).every(row=>Number(row[7])===0)||Number(history.at(-1)[7])===0)throw Error('inactive');
 const bars=history.map(r=>r.slice(0,5).map(Number));
 for(const [i,[t,o,h,l,c]] of bars.entries()){
  if(![t,o,h,l,c].every(x=>Number.isFinite(x)&&x>0)||h<Math.max(o,c)||l>Math.min(o,c)||
     (i&&t-bars[i-1][0]!==900))throw Error('invalid bars')
 }
 const age=now-(bars.at(-1)[0]+900)*1000;
 if(age<0||age>20*60000)throw Error('late bars');
 if(volume)return bars.map((bar,i)=>{
  const v=Number(history[i][6]);
  if(!Number.isFinite(v)||v<0)throw Error('volume');
  return [...bar,v]
 });
 return bars
}
function features(bars){
 let fast=bars[0][4],slow=fast,signal=0,up=0,down=0,atr=0;
 const series=[];
 for(let i=0;i<bars.length;i++){
  const [t,o,h,l,c]=bars[i],prev=i?bars[i-1][4]:c;
  fast=smooth(fast,c,12);slow=smooth(slow,c,26);
  const macd=fast-slow;signal=smooth(signal,macd,9);
  up=(13*up+Math.max(c-prev,0))/14;down=(13*down+Math.max(prev-c,0))/14;
  atr=(13*atr+Math.max(h-l,Math.abs(h-prev),Math.abs(l-prev)))/14;
  if(i<60)continue;
  const last20=bars.slice(i-19,i+1).map(b=>b[4]),mid=avg(last20);
  const sd=Math.sqrt(avg(last20.map(x=>(x-mid)**2)));
  const rsi=up+down?100*up/(up+down):50,vol=atr/c*100;
  const z=sd?(c-mid)/sd:0,hist=(macd-signal)/c*100;
  const bounce=prev<=fast&&c>prev&&c>fast;
  const breakout=c>Math.max(...bars.slice(i-8,i).map(b=>b[2]))&&c>o;
  const setup=fast>slow&&hist>0&&rsi>=45&&rsi<=70&&z<=2.3&&vol>0&&(bounce||breakout);
  const f=[(rsi-50)/15,macd/(atr||c),hist/(atr||c)*4,z,vol,(c/bars[i-4][4]-1)*50].map(x=>clamp(x,-4,4));
  series.push({i,t,c,rsi,vol,z,hist,fast,slow,bounce,breakout,setup,f})
 }
 return series
}
// Two independent estimators on the same past cases, ridge regression
// and a local mean. All targets end at or before the decision bar.
function predict(series,bars,k){
 const q=series[k],n=q.f.length+1,dist=[];
 const matrix=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>i===j?(i===0 ? .001 : 12):0));
 for(let j=Math.max(0,k-480);j<=k-4;j++){
  const {i,f}=series[j],x=[1,...f],y=clamp((bars[i+4][4]/bars[i+1][1]-1)*100,-8,8);
  const d=f.reduce((v,a,b)=>v+(a-q.f[b])**2,0);
  dist.push([d,y]);
  for(let a=0;a<n;a++){
   for(let b=0;b<n;b++)matrix[a][b]+=x[a]*x[b];
   matrix[a][n]+=x[a]*y
  }
 }
 for(let i=0;i<n;i++){
  const diag=matrix[i][i];
  for(let b=i;b<=n;b++)matrix[i][b]/=diag;
  for(let j=0;j<n;j++)if(j!==i){
   const m=matrix[j][i];
   for(let b=i;b<=n;b++)matrix[j][b]-=m*matrix[i][b]
  }
 }
 const ridge=[1,...q.f].reduce((a,x,i)=>a+x*matrix[i][n],0);
 const nearest=avg(dist.sort((a,b)=>a[0]-b[0]).slice(0,20).map(v=>v[1]));
 return {ridge,nearest,edge:(ridge+nearest)/2,cases:dist.length}
}
export function analyse(bars,cost=.0025){
 const series=features(bars),last=series.length-1,q=series[last];
 const {edge,ridge,nearest,cases}=predict(series,bars,last);
 const net=g=>((1+g/100)*(1-cost)/(1+cost)-1)*100;
 const results=[];
 // Walk forward over up to four days. Require non-overlapping 1h outcomes.
 for(let k=Math.max(120,last-384);k<=last-4;k++){
  // Validate the forecast on past high-conviction estimates independently
  // from today's technical trigger. This is not a full portfolio backtest.
  if((series[k].t+900)%3600!==0)continue;
  const p=predict(series,bars,k);
  if(p.ridge<=0||p.nearest<=0||net(p.edge)<.15)continue;
  const i=series[k].i;
  results.push(net((bars[i+4][4]/bars[i+1][1]-1)*100));
 }
 const checks=results.length,mean=checks?avg(results):null;
 const reason=!q.setup?'Awaiting a trend and a confirmed pullback or breakout':
  ridge<=0||nearest<=0?'Models disagree or see weakness':
  net(edge)<.15?'Expected move below costs plus buffer':
  checks<3?'Fewer than 3 qualified out-of-sample forecasts':mean<=0?'Nonpositive walk-forward return':'';
 return {reason,gates:explainChecks(q,ridge,nearest,net(edge),checks,mean),asOf:(q.t+900)*1000,close:q.c,atr:round(q.vol),rsi:round(q.rsi),z:round(q.z),macd:round(q.hist),
  bullish:q.fast>q.slow,setup:q.bounce?'Pullback':q.breakout?'Breakout':'Waiting',
  ridge:round(ridge),knn:round(nearest),gross:round(edge),net:round(net(edge)),checks,mean:checks?round(mean):null,cases}
}
export async function getHistory(symbol,now,volume=false){
 if(!/^[A-Z0-9]{2,12}$/.test(symbol))throw Error('symbol');
 const pair=({BTC:'XBT',DOGE:'XDG'})[symbol]||symbol;
 const r=await fetch('https://api.kraken.com/0/public/OHLC?interval=15&pair='+pair+'USD',
  {signal:AbortSignal.timeout(5000),cache:'no-store',redirect:'error'});
 if(!r.ok)throw Error('venue');
 return parseBars(await r.json(),now,volume)
}

export async function kraken(symbol,now){return analyse(await getHistory(symbol,now))}
