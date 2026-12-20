// Deterministic, long-only paper simulator. No account, exchange or order APIs.
export const minute=60_000, interval=10*minute, hour=60*minute, day=24*hour;
export const policy={initial:100000, slots:10, size:.08, reserve:.2, cost:.0025, minVolume:10_000_000, stop:.08, trail:.10, exitWait:6*hour};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const round=(x,k=2)=>Number(x.toFixed(k));
const sum=a=>a.reduce((n,x)=>n+x,0);
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const num=v=>v==null||v===''?NaN:Number(v);
const stable=/USD|EUR|USDT|USDC|DAI|TETHER|STABLE|PAX GOLD|WRAPPED|STAKED|TOKENIZED|SYNTHETIC|GOLD TOKEN|BRIDGED|LIQUID STAKING|BITCOIN BEP2|USD COIN/i;

export function normalize(payload,now){
 const at=Number(payload.info?.time)*1000;
 if(!Number.isSafeInteger(at)||now-at>20*minute||now<at-minute)throw Error('stale');
 const coins=payload.data.slice(0,100).map(c=>{
  const id=String(c.id),symbol=String(c.symbol).toUpperCase().slice(0,16),name=String(c.name).slice(0,56);
  const row={id,symbol,name,rank:+c.rank,price:num(c.price_usd),h:num(c.percent_change_1h),d:num(c.percent_change_24h),w:num(c.percent_change_7d),vol:num(c.volume24),cap:num(c.market_cap_usd)};
  if(!/^\d+$/.test(id)||!finite(row.price)||row.price<=0||!finite(row.cap)||row.cap<=0)throw Error('invalid');
  return row
 }).sort((a,b)=>a.rank-b.rank);
 if(new Set(coins.map(x=>x.id)).size!==100||coins.some((c,i)=>c.rank!==i+1)||!coins.find(c=>c.symbol==='BTC'))throw Error('incomplete');
 return {at,coins}
}
export function empty(){
 return {v:2,enabled:true,cash:policy.initial,positions:{},cooldown:{},events:[],history:[],training:[],trades:0,scans:0,fees:0,realized:0,board:[],nav:policy.initial,peak:policy.initial,drawdown:0}
}
export function isDue(s,now){
 return s.enabled && (!s.lastAttempt||Math.floor(now/interval)>Math.floor(s.lastAttempt/interval))
}
const feature=c=>[c.h/2,c.d/6,c.w/15,Math.log10(Math.max(1e-6,c.vol/c.cap))+.9].map(n=>round(clamp(n,-3,3),2));
const complete=c=>[c.h,c.d,c.w,c.vol].every(finite);
export function exclusion(c){
 if(!complete(c))return 'Missing history';
 if(stable.test(c.symbol+' '+c.name)||['USDS','GHO','PYUSD','FDUSD','XAUT','FRAX','USDD','USDE','WBTC','WETH','PAXG','STETH','BUSD','USDT0','RLUSD','USDC','USDT'].includes(c.symbol)||Math.abs(c.price-1)<.015&&Math.abs(c.w)<1.5)return 'Pegged or derivative';
 if(c.vol<policy.minVolume||c.vol/c.cap<.003)return 'Low turnover';
 if(Math.abs(c.h)>9||Math.abs(c.d)>30||Math.abs(c.w)>85)return 'Extreme move';
 return ''
}
// Learn from hourly snapshots, using only outcomes that have actually arrived.
// Each case contains 4 standardized inputs and a one-hour return, in percentage points.
function learn(s,rows,time) {
 const age=time-(s.anchor?.time||0);
 if(age<hour)return;
 if(s.anchor&&age<=80*minute){
  const batch=[];
  for(const c of rows){
   const before=s.anchor.rows[c.id];
   if(before)batch.push([...before.slice(1),round(clamp((c.price/before[0]-1)*100,-12,12),3)])
  }
  if(batch.length)s.training.push(batch)
 }
 s.training=s.training.slice(-48);
 s.anchor={time,rows:Object.fromEntries(rows.filter(c=>!exclusion(c)).map(c=>[c.id,[c.price,...feature(c)]]))}
}
function rank(c,btc,cases,batches){
 const reason=exclusion(c);
 if(reason)return {...c,reason,score:null};
 const f=feature(c);
 let edge=null,weight=0;
 if(batches>=6&&cases.length>=200){
  const near=cases.map(a=>[(a[0]-f[0])**2+(a[1]-f[1])**2+(a[2]-f[2])**2+(a[3]-f[3])**2,a[4]]).sort((a,b)=>a[0]-b[0]).slice(0,25);
  edge=round(sum(near.map(a=>a[1]))/near.length,3);
  weight=Math.min(0.35,batches/60);
 }
 const trend=50+clamp(c.h*5,-14,14)+clamp(c.d*1.7,-17,17)+clamp(c.w*.6,-12,12)+clamp((c.d-btc.d)*1.2,-9,9)+clamp(Math.log10(c.vol/1e8)*4,-5,6);
 const score=round(clamp(trend*(1-weight)+(50+clamp(edge*27,-45,45))*weight,0,100),1);
 return {...c,score,edge,reason:c.h<-.5||c.d<=0?'Weak momentum':score<60?'Below entry score':''}
}
const equity=s=>round(s.cash+sum(Object.values(s.positions).map(p=>p.qty*p.price)));
function log(s,e){
 s.events.unshift(e);s.events.length=Math.min(s.events.length,160)
}
function fill(s,c,side,qty,why,now){
 const buy=side==='Buy',price=c.price*(1+(buy?1:-1)*policy.cost),value=round(qty*price);
 if(!(qty>0&&finite(value)&&value>0)||buy&&(value>s.cash||s.positions[c.id]))throw Error('invalid-fill');
 const impact=round(Math.abs(qty*(price-c.price)));
 s.fees=round(s.fees+impact);s.trades++;
 s.cash=round(s.cash+(buy?-value:value));
 let pnl=null;
 if(buy)s.positions[c.id]={id:c.id,symbol:c.symbol,name:c.name,qty,entry:price,paid:value,price:c.price,high:c.price,opened:now,marked:now};
 else{
  const p=s.positions[c.id];
  if(!p||p.qty!==qty)throw Error('invalid-sale');
  pnl=round(value-p.paid);s.realized=round(s.realized+pnl);
  delete s.positions[c.id];s.cooldown[c.id]=now+policy.exitWait
 }
 log(s,{time:now,side,id:c.id,symbol:c.symbol,qty,price,value,impact,pnl,why,score:c.score??null})
}

export function scan(prev,feed,now,extra={}){
 if(!isDue(prev,now))return prev;
 const {coins,at}=normalize(feed,now);
 if(prev.marketTime&&at<=prev.marketTime)throw Error('unchanged');
 const btc=coins.find(c=>c.symbol==='BTC');
 if(!complete(btc))throw Error('incomplete');
 const s=structuredClone(prev);s.lastAttempt=now;s.scans++;s.lastScan=now;s.marketTime=at;s.problem=null;
 if(!s.started){s.started=now;s.btcStart=btc.price;s.history.push([now-1,policy.initial,0])}
 learn(s,coins,at);
 const cases=s.training.flat();
 s.board=coins.map(c=>rank(c,btc,cases,s.training.length)).sort((a,b)=>(b.score??-1)-(a.score??-1)||a.rank-b.rank);
 const byId=new Map(s.board.map(c=>[c.id,c]));
 const before=s.trades;
 s.unpriced=0;
 for(const p of Object.values(s.positions)){
  const c=byId.get(p.id),mark=c?.price??extra[p.id];
  if(!finite(mark)||mark<=0){s.unpriced++;continue}
  p.high=Math.max(p.high,mark);p.price=mark;p.marked=now;
  const why=mark<=p.entry*(1-policy.stop)?'8% loss threshold':mark<=p.high*(1-policy.trail)?'10% trailing exit':!c?'Outside the top 100':now-p.opened>=hour&&c.score!==null&&c.score<37?'Momentum reversed':now-p.opened>=day&&c.reason?'Entry filters no longer met':'';
  if(why)fill(s,c||p,'Sell',p.qty,why,now)
 }
 for(const [id,until] of Object.entries(s.cooldown))if(until<=now)delete s.cooldown[id];
 const riskOff=btc.h<-3||btc.d<-8;
 let available=s.unpriced||riskOff?0:3;
 for(const c of s.board){
  if(!available||Object.keys(s.positions).length>=policy.slots)break;
  if(c.reason||s.positions[c.id]||s.cooldown[c.id])continue;
  const nav=equity(s);
  const budget=Math.floor(100*Math.min(nav*policy.size,s.cash-nav*policy.reserve))/100;
  if(budget<100)break;
  fill(s,c,'Buy',budget/(c.price*(1+policy.cost)), 'Score '+c.score+' / 100 · '+c.d.toFixed(2)+'% over 24h · '+c.h.toFixed(2)+'% over 1h',now);
  available--
 }
 s.nav=equity(s);s.peak=Math.max(s.peak,s.nav);s.drawdown=Math.min(s.drawdown,s.nav/s.peak-1);
 if(!finite(s.nav)||s.cash<0||Object.keys(s.positions).length>policy.slots)throw Error('invalid-balance');
 s.btcReturn=btc.price/s.btcStart-1;
 s.history.push([now,s.nav,round(s.btcReturn,6)]);s.history=s.history.slice(-1008);
 s.lastFills=s.trades-before;
 s.note=s.unpriced?'Missing mark on '+s.unpriced+' position(s). New entries paused.':riskOff?'Bitcoin risk filter paused new entries.':s.lastFills?s.lastFills+' simulated trade'+(s.lastFills===1?'':'s')+' on this scan.':Object.keys(s.positions).length>=policy.slots?'All 10 positions filled. Monitoring exits.':'No new trades met the rules.';
 followFills(s,now);
 return s
}

export function summary(s){
 const {training,anchor,cooldown,...view}=s;
 return {...view,examples:training.reduce((n,b)=>n+b.length,0),batches:training.length,model:training.length>=6&&training.flat().length>=200?'Momentum + KNN':'Momentum',interval}
}


// Track later outcomes independently of exit logic and the portfolio cash ledger.
// Never infer a missing historical quote from the current price.
export function followFills(book,now){
 if(book.lastScan!==now)return;
 const marks=new Map(book.board.map(c=>[c.id,c.price]));
 for(const e of book.events){
  const mark=marks.get(e.id);
  if(e.time===now){
   e.watchFrom=book.marketTime;
   if(e.side==='Buy'&&book.v===2){
    const item=book.board.find(c=>c.id===e.id);
    e.model=item?.edge==null?'Momentum':'Momentum + KNN';
    e.neighbors=item?.edge??null
   }
  }
  if(!e.watchFrom||!mark)continue;
  for(const h of [1,4]){
   const elapsed=book.marketTime-e.watchFrom-h*hour;
   if(elapsed<0||elapsed>12*minute||e['after'+h]!=null)continue;
   // Buy compared with hypothetical net liquidation. Sell compared with later net proceeds.
   e['after'+h]=+((mark*(1-policy.cost)/e.price-1)*100).toFixed(4)
  }
 }
}
