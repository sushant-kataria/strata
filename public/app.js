const $=id=>document.getElementById(id),modal=$('modal'),app=$('app');
let tab='Overview',range='All',compare=true,timer=0,opportunity,s,frame,notice,session=0,current=null,feedStatus='',feedTick=0,access='',running=false;
const icons={
moon:'M20.8 14.2A9 9 0 0 1 9.8 3a9 9 0 1 0 11 11.2Z',sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M12 7a5 5 0 1 0 .01 0',

Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
Holdings:'M3 8Q3 6 5 6H19Q21 6 21 8V19Q21 21 19 21H5Q3 21 3 19Z M8 6V4Q8 3 9 3H15Q16 3 16 4V6 M3 11Q12 15 21 11 M12 12V15',
Activity:'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
Markets:'M3 20h18M5 16v-5m5 5V5m5 11V9m5 7V3',
Strategy:'M3 7h4m4 0h10M3 17h10m4 0h4M9 5a2 2 0 1 0 .01 0M15 15a2 2 0 1 0 .01 0',
cal:'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3M7 3v4m10-4v4M3 10h18',
down:'m6 9 6 6 6-6',close:'M6 6l12 12M6 18 18 6',play:'M6 4v16l13-8Z',pause:'M6 4h4v16H6zm9 0h4v16h-4z',
info:'M12 22a10 10 0 1 0-.01 0M12 11v5m0-9v.15',
layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
trend:'M3 17l7-7 4 4 7-8M15 6h6v6',shield:'M12 3 4 6v5q0 7 8 11 8-4 8-11V6zM9 12l2 2 4-5',
eye:'M2 12Q12-3 22 12 12 27 2 12ZM12 9a3 3 0 1 1-.01 0',check:'m4 12 5 5 11-11',next:'M5 5v14l10-7z M19 5v14',
bell:'M5 10a7 7 0 1 1 14 0q0 5 2 7H3q2-2 2-7m5 10q2 2 4 0',
sync:'M20 10a8 8 0 1 0-.3 5M20 4v6h-6'};
function icon(k,n=18){return `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="${['pause','play'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`}
const brand=`<svg width="35" height="35" viewBox="0 0 36 36" fill="#265cf5"><path d="M0 31 15 5h7L7 31zM11 31 24 9l4 7-9 15zM23 31l7-12 6 12z"/></svg>Strata`;
const motifs={
NVDA:'<path fill="#76b900" d="M2 14Q13 1 30 11L26 14Q16 6 6 14Q14 27 26 19L30 22Q11 32 2 14ZM11 15Q17 10 24 16L21 18Q16 14 14 16Q17 22 23 18L25 20Q16 26 11 15M16 3H31V29H16V26H28V6H16Z"/>',
AAPL:'<path fill="#111" d="M22 1q.5 6-6 8 0-6 6-8M27 12q-6 5 .8 11-4 9-8 6.5-3-1.6-6 0Q9 32 5 22 1 9 11 9q2 0 5 1.4Q23 7 27 12"/>',
MSFT:['#f4511e','#77be00','#00a6ed','#ffb900'].map((f,i)=>`<rect x="${3+(i%2)*13.5}" y="${3+Math.floor(i/2)*13.5}" width="12" height="12" fill="${f}"/>`).join(''),
GOOGL:'<g fill="none" stroke-width="5.5"><path stroke="#4285f4" d="M16 16h11q0 7-5 10"/><path stroke="#34a853" d="M23 25a11.5 11.5 0 0 1-17-4"/><path stroke="#fbbc05" d="M6 21a11.5 11.5 0 0 1 0-10"/><path stroke="#ea4335" d="M6 11a11.5 11.5 0 0 1 18-3"/></g>',
TSLA:'<path fill="#e22536" d="M2 6Q16 0 30 6L29 8Q16 3 3 8ZM4 9q12-4 24 0l-4 5-4-3-4 19-4-19-4 3Z"/>',
META:'<path d="M16 16C7-3 0 24 7 24S21-6 28 18C31 29 22 26 16 16" stroke="#1678f8" stroke-width="3.6" fill="none"/>',
AMZN:'<text x="6" y="21" font-weight="bold" font-size="26">a</text><path fill="none" stroke="#fa9700" stroke-width="2.5" d="M3 23Q16 31 29 23"/>',
AMD:'<path d="M4 4H28V28L21 21V11H11ZM4 28V16L11 9V21H23L16 28Z" fill="#141821"/>'};
const colorMap={BTC:'#ff9619',ETH:'#606baf',SOL:'#111424',LTC:'#4675bb',BCH:'#0eae87',AVAX:'#ec4545',SPY:'#275ced'};
function logo(t){return `<span class="token" style="background:${colorMap[t]||'#fff'}"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 32 32">${motifs[t]||'<text x="16" y="23" text-anchor="middle" font-weight="bold" fill="white" font-size="20">'+({BTC:'₿',ETH:'♦',SOL:'≋',LTC:'Ł',BCH:'B',AVAX:'A',SPY:'S'})[t]+'</text>'}</svg></span>`}
const fmt=(d,year=true)=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:year?'numeric':undefined}),tone=v=>v>=0?'pos':'neg',btn=(act,label,cls='btn',aria='')=>`<button class="${cls}" data-do="${act}" ${aria?'aria-label="'+aria+'"':''}>${label}</button>`,detail=(k,v)=>`<div class="between detail"><span>${k}</span><b>${v}</b></div>`,col=(v,txt=pct(v))=>`<b class="${tone(v)}">${txt}</b>`;
const key=()=> 'strata-v1-'+(coins?'crypto':'stocks')+(live?'-connected':'-replay');
function saved(){try{return JSON.parse(localStorage.getItem(key()))}catch{return null}}
function save(){try{localStorage.setItem(key(),JSON.stringify(s))}catch{tell('Storage unavailable. Changes last until this tab closes.')}}
function tell(m){clearTimeout(notice);$('toast').textContent=m;$('toast').hidden=false;notice=setTimeout(()=>$('toast').hidden=true,3500)}
function stop(){clearTimeout(timer);running=false}
function sheet(title,body){stop();if($('go'))$('go').innerHTML=runButton();modal.innerHTML=`<div class="between top"><h2>${title}</h2>${btn('close',icon('close',21),'icon','Close')}</div><div class="modal">${body}</div>`;if(!modal.open)modal.showModal();modal.scrollTop=0}
function switchReplay(c){stop();access='';session++;current=null;clearTimeout(feedTick);switchData(c);s=saved()||fresh();range='All';tab='Overview';save();render()}
const isEnd=()=>!live&&s.i===data.dates.length-1;
const source=()=>coins?'Kraken':'Alpaca IEX';
const marketName=()=>coins?'Crypto':'US stocks';
function runButton(){return live?btn('refresh',icon('sync',16)+'Refresh','btn primary'):isEnd()?btn('reset','Restart','btn primary'):btn('play',icon(running?'pause':'play',15)+'<span class="runlabel">'+(running?'Pause':s.auto?'Run auto':'Run replay')+'</span>','btn primary run',running?'Pause replay':'Run replay')}
function header(){
 return `<header><div class="wrap bar">${btn('tab:Overview',brand,'brand')}<nav class="nav">${['Overview','Holdings','Markets','Activity','Strategy'].map(k=>btn('tab:'+k,icon(k)+k,tab===k?'on':'')).join('')}</nav><div class="group"><a class="autoLink" href="/autopilot.html"><i></i>Crypto AI 3.1</a>${btn('switch',icon('layers',16)+marketName()+icon('down',14),'pill')}${btn('alerts',icon('bell',21),'icon','Notifications')}${btn('theme',icon(document.body.classList.contains('dark')?'sun':'moon',19),'avatar','Toggle appearance')}</div></div></header>
 <main class="wrap"><div class="between head"><div><h1>${tab==='Overview'?'Overview':tab}</h1><small>${live?source()+' · '+feedStatus:'Paper trading · Historical replay'}</small></div><div class="ctrl">${btn('calendar',icon('cal',17)+fmt(date(s.i))+icon('down',14),'btn cal')}<span id="go">${runButton()}</span></div></div>`
}
const periods={'1W':5,'1M':21,'3M':63,'6M':126,All:100000};
function firstSession(){
 const t=bench, rows=data.stocks[t].slice(-31).map(b=>b[1]), lo=Math.min(...rows),hi=Math.max(...rows);
 const path=rows.map((v,j)=>(j?'L':'M')+(j*20)+' '+(141-133*(v-lo)/(hi-lo||1)).toFixed(2)).join(' ');
 const endY=141-133*(rows.at(-1)-lo)/(hi-lo||1);
 const v=worth(s),base=s.points[0].baseline||s.cap;
 return `<section class="card in chartCard"><div class="between"><div><div class="row label">Portfolio value ${btn('results',icon('info',16),'','Performance details')}</div><div class="amount">${money(v).split('.')[0]}<span class="cents">.${money(v).split('.')[1]}</span></div><div class="row gain">${col(v-base,cash(v-base))}<span class="tag ${tone(v-base)}">${pct(v/base-1)}</span><small>Since start</small></div></div></div>
 <div class="between previewLabel"><b>${names[t]} · ${money(rows.at(-1))}</b>${col(ret(t,s.i,30))}</div>
 <svg class="firstGraph" aria-label="${t} price, previous 30 sessions" viewBox="0 0 600 155" preserveAspectRatio="none"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#377aff" stop-opacity=".24"/><stop offset="1" stop-color="#377aff" stop-opacity="0"/></linearGradient></defs><path d="${path}V155H0Z" fill="url(#wash)"/><path d="${path}" vector-effect="non-scaling-stroke" stroke="#3273ff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="600" cy="${endY}" r="5" fill="#3273ff"/></svg>
 <div class="between"><small>${t} · 30 sessions</small>${btn('tab:Markets','View markets','textLink')}</div><p class="fine space">Benchmark only. Your portfolio chart starts after a second daily valuation.</p></section>`
}
function portfolio(){
 if(s.points.length===1)return firstSession();

 let pts=s.points.slice(-1-(range==='All'?1e5:coins?({'1W':7,'1M':30,'3M':90,'6M':180})[range]:periods[range])),last=pts.at(-1),v=last.v,delta=round(v-pts[0].v),r=delta/pts[0].v,b=last.b/pts[0].b-1;
 const base=s.points.find(p=>p.day===s.start)||s.points[0],modelReturn=v/base.v-1;
 return `<section class="card in chartCard"><div class="between"><div><div class="row label">Portfolio value ${btn('results',icon('info',16),'','Performance details')}</div><div class="amount">${money(v).split('.')[0]}<span class="cents">.${money(v).split('.')[1]}</span></div><div class="row gain">${col(delta,cash(delta))}<span class="tag ${tone(delta)}">${pct(r)}</span><small>${range==='All'?'All time':range}</small>${s.seed?btn('results','Since AI start '+pct(modelReturn),'modelDelta'):''}</div></div><div class="tabs">${Object.keys(periods).map(k=>btn('range:'+k,k,range===k?'on':'')).join('')}</div></div>
 <div class="chart" id="chart" tabindex="0" aria-label="Portfolio compared with ${bench}. Use left and right keys to inspect data."></div>
 <div class="legend"><div class="key"><i class="dash"></i>Portfolio <b>${pct(r)}</b></div>${btn('compare','<i class="dash alt"></i>'+(coins?'Bitcoin':'S&P 500 (SPY)')+' <b>'+pct(b)+'</b>','key '+(compare?'':'off'),'Toggle benchmark')}</div></section>`
}
function draw(){
 const node=$('chart');if(!node)return;
 let pts=s.points.slice(-1-(range==='All'?1e5:coins?({'1W':7,'1M':30,'3M':90,'6M':180})[range]:periods[range])),n=pts.length,w=node.clientWidth,h=node.clientHeight,W=w-55,H=h-37,
 a=pts.map(p=>p.v),b=pts.map(p=>p.b/pts[0].b*a[0]),all=compare?a.concat(b):a,lo=Math.min(...all),hi=Math.max(...all),span=hi-lo||hi*.01,
 step=Math.pow(10,Math.floor(Math.log10(span/4))),inc=([1,1.5,2,2.5,3,4,5,6,7.5,10].find(n=>n>=span/step/4)||10)*step,min=Math.floor(lo/inc)*inc,max=Math.ceil(hi/inc)*inc;
 if(hi===lo){min=lo-inc;max=hi+inc}
 const x=i=>3+(W-6)*i/Math.max(n-1,1),y=v=>9+H*(max-v)/(max-min),path=arr=>arr.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)).join('');
 let grid='',ticks=w<480?4:6;
 for(let j=0;j<=Math.round((max-min)/inc);j++){let v=min+j*inc,Y=y(v);grid+=`<path d="M3 ${Y}H${W}" stroke="#e6eaf1" stroke-dasharray="3 4"/><text x="${w}" y="${Y+4}" text-anchor="end">${v>=1000000&&inc>=10000?'$'+ +(v/1000000).toFixed(2)+'m':v>=10000&&inc>=100?'$'+ +(v/1000).toFixed(2)+'k':money(v,inc<1?2:0)}</text>`}
 for(let j=0;j<Math.min(ticks,n);j++){let i=Math.round((n-1)*j/Math.max(1,Math.min(ticks,n)-1));grid+=`<text x="${x(i)}" y="${h-1}" text-anchor="${!i?'start':i===n-1?'end':'middle'}">${fmt(pts[i].day,false)}</text>`}
 node.innerHTML=`<svg viewBox="0 0 ${w} ${h}" font-size="12" fill="#74829a"><defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#3879ff" stop-opacity=".23"/><stop offset="1" stop-color="#428aff" stop-opacity=".005"/></linearGradient></defs>${grid}<path d="${path(a)} L${x(n-1)} ${H+9} H3Z" fill="url(#shade)"/>${compare?'<path d="'+path(b)+'" fill="none" stroke="#97a8c3" stroke-width="1.85" stroke-dasharray="5 5"/>':''}<path d="${path(a)}" stroke="#225ef6" fill="none" stroke-width="2.65" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(n-1)}" cy="${y(hi===lo?a[0]:a.at(-1))}" r="9" fill="#245fff20"/><circle cx="${x(n-1)}" cy="${y(a.at(-1))}" r="5.3" stroke="white" stroke-width="2" fill="#275eff"/><g id="cross"></g></svg><div id="tip" class="tip" hidden></div>`;
 let index=n-1;
 function mark(i){index=Math.max(0,Math.min(n-1,i));let X=x(index),Y=y(a[index]);$('cross').innerHTML=`<path d="M${X} 5v${H}" stroke="#8194ae" stroke-dasharray="3 3"/><circle cx="${X}" cy="${Y}" r="5" fill="#275eff" stroke="white" stroke-width="2"/>`;let tip=$('tip');tip.hidden=false;tip.innerHTML='<small>'+fmt(pts[index].day)+'</small><br>'+money(a[index])+(compare?'<br>'+bench+' '+pct(b[index]/b[0]-1):'');tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,X+(X>W*.5?-tip.offsetWidth-12:12)))+'px';tip.style.top=Math.max(0,Math.min(h-90,Y-45))+'px'}
 node.onpointermove=node.onpointerdown=e=>mark(Math.round((e.clientX-node.getBoundingClientRect().left-3)/(W-6)*(n-1)));node.onpointerleave=node.onblur=()=>{$('tip').hidden=true;$('cross').innerHTML=''};node.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();mark(index+(e.key==='ArrowLeft'?-1:1))}}
}
window.addEventListener('resize',draw);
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
function pilot(){
 let p=opportunity,done=isEnd(),has=p?.q&&!done,wait=live&&(!ready()||s.decided===date(s.i)),title=done?'Replay complete':wait?(s.decided===date(s.i)?'Decision logged':'Waiting for quotes'):has?p.act+' '+p.t:'Hold positions';
 let desc=done?'Review your results or start a new simulation with a different balance.':wait?'One decision per day. Trades require fresh quotes and an open market.':has?p.why:'No trade meets your strategy and risk limits at this point.';
 return `<section class="card pilot"><canvas id="wave" aria-hidden="true"></canvas><div class="between"><h2 class="row">${aiLogo}Strata AI</h2>${btn('mode',(s.auto?'Autopilot':'Assisted')+icon('down',15),'mode')}</div><div class="signal"><div class="eyebrow"><i class="dot"></i>${done?'Results':wait?'Monitoring':has?(s.auto?'Next decision':'Awaiting approval'):'Strategy update'}</div><h3>${title}</h3><p>${desc}</p><div class="ctrl">${done?btn('results','View results'):wait?btn('tab:Markets','View markets'):has?btn('review','Review trade')+btn('skip','Skip','btn subtle'):btn(live?'refresh':'step',live?'Refresh prices':'Next session')}${!has||wait?btn('strategy',icon('Strategy',20),'btn subtle','Strategy settings'):''}</div></div></section>`
}
function spark(t){let arr=data.stocks[t].slice(s.i-20,s.i+1).map(a=>a[1]),m=Math.min(...arr),h=Math.max(...arr)-m||1;let path=arr.map((v,k)=>(k?'L':'M')+(k*4.2)+' '+(30-26*(v-m)/h).toFixed(2)).join('');return `<svg class="spark" viewBox="0 0 84 34"><path d="${path}" fill="none" stroke="${arr.at(-1)>=arr[0]?'#04a478':'#eb5b68'}" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>`}
function stock(t,sub){return `<span class="row stock">${logo(t)}<span><b>${t}</b><small>${sub||names[t]}</small></span></span>`}
function holdings(all=false,market=false){
 let list=market?Object.keys(data.stocks):Object.keys(s.lots).sort((a,b)=>s.lots[b].q*px(b,s.i)-s.lots[a].q*px(a,s.i));
 return `<section class="card"><div class="between sectionTitle"><div class="row"><h2>${market?marketName()+' watchlist':'Holdings'}</h2><span class="count">${list.length}</span></div>${all?btn(market?'switch':'results',market?'Change feed':'Performance','textLink'):btn('tab:Holdings','View all','textLink')}</div>
 <div class="holdrow headrow"><span>Asset</span><span>${market?'20 days':'Quantity'}</span><span>Trend</span><span>${market?'Price':'Market value'}</span><span>${market?'Day change':'Total return'}</span></div>
 ${(all?list:list.slice(0,5)).map(t=>{let v=px(t,s.i),lot=s.lots[t],r=market?ret(t,s.i,1):v/lot.cost-1;return btn('asset:'+t,stock(t)+`<span>${market?col(ret(t,s.i,20)):lot.q}</span><span>${spark(t)}</span><span>${money(market?v:lot.q*v)}<small>${market?'USD':money(v)+' each'}</small></span><span>${col(r)}<small class="${tone(r)}">${cash(market?v-px(t,s.i-1):lot.q*(v-lot.cost))}</small></span>`,'holdrow')}).join('')||'<div class="empty">No open positions. Your virtual cash is available for the next decision.</div>'}</section>`
}
function allocation(){
 const total=worth(s),groups=coins?['BTC','ETH','Other','Cash']:['Technology','Consumer','Media','Cash'],cs=['#2d64f6','#59b3ff','#8b78ef','#d9e3f5'],vs=[0,0,0,s.cash];for(let [t,l] of Object.entries(s.lots))vs[coins?(t==='BTC'?0:t==='ETH'?1:2):(['TSLA','AMZN'].includes(t)?1:['META','GOOGL'].includes(t)?2:0)]+=l.q*px(t,s.i);
 let start=0,stops=vs.map((v,k)=>{let a=start;start+=v/total*100;return v?cs[k]+' '+a+'% '+Math.max(a,start-.6)+'%,white '+Math.max(a,start-.6)+'% '+start+'%':''}).filter(Boolean);
 return `<section class="card"><div class="sectionTitle between"><h2>Allocation</h2>${btn('results',icon('info',18),'','Portfolio details')}</div><div class="alloc"><div class="ring" style="background:conic-gradient(${stops})"><div><b>${(100-100*s.cash/total).toFixed(1)}%</b><small>Invested</small></div></div><div class="keys">${groups.map((g,k)=>`<div class="between"><span class="row"><i class="disc" style="background:${cs[k]}"></i>${g}</span><b>${(vs[k]/total*100).toFixed(1)}%</b></div>`).join('')}</div></div>${detail('Available cash',money(s.cash))}${detail('Invested value',money(total-s.cash))}${detail('Position limit',s.limit+'%')}</section>`
}
function activity(){
 return '<section class="card"><div class="between sectionTitle"><h2>Decision history</h2>'+btn('download','Export CSV','textLink')+'</div>'+ (s.log.map((a,k)=>btn('log:'+k,'<span class="row">'+(a.t?logo(a.t):icon('Activity'))+'<span><b>'+a.act+' '+(a.t||'')+'</b><small>'+fmt(a.day)+' · '+(a.source||'Starter basket')+'</small></span></span><span>'+(a.q?money(a.price*Math.abs(a.q))+'<small>'+Math.abs(a.q)+' × '+money(a.price)+'</small>':'Details')+'</span>','logrow')).join('')||'<p class="empty">Decisions will appear here.</p>')+'</section>'
}
function overview(){return '<div class="grid">'+portfolio()+pilot()+holdings(live&&!Object.keys(s.lots).length,live&&!Object.keys(s.lots).length)+allocation()+'</div>'}
function strategy(){return `<div class="grid"><section class="card in"><h2>Risk controls</h2><p class="caption">Each account has its own limits. A position can drift above its cap between decisions.</p><form class="space" id="limits">${[['limit','Maximum per position',5,50],['size','Maximum per purchase',1,20],['stop','Exit below average cost',2,40],['reserve','Minimum cash for purchases',0,80]].map(([k,title,min,max])=>`<label>${title} (%)<input type="number" min="${min}" max="${max}" name="${k}" value="${s[k]}" required></label>`).join('')}<button class="btn primary">Save limits</button></form></section><aside><section class="card in"><h2>Trading mode</h2><p class="caption space">${s.auto?'Autopilot takes one action per session when running.':'Assisted mode pauses for your approval before every trade.'}</p>${btn('mode','Change mode','btn space')}</section><section class="card in space"><h2>Pattern model</h2><p class="caption space">Strata looks for similar past price movements, then checks exposure and cash before proposing a trade.</p>${btn('model','How decisions work','textLink space')}</section></aside></div>`}
function render(){
 opportunity=isEnd()?null:ideas(s)[0];
 let content=tab==='Overview'?overview():tab==='Activity'?activity():tab==='Holdings'?'<div class="summary">'+[['Portfolio',worth(s)],['Available cash',s.cash],['Gain / loss',worth(s)-s.cap]].map(([k,v],i)=>'<div class="card in"><small>'+k+'</small><h2>'+(i===2?col(v,cash(v)):money(v))+'</h2></div>').join('')+'</div>'+holdings(true):tab==='Markets'?'<div class="card in between" style="margin-bottom:18px;flex-wrap:wrap"><div><h3>'+(live?source():'Historical prices')+'</h3><p class="caption">'+(live?feedStatus+' · refreshed every 15 seconds while visible':'Session close · '+fmt(date(s.i))+' · archive ends '+fmt(date(data.dates.length-1)))+'</p></div>'+btn(live?'replay':'connect',live?'Use replay':'Connect live prices','btn primary')+'</div>'+holdings(true,true):strategy();
 app.innerHTML=header()+(live&&coins?'<a href="/autopilot.html" class="compareLink">Kraken practice account <b>Compare AI 3.1, 3.0, 2.0 &amp; Bitcoin →</b></a>':'')+content+`<footer class="fine"><span>${live?'Paper account · '+source():s.seed?'Starter basket · Includes returns before AI decisions':'Historical replay'} · Virtual funds only · Saved on this device</span>${btn('model','Data & methodology','')}</footer></main>`;draw();wave();
 if($('limits'))$('limits').onsubmit=e=>{e.preventDefault();for(let [k,v] of new FormData(e.target))s[k]=+v;save();render();tell('Risk limits saved')}
}

function stats(){
 let peak=s.cap,dd=0;for(let p of s.points){peak=Math.max(peak,p.v);dd=Math.min(dd,p.v/peak-1)}
 const end=s.points.at(-1),first=s.points[0],start=s.points.find(p=>p.day===s.start)||first,rt=end.v/s.cap-1,b=end.b/(first.baseIndex||first.b)-1;
 sheet('Performance',detail('Starting balance',money(s.cap))+detail('Portfolio value',money(end.v))+detail('Total gain / loss',col(rt,cash(end.v-s.cap)))+detail('Portfolio return',col(rt))+detail(bench+' return',col(b))+detail('Worst drawdown',col(dd))+detail('Since model start',col(end.v/(start.baseline||start.v)-1))+detail(bench+' since model start',col(end.b/(start.baseIndex||start.b)-1))+detail('Model start',fmt(start.day))+'<p class="fine space">Measured from '+fmt(first.day)+' to '+fmt(end.day)+'. '+(s.seed?'The starting basket was held unchanged until the model start. ':'')+'Benchmark uses price changes only. Dividends, taxes and broker fees are excluded. Results are simulated.</p>'+btn('reset','Reset account','btn wide space'))
}
function review(){
 let p=opportunity;if(!p?.q||isEnd())return;
 const q=Math.abs(p.q),total=worth(s),exposure=100*(p.w+p.q*p.price/total);
 sheet('Review trade',`<div class="between">${stock(p.t)}<h2>${p.act} ${q}</h2></div><div class="box space"><h3>Why this trade?</h3><p>${p.why}</p></div><div class="space">${detail('Reference price',money(p.price))}${detail('Estimated value',money(q*p.price))}${detail('Portfolio weight',(p.w*100).toFixed(1)+'% → '+exposure.toFixed(1)+'%')}${detail('20-session return',col(p.mom))}${detail('10-session lead vs '+bench,col(p.r,(p.r*100).toFixed(2)+' pp'))}</div><div class="box warn"><p>${p.risk}</p></div><p class="fine space">${live?'Uses a fresh '+(p.q>0?'ask':'bid')+' from '+source()+'.':'Approval advances to the next session and simulates a fill at its open.'} Includes ${coins?'0.20':'0.05'}% adverse slippage. A gap can cancel a purchase. Virtual funds only.</p><div class="spread space">${btn('skip','Skip')}${btn('approve','Approve trade','btn primary')}</div>`)
}
function model(){
 let links=Object.keys(data.stocks).map(t=>`<a target="_blank" rel="noopener noreferrer" href="https://chartexchange.com/symbol/${coins?'crypto-'+t.toLowerCase()+'usd':(t==='SPY'?'nyse-':'nasdaq-')+t.toLowerCase()}/historical/">${t}</a>`).join(' · ');
 sheet('Data & methodology',`<h3>${marketName()} · ${live?source():'ChartExchange'}</h3><p class="caption">${live?'Read-only quotes and daily bars. The model uses the current midpoint. Fills use the ask for buys and bid for sells.':fmt(date(0))+' – '+fmt(date(data.dates.length-1))+'. Historical opens and closes on shared dates. '+links}</p><h3 class="space">How Strata chooses</h3><p class="caption">A nearest-neighbour model finds the 25 closest examples across up to 120 prior sessions. It compares 5- and 20-session returns, 10-session performance relative to ${bench}, and volatility. Each example’s five-session outcome must already be known.</p><p class="caption">It ranks trades by how often similar examples rose, momentum and relative strength. Exits at the loss threshold take priority, followed by concentration trims, weaker positions and buys. It can hold. The sample overlaps and is small. Match frequency is not a probability of success.</p><h3 class="space">Simulation limits</h3><p class="caption">One decision per ${coins?'UTC day':'session'}. ${live?'Fresh quotes required.':'Trades fill at the next open.'} Slippage is ${coins?'0.20':'0.05'}% per trade. No taxes, dividends, individual fees, liquidity limits or automatic split corrections. This selected universe can bias results. No expert endorsements or research feed are used.</p><p class="caption">No real orders. Portfolios stay in this browser. Closing the page stops automation.</p>`)
}
function reset(){
 sheet('Reset '+marketName()+' account',`<form id="reset"><label>Virtual starting balance ($)<input name="cap" type="number" min="1000" max="10000000" step="1" value="${s.cap}" required></label>${live?'':'<label>Initial portfolio<select name="kind"><option value="cash">Cash only</option><option value="start">Restore example basket</option></select></label><label id="startDay">Start date<select name="day">'+data.dates.map((d,i)=>i>=60&&i<data.dates.length-1?'<option value="'+i+'" '+(i===(coins?289:312)?'selected':'')+'>'+fmt(d)+'</option>':'').join('')+'</select></label>'}<p class="caption">This replaces the current ${live?'connected':'replay'} account, including its history and limits. Other accounts stay intact.</p><button class="btn primary wide space">Reset account</button></form>`);
 if(!live)$('reset').kind.onchange=e=>$('startDay').hidden=e.target.value==='start';
 $('reset').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target);s=fresh(+f.get('cap'),f.get('kind')==='start',live?s.i:f.get('kind')==='start'?undefined:+f.get('day'));s.start=date(s.i);tab='Overview';range='All';modal.close();save();render();tell('Virtual account reset')}
}
function accountPicker(){
 sheet('Choose account','<a href="/autopilot.html" class="option on" style="text-decoration:none">Compare three crypto strategies<small>Top 100 · Compare three portfolios with Bitcoin · Runs when the site is closed</small></a><p class="caption">Each market and feed has its own virtual balance and decision history.</p>'+['US stocks','Crypto'].map((n,i)=>btn('pick:'+i,n+' · Replay<small>'+fmt((i?digital:archive).dates.at(-1))+' archive · daily sessions</small>','option '+(+coins===i&&!live?'on':''))).join('')+['US stocks · Alpaca IEX','Crypto · Kraken'].map((n,i)=>btn('feed:'+i,n+'<small>'+(i?'Public spot feed · 24/7':'Paper API credentials required')+'</small>','option '+(+coins===i&&live?'on':''))).join('')+btn('reset','Reset current portfolio','textLink space'))
}
function logicMode(){
 sheet('Trading mode',(coins?'<a class="option" style="text-decoration:none" href="/autopilot.html">Compare three crypto strategies<small>Open the 24/7 portfolios for the top 100.</small></a>':'')+btn('mode:0','Assisted<small>Review each trade before it changes your portfolio. Replay pauses when a proposal needs approval.</small>','option '+(s.auto?'':'on'))+btn('mode:1','Autopilot<small>Allow automatic virtual trades within your limits. '+(live?'One decision per day while this page is open.':'Press Run auto to process one session every 1.5 seconds.')+'</small>','option '+(s.auto?'on':''))+'<p class="fine">No real money or brokerage orders. You can pause at any time.</p>'+btn('strategy','Edit risk controls','textLink space'))
}
function liveValid(q,cc,now){
 return q?.open&&Object.keys(cc?digital.stocks:archive.stocks).every(t=>{let a=q.quotes?.[t];return a&&Number.isFinite(a.ask)&&Number.isFinite(a.bid)&&Number.isFinite(a.time)&&a.bid>0&&a.ask>=a.bid&&now-a.time<(cc?120000:60000)&&now-a.time>=-5000})
}
function ready(){return !!(live&&current&&liveValid(current,coins,Date.now())&&Date.now()-current.now<35000&&date(s.i)===new Date().toISOString().slice(0,10))}
async function fetchFeed(c,history){
 const r=await fetch('/api/market?asset='+(c?'crypto':'stocks')+'&kind='+(history?'history':'quotes'),{headers:!c&&access?{'x-strata-access':access}:{},cache:'no-store',signal:AbortSignal.timeout(11500)});
 const v=await r.json();if(v.error)throw Error(v.error);return v
}
async function connect(c){
 stop();let id=++session;clearTimeout(feedTick);
 sheet('Checking '+(c?'Kraken':'Alpaca IEX'),'<p>Checking market hours, bid and ask prices, and quote times…</p>');
 try{
   let q=await fetchFeed(c,false);if(id!==session||!modal.open)return;
   if(!q.open && !c){
     const history=await fetchFeed(false,true);
     if(id!==session||!modal.open)return;
     const next=q.nextOpen?new Date(q.nextOpen).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}):'Not available';
     const closes=Object.keys(archive.stocks).map(t=>detail(t,money(history.stocks[t].at(-1)[1]))).join('');
     sheet('US market closed','<div class="box"><h3>Alpaca IEX connected</h3><p>Paper credentials verified. Live trading decisions are paused until the market reopens.</p></div><div class="space">'+detail('Next open',next)+'</div><h3 class="space">IEX closes · '+fmt(history.dates.at(-1))+'</h3><p class="fine">Last available completed daily bars from IEX. These are not live quotes.</p>'+closes+btn('feed:0','Check again','btn primary wide space')+btn('pick:0','Use historical replay','btn wide space'));
     return
   }
   if(!q.open)throw Error('closed');
   if(!liveValid(q,c,Date.now()))throw Error('stale');
   let d=await fetchFeed(c,true);if(id!==session||!modal.open)return;
   if(!liveValid(q,c,Date.now()))throw Error('stale');
   d.dates.push(new Date(q.now).toISOString().slice(0,10));
   for(let [t,arr] of Object.entries(d.stocks)){let m=(q.quotes[t].bid+q.quotes[t].ask)/2;arr.push([m,m])}
   if(c)access='';switchData(c,d);current=q;s=saved()||fresh(100000,false,d.dates.length-1);s.i=d.dates.length-1;s.auto=false;
   s.start=s.start||s.points[0].day;tab='Overview';range='All';modal.close();updateLive(q)
 }catch(e){
   if(id!==session||!modal.open)return;
   if(e.message==='credentials'){
     sheet('Check Alpaca credentials','<p>Alpaca denied access to the market clock or IEX data. Verify the paper keys and data access in the Alpaca dashboard, then update your server credentials and redeploy.</p>'+btn('feed:0','Try again','btn primary wide space')+btn('pick:0','Use historical replay','btn wide space'));return
   }
   if(e.message==='locked'){
    const denied=Boolean(access);access='';
    sheet('Private US feed','<form id="unlock">'+(denied?'<p role="alert" class="neg">The access code was not accepted. Try again.</p>':'')+'<label>Strata access code<input type="password" name="code" autocomplete="off" required></label><p class="fine">Only enter your Strata access code here. Never enter a broker key.</p><button class="btn primary wide space">Connect</button></form>');
    $('unlock').onsubmit=e=>{e.preventDefault();access=$('unlock').code.value;connect(false)};return
   }
   let title={setup:'US feed setup',stale:'Quotes are stale',closed:'Market closed',signin:'Sign in required'}[e.message]||'Feed unavailable';
   sheet(title,(e.message==='setup'?'<p>US live prices require Alpaca paper account credentials. This deployment has no private feed configured.</p><p class="caption">Create a <a target="_blank" rel="noopener noreferrer" href="https://app.alpaca.markets/account/login">paper account</a>. The owner can configure the two paper API keys and a private access code in Vercel, then redeploy. Never paste keys into chat. The IEX feed covers one venue.</p>':'<p>Fresh quotes and daily history could not be confirmed. No trade was placed. Try again later or use historical replay.</p>')+btn('pick:'+Number(c),'Use historical replay','btn primary wide space')+btn('feed:'+Number(c),'Retry connection','btn wide space'))
 }finally{if(live&&id===session)schedule()}
}
function schedule(){clearTimeout(feedTick);feedTick=setTimeout(refresh,15000)}
function updateLive(q){
 current=q;feedStatus=ready()?'Quotes at '+new Date(q.now).toLocaleTimeString('en-US'):'Paused · stale or closed';
 if(ready()){
  for(let t of Object.keys(data.stocks))data.stocks[t][s.i][1]=(q.quotes[t].ask+q.quotes[t].bid)/2;
  if(s.auto&&!document.hidden&&!modal.open&&s.decided!==date(s.i))doLive(ideas(s)[0],'Autopilot');
  markLive();save()
 }
 if(tab!=='Strategy')render();schedule()
}
function markLive(){let day=date(s.i),p={day,v:worth(s),b:px(bench,s.i)};if(s.points.at(-1).day===day){
   const before=s.points.pop();
   if(!s.points.length){p.baseIndex=before.baseIndex||before.b;p.baseline=before.baseline||s.cap}
  }s.points.push(p)}
async function refresh(){
 if(!live)return;if(document.hidden){schedule();return}
 const id=session;
 try{let q=await fetchFeed(coins,false);if(id!==session)return;if(date(s.i)!==new Date().toISOString().slice(0,10)){current=null;feedStatus='New day · reconnect';s.auto=false;render();return}updateLive(q)}
 catch{if(id===session){current=null;feedStatus='Paused · feed offline';if(tab!=='Strategy')render();schedule()}}
}
function doLive(p,src){
 if(!ready()||s.decided===date(s.i))return;
 if(p?.q)execute(s,p,current.quotes[p.t][p.q>0?'ask':'bid'],src,date(s.i));
 else s.log.unshift({day:date(s.i),source:src,act:p?'Held cash & positions':'Skipped',why:p?.why||'No trade taken.'});
 s.decided=date(s.i);markLive();save()
}
let reviewed;
function decide(yes){
 stop();let p=opportunity;
 if(live){
   if(!ready()||s.decided===date(s.i)||yes&&(reviewed?.q!==p?.q||reviewed?.t!==p?.t||Math.abs(p.price/reviewed.price-1)>.002)){tell('Quote or proposal changed. Review it again.');render();return}
   doLive(yes?p:null,'Assisted')
 }else if(!isEnd())advance(s,yes?p:p?.q?{...p,q:0}:null,'Assisted');
 save();render();const a=s.log[0];tell(a.act+(a.t?' '+a.t:'')+(a.q?' at '+money(a.price):'')+' · '+fmt(a.day))
}
function tick(){
 if(!running||live||document.hidden){stop();render();return}
 if(isEnd()){stop();render();stats();return}
 if(!s.auto&&opportunity?.q){stop();render();reviewed=opportunity;review();return}
 advance(s,opportunity?.q?opportunity:null,s.auto?'Autopilot':'Assisted');save();render();timer=setTimeout(tick,1500)
}
function exportLog(){
 let fields=['day','act','t','q','price','realized','source','why'],csv=[fields.join(','),...s.log.map(a=>fields.map(k=>JSON.stringify(a[k]??'')).join(','))].join('\r\n');
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='Strata-'+(coins?'crypto':'stocks')+'-'+date(s.i)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
document.addEventListener('click',e=>{
 if(e.target===modal&& !modal.querySelector('.modal').contains(e.target)){modal.close();return}
 let el=e.target.closest('[data-do]');if(!el)return;
 let [k,v]=el.dataset.do.split(':');if(modal.open)modal.close();
 if(k==='theme'){let dark=document.body.classList.toggle('dark');try{localStorage.setItem('strata-theme',dark?'dark':'light')}catch{}render()}
 if(k==='tab'||k==='strategy'){stop();tab=v||'Strategy';render();window.scrollTo(0,0)}
 if(k==='range'){range=v;render();if(!matchMedia('(prefers-reduced-motion:reduce)').matches)$('chart').animate([{opacity:.2,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:245,easing:'ease-out'})}
 if(k==='compare'){compare=!compare;render()}
 if(k==='calendar'){
   if(live)accountPicker();
   else sheet('Replay timeline',detail('Current session',fmt(date(s.i)))+detail('Final session',fmt(date(data.dates.length-1)))+detail('Sessions left',data.dates.length-1-s.i)+'<p class="caption space">Step through one session at a time, or run Autopilot from the dashboard. Reset to choose a different start date.</p>'+(!isEnd()?btn(opportunity?.q?'review':'step',opportunity?.q?'Review next trade':'Next session','btn primary wide space'):'')+btn('reset','New replay','btn wide space')+btn('switch','Change account or feed','textLink space'))
 }
 if(k==='switch')accountPicker();
 if(k==='pick'||k==='replay')switchReplay(v==null?coins:v==='1');
 if(k==='feed'||k==='connect')connect(v==null?coins:v==='1');
 if(k==='refresh')refresh();
 if(k==='results')stats();
 if(k==='download')exportLog();
 if(k==='review'){reviewed=opportunity;review()}
 if(k==='reset')reset();
 if(k==='model')model();
 if(k==='mode'){
   if(v==null)logicMode();else{s.auto=v==='1';save();render();tell(s.auto?(live?'Autopilot enabled for the next quote':'Autopilot ready. Select Run auto to begin.'):'Approval required for each trade')}
 }
 if(k==='play'&&!live){if(running){stop();render()}else{running=true;tick()}}
 if(['skip','step','approve'].includes(k))decide(k==='approve');
 if(k==='alerts')sheet('Notifications',isEnd()?'<p>Replay complete.</p>':opportunity?.q&&(!live||ready()&&s.decided!==date(s.i))?'<h3>'+opportunity.act+' '+opportunity.t+'</h3><p class="caption space">'+opportunity.why+'</p>'+btn('review','Review trade','btn primary wide space'):'<p>No pending proposals.</p>');
 if(k==='account')sheet('Paper account',detail('Account',marketName())+detail('Prices',live?source():'Historical replay')+detail('Starting cash',money(s.cap))+'<p class="fine space">Virtual funds only. Saved locally in this browser. Other devices maintain separate balances.</p>'+btn('switch','Switch account','btn wide space')+btn('reset','Reset account','btn wide space')+btn('model','Data & methodology','textLink space'));
 if(k==='asset'){let lot=s.lots[v],pr=px(v,s.i);sheet(names[v],'<div class="between">'+stock(v)+spark(v)+'</div><div class="space">'+detail('Price · '+fmt(date(s.i)),money(pr))+detail('Session change',col(ret(v,s.i,1)))+detail('20-session return',col(ret(v,s.i,20)))+(lot?detail('Units',lot.q)+detail('Average cost',money(lot.cost))+detail('Position value',money(lot.q*pr))+detail('Unrealized profit / loss',col(pr-lot.cost,cash((pr-lot.cost)*lot.q))):'<p class="caption space">No open position.</p>')+'</div>'+(opportunity?.t===v&&opportunity.q&&(!live||ready()&&s.decided!==date(s.i))?btn('review','Review proposal','btn primary wide space'):''))}
 if(k==='log'){let a=s.log[+v];sheet(a.act+' '+(a.t||''),detail('Date',fmt(a.day))+detail('Source',a.source||'Starter basket')+(a.q?detail('Quantity',Math.abs(a.q))+detail('Fill price',money(a.price)):'')+(a.realized!=null?detail('Realized result',col(a.realized,cash(a.realized))):'')+'<p class="caption space">'+a.why+'</p>')}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if($('go'))$('go').innerHTML=runButton()}else if(live)refresh()});
try{if(localStorage.getItem('strata-theme')==='dark')document.body.classList.add('dark')}catch{}
const deepLink=new URLSearchParams(location.search);
switchReplay(deepLink.get('market')==='crypto');
if(deepLink.get('feed')==='live')connect(coins);
