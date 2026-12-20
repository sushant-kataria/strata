// Pure audit layer. Never place orders or change ranking, risk, or sizing here.
export function explainChecks(q,ridge,nearest,net,checks,mean){
 const chart=[];
 if(q.fast<=q.slow)chart.push('EMA 12 at or below EMA 26');
 if(q.hist<=0)chart.push('MACD histogram not positive');
 if(q.rsi<45||q.rsi>70)chart.push('RSI outside 45–70');
 if(q.z>2.3)chart.push('Above the 2.3σ band');
 if(q.vol<=0)chart.push('No measured volatility');
 if(!q.bounce&&!q.breakout)chart.push('No pullback recovery or breakout');
 return [chart.join(' · '),
  ridge<=0||nearest<=0?'Both forecasts must be positive':'',
  net<.15?'Below +0.15% after costs':'',
  checks<3?checks+' of 3 historical forecasts':mean<=0?'Historical mean '+mean.toFixed(3)+'% must be positive':'']
}
export function review(s,list,block,now){
 const results=list.map(c=>{
  const a=c.signal;
  const unavailable=!a||c.reason==='Market and candle prices diverged';
  const reasons=a?.gates?.filter(Boolean)||[];
  const fill=s.events.find(e=>e.time===now&&e.side==='Buy'&&e.id===c.id);
  const status=fill?'Bought':s.positions[c.id]?'Already held':s.cooldown[c.id]?'Re-entry cooldown':block||
    (!c.reason?'Another candidate ranked higher or cash limit reached':'');
  return {id:c.id,symbol:c.symbol,t:now,score:c.score,net:a?.net??null,passed:unavailable?null:4-reasons.length,
    reasons:unavailable?[c.reason]:reasons,status,checks:a?.checks??null,mean:a?.mean??null}
 }).sort((a,b)=>(b.passed??-1)-(a.passed??-1)||(b.net??-Infinity)-(a.net??-Infinity)||b.score-a.score);
 s.entryBlock=block;
 s.finalists=results;
 // One best observation per scan, bounded to a day. Missing scans stay missing.
 const best=results.find(r=>r.passed!=null&&!['Already held','Bought'].includes(r.status));
 const row=best?{...best,blocked:!!block}:{t:now,blocked:!!block};
 s.watch=[row,...(s.watch||[]).filter(r=>now-r.t<86400000)].slice(0,288)
}
