import {timingSafeEqual} from 'node:crypto';
import {empty,isDue,scan,summary,minute,hour,policy} from '../lib/crypto-engine.js';

const store=async(path,body)=>{
 const env=process.env;
 const url=env.STRATA_DB_URL;
 if(!env.STRATA_DB_TOKEN||!env.STRATA_DB_PUBLIC_KEY||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url))throw Error('configuration');
 const r=await fetch(url+'/rest/v1/paper_account?id=eq.1&'+path,{
   method:body?'PATCH':'GET',redirect:'error',signal:AbortSignal.timeout(8000),cache:'no-store',
   headers:{apikey:env.STRATA_DB_PUBLIC_KEY,'x-strata-key':env.STRATA_DB_TOKEN,'Content-Type':'application/json',Prefer:'return=representation'},
   body:body?JSON.stringify(body):undefined
 });
 if(!r.ok)throw Error('storage-'+r.status);
 const rows=await r.json();
 if(!rows[0]&&!body)throw Error('storage-access');
 return rows[0]
};
function matches(value,token){
 if(!token||typeof value!=='string'||!value)return false;
 const a=Buffer.from(value),b=Buffer.from(token);
 return a.length===b.length&&timingSafeEqual(a,b)
}
async function quotes(path){
 const r=await fetch('https://api.coinlore.net/api/'+path,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000),headers:{accept:'application/json'}});
 if(!r.ok)throw Error('provider');
 return await r.json()
}
import {create31,scan31} from '../lib/adaptive.js';
import {gzipSync,gunzipSync} from 'node:zlib';
import {create3,scan3,due3} from '../lib/defensive.js';

const pack=obj=>gzipSync(JSON.stringify(obj)).toString('base64');
const unpack=data=>JSON.parse(gunzipSync(Buffer.from(data,'base64')).toString());
export function restore(state){
 const {parallel,...two}=state;
 const {three,comparison,adaptive=create31(),race=null}=parallel?unpack(parallel.data):{three:create3(),comparison:null};
 return {two:two.v===2?two:empty(),three,comparison,adaptive,race}
}
export function persist({two,three,comparison,adaptive,race}){
 return {...two,parallel:{enabled:three.enabled,lastAttempt:three.lastAttempt,autoEnabled:adaptive.enabled,autoAttempt:adaptive.lastAttempt,data:pack({three,comparison,adaptive,race})}}
}
const dashboard=({two,three,comparison,adaptive,race})=>({...summary(two),three,comparison,adaptive,race});
function failed(state,now,err){
 const safe=['stale','incomplete','invalid','unchanged','invalid-fill','invalid-sale','invalid-balance'];
 return {...state,lastAttempt:now,problem:safe.includes(err.message)?err.message:'provider',lastFills:0}
}
function markBefore(state,board){
 const prices=new Map(board.map(c=>[c.id,c.price]));
 return state.cash+Object.values(state.positions).reduce((n,p)=>n+p.qty*(prices.get(p.id)??p.price),0)
}
// Share a time axis only when both books have valid marks at the same snapshot.
// The baseline precedes that scan's orders, so all new trading costs count.
export function compare(previous,two,three,now){
 if(!two.enabled||!two.started||three.lastScan!==now||two.unpriced||three.unpriced||two.problem||
    now-two.lastScan>15*minute)return previous.comparison;
 // Mark 2.0 between its decision windows without changing any positions.
 const liveIds=new Set(three.board.map(c=>c.id));
 if([...Object.keys(previous.two.positions),...Object.keys(previous.three.positions)]
   .some(id=>!liveIds.has(id)))return previous.comparison;
 const btc=three.board.find(c=>c.symbol==='BTC').price;
 const base=previous.comparison?.base||[markBefore(previous.two,three.board),markBefore(previous.three,three.board),btc];
 const point=[now,...[markBefore(two,three.board),three.nav,btc].map((n,i)=>+((n/base[i]-1)*100).toFixed(5))];
 const points=[...(previous.comparison?.points||[]),point];
 // Preserve the launch baseline. Thin older observations when necessary.
 if(points.length>1008)points.splice(0,504,...points.slice(0,504).filter((_,i)=>i%2===0));
 return {base,points}
}
function matched(old,two,three,adaptive,now,comparison){
 if(comparison===old.comparison||adaptive.lastScan!==now||adaptive.unpriced||adaptive.marketTime!==three.marketTime||
   Object.keys(old.adaptive.positions).some(id=>!three.board.some(c=>c.id===id)))return old.race;
 const current=[markBefore(two,three.board),three.nav,three.board.find(c=>c.symbol==='BTC').price,adaptive.nav];
 const base=old.race?.base||[markBefore(old.two,three.board),markBefore(old.three,three.board),current[2],markBefore(old.adaptive,three.board)];
 const p=[now,...current.map((v,i)=>+((v/base[i]-1)*100).toFixed(5))];
 const points=[...(old.race?.points||[]),p];
 if(points.length>576)points.splice(0,288,...points.slice(0,288).filter((_,i)=>i%2===0));
 return {points,base}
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
export async function cycle(old,now,get=quotes,lookup,history=lookup){
 const due2=isDue(old.two,now),dueNew=due3(old.three,now),dueAdaptive=due3(old.adaptive,now);
 if(!due2&&!dueNew&&!dueAdaptive)return old;
 let {two,three,adaptive}=old;
 let feed;const extra={};
 try{
  feed=await get('tickers/?start=0&limit=100');
  const lost=Object.keys({...two.positions,...three.positions,...adaptive.positions}).filter(id=>!feed.data.some(c=>String(c.id)===id));
  if(lost.length){
   try{
    const page=await get('tickers/?start=100&limit=100');
    if(Math.abs(now-Number(page.info.time)*1000)<20*minute)
     for(const row of page.data)if(lost.includes(String(row.id)))extra[String(row.id)]=Number(row.price_usd)
   }catch{/* A missing mark blocks entries in the affected portfolio. */}
  }
 }catch(err){
  return {...old,adaptive:dueAdaptive?failed(adaptive,now,err):adaptive,two:due2?failed(two,now,err):two,three:dueNew?failed(three,now,err):three}
 }
 if(due2)try{two=scan(two,feed,now,extra)}catch(err){two=failed(two,now,err)}
 if(dueNew)try{three=await scan3(three,feed,now,extra,lookup)}catch(err){three=failed(three,now,err)}
 if(dueAdaptive)try{adaptive=await scan31(adaptive,feed,now,extra,three.sentiment,history)}catch(err){adaptive=failed(adaptive,now,err)}
 for(const book of [two,three,adaptive])followFills(book,now);
 const comparison=compare(old,two,three,now);
 return {two,three,adaptive,comparison,race:matched(old,two,three,adaptive,now,comparison)}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 try{
  if(req.method==='GET'){
   const {dashboard:d}=await store('select=dashboard');
   const data=d.packed?unpack(d.packed):{...(d.v?d:summary(empty())),three:create3(),comparison:null};
   res.setHeader('Cache-Control','public, max-age=0, s-maxage=45, stale-while-revalidate=15');
   return res.json(data.adaptive?data:{...data,adaptive:create31(),race:null})
  }
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const job=matches(req.headers['x-strata-job'],process.env.STRATA_JOB_TOKEN);
  const admin=matches(req.headers['x-strata-access'],process.env.STRATA_ACCESS_CODE);
  if(!job&&!admin)return res.status(401).json({error:'locked'});
  const action=job?'scan':req.body?.action;
  const version=req.body?.version??2;
  if(!['pause','resume','scan'].includes(action)||(!job&&action==='scan')||![2,3,3.1].includes(version))return res.status(400).json({error:'action'});
  const {revision,state}=await store('select=revision,state');
  const old=restore(state),now=Date.now();
  const key=version===3.1?'adaptive':version===3?'three':'two';
  const next=job?await cycle(old,now):{...old,[key]:{...old[key],enabled:action==='resume'}};
  if(next!==old){
    const saved=await store('revision=eq.'+revision+'&select=revision',{revision:revision+1,state:persist(next),
     dashboard:{packed:pack(dashboard(next))},updated_at:new Date(now).toISOString()});
    if(!saved)return res.status(409).json({error:'changed'})
  }
  const health=s=>({scans:s.scans,enabled:s.enabled,problem:s.problem??null,nav:s.nav,trades:s.trades,positions:Object.keys(s.positions).length});
  return res.json(job?{...health(next.two),updated:next!==old,three:{...health(next.three),tested:next.three.tested},
    adaptive:{...health(next.adaptive),tested:next.adaptive.tested,regime:next.adaptive.regime},paired:next.comparison?.points.length||0}:dashboard(next))
 }catch(err){
  const code=/^storage-(\d+|access)$|^configuration$/.test(err.message)?err.message:'unavailable';
  console.error('Autopilot storage',code);
  return res.status(503).json({error:code})
 }
}
