// This visual layer is read-only. Only the scheduled server can simulate trades.
let candlesOn=true,symbolChoice=new URLSearchParams(location.search).get('symbol')||'',windowChoice='All',reviewWindow='Latest',releasePlot=()=>{};
const livePrice=v=>Number(v).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:Math.min(12,Math.max(2,7-Math.floor(Math.log10(Math.max(1e-12,v)))))});
const clock=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit'});
const validSymbol=x=>/^[A-Z0-9]{2,12}$/.test(x);
const lastSale=book=>book.events.find(e=>e.side==='Sell');
function chosenSymbol(){
 const known=[...s.events,...s.board,...pos(),...(s.watch||[])];
 if(!validSymbol(symbolChoice)||!known.some(r=>r.symbol===symbolChoice))
  symbolChoice=lastSale(s)?.symbol||s.events[0]?.symbol||s.finalists?.find(a=>a.passed!=null)?.symbol||s.decisions?.find(a=>a.mode)?.symbol||'BTC';
 return symbolChoice
}
function updateLocation(){
 const qs=new URLSearchParams({version:selected});
 if(view!=='overview')qs.set('view',view);
 if(symbolChoice)qs.set('symbol',symbolChoice);
 history.replaceState(null,'','?'+qs)
}
function chartJump(symbol,label='View on chart',version=selected){
 return validSymbol(symbol)?`<button class="textLink" data-plot="${symbol}" data-version="${version}">${esc(label)} →</button>`:''
}
function auditList(){
 if(s.v===3.1)return adaptiveCard();
 if(s.v!==3)return exitList();
 const nowList=s.finalists||[],past=s.watch||[],seen=new Set();
 const best=past.filter(r=>r.symbol).sort((a,b)=>b.passed-a.passed||b.net-a.net||b.t-a.t).filter(r=>{
  if(seen.has(r.symbol))return false;seen.add(r.symbol);return true
 }).slice(0,6);
 const latest=reviewWindow==='Latest',items=latest?nowList:best;
 let global=s.entryBlock||'';
 if(global==='Defensive market filter'){
  const b=s.board.find(c=>c.symbol==='BTC'),rules=[];
  if(s.breadth<30)rules.push(s.advancing+' of '+s.eligible+' eligible coins rose in 24h ('+s.breadth+'%, minimum 30%)');
  if(b?.h<=-2)rules.push('BTC lost at least 2% in an hour');
  if(b?.d<=-4)rules.push('BTC lost at least 4% in a day');
  global=rules.join(' · ')||global
 }
 const subtitle=latest?(global?'All buys blocked · '+global:'No portfolio-wide block')+' · '+stamp(s.lastScan):
   past.length?'Best recorded candidate per scan, grouped by coin · '+past.filter(x=>x.blocked).length+' of '+past.length+' scans blocked market-wide or by account limits · Since '+stamp(past.at(-1).t):'Recording from the first reviewed scan.';
 return `<section class="card analysisCard" id="reviews"><div class="sectionTitle between"><h2>Closest to buying</h2><div class="switcher">${['Latest','24H'].map(k=>'<button data-review="'+k+'" aria-pressed="'+(k===reviewWindow)+'">'+k+'</button>').join('')}</div></div>
 <div class="auditNote">${esc(subtitle)}</div>
 <div class="findline listHead"><span>Finalist</span><span>Checks</span><span>1h net est.</span><span>What held it back</span></div>
 ${items.map(a=>`<div class="findline"><button class="sym" data-reviewid="${a.t}-${a.id}">${esc(a.symbol)} <small>${latest?'Score '+a.score:stamp(a.t,true)}</small></button><b>${a.passed==null?'—':a.passed+' / 4'}</b>
 <span>${delta(a.net)}</span><div>${esc(a.reasons.join(' · ')||a.status||'Passed the four checks')}${!latest&&a.reasons.length&&a.status?' · '+esc(a.status):''} ${chartJump(a.symbol,'Chart')}</div></div>`).join('')||'<div class="empty">No finalists recorded in this window.</div>'}
 <div class="auditNote bottom">Sorted by checks passed, then estimated return after both trading costs. The four checks cover chart setup, model agreement, a +0.15% net minimum and positive historical results on at least three forecasts. Portfolio limits apply separately.</div></section>`
}
function reviewItem(key){
 const a=[...(s.finalists||[]),...(s.watch||[])].find(r=>r.t+'-'+r.id===key);
 if(!a)return;
 if(a.t===s.lastScan)return asset(a.id);
 sheet(a.symbol+' · '+stamp(a.t),detail('Checks passed',a.passed+' / 4')+detail('Net 1h estimate',delta(a.net))+detail('Past forecasts',a.checks)+detail('Historical mean',delta(a.mean))+'<p>'+esc(a.reasons.join(' · '))+'</p><p>'+esc(a.status)+'</p>'+chartJump(a.symbol))
}
function exitList(){
 const sells=s.events.filter(e=>e.side==='Sell'),held=pos();
 return `<section class="card analysisCard"><div class="sectionTitle between"><h2>What would trigger a sale?</h2>${link('activity','Trade history')}</div>
 <div class="auditNote">${held.length} open positions · ${sells.length} sale${sells.length===1?'':'s'} in the last ${s.events.length} trades · Realized ${delta(s.realized,false)} · ${stamp(s.lastScan)}</div>
 <div class="exitline listHead"><span>Asset</span><span>Last mark</span><span>Sell at or below</span><span>From peak</span><span>Score</span></div>
 ${held.sort((a,b)=>a.price/Math.max(.92*a.entry,.90*a.high)-b.price/Math.max(.92*b.entry,.90*b.high)).map(p=>{
 const stop=Math.max(p.entry*.92,p.high*.9),c=s.board.find(x=>x.id===p.id);
 return `<button class="exitline" data-asset="${p.id}"><b>${esc(p.symbol)}</b><span>${price(p.price)}</span><span>${livePrice(stop)}</span><span>${delta((p.price/p.high-1)*100)}</span><span>${c?.score??'—'}</span></button>`
 }).join('')}
 <div class="auditNote bottom">2.0 checks an 8% entry loss, a 10% drop from peak and loss of top-100 rank every ten minutes. It exits below a score of 37 after one hour, or when entry filters fail after 24 hours. It has no fixed profit target. A missing quote delays an exit.</div></section>`
}
function liveCard(){
 const ticker=chosenSymbol(),side=s.events.map((e,i)=>({...e,i})).filter(e=>e.symbol===ticker);
 const symbols=[...new Set([ticker,...s.events.map(e=>e.symbol),...'BTC ETH SOL'.split(' '),...s.board.map(c=>c.symbol)].filter(validSymbol))];
 const example=lastSale(books);
 return `<section class="card in marketPlot" id="live"><div class="between plotHeader"><div class="row"><h2>Live market</h2><span id="feedPill">Connecting…</span></div>
 <div class="row"><select aria-label="Chart symbol" id="plotPair">${symbols.map(x=>'<option value="'+x+'">'+x+' / USD'+(s.events.some(e=>e.symbol===x)?' · traded':'')+'</option>').join('')}</select>
 <div class="switcher">${['1H','24H','7D','All'].map(x=>'<button data-span="'+x+'" aria-pressed="'+(x===windowChoice)+'">'+x+'</button>').join('')}</div></div></div>
 <div class="quoteLine"><div class="switcher"><button data-style="candles" aria-pressed="${candlesOn}">Candles</button><button data-style="line" aria-pressed="${!candlesOn}">Line</button></div><strong id="lastTrade">—</strong> <small id="tickTime">Loading Kraken USD prices…</small></div>
 <div id="tape"><div class="empty">Loading price history…</div></div>
 <div class="between axisTime"><small id="leftTime"></small><small id="rightTime"></small></div>
 <div class="tradeChips">${side.slice().reverse().map(e=>`<button data-event="${e.i}"><b class="${e.side==='Buy'?'pos':'neg'}">${e.side}</b> ${livePrice(e.price)} <small>${stamp(e.time)}</small></button>`).join('')||'<small>No recorded AI '+selected.toFixed(1)+' fills for '+ticker+'.</small>'}
 ${!s.events.length&&example?chartJump(example.symbol,'See AI 2.0’s '+example.symbol+' buy and sell',2):''}</div>
 <div class="plotNote">Kraken USD prices · The last candle can change. B and S mark AI ${s.v.toFixed(1)} paper fills at their simulated prices, including costs. Decisions use CoinLore quotes every ${s.interval/60000} minutes. ${side.length?'Select a marker or trade to see why.':''}</div></section>`
}
function periodFor(now,events){
 const first=events.length?Math.min(...events.map(e=>e.time)):now;
 const extent=({'1H':3600000,'24H':86400000,'7D':604800000})[windowChoice]||Math.max(86400000,(now-first)*1.07);
 return {start:now-extent,step:[1,5,15,60,240,1440].find(n=>extent<=n*60000*700)||1440}
}
function startPlot(){
 releasePlot();releasePlot=()=>{};
 const tape=$('tape');if(!tape||document.hidden)return;
 const sym=chosenSymbol(),fills=s.events.map((e,i)=>({...e,i})).filter(e=>e.symbol===sym);
 const step=Math.max(candlesOn&&windowChoice!=='1H'?15:1,periodFor(Date.now(),fills).step);
 let series=[],last=null,ws=null,active=true,open=false,loading=false,retry,beat=0,pending,lastDraw=0,drawTimer;
 let lookup=()=>{};
 // Avoid replacing a marker between pointer-down and click on a price tick.
 let pointerUntil=0;
 tape.onpointerdown=()=>{pointerUntil=Date.now()+1600};
 tape.onpointerup=tape.onpointercancel=()=>{pointerUntil=Date.now()+180};
 const controller=new AbortController();
 const fmt=x=>'$'+Number(x.toPrecision(6)).toLocaleString('en-US',{maximumFractionDigits:12});
 function draw(){
  if(!active)return;
  if(Date.now()<pointerUntil){drawTimer=setTimeout(()=>{drawTimer=null;draw()},200);return}
  lastDraw=Date.now();
  const end=lastDraw,{start}=periodFor(end,fills);
  let rows=series.filter(r=>r[0]>=start&&r[0]<=end);
  if(last&&last[0]>=start&&last[0]>(rows.at(-1)?.[0]||0))rows.push(last);
  const visible=fills.filter(e=>e.time>=start&&e.time<=end);
  const points=rows.flatMap(r=>candlesOn?[r[3],r[4]]:[r[1]]).concat(visible.map(e=>e.price));
  const recent=rows.at(-1);
  $('feedPill').textContent=open?'Stream connected':recent?(end-recent[0]>90000?'Delayed':'20s refresh'):'No quote';
  $('feedPill').classList.toggle('connected',open);
  $('lastTrade').textContent=recent?fmt(recent[1]):'—';
  $('tickTime').textContent=recent?'Kraken · '+(recent===last?'Last trade ':'Quote as of ')+clock(recent[0])+' · '+step+'m chart':'Kraken history unavailable · Paper records only';
  $('leftTime').textContent=stamp(start);$('rightTime').textContent=stamp(end);
  if(!points.length){lookup=()=>{};tape.innerHTML='<div class="empty">No Kraken data or paper trades in this range. Choose another coin or period.</div>';return}
  const low=Math.min(...points),high=Math.max(...points),span=high-low||high*.005;
  const x=t=>3+94*(t-start)/(end-start),y=v=>50-65*(v-(high+low)/2)/span;
  const path=rows.map(([t,v],i)=>(!i||t-rows[i-1][0]>step*120000?'M':'L')+(10*x(t)).toFixed(2)+' '+(3*y(v)).toFixed(2)).join(' ');
  const width=Math.max(.85, .74*940*step*60000/(end-start));
  const center=r=>candlesOn?(r[6]+r[0])/2:r[0];
  const ink=candlesOn?rows.map(r=>{
   const u=10*x(center(r)),top=3*y(Math.max(r[1],r[2])),height=Math.max(1.1,3*Math.abs(y(r[1])-y(r[2])));
   const color=r[1]>=r[2]?'#0aa67e':'#e44b67';
   return '<path d="M'+u+' '+3*y(r[3])+'V'+3*y(r[4])+'" stroke="'+color+'" vector-effect="non-scaling-stroke" stroke-width=".85"/><rect x="'+(u-width/2)+'" y="'+top+'" width="'+width+'" height="'+height+'" rx=".6" fill="'+color+'"/>'
  }).join(''):'<path d="'+path+'" stroke="currentColor" fill="none" stroke-width="2.1" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>';
  const labels=[high,(high+low)/2,low].map((v,i)=>high===low&&i?'':`<span class="axisVal" style="top:${y(v)}%">${fmt(v)}</span>`).join('');
  const markers=visible.map(e=>`<button class="pin ${e.side==='Sell'?'out':''}" style="left:${x(e.time)}%;top:${y(e.price)}%" data-event="${e.i}" aria-label="${e.side} ${sym} at ${livePrice(e.price)} on ${stamp(e.time)}"><span>${e.side[0]}</span></button>`).join('');
  tape.innerHTML=`<svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-label="Kraken ${sym} market price with simulated fills" role="img">
  <path d="M0 52.5H1000M0 150H1000M0 247.5H1000" stroke="#8194aa40" stroke-dasharray="6 5"/>
  ${ink}</svg>${labels}${recent&&!candlesOn?'<i class="quoteDot" style="left:'+x(recent[0])+'%;top:'+y(recent[1])+'%"></i>':''}${markers}<div id="cross" hidden></div>`;
  lookup=clientX=>{
   if(!rows.length)return;
   const rect=tape.getBoundingClientRect(),pct=(clientX-rect.left)/rect.width*100;
   const r=rows.reduce((a,b)=>Math.abs(x(center(a))-pct)<Math.abs(x(center(b))-pct)?a:b);
   const cursor=$('cross');cursor.hidden=false;cursor.style.left=x(center(r))+'%';
   cursor.innerHTML='<span style="transform:translateX('+(pct>62?'-100':pct<38?'0':'-50')+'%)">'+(candlesOn?stamp(r[6])+'<br>O '+fmt(r[2])+' · H '+fmt(r[3])+'<br>L '+fmt(r[4])+' · C '+fmt(r[1]):stamp(r[0])+' · '+fmt(r[1]))+'</span>'
  }
 }
 function queue(){
  if(!active||drawTimer)return;
  drawTimer=setTimeout(()=>{drawTimer=null;draw()},Math.max(0,800-(Date.now()-lastDraw)))
 }
 async function poll(){
  if(!active||loading)return;
  loading=true;
  try{
   const r=await fetch('/api/candles?symbol='+sym+'&step='+step+'&ohlc=1',{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(9500)])});
   if(!r.ok)throw Error('quote');
   const b=await r.json();
   if(b.symbol===sym&&active){
    series=b.points;
    if(last&&last[0]>series.at(-1)[0])addTick(last[0],last[1])
   }
  }catch{/* Keep the last dated series. Never invent ticks. */}
  finally{loading=false;queue()}
 }
 function addTick(at,v){
  const start=Math.floor(at/(step*60000))*step*60000,prev=series.at(-1);
  if(prev&&at<=prev[0])return;
  if(prev?.[6]===start){
   series.pop();
   last=[at,v,prev[2],Math.max(v,prev[3]),Math.min(v,prev[4]),prev[5],start]
  }else last=[at,v,v,v,v,0,start];
  series.push(last);
  if(series.length>725)series.shift()
 }
 function connect(){
  if(!active||!window.WebSocket)return;
  try{
   ws=new WebSocket('wss://ws.kraken.com/v2');
   ws.onopen=()=>{if(active){beat=Date.now();ws.send(JSON.stringify({method:'subscribe',params:{channel:'trade',symbol:[sym+'/USD'],snapshot:true}}))}};
   ws.onmessage=ev=>{
    if(!active)return;
    let msg;try{msg=JSON.parse(ev.data)}catch{return}
    beat=Date.now();
    if(msg.success===false){ws.close();return}
    if(msg.channel!=='trade'||!Array.isArray(msg.data))return;
    for(const t of msg.data){
     const at=Date.parse(t.timestamp),v=Number(t.price);
     if(t.symbol!==sym+'/USD'||!Number.isFinite(at)||at>Date.now()+3000||!Number.isFinite(v)||v<=0||at<(last?.[0]||0))continue;
     open=true;addTick(at,v)
    }
    queue()
   };
   ws.onclose=()=>{open=false;if(active){queue();retry=setTimeout(connect,45000)}};
   ws.onerror=()=>ws.close()
  }catch{open=false}
 }
 tape.onpointermove=e=>{if(!e.target.closest('button'))lookup(e.clientX)};
 tape.onpointerleave=()=>{if($('cross'))$('cross').hidden=true};
 $('plotPair').onchange=e=>{symbolChoice=e.target.value;windowChoice='All';updateLocation();render()};
 poll();connect();
 let n=0;
 pending=setInterval(()=>{
  if(open&&Date.now()-beat>30000)ws.close();
  if(!open||++n%3===0)poll();else queue()
 },20000);
 releasePlot=()=>{active=false;controller.abort();clearTimeout(retry);clearInterval(pending);clearTimeout(drawTimer);ws?.close()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)releasePlot();else if(books)startPlot()});
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button||!s)return;
 const d=button.dataset;
 if(d.plot){
  if($('modal').open)$('modal').close();
  selected=Number(d.version);s=choose();symbolChoice=d.plot;view='activity';windowChoice='All';
  updateLocation();render();$('live').scrollIntoView({block:'start'})
 }
 if(d.style){candlesOn=d.style==='candles';render()}
 if(d.span){windowChoice=d.span;render()}
 if(d.review){reviewWindow=d.review;const old=$('reviews');if(old)old.outerHTML=auditList()}
 if(d.reviewid)reviewItem(d.reviewid)
});
