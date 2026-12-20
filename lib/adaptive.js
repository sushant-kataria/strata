import {normalize,exclusion,minute,hour,day} from './crypto-engine.js';
import {create3,due3,sell} from './defensive.js';
import {getHistory} from './signals.js';
import {signal31,net,cost} from './regimes.js';
import {initialize,settle,record,adjust,closedTrade} from './learning.js';
import {reducedRisk} from './sentiment.js';
const round=n=>+n.toFixed(2);
const held=s=>Object.values(s.positions);
const nav=s=>round(s.cash+held(s).reduce((sum,p)=>sum+p.qty*p.price,0));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
export function create31(){
 return {...create3(),v:3.1,model:'Adaptive',paper:[],results:{Trend:[],Breakout:[],Range:[]},decisions:[],excluded:0}
}
export function marketMode(btc,breadth,count){
 if(count<20||btc.h<=-2||btc.d<=-4||breadth<20)return 'Defensive';
 if(breadth<35||btc.d< -1)return 'Cautious';
 return btc.d>0&&breadth>=55?'Advancing':'Mixed'
}
export function budget(history){
 const mean=avg(history);
 if(history.length>=8&&mean<=0)return 0;
 if(history.length<12)return .25;
 return mean>.15 ? .75 : .5
}
export function mature(s,by,now){
 s.paper=s.paper.filter(r=>{
  if(now-r.t<4*hour)return true;
  const mark=by.get(r.id)?.price;
  if(!mark||now-r.t>4*hour+10*minute){s.excluded++;return false}
  const result=+net((mark/r.price-1)*100).toFixed(4);
  s.results[r.mode]=[result,...s.results[r.mode]].slice(0,24);
  return false
 })
}
function screen(c,btc,seen){
 const skip=exclusion(c)||(!/^[A-Z0-9]{2,12}$/.test(c.symbol)||seen.has(c.symbol)?'Unsupported or ambiguous symbol':'')||
  (c.price<.0005?'Low quote precision':Math.abs(c.d)>10||Math.abs(c.h)>3?'Extended price move':'');
 const score=skip?null:round(50+Math.min(16,Math.log10(c.vol/1e7)*5)+
  Math.min(9,Math.abs(c.h)*4)+Math.min(8,Math.abs(c.d-btc.d)*.65)-Math.max(0,Math.abs(c.d)-6)*2);
 return {...c,reason:skip,score}
}
export async function evaluate(c,at,old,read){
 const cutoff=Math.floor(at/900000)*900000;
 const a=old?.symbol===c.symbol&&old?.adaptive?.time===cutoff?old.adaptive:
  signal31(await read(c.symbol,at,true));
 c.adaptive=a;
 const gap=c.price/a.close-1;
 c.edge=a.gross==null?null:+net(((1+a.gross/100)/(1+gap)-1)*100).toFixed(4);
 c.reason=Math.abs(gap)>.015?'Quote differs from candle by over 1.5%':a.reason||
  (c.edge<.15?'Forecast at current quote below buffer':'')
}
function enter(s,c,now){
 const a=c.adaptive;
 const risk=Math.min(.04,Math.max(.012,a.atr*.024));
 const value=nav(s);
 const scale=budget(s.results[a.mode])*s.learning.models[a.mode].size*(s.reduced ? .5 : 1)*(s.regime==='Cautious' ? .5 : 1);
 const paid=Math.floor(Math.min(value*.09*scale,value*.0025*scale/(risk+cost),s.cash-value*.45)*100)/100;
 if(paid<100)return false;
 const entry=c.price*(1+cost),qty=paid/entry;
 s.positions[c.id]={id:c.id,symbol:c.symbol,name:c.name,opened:now,marked:now,entry,qty,price:c.price,paid,initial:paid,high:c.price,risk,
  stop:entry*(1-risk),target:entry*(1+risk*1.5),trimmed:false,model:a.model,mode:a.mode};
 const impact=round(qty*c.price*cost);
 s.cash=round(s.cash-paid);s.lastBuy=now;s.trades++;s.fees=round(s.fees+impact);
 s.events.unshift({id:c.id,symbol:c.symbol,time:now,side:'Buy',price:entry,value:paid,qty,pnl:null,impact,model:a.model,
  signalTime:a.time,setup:a.trigger,regime:s.regime,estimate:c.edge,original:c.original,trial:c.trial,learned:c.usingLearned,why:a.model+' · '+a.trigger+' · '+a.candle+
   ' · '+s.regime+' market · '+(c.usingLearned?'Learned':'Original')+' 4h estimate after costs '+c.edge+'% · Risk budget '+round(scale*100)+'% of standard · Stop '+round(risk*100)+'%.'});
 s.events=s.events.slice(0,160);return true
}
function manage(s,p,c,extra,now){
 const price=c?.price??extra[p.id];
 if(!Number.isFinite(price)||price<=0){s.unpriced++;return}
 p.price=price;p.marked=now;p.high=Math.max(p.high,price);
 p.stop=Math.max(p.stop,p.high*(1-p.risk*(p.trimmed ? .8 : 1.25)));
 const age=now-p.opened;
 // One rank fluctuation no longer causes an automatic sale. Missing quotes never trigger fills.
 p.outside=c?0:p.outside||now;
 const exit=price<=p.stop?'Volatility stop':!c&&now-p.outside>=30*minute?'Outside top 100 for 30 minutes':
  s.regime==='Defensive'&&price<p.entry?'Market deteriorated below entry':
  age>=day?'24h maximum holding time':
  age>=4*hour&&price<=p.entry/(1-cost)?'4h forecast failed to cover costs':
  age>=4*hour&&c?.h<-.5?'Trend faded after forecast horizon':'';
 if(exit||(!p.trimmed&&price>=p.target)){
  sell(s,p,now,exit||'Half sold at 1.5 times initial risk. Stop raised to cover fees.',!exit);
  closedTrade(s.learning,p,s.events[0],!exit)
 }
}
export async function scan31(prev,feed,now,extra={},sentiment=null,read=getHistory){
 if(!due3(prev,now))return prev;
 const {coins,at}=normalize(feed,now),btc=coins.find(c=>c.symbol==='BTC');
 if(at<=prev.marketTime)throw Error('unchanged');
 if(![btc.h,btc.d].every(Number.isFinite))throw Error('incomplete');
 const s=structuredClone(prev),old=new Map(s.board.map(c=>[c.id,c])),before=s.trades;
 s.lastScan=s.lastAttempt=now;s.scans++;s.problem=null;s.marketTime=at;
 if(!s.started){s.started=now;s.btcStart=btc.price}
 const unique=new Set(),duplicates=new Set();
 for(const c of coins){if(unique.has(c.symbol))duplicates.add(c.symbol);unique.add(c.symbol)}
 s.board=coins.map(c=>screen(c,btc,duplicates)).sort((a,b)=>(b.score??-1)-(a.score??-1)||a.rank-b.rank);
 const by=new Map(s.board.map(c=>[c.id,c]));
 const liquid=coins.filter(c=>!exclusion(c)&&!duplicates.has(c.symbol));
 s.eligible=liquid.length;s.advancing=liquid.filter(c=>c.d>0).length;
 s.breadth=round(100*s.advancing/Math.max(1,s.eligible));
 s.regime=marketMode(btc,s.breadth,s.eligible);
 s.sentiment=sentiment?.at<=at&&at-sentiment.at<36*hour?sentiment:null;s.reduced=reducedRisk(s.sentiment);
 if(s.utcDay!==Math.floor(now/day)){s.utcDay=Math.floor(now/day);s.dayStart=s.nav;s.halt=false}
 s.learning??=initialize(at);
 settle(s.learning,by,at,now);
 s.unpriced=0;
 for(const p of held(s))manage(s,p,by.get(p.id),extra,now);
 for(const id in s.cooldown)if(s.cooldown[id]<=now)delete s.cooldown[id];
 if(nav(s)<=s.dayStart*.985)s.halt=true;
 mature(s,by,now);
 const eligible=s.board.filter(c=>!c.reason&&!s.positions[c.id]&&!s.cooldown[c.id]);
 // Allocate half the checks to relative strength and half to weaker liquid names.
 const longs=eligible.filter(c=>c.d>=0).slice(0,3),lagging=eligible.filter(c=>c.d<0).slice(0,3);
 const list=[...new Set([...longs,...lagging,...eligible])].slice(0,6);
 let calls=0;
 await Promise.all(list.map(async c=>{
  const time=Math.min(at,now);
  const cached=old.get(c.id)?.adaptive?.time===Math.floor(time/900000)*900000;
  if(!cached&&read===getHistory){const delay=1050*calls++;if(delay)await new Promise(r=>setTimeout(r,delay))}
  try{await evaluate(c,time,old.get(c.id),read);adjust(s.learning,c)}
  catch{c.reason='Fresh USD candles unavailable'}
 }));
 for(const c of s.board){
  if(s.positions[c.id])c.reason='Already held';
  else if(s.cooldown[c.id])c.reason='Six-hour cooldown';
  else if(!c.reason&&!list.includes(c))c.reason='Outside shortlist'
 }
 const block=s.halt?'Daily loss guard':s.unpriced?'Missing holding quote':s.regime==='Defensive'?'Defensive market':
  now-at>10*minute?'Stale quote':held(s).length>=6?'Six positions open':now-s.lastBuy<30*minute?'Entry cooldown':'';
 s.entryBlock=block;s.tested=list.filter(c=>c.adaptive).length;s.shortlisted=list.length;
 let bought='';
 for(const c of list.sort((a,b)=>(b.edge??-Infinity)-(a.edge??-Infinity))){
  if(c.reason)continue;
  const a=c.adaptive;
  if(now-at<=10*minute&&!s.paper.some(r=>r.id===c.id))s.paper.push({id:c.id,t:now,price:c.price,mode:a.mode});
  c.reason=c.edge<.15?'Learned forecast below +0.15% after costs':!budget(s.results[a.mode])?'Model on observation only':
   held(s).filter(p=>p.mode===a.mode).length>=2?'Two positions using this model':block||
   (bought?'One purchase per scan':s.regime==='Cautious'&&a.mode==='Breakout'?'No breakout buys in cautious markets':'');
  if(!c.reason){if(enter(s,c,now))bought=c.symbol;else c.reason='Risk budget below minimum size'}
 }
 record(s.learning,list,at,now,s.regime);
 s.decisions=list.map(c=>({id:c.id,symbol:c.symbol,model:c.adaptive?.model||'Unavailable',mode:c.adaptive?.mode||'',
  trigger:c.adaptive?.trigger||'',candle:c.adaptive?.candle||'',edge:c.edge??null,learned:!!c.usingLearned,why:c.reason||'Bought'}));
 s.nav=nav(s);s.peak=Math.max(s.nav,s.peak);s.drawdown=Math.min(s.drawdown,s.nav/s.peak-1);
 if(s.cash<0||!Number.isFinite(s.nav)||held(s).some(p=>!(p.qty>0&&p.paid>0)))throw Error('invalid-balance');
 s.lastFills=s.trades-before;s.btcReturn=btc.price/s.btcStart-1;
 s.note=s.lastFills?s.lastFills+' simulated trade(s) · '+s.regime:
   (block||'No qualifying entry')+' · '+s.tested+' candle histories checked.';
 s.history.push([now,s.nav,+s.btcReturn.toFixed(6)]);s.history=s.history.slice(-288);
 return s
}
