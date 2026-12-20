// Completed Kraken 15m candles only. Row [openTimeSec, open, high, low, close, volume].
// The three estimators forecast the move from the next open to the close 16 bars later.
export const horizon=16, cost=.0025;
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const clip=(x,m=3)=>Math.max(-m,Math.min(x,m));
const smooth=(a,x,n)=>a+(x-a)*2/(n+1);
const round=x=>+x.toFixed(3);
export const net=g=>((1+g/100)*(1-cost)/(1+cost)-1)*100;
export function pattern(prev,bar){
 const [,o,h,l,c]=bar,span=h-l,b=Math.abs(c-o);
 if(span<=0)return 'Flat';
 if(c>o&&prev[4]<prev[1]&&o<=prev[4]&&c>=prev[1])return 'Bullish engulfing';
 if(c<o&&prev[4]>prev[1]&&o>=prev[4]&&c<=prev[1])return 'Bearish engulfing';
 if(b<=.08*span)return 'Doji';
 if(Math.min(o,c)-l>=2*b&&h-Math.max(o,c)<=span*.18)return 'Hammer shape';
 if(h-Math.max(o,c)>=2*b&&Math.min(o,c)-l<=span*.18)return 'Upper rejection';
 return c>o?'Up candle':'Down candle'
}
export function factors(bars){
 const out=[];
 let fast=bars[0][4],slow=fast,atr=0,gain=0,loss=0;
 for(let i=0;i<bars.length;i++){
  const [t,o,h,l,c,v]=bars[i],prev=bars[Math.max(0,i-1)],d=c-prev[4];
  fast=smooth(fast,c,12);slow=smooth(slow,c,36);
  atr=(13*atr+Math.max(h-l,Math.abs(h-prev[4]),Math.abs(l-prev[4])))/14;
  gain=(13*gain+Math.max(0,d))/14;loss=(13*loss+Math.max(0,-d))/14;
  if(i<60)continue;
  const recent=bars.slice(i-20,i),mid=avg(recent.map(b=>b[4])),sd=Math.sqrt(avg(recent.map(b=>(b[4]-mid)**2)));
  const z=sd?(c-mid)/sd:0,vol=v/(avg(recent.map(b=>b[5]))||Infinity);
  const trend=(fast-slow)/(atr||c),rsi=gain+loss?100*gain/(gain+loss):50;
  const roc=(c/bars[i-4][4]-1)*100,prior=(bars[i-4][4]/bars[i-16][4]-1)*100;
  const high=Math.max(...recent.map(b=>b[2])),candle=pattern(prev,bars[i]);
  const closeLoc=(c-l)/(h-l||1),breakout=c>high&&vol>=1.4&&closeLoc>=.70&&c>o;
  const hammer=candle==='Hammer shape'||candle==='Bullish engulfing';
  const bounce=trend>.3&&l<=fast+atr*.25&&c>fast&&c>o&&c>prev[4]&&rsi<72&&closeLoc>.55;
  const reclaim=Math.abs(trend)<.9&&l<=mid-1.4*sd&&c>mid-1.8*sd&&c<mid&&rsi<52&&
   (hammer||c>prev[2])&&c>o;
  const mode=breakout?'Breakout':trend>.3?'Trend':trend<-.9?'Downtrend':'Range';
  const trigger=breakout?'Volume breakout':bounce?'EMA pullback':mode==='Range'&&reclaim?'Lower-band recovery':'';
  const x=[trend,roc/2,prior/3,z,(rsi-50)/18,Math.log2(Math.max(vol,.01)),2*closeLoc-1,atr/c*100].map(v=>clip(v));
  out.push({i,t:(t+900)*1000,c,mode,trigger,candle,vol,rsi,atr:100*atr/c,z,trend,roc,x})
 }
 return out
}
// Ridge solves a regularized least-squares system. No coefficient is fitted to future labels.
function ridge(train,x){
 const n=x.length+1;
 const A=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>i===j?(i===0 ? .001 : 28):0));
 for(const row of train){
  const u=[1,...row.x];
  for(let i=0;i<n;i++){
   for(let j=0;j<n;j++)A[i][j]+=u[i]*u[j];
   A[i][n]+=u[i]*row.y
  }
 }
 for(let i=0;i<n;i++){
  const diag=A[i][i];
  for(let j=i;j<=n;j++)A[i][j]/=diag;
  for(let k=0;k<n;k++)if(k!==i){
   const m=A[k][i];
   for(let j=i;j<=n;j++)A[k][j]-=m*A[i][j]
  }
 }
 return [1,...x].reduce((v,p,i)=>v+p*A[i][n],0)
}
// Ranges favour observations at similar band distance, RSI and trend.
function kernel(train,x){
 let w=0,n=0;
 for(const r of train){
  const d=[0,3,4,6].reduce((s,j)=>s+(x[j]-r.x[j])**2,0);
  const weight=Math.exp(-d/1.6);w+=weight;n+=weight*r.y
 }
 return n/(w+4)
}
// Shallow boosted regression trees (one split per round). Avoid tiny leaves.
function boost(train,x){
 const residual=train.map(r=>r.y);let y=0;
 for(let pass=0;pass<10;pass++){
  let best=null;
  for(const j of [0,1,2,3,5,6,7])for(const cut of [-1,0,.4,.8,1.3,1.8]){
   let n=0,a=0,b=0;
   for(let k=0;k<train.length;k++)if(train[k].x[j]<cut){n++;a+=residual[k]}else b+=residual[k];
   const m=train.length-n;if(n<16||m<16)continue;
   const gain=a*a/n+b*b/m;
   if(!best||gain>best.gain)best={j,cut,a:a/n,b:b/m,gain}
  }
  if(!best)break;
  const part=u=>.18*(u[best.j]<best.cut?best.a:best.b);
  y+=part(x);for(let k=0;k<train.length;k++)residual[k]-=part(train[k].x)
 }
 return y
}
export const modelName={Breakout:'Boosted trees',Trend:'Ridge regression',Range:'Kernel regression',Downtrend:'Cash'};
function rowsFor(f,bars,idx){
 return f.slice(Math.max(0,idx-480),idx-horizon+1).map(({x,i})=>({x,y:clip((bars[i+horizon][4]/bars[i+1][1]-1)*100,10)}))
}
export function predictAt(f,bars,idx){
 const q=f[idx],train=rowsFor(f,bars,idx),method={Trend:ridge,Range:kernel,Breakout:boost}[q.mode];
 if(!method||train.length<120)return null;
 const gross=method(train,q.x);
 return {gross,net:net(gross),samples:train.length}
}
export function signal31(bars){
 const f=factors(bars),q=f.at(-1),estimate=predictAt(f,bars,f.length-1);
 const reason=!estimate?'No long model for this regime':
   !q.trigger?'No confirmed candle setup':q.vol<.6?'Weak candle volume':
   q.atr<.12||q.atr>3?'Volatility outside limits':q.rsi>78||q.z>3.2?'Overextended candle':
   estimate.net<.15?'4h forecast below costs plus buffer':'';
 return {mode:q.mode,model:modelName[q.mode],time:q.t,close:q.c,trigger:q.trigger,candle:q.candle,
  atr:round(q.atr),volume:round(q.vol),rsi:round(q.rsi),trend:round(q.trend),z:round(q.z),
  gross:estimate?round(estimate.gross):null,net:estimate?round(estimate.net):null,samples:estimate?.samples||0,reason}
}
