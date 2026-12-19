import {timingSafeEqual} from 'node:crypto';
import {empty,isDue,scan,summary,minute} from '../lib/crypto-engine.js';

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
import {gzipSync,gunzipSync} from 'node:zlib';
import {create3,scan3,due3} from '../lib/defensive.js';

const pack=obj=>gzipSync(JSON.stringify(obj)).toString('base64');
const unpack=data=>JSON.parse(gunzipSync(Buffer.from(data,'base64')).toString());
export function restore(state){
 const {parallel,...two}=state;
 const {three,comparison}=parallel?unpack(parallel.data):{three:create3(),comparison:null};
 return {two:two.v===2?two:empty(),three,comparison}
}
export function persist({two,three,comparison}){
 return {...two,parallel:{enabled:three.enabled,lastAttempt:three.lastAttempt,data:pack({three,comparison})}}
}
const dashboard=({two,three,comparison})=>({...summary(two),three,comparison});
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
export async function cycle(old,now,get=quotes,lookup){
 const due2=isDue(old.two,now),dueNew=due3(old.three,now);
 if(!due2&&!dueNew)return old;
 let {two,three}=old;
 let feed;const extra={};
 try{
  feed=await get('tickers/?start=0&limit=100');
  const lost=Object.keys({...two.positions,...three.positions}).filter(id=>!feed.data.some(c=>String(c.id)===id));
  if(lost.length){
   try{
    const page=await get('tickers/?start=100&limit=100');
    if(Math.abs(now-Number(page.info.time)*1000)<20*minute)
     for(const row of page.data)if(lost.includes(String(row.id)))extra[String(row.id)]=Number(row.price_usd)
   }catch{/* A missing mark blocks entries in the affected portfolio. */}
  }
 }catch(err){
  return {...old,two:due2?failed(two,now,err):two,three:dueNew?failed(three,now,err):three}
 }
 if(due2)try{two=scan(two,feed,now,extra)}catch(err){two=failed(two,now,err)}
 if(dueNew)try{three=await scan3(three,feed,now,extra,lookup)}catch(err){three=failed(three,now,err)}
 return {two,three,comparison:compare(old,two,three,now)}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 try{
  if(req.method==='GET'){
   const {dashboard:d}=await store('select=dashboard');
   const data=d.packed?unpack(d.packed):{...(d.v?d:summary(empty())),three:create3(),comparison:null};
   res.setHeader('Cache-Control','public, max-age=0, s-maxage=45, stale-while-revalidate=15');
   return res.json(data)
  }
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const job=matches(req.headers['x-strata-job'],process.env.STRATA_JOB_TOKEN);
  const admin=matches(req.headers['x-strata-access'],process.env.STRATA_ACCESS_CODE);
  if(!job&&!admin)return res.status(401).json({error:'locked'});
  const action=job?'scan':req.body?.action;
  const version=req.body?.version??2;
  if(!['pause','resume','scan'].includes(action)||(!job&&action==='scan')||![2,3].includes(version))return res.status(400).json({error:'action'});
  const {revision,state}=await store('select=revision,state');
  const old=restore(state),now=Date.now();
  const key=version===3?'three':'two';
  const next=job?await cycle(old,now):{...old,[key]:{...old[key],enabled:action==='resume'}};
  if(next!==old){
    const saved=await store('revision=eq.'+revision+'&select=revision',{revision:revision+1,state:persist(next),
     dashboard:{packed:pack(dashboard(next))},updated_at:new Date(now).toISOString()});
    if(!saved)return res.status(409).json({error:'changed'})
  }
  const health=s=>({scans:s.scans,enabled:s.enabled,problem:s.problem??null,nav:s.nav,trades:s.trades,positions:Object.keys(s.positions).length});
  return res.json(job?{...health(next.two),updated:next!==old,three:{...health(next.three),tested:next.three.tested},
    paired:next.comparison?.points.length||0}:dashboard(next))
 }catch(err){
  const code=/^storage-(\d+|access)$|^configuration$/.test(err.message)?err.message:'unavailable';
  console.error('Autopilot storage',code);
  return res.status(503).json({error:code})
 }
}
