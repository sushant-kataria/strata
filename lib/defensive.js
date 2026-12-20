import {review} from "./review.js";
import {minute,hour,day,normalize,empty,exclusion,policy} from './crypto-engine.js';
import {mood,reducedRisk} from './sentiment.js';
import {kraken} from './signals.js';

export const cadence=5*minute;
const cost=policy.cost,round=x=>+x.toFixed(2),cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const list=s=>Object.values(s.positions);
const equity=s=>round(s.cash+list(s).reduce((n,p)=>n+p.qty*p.price,0));
export const create3=()=>({...empty(),v:3,model:'Ridge + KNN',interval:cadence,regime:'Pending',tested:0});
export const due3=(s,now)=>s.enabled&&(!s.lastAttempt||Math.floor(now/cadence)>Math.floor(s.lastAttempt/cadence));
function record(s,e){
 s.fees=round(s.fees+e.impact);s.trades++;
 s.events.unshift(e);s.events=s.events.slice(0,160)
}
function buy(s,c,now){
 const nav=equity(s),a=c.signal;
 const risk=cap(2.5*a.atr/100,.015,.06);
 const fraction=(s.regime==='Bull' ? .0025 : .0015)*(s.reduced ? .5 : 1);
 const amount=Math.floor(Math.min(nav*(s.reduced ? .05 : .10),nav*fraction/risk,s.cash-nav*.25)*100)/100;
 if(amount<100)return;
 const price=c.price*(1+cost),qty=amount/price;
 const p={id:c.id,symbol:c.symbol,name:c.name,entry:price,qty,paid:amount,price:c.price,high:c.price,
  opened:now,marked:now,risk,stop:price*(1-risk),target:price*(1+risk*1.5),trimmed:false};
 s.positions[c.id]=p;s.cash=round(s.cash-amount);s.lastBuy=now;
 record(s,{id:c.id,time:now,side:'Buy',symbol:c.symbol,price,qty,value:amount,impact:round(qty*c.price*cost),pnl:null,
  why:a.setup+' · '+(s.reduced?'Reduced risk budget · ':'')+s.regime+' · Estimated 1h return after costs '+a.net+'% · '+a.checks+' historical signals averaged '+a.mean+'% net · Initial stop '+round(risk*100)+'% below entry.'})
}
export function sell(s,p,now,why,half=false){
 const qty=half?p.qty/2:p.qty,basis=half?round(p.paid/2):p.paid,price=p.price*(1-cost);
 const value=round(qty*price),pnl=round(value-basis);
 s.cash=round(s.cash+value);s.realized=round(s.realized+pnl);
 record(s,{...(p.model?{model:p.model,entry:p.entry,opened:p.opened,high:p.high}:{}),id:p.id,time:now,side:'Sell',symbol:p.symbol,price,qty,value,impact:round(qty*p.price*cost),pnl,why});
 if(half){
  p.qty-=qty;p.paid=round(p.paid-basis);p.trimmed=true;p.stop=Math.max(p.stop,p.entry/(1-cost))
 }else{
  delete s.positions[p.id];s.cooldown[p.id]=now+6*hour
 }
}
function screen(c,btc){
 const reject=exclusion(c);
 if(reject)return {...c,reason:reject,score:null};
 const score=round(cap(50+cap(c.h*5,-10,10)+cap((c.d-btc.d)*2,-12,12)+cap(c.w*.4,-8,8)+cap(Math.log10(c.vol/1e7)*4,0,10),0,100));
 const reason=c.d>10||c.h>3?'Recent rally too extended':c.d<0||c.h<-.8||score<52?'Insufficient relative strength':'';
 return {...c,score,reason}
}
async function confirm(board,now,lookup){
 const shortlist=board.filter(c=>!c.reason).slice(0,6);
 for(const c of board)if(!c.reason&&!shortlist.includes(c))c.reason='Outside the six highest eligible rankings';
 await Promise.all(shortlist.map(async(c,i)=>{
  try{
   if(lookup===kraken&&i)await new Promise(done=>setTimeout(done,1050*i));
   const a=await lookup(c.symbol,now);
   c.signal=a;
   c.reason=Math.abs(c.price/a.close-1)>.015?'Market and candle prices diverged':a.reason;
  }catch{c.reason='Fresh Kraken USD history unavailable'}
 }));
 return shortlist
}
export async function scan3(prev,feed,now,extra={},lookup=kraken,readMood=mood){
 if(!due3(prev,now))return prev;
 const {coins,at}=normalize(feed,now),btc=coins.find(c=>c.symbol==='BTC');
 if(prev.marketTime&&at<=prev.marketTime)throw Error('unchanged');
 if(![btc.h,btc.d,btc.w,btc.vol].every(Number.isFinite))throw Error('incomplete');
 const s=structuredClone(prev);s.lastAttempt=s.lastScan=now;s.marketTime=at;s.problem=null;s.scans++;
 if(!s.started){s.started=now;s.btcStart=btc.price;s.history.push([now-1,100000,0])}
 const symbols=new Set(),duplicates=new Set();
 for(const c of coins){if(symbols.has(c.symbol))duplicates.add(c.symbol);symbols.add(c.symbol)}
 const skip=c=>duplicates.has(c.symbol)?'Ambiguous symbol':exclusion(c);
 const eligible=coins.filter(c=>!skip(c));
 s.eligible=eligible.length;s.advancing=eligible.filter(c=>c.d>0).length;
 s.breadth=round(100*s.advancing/Math.max(1,s.eligible));
 s.regime=btc.h<=-2||btc.d<=-4||s.breadth<30?'Bear':btc.d>0&&s.breadth>=55?'Bull':'Sideways';
 s.board=coins.map(c=>duplicates.has(c.symbol)?{...c,reason:skip(c),score:null}:screen(c,btc)).sort((a,b)=>(b.score??-1)-(a.score??-1)||a.rank-b.rank);
 const byId=new Map(s.board.map(c=>[c.id,c])),before=s.trades;
 s.unpriced=0;
 for(const p of list(s)){
  const c=byId.get(p.id),price=c?.price??extra[p.id];
  if(!(Number.isFinite(price)&&price>0)){s.unpriced++;continue}
  p.price=price;p.marked=now;p.high=Math.max(p.high,price);
  p.stop=Math.max(p.stop,p.high*(1-p.risk*(p.trimmed?1:1.4)));
  const why=price<=p.stop?'Volatility stop':!c?'Outside the top 100':
    s.regime==='Bear'&&price<p.entry?'Weak market and underwater position':
    now-p.opened>=day?'24-hour time limit':
    now-p.opened>=hour&&(c.h<-.5||price<=p.entry/(1-cost))?'One-hour momentum faded or costs not recovered':'';
  if(why)sell(s,p,now,why);
  else if(!p.trimmed&&price>=p.target)sell(s,p,now,'Half sold at 1.5 times initial risk. Remaining stop raised.',true)
 }
 for(const id in s.cooldown)if(s.cooldown[id]<=now)delete s.cooldown[id];
 const [shortlist,reading]=await Promise.all([confirm(s.board,Math.min(at,now),lookup),
   lookup===kraken||readMood!==mood?readMood(prev.sentiment,Math.min(at,now)):null]);
 s.sentiment=reading;s.reduced=reducedRisk(reading);
 s.tested=shortlist.filter(c=>c.signal).length;s.shortlisted=shortlist.length;
 const block=eligible.length<20?'Insufficient breadth coverage':s.unpriced?'Missing price for a holding':s.regime==='Bear'?'Defensive market filter':
   now-at>10*minute?'Delayed quote':list(s).length>=6?'All six slots filled':
   s.lastBuy&&now-s.lastBuy<30*minute?'30-minute entry cooldown':'';
 const candidates=shortlist.filter(c=>!c.reason&&!s.positions[c.id]&&!s.cooldown[c.id]).sort((a,b)=>b.signal.net-a.signal.net);
 if(!block&&candidates.length)buy(s,candidates[0],now);
 review(s,shortlist,block,now);
 s.nav=equity(s);s.peak=Math.max(s.peak,s.nav);s.drawdown=Math.min(s.drawdown,s.nav/s.peak-1);
 if(!Number.isFinite(s.nav)||s.cash<0||list(s).some(p=>!(p.qty>0&&p.paid>0)))throw Error('invalid-balance');
 s.btcReturn=btc.price/s.btcStart-1;
 s.history.push([now,s.nav,+s.btcReturn.toFixed(6)]);s.history=s.history.slice(-1008);
 s.lastFills=s.trades-before;
 s.note=s.lastFills?s.lastFills+' simulated trade'+(s.lastFills===1?'':'s')+' this scan.':block?block+'. No new buys.':
   !s.shortlisted?'No coin cleared the initial screen.':!s.tested?'Awaiting valid Kraken candle history.':
   'No entry passed all checks. '+s.tested+' of '+s.shortlisted+' finalists analysed.';
 return s
}
