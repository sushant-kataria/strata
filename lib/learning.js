import {hour,minute} from './crypto-engine.js';
import {net} from './regimes.js';
import {seed} from './training-seed.js';
import {modes,fit,predict,fresh,round} from './calibration.js';

const horizon=4*hour;
const mean=a=>a.length?round(a.reduce((s,x)=>s+x,0)/a.length):null;
export function initialize(at){
 const prior=at>=seed.end;
 return {started:at,prior,version:1,total:0,trained:0,expired:0,pending:[],recent:[],lessons:[],changes:[],
  models:Object.fromEntries(modes.map(mode=>[mode,{
   ...(prior?structuredClone(seed.models[mode]):fresh()),updates:0,active:false,scores:[],closed:[],size:1
  }]))}
}
// Compare forecasts made before the labels were known. Scores are never recomputed
// with today's weights. A handful of correlated assets in one scan cannot activate a model.
export function metrics(m){
 const a=m.scores,triggered=a.filter(r=>r[4]);
 const base=mean(a.map(r=>r[2])),trial=mean(a.map(r=>r[3]));
 const windows=new Set(a.map(r=>Math.floor(r[0]/horizon))).size;
 const assets=new Set(a.map(r=>r[1])).size;
 const ready=a.length>=12&&windows>=3&&assets>=3&&triggered.length>=4;
 const use=ready&&trial<base*.98&&mean(triggered.map(r=>r[3]-r[2]))<=0;
 return {n:a.length,setups:triggered.length,base,trial,assets,windows,ready,use}
}
function change(log,mode,time,what){
 log.changes.unshift({mode,time,what});
 log.changes.length=Math.min(log.changes.length,24)
}
export function learn(log,r,actual,at){
 const m=log.models[r.mode];
 const before=m.active;
 const err=x=>round(Math.abs(x-actual));
 m.scores.push([r.t,r.id,err(r.raw),err(r.trial),!!r.setup]);
 m.scores=m.scores.filter(a=>at-a[0]<=30*24*hour).slice(-48);
 fit(m,r.raw,!!r.setup,actual);
 m.updates++;log.trained++;m.last=at;
 m.active=metrics(m).use;
 if(before!==m.active)change(log,r.mode,at,m.active?'Using learned forecasts':'Returned to original forecasts')
}
export function settle(log,by,at,now){
 const retained=[];
 for(const r of log.pending){
  const age=at-r.t;
  if(age<horizon){retained.push(r);continue}
  const c=by.get(r.id);
  if(age>horizon+12*minute){
   r.status='Missed price';log.expired++
  }else if(!c||c.symbol!==r.symbol||!(c.price>0)||!Number.isFinite(c.price)||now-at>10*minute||at>now){
   retained.push(r);continue
  }else{
   r.actual=round(net((c.price/r.price-1)*100));r.mark=c.price;r.end=at;
   if(r.sample){
    learn(log,r,r.actual,at);
    log.lessons.unshift(r);
    log.lessons.length=Math.min(log.lessons.length,96)
   }
   r.status=r.sample?'Learned':'Tracked only'
  }
  log.recent.unshift(r)
 }
 log.recent.length=Math.min(log.recent.length,288);
 log.pending=retained;
 for(const mode of modes){
  const m=log.models[mode];
  m.scores=m.scores.filter(a=>at-a[0]<=30*24*hour);
  if(m.active&&!metrics(m).use){m.active=false;change(log,mode,at,'Validation expired')}
 }
}
// Keep base predictions intact for comparison. Corrections cannot bypass original entry checks.
export function adjust(log,c){
 const a=c.adaptive,m=log.models[a?.mode];
 if(!m||!Number.isFinite(c.edge)||Math.abs(c.price/a.close-1)>.015)return;
 c.original=c.edge;
 c.trial=predict(m,c.original,!!a.trigger);
 c.usingLearned=m.active;
 if(m.active)c.edge=c.trial
}
export function record(log,list,at,now,regime){
 if(at>now||now-at>10*minute)return;
 for(const c of list){
  const a=c.adaptive;
  if(!Number.isFinite(c.original)||!a||a.time>at||at-a.time>20*minute)continue;
  const bought=!c.reason;
  // Keep every valid finalist forecast. Train once per coin per non-overlapping
  // interval. Prefer an actual buy over an earlier overlapping skipped forecast.
  const prior=log.pending.find(r=>r.id===c.id&&r.sample);
  const sample=!prior||(bought&&!prior.bought);
  if(prior&&sample)prior.sample=false;
  const model=log.models[a.mode];
  log.total++;
  log.pending.push({id:c.id,symbol:c.symbol,t:at,price:c.price,mode:a.mode,regime,
   setup:a.trigger||'',bar:a.time,candle:a.candle,raw:c.original,trial:c.trial,used:c.edge,
   learned:c.usingLearned,revision:model.updates,bought,reason:c.reason||'Bought',sample})
 }
}
// Realized P&L is a different target from the hypothetical four-hour return.
// Count partial exits only once when the position closes.
export function closedTrade(log,p,fill,partial){
 const m=log.models[p.mode];
 if(!m||!Number.isFinite(p.initial))return;
 p.proceeds=round((p.proceeds||0)+fill.value);
 if(partial)return;
 const result=round((p.proceeds/p.initial-1)*100);
 fill.roundTrip=result;
 m.closed=[result,...m.closed].slice(0,8);
 const size=m.closed.length>=4&&mean(m.closed)<0 ? .5 : 1;
 if(size!==m.size)change(log,p.mode,fill.time,size===1?'Removed extra size reduction':'Halved size after realized losses');
 m.size=size
}
export function report(log){
 if(!log)return null;
 const {models,pending,recent,lessons,...counts}=log;
 return {...counts,waiting:pending.length,queue:pending.filter(r=>r.sample).length,
  training:log.prior?{n:modes.reduce((n,k)=>n+seed.models[k].n,0),test:seed.test.All}:null,
  models:modes.map(mode=>{
   const m=models[mode];
   return {mode,...metrics(m),updates:m.updates,active:m.active,size:m.size,last:m.last,
    closed:m.closed.length,returnPct:mean(m.closed)}
  }),
  pending:pending.slice(-18).reverse(),recent:recent.slice(0,18),
  lessons:lessons.slice(0,24)}
}
