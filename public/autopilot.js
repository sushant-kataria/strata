const $=id=>document.getElementById(id);
let frame,s=null,view=({'learning':'learning','review':'review','activity':'activity','scanner':'scanner','holdings':'holdings','rules':'rules'})[new URLSearchParams(location.search).get('view')]||'overview',filter='',sort='score',offline=false,loading=false,epoch=0;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dollars=(n,d=2)=>Number(n).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:d,maximumFractionDigits:d});
const price=n=>dollars(n,n>=1?2:Math.min(12,Math.max(4,3-Math.floor(Math.log10(n)))));
const compact=n=>Number(n).toLocaleString('en-US',{notation:'compact',maximumFractionDigits:1});
const delta=(n,p=true)=>!Number.isFinite(n)?'—':'<b class="'+(n<0?'neg':'pos')+'">'+(n<0?'−':'+')+(p?Math.abs(n).toFixed(2)+'%':dollars(Math.abs(n)))+'</b>';
const stamp=(t,short=false)=>!t?'Pending':new Date(t).toLocaleString('en-US',{...(!short?{day:'numeric',month:'short'}:{}),hour:'numeric',minute:'2-digit'});
const detail=(k,v)=>'<div class="between detail"><span>'+k+'</span><b>'+v+'</b></div>';
const title=(k,v='')=>'<div class="sectionTitle between"><h2>'+k+'</h2>'+v+'</div>';
const link=(id,label='View all')=>'<button class="textLink" data-view="'+id+'">'+label+'</button>';
const pos=()=>Object.values(s.positions).sort((a,b)=>b.qty*b.price-a.qty*a.price);
const colors=['#3468f7','#805ce5','#168575','#3178a8','#d38412','#4561b7','#b85680','#177eb7','#5e70c2','#397864'];
function coin(c){
 const bg=({BTC:'#ec9211',ETH:'#6579d9',SOL:'#131932',UNI:'#e53196',PEPE:'#4a913c'})[c.symbol]||colors[Number(c.id)%colors.length];
 return '<span class="coin"><i style="background:'+bg+'">'+esc(c.symbol.slice(0,2))+'</i><span><b>'+esc(c.symbol)+'</b><small>'+esc(c.name)+'</small></span></span>'
}
function sheet(name,html){
 $('modal-title').textContent=name;$('modal-body').innerHTML=html;
 if(!$('modal').open)$('modal').showModal();
 $('modal').scrollTop=0
}
function allocation(){
 const list=pos();
 return '<div class="allocation"><div class="between"><b>Capital allocation</b><span>'+((1-s.cash/s.nav)*100).toFixed(1)+'% invested</span></div><div class="distribution">'+list.map((p,i)=>'<i style="flex:'+p.qty*p.price+';background:'+colors[i]+'"></i>').join('')+'<i style="flex:'+s.cash+';background:#cad5eb"></i></div><div class="between"><span>'+list.length+' of '+(s.v===2?10:6)+' positions</span><span>'+dollars(s.cash,0)+' cash</span></div></div>'
}
function rollup(){
 return '<div class="trio">'+[['Available cash',dollars(s.cash,0)],['Invested',dollars(s.nav-s.cash,0)],['Trades',s.trades]].map(([k,v])=>'<span><small>'+k+'</small><strong>'+v+'</strong></span>').join('')+'</div>'
}
function status(){
 if(offline)return 'Offline';
 if(!s.enabled)return 'Paused';
 if(s.problem||s.lastScan&&Date.now()-s.lastScan>s.interval+6*60000)return 'Delayed';
 return s.lastScan?'Running':'Starting'
}
function hero(){
 const health=status(),on=health==='Running';
 const next=(Math.floor(Date.now()/s.interval)+1)*s.interval;
 return `<section class="card in balance"><div><div class="label">AI ${s.v.toFixed(1)} · Portfolio value</div><div class="amount">${dollars(s.nav).split('.')[0]}<span class="cents">.${dollars(s.nav).split('.')[1]}</span></div><div class="row gain">${delta(s.nav-100000,false)}<span class="tag ${s.nav<100000?'neg':'pos'}">${delta((s.nav/100000-1)*100)}</span><small>Since launch</small></div></div>${rollup()}</section><div class="grid topgrid gap">${common()}
 <section class="card in engine"><canvas id="wave" aria-hidden="true"></canvas><div class="between"><h2 class="row">${aiLogo} Strata AI ${s.v.toFixed(1)}</h2><span class="activeLabel ${on?'':'not'}">${health}</span></div>
 <div class="readout"><h3>${s.board.length} coins scanned</h3><p>${!s.enabled?'Automatic decisions are paused.':health==='Delayed'?'Waiting for the next valid market snapshot.':esc(s.note||'Preparing the first scheduled scan.')}</p><div class="between"><div><small>Last scan</small><br>${stamp(s.lastScan,true)}</div><div><small>Next scan</small><br>${s.enabled?stamp(next,true):'Paused'}</div><button class="modelLink" data-view="scanner">View scanner</button></div></div>
 </section></div>`
}
function positions(all=false){
 const list=pos();
 return '<section class="card">'+title('Holdings <span class="count">'+list.length+'</span>',all?link('scanner','View scanner'):link('holdings'))+'<div class="coinlist listHead"><span>Asset</span><span>Price</span><span>Value</span><span>Return</span></div>'+
 (list.slice(0,all?10:5).map(p=>{
   const v=p.qty*p.price;
   return `<button class="coinlist" data-asset="${p.id}">${coin(p)}<span>${price(p.price)}</span><span>${dollars(v)}<small>${(v/s.nav*100).toFixed(1)}% weight</small></span><span>${delta((v/p.paid-1)*100)}<small>${delta(v-p.paid,false)}</small></span></button>`
 }).join('')||'<div class="empty">All virtual capital is in cash.</div>')+'</section>'
}
function events(all=false){
 return '<section class="card">'+title(all?'Trade history':'Recent trades',all?'<span class="count">Latest '+s.events.length+'</span>':link('activity'))+(s.events.slice(0,all?160:5).map((e,i)=>`<button class="event" data-event="${i}"><span class="row"><span class="tag ${e.side==='Buy'?'pos':'neg'}">${e.side}</span><span><b>${esc(e.symbol)}</b><small>${stamp(e.time)}</small></span></span><span><b>${dollars(e.value)}</b><small>${e.pnl==null?price(e.price):delta(e.pnl,false)}</small></span></button>`).join('')||'<div class="empty">No simulated trades yet.</div>')+'</section>'
}
function scanner(){
 return `<section class="card">${title('Top 100 scanner','<div class="searchbar"><input id="filter" aria-label="Find a coin" placeholder="Find a coin" value="'+esc(filter)+'"><select id="sort" aria-label="Sort coins"><option value="score">By score</option><option value="rank">By market cap</option><option value="d">By 24h return</option></select></div>')}<div class="policy fine">Market cap ranks from CoinLore · ${stamp(s.marketTime)} · Select a coin to see its signals. Scores are rankings, not probabilities.</div><div class="scanrow listHead"><span>#</span><span>Asset</span><span>USD price</span><span>1h</span><span>24h</span><span>7d</span><span>Volume</span><span>Score</span><span>Status</span></div><div id="rows"></div></section>`
}
function rows(){
 const data=s.board.filter(c=>(c.symbol+' '+c.name).toLowerCase().includes(filter.toLowerCase().trim()));
 if(sort==='rank')data.sort((a,b)=>a.rank-b.rank);else if(sort==='d')data.sort((a,b)=>(b.d??-Infinity)-(a.d??-Infinity));
 $('rows').innerHTML=data.map(c=>`<button class="scanrow" data-asset="${c.id}"><span>${c.rank}</span>${coin(c)}<span>${price(c.price)}</span><span>${delta(c.h)}</span><span>${delta(c.d)}</span><span>${delta(c.w)}</span><span>$${compact(c.vol)}</span><span class="score">${c.score??'—'}</span><span>${s.positions[c.id]?'<span class="tag">Held</span>':c.reason?'<small>'+(c.score==null?'Filtered':'Watching')+'</small>':'Candidate'}</span></button>`).join('')||'<div class="empty">No matching coins</div>'
}
function strategy(){
 if(s.v===3.1)return rules31();
 if(s.v===3)return rules3();
 return `<div class="rules"><section class="card in"><h2>Model and timing</h2>${detail('Active model',s.model)}${detail('Completed training cases',s.examples)}${detail('Hourly batches',s.batches+' / 48')}${detail('Successful scans',s.scans)}${detail('Started',stamp(s.started))}<p class="space">A server checks the 100 largest coins on CoinLore every 10 minutes, even with the browser closed. Candidates need a score of 60 or more, positive 24-hour momentum and a one-hour move above −0.5% or equal to it.</p><p class="space">Scores combine one-hour, daily and weekly trends, volume and performance relative to Bitcoin. After six hourly batches and at least 200 examples, the 25 closest historical cases contribute up to 35% of the score. No expert votes or return guarantees.</p></section>
 <section class="card in"><h2>Paper trading rules</h2>${detail('Starting balance','$100,000')}${detail('Maximum open positions','10')}${detail('Target per entry','8%')}${detail('Maximum buys per scan','3')}${detail('Cash reserve for buys','20%')}${detail('Exit below entry','8%')}${detail('Trailing exit from high','10%')}${detail('Re-entry cooldown','6 hours')}${detail('Cost per side','0.25%')}<p class="space">The model filters likely pegs, derivatives, large jumps and low liquidity. It pauses entries during sharp Bitcoin declines. Exits are checked at scan time, so a price gap can exceed a threshold.</p><p class="space">Simulated fills use aggregate USD prices with a cost adjustment. There are no real orders, deposits or withdrawals. Missing marks freeze new entries. Free services can miss scans during outages.</p></section></div>`
}
if(view==='learning')selected=3.1;
function render(){
 if(!s)return;
 $('control').disabled=offline;$('control').textContent=(s.enabled?'Pause ':'Resume ')+s.v.toFixed(1);
 document.querySelectorAll('.bookbar .switcher button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.book===selected));
 $('booknote').textContent=(s.v===3.1?'Adaptive · Experimental':s.v===3?'Confirmation':'Momentum')+' · '+(s.interval/60000)+' min scans';
 const message=offline?'Unable to refresh. Showing the last saved information.':!s.enabled?'Trading is paused. Positions are frozen at the last scan.':status()==='Delayed'?'The last scan was delayed or skipped. The server will retry on the next scheduled run.':s.unpriced?'Some positions are held at their last known price. Purchases are paused.':'';
 $('banner').textContent=message;$('banner').hidden=!message;
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.view===view));
 const stats='<section class="card in"><h2>Performance</h2>'+detail('Price change before costs',delta(s.nav-100000+s.fees,false))+detail('Realized P&L',delta(s.realized,false))+detail('Open P&L',delta(s.nav-100000-s.realized,false))+detail('Estimated trading costs',dollars(s.fees))+detail('Worst drawdown',delta(100*s.drawdown))+detail('Bitcoin since launch',delta((s.btcReturn||0)*100))+'</section>';
 const expanded=new Set([...document.querySelectorAll('.lesson[open]')].map(e=>e.dataset.key));
 $('body').innerHTML=view==='learning'?learningPage():view==='review'?postmortem():view==='overview'?hero()+liveCard()+auditList()+climate()+'<div class="grid gap">'+positions()+events()+'</div>':view==='holdings'?'<div class="grid">'+positions(true)+'<div class="stack"><div class="card in">'+allocation()+'</div>'+stats+'</div></div>':view==='activity'?liveCard()+'<div class="grid gap">'+events(true)+stats+'</div>'+auditList():view==='scanner'?(s.v!==2?auditList():'')+scanner():strategy();
 if(view==='learning')document.querySelectorAll('.lesson').forEach(e=>e.open=expanded.has(e.dataset.key));
 if(view==='overview'&&$('method')){$('method').onclick=explain;common.bindChart?.()}
 if(view==='scanner'){
  $('sort').value=sort;$('sort').onchange=e=>{sort=e.target.value;rows()};$('filter').oninput=e=>{filter=e.target.value;rows()};rows()
 }
 wave();startPlot()
}
function wave(){
 cancelAnimationFrame(frame);let el=$('wave');if(!el)return;
 const c=el.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;let prev=-200;
 function paint(ms){
   if(!reduce)frame=requestAnimationFrame(paint);if(ms-prev<50||document.hidden||el.getBoundingClientRect().bottom<0)return;prev=ms;
   const W=el.clientWidth,H=el.clientHeight,D=Math.min(2,devicePixelRatio),t=ms*.00053;
   if(el.width!==Math.round(W*D)||el.height!==Math.round(H*D)){el.width=W*D;el.height=H*D}
   c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);c.globalCompositeOperation='lighter';
   for(let k=0;k<145;k++){c.fillStyle='rgba(110,175,255,'+(.14+.11*Math.sin(k*2.4+t))+')';c.fillRect(W*((k*.73659)%1),H*(.15+(k*.67543)% .81),1.25,1.25)}
   for(let z=0;z<2;z++)for(let j=0;j<52;j++){
     const r=j/51;c.beginPath();
     for(let X=-3;X<W+5;X+=3){
       let x=X/W,y=H*(.548+(.14+.055*Math.sin(3.3*x+t)) * Math.sin(6.7*x+1.05-r*1.9+.26*Math.sin(t)+z*2.17)+.12*Math.cos(9.4*x+1.6*r+t*.48+z*1.3)+.18*(r-.5)+.055*z);
       if(X===-3)c.moveTo(X,y);else c.lineTo(X,y)
     }
     c.strokeStyle=z?'rgba(56,91,255,'+(.06+.24*(1-r))+')':'rgba('+(20+Math.floor(50*r))+','+(98+Math.floor(60*r))+',255,'+(.14+.38*r*r)+')';
     c.lineWidth=j===51?1.3:.66;c.stroke();
   }
 }paint(0)
}
const aiLogo='<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="#b7d7ff" stroke-width="1.8">'+Array.from({length:4},(_,j)=>'<ellipse cx="14" cy="14" rx="6" ry="12" transform="rotate('+j*45+' 14 14)"/>').join('')+'</svg>';


function asset(id){
 const p=s.positions[id],c=s.board.find(row=>row.id===id);
 if(!p&&!c)return;
 let b='';
 if(p)b=detail('Position value',dollars(p.qty*p.price))+detail('Units',p.qty.toLocaleString('en-US',{maximumFractionDigits:6}))+detail('Entry after costs',price(p.entry))+detail('Open P&L',delta(p.qty*p.price-p.paid,false))+detail('Last marked',stamp(p.marked));
 if(p&&s.v===2)b+=detail('Peak since entry',livePrice(p.high))+detail('8% stop',livePrice(p.entry*.92))+detail('10% trailing level',livePrice(p.high*.9))+detail('Current score',c?.score??'—')+'<p class="space">Checked at each 10-minute scan. Leaving the top 100 also triggers an exit when a price is available.</p>';
 if(p?.stop)b+=detail('Trailing stop',price(p.stop))+detail('Partial exit',p.trimmed?'Completed':price(p.target));
 if(c)b+=detail('Market cap rank','#'+c.rank)+detail('USD price',price(c.price))+detail('1h / 24h / 7d',delta(c.h)+' · '+delta(c.d)+' · '+delta(c.w))+detail('24h volume','$'+compact(c.vol))+detail('Entry score',c.score==null?'Filtered':c.score+' / 100')+(s.v===2&&c.edge!=null?detail('Average 1h move in 25 matches',delta(c.edge)):'')+'<div class="box"><p>'+esc(c.reason||'Passed the entry filters. Cash, position limits, cooldowns and the Bitcoin risk filter can still block a buy.')+'</p></div>';
 if(c?.adaptive){
  const a=c.adaptive;
  b+=detail('Kraken · 15m close',stamp(a.time))+detail('Closing price',livePrice(a.close))+detail('Regime',esc(a.mode))+detail('Model',esc(a.model))+detail('Candle',esc(a.candle))+detail('Setup',esc(a.trigger||'Unconfirmed'))+detail('Relative volume',a.volume+'×')+detail('RSI · 14',a.rsi)+detail('Band distance',a.z+' σ')+detail('ATR / price',a.atr+'%')+detail('Training cases',a.samples)+detail('4h net at close',delta(a.net))+detail('4h net at current quote',delta(c.edge));
  if(c.trial!=null)b+=detail('Original forecast',delta(c.original))+detail('Trial forecast',delta(c.trial))+detail('Used for decisions',c.usingLearned?'Learned':'Original');
 }
 if(c?.signal){
  const a=c.signal;
  b+=detail('Kraken · 15m close',stamp(a.asOf))+detail('Setup',esc(a.setup))+detail('EMA 12 above EMA 26',a.bullish?'Yes':'No')+detail('RSI · 14',a.rsi)+detail('MACD histogram / price',a.macd+'%')+detail('Bollinger distance',a.z+' σ')+detail('ATR / price',a.atr+'%')+detail('Training cases',a.cases)+detail('Ridge · 1h',delta(a.ridge))+detail('Nearest 20 · 1h',delta(a.knn))+detail('Estimated after costs',delta(a.net))+detail('Walk-forward forecasts',a.checks)+detail('Mean after costs',delta(a.mean));
 }
 if(c?.signal?.gates)b+='<div class="box">'+c.signal.gates.map((reason,i)=>'<p><b>'+['Trend and trigger','Model agreement','Cost threshold','Historical check'][i]+'</b> · '+esc(reason||'Passed')+'</p>').join('')+(s.entryBlock?'<p>Account · '+esc(s.entryBlock)+'</p>':'')+'</div>';
 b+='<div class="space">'+chartJump((p||c).symbol)+'</div>';
 sheet((p||c).name+' · '+(p||c).symbol,b)
}
function trade(i){
 const e=s.events[i];
 sheet(e.side+' '+e.symbol,detail('Simulated at',stamp(e.time))+detail('Quantity',e.qty.toLocaleString('en-US',{maximumFractionDigits:6}))+detail('Simulated price',livePrice(e.price))+detail('Amount',dollars(e.value))+detail('Cost included',dollars(e.impact))+(e.pnl!=null?detail('Realized P&L',delta(e.pnl,false)):'')+'<div class="box"><h3>Decision</h3><p>'+esc(e.why)+'</p></div>'+fillReview(e)+'<div class="space">'+chartJump(e.symbol)+'</div>')
}
async function refresh(){
 if(loading||$('modal').open)return;
 const token=epoch;loading=true;
 try{
  const res=await fetch('/api/autopilot',{cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error();
  const next=await res.json();
  if(token!==epoch||$('modal').open)return;
  if(!next.three||!next.adaptive)throw Error();
  if(books&&(books.adaptive.lastAttempt>next.adaptive.lastAttempt||books.lastAttempt>next.lastAttempt||books.three.lastAttempt>next.three.lastAttempt))return;
  const changed=offline||!books||books.adaptive.lastAttempt!==next.adaptive.lastAttempt||books.adaptive.enabled!==next.adaptive.enabled||books.lastAttempt!==next.lastAttempt||books.enabled!==next.enabled||books.three.lastAttempt!==next.three.lastAttempt||books.three.enabled!==next.three.enabled;
  books=next;
  s=choose();offline=false;
  if(view==='review'&&$('body').querySelector('.postrow'))return;
  if(changed||!$('body').children.length){if(document.activeElement!==$('filter'))render();else rows()}
 }catch{
  offline=true;
  if(!s)$('body').innerHTML='<section class="card empty">Portfolio unavailable. Use the refresh button to retry.</section>';
  else render()
 }finally{loading=false}
}
function controls(){
 const action=s.enabled?'pause':'resume';
 sheet((s.enabled?'Pause':'Resume')+' AI '+s.v.toFixed(1),
 '<p>'+(s.enabled?'Stop new decisions and freeze positions at their latest marks. No assets will be sold.':'Restart automatic decisions at the next scheduled scan.')+' This affects only AI '+s.v.toFixed(1)+'. The other portfolios are independent.</p><form class="space" id="unlock"><label>Strata access code<input type="password" name="code" autocomplete="off" required></label><p class="fine">Never enter a wallet phrase or an exchange API key.</p><p class="neg" role="alert" id="error"></p><button class="btn primary wide space">'+(s.enabled?'Pause trading':'Resume trading')+'</button></form>');
 $('unlock').onsubmit=async e=>{
  e.preventDefault();const f=e.target;f.querySelector('button').disabled=true;epoch++;
  try{
   const r=await fetch('/api/autopilot',{method:'POST',headers:{'Content-Type':'application/json','x-strata-access':f.elements.code.value},body:JSON.stringify({action,version:s.v}),signal:AbortSignal.timeout(12000)});
   if(!r.ok)throw Error(String(r.status));
   books=await r.json();s=choose();offline=false;epoch++;$('modal').close();render()
  }catch(err){
   if($('error'))$('error').textContent=err.message==='401'?'Incorrect access code.':'Unable to confirm. Refresh the portfolio and try again.'
  }finally{f.elements.code.value='';f.querySelector('button').disabled=false}
 }
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 const x=button.dataset;
 if(x.book&&books){
  if(view==='review'||view==='learning')view='overview';
  selected=Number(x.book);s=choose();filter='';sort='score';
  symbolChoice='';windowChoice='All';reviewWindow='Latest';updateLocation();
  if(!x.view)render()
 }
 if(x.view&&books){if(x.view==='review'){selected=2;s=choose();symbolChoice=''}view=x.view;updateLocation();render();window.scrollTo(0,0)}
 if(x.asset)asset(x.asset);
 if(x.event!=null)trade(+x.event)
});
$('close').onclick=()=>$('modal').close();
$('modal').onclose=()=>{$('modal-body').innerHTML=''};
$('control').onclick=controls;
$('refresh').onclick=async()=>{$('refresh').disabled=true;await refresh();$('refresh').disabled=false};
$('theme').onclick=()=>{const dark=document.body.classList.toggle('dark');try{localStorage.setItem('strata-theme',dark?'dark':'light')}catch{}};
try{document.body.classList.toggle('dark',localStorage.getItem('strata-theme')==='dark')}catch{}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
setInterval(()=>{if(!document.hidden)refresh()},60000);
refresh();
