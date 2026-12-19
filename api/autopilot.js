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
async function cycle(state,now){
 if(!isDue(state,now))return state;
 try{
  const feed=await quotes('tickers/?start=0&limit=100');
  const extra={};
  const lost=Object.keys(state.positions).filter(id=>!feed.data.some(c=>String(c.id)===id));
  if(lost.length){
   // The same timestamped snapshot format is required for a rank exit.
   try{
    const page=await quotes('tickers/?start=100&limit=100');
    if(Math.abs(now-Number(page.info.time)*1000)<20*minute)
     for(const row of page.data)if(lost.includes(String(row.id)))extra[String(row.id)]=Number(row.price_usd)
   }catch{/* Missing holdings stay marked at their last price and new entries pause. */}
  }
  return scan(state,feed,now,extra)
 }catch(err){
  const safe=['stale','incomplete','invalid','unchanged','invalid-fill','invalid-sale','invalid-balance'];
  return {...state,lastAttempt:now,problem:safe.includes(err.message)?err.message:'provider',lastFills:0}
 }
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 try{
  if(req.method==='GET'){
   const {dashboard}=await store('select=dashboard');
   res.setHeader('Cache-Control','public, max-age=0, s-maxage=20, stale-while-revalidate=15');
   return res.json(dashboard.v?dashboard:summary(empty()))
  }
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const job=matches(req.headers['x-strata-job'],process.env.STRATA_JOB_TOKEN);
  const admin=matches(req.headers['x-strata-access'],process.env.STRATA_ACCESS_CODE);
  if(!job&&!admin)return res.status(401).json({error:'locked'});
  const action=job?'scan':req.body?.action;
  if(!['pause','resume','scan'].includes(action)||(!job&&action==='scan'))return res.status(400).json({error:'action'});
  const {revision,state}=await store('select=revision,state');
  const old=state.v===2?state:empty(),now=Date.now();
  let next;
  if(job)next=await cycle(old,now);
  else next={...old,enabled:action==='resume'};
  if(next!==old){
    const saved=await store('revision=eq.'+revision+'&select=revision',{revision:revision+1,state:next,dashboard:summary(next),updated_at:new Date(now).toISOString()});
    if(!saved)return res.status(409).json({error:'changed'})
  }
  return res.json(job?{scans:next.scans,enabled:next.enabled,updated:next!==old,problem:next.problem,positions:Object.keys(next.positions).length}:summary(next))
 }catch(err){
  const code=/^storage-(\d+|access)$|^configuration$/.test(err.message)?err.message:'unavailable';
  console.error('Autopilot storage',code);
  return res.status(503).json({error:code})
 }
}

