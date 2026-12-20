let books,selected=Number(new URLSearchParams(location.search).get('version'));
if(![2,3,3.1].includes(selected))selected=3.1;
const choose=()=>selected===3.1?books.adaptive:selected===3?books.three:books;
const source=(url,name)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+name+' ↗</a>';
const sentimentLink=()=>source('https://alternative.me/crypto/fear-and-greed-index/','Alternative.me');
const originalLines=[{name:'AI 3.0',color:'#296bff',i:2},{name:'AI 2.0',color:'#9461e9',i:1},{name:'Bitcoin',color:'#e79421',i:3}];
function common(){
 const lines=selected===3.1?[{name:'AI 3.1',color:'#10a883',i:4},...originalLines]:originalLines;
 const rows=(selected===3.1?books.race:books.comparison)?.points||[];
 const header='<div class="between"><h2>Head to head</h2><button class="textLink" id="method">How it works</button></div>';
 if(!rows.length)return '<section class="card in">'+header+'<div class="empty">Waiting for the first joint valuation.</div></section>';
 const last=rows.at(-1),first=rows[0],all=rows.flatMap(r=>r.slice(1));
 const lo=Math.min(-.005,...all),hi=Math.max(.005,...all);
 const y=v=>+(12+146*(hi-v)/(hi-lo)).toFixed(2);
 const x=r=>+(600*(r[0]-first[0])/Math.max(1,last[0]-first[0])).toFixed(2);
 const ret=v=>Math.abs(v)<.00001?'0.00%':(v>0?'+':'−')+Math.abs(v).toFixed(Math.abs(v)<.01?3:2)+'%';
 const figures=r=>lines.map(l=>`<div><small><i style="background:${l.color}"></i>${l.name}</small><strong>${ret(r[l.i])}</strong></div>`).join('');
 const plot=lines.slice().reverse().map(l=>`<path d="${rows.map((r,i)=>(i?'L':'M')+x(r)+' '+y(r[l.i])).join(' ')}" fill="none" stroke="${l.color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" ${l.i===3?'stroke-dasharray="5 5"':''}/> <circle cx="${x(last)}" cy="${y(last[l.i])}" r="3.6" fill="${l.color}"/>`).join('');
 common.bindChart=()=>{
  const chart=$('sharedPlot');if(!chart)return;
  const display=r=>{
   $('jointFigures').innerHTML=figures(r);$('asof').textContent=stamp(r[0]);
   $('guide').style.left=(x(r)/6)+'%';$('guide').hidden=r===last;
  };
  chart.onpointermove=chart.onpointerdown=e=>{
   const rect=chart.getBoundingClientRect(),d=(e.clientX-rect.left)/rect.width*600;
   display(rows.reduce((a,b)=>Math.abs(x(a)-d)<Math.abs(x(b)-d)?a:b))
  };
  chart.onpointerleave=chart.onpointercancel=()=>display(last);
  $('scrub').oninput=e=>display(rows[+e.target.value]);
  $('scrub').onblur=()=>{$('scrub').value=rows.length-1;display(last)}
 };
 return `<section class="card in match">${header}<div class="returns ${selected===3.1?'quad':''}" id="jointFigures">${figures(last)}</div>
 <div id="sharedPlot"><svg viewBox="0 0 600 170" preserveAspectRatio="none" aria-label="Cumulative paper returns and Bitcoin over the same time window" role="img">
 <path d="M0 12H600 M0 85H600 M0 158H600" stroke="#8898ac38" stroke-dasharray="3 5"/><path d="M0 ${y(0)}H600" stroke="#8898ac88"/>${plot}</svg><div id="guide" hidden></div>
 <input type="range" id="scrub" min="0" max="${rows.length-1}" value="${rows.length-1}" aria-label="Inspect comparison by observation"></div>
 <div class="between"><small>From ${stamp(first[0])}</small><small id="asof">${stamp(last[0])}</small></div>
 <div class="fine compareFooter">${rows.length===1?'First common valuation recorded. Lines appear after the next joint scan.':Date.now()-last[0]>12*60000?'Comparison on hold until all portfolios have fresh prices.':'Same start time · Trading costs included · Bitcoin price return'}</div></section>`
}
function explain(){
 const c=selected===3.1?books.race:books.comparison;
 sheet('How returns are compared','<p>The paper accounts started with $100,000 at different times. This chart sets each to 0% at the start of their shared period, then values them on the same CoinLore quotes. Your account balance includes earlier activity.</p>'+
 (c?detail('Shared start',stamp(c.points[0][0]))+(c.base[3]?detail('AI 3.1 starting value',dollars(c.base[3])):'')+detail('AI 3.0 starting value',dollars(c.base[1]))+detail('AI 2.0 starting value',dollars(c.base[0]))+detail('Bitcoin price at start',dollars(c.base[2]))+detail('Latest common mark',stamp(c.points.at(-1)[0])):'')+
 '<p class="space">AI returns include simulated costs of 0.25% per side. Bitcoin tracks the USD price with no trading fees. Between 2.0 decisions, its holdings are revalued for this chart only. Paused accounts or missing prices can delay the chart. Older observations are sampled less frequently.</p>')
}
function climate(){
 const a=selected===3.1?books.adaptive:books.three,b=a.board.find(c=>c.symbol==='BTC'),m=a.sentiment;
 const valid=m&&Date.now()-m.at<36*3600000;
 return `<section class="card in sentiment"><div class="between"><h2>Market pulse</h2><button class="textLink" data-view="rules" data-book="${a.v}">${a.v.toFixed(1)} rules</button></div>
 <div class="pulseGrid">
 <div><small>Market regime</small><strong>${esc(a.regime)}</strong><small>BTC 24h ${delta(b?.d)}</small></div>
 <div><small>Positive over 24h</small><strong>${a.eligible!=null?a.advancing+' / '+a.eligible:'—'}</strong><small>Eligible coins · CoinLore</small></div>
 <div><small>BTC Fear &amp; Greed</small><strong>${valid?m.value+' / 100':'Unavailable'}</strong><small>${sentimentLink()} ${valid?stamp(m.at).split(',')[0]:''}</small></div>
 <div><small>${a.v.toFixed(1)} entry risk</small><strong>${a.v===3.1?(a.entryBlock?'Blocked':a.reduced||a.regime==='Cautious'?'Reduced':'Per model'):a.regime==='Bear'||a.eligible<20?'Blocked':a.reduced?'Half size':a.reduced===false?'Standard':'Pending'}</strong><small>${a.tested||0} finalists checked · ${stamp(a.lastScan,true)}</small></div>
 </div></section>`
}
function rules3(){
 return `<div class="rules"><section class="card in"><h2>Top 100 screen</h2>
 ${detail('Last market snapshot',stamp(s.marketTime))}${detail('Eligible after filters',s.eligible??'—')}${detail('Kraken histories checked',s.tested+' / '+(s.shortlisted||0))}${detail('Successful scans',s.scans)}
 <p class="space">Every five minutes, Strata reads ${source('https://www.coinlore.com/cryptocurrency-data-api','CoinLore ranks 1–100')} by market cap. It skips likely pegs, wrappers, duplicate symbols, missing data, extreme moves, daily volume below $10M and daily turnover below 0.3% of market cap. See the ${source('https://www.coinlore.com/methodology','pricing methodology')}.</p>
 <p class="space">The screen starts at 50 and adds capped contributions for the hourly move, daily return versus Bitcoin, weekly return and log trading volume. It needs 52 or more, a daily move of 0–10% and an hourly move of −0.8% to +3%. At most six finalists advance. Scores rank coins and do not measure probability.</p>
 <p class="space">${source('https://www.nber.org/papers/w25882','Liu, Tsyvinski &amp; Wu')} studied crypto market, size and momentum factors. Strata’s weights, time windows and cutoffs are experimental. This paper does not validate them. ${source('https://github.com/sushant-kataria/strata/tree/main/lib','View strategy code')}</p></section>
 <section class="card in"><h2>Price confirmation</h2>
 <p class="space">Only completed 15-minute USD candles from ${source('https://docs.kraken.com/api-reference/market-data/get-ohlc-data','Kraken')} qualify. Missing pairs, stale histories and a gap over 1.5% between the last close and the aggregate price block entries.</p>
 <p class="space">The 12-period EMA must exceed the 26-period EMA, MACD histogram must be positive, RSI must be 45–70 and price must be within 2.3 standard deviations above the 20-bar average. Require a pullback recovery or an eight-bar breakout.</p>
 <p class="space">Ridge regression and the 20 nearest historical observations must both forecast a gain. Their average must clear both 0.25% costs plus a 0.15% buffer. Hourly walk-forward checks require three or more qualifying forecasts with a positive mean after costs over up to four days. This short model check cannot establish portfolio performance. ${source('https://github.com/sushant-kataria/strata/blob/main/lib/signals.js','View calculations')}</p></section>
 <section class="card in"><h2>Market pulse</h2>
 ${detail('Market regime',esc(s.regime))}${detail('Eligible coins rising in 24h',s.breadth==null?'—':s.breadth+'%')}
 ${detail('Bitcoin sentiment · '+sentimentLink(),s.sentiment?s.sentiment.value+' / 100':'Unavailable')}
 ${detail('Daily reading as of',stamp(s.sentiment?.at))}
 <p class="space">Block buys if Bitcoin falls 2% in an hour or 4% in a day, fewer than 30% of eligible coins advance, or fewer than 20 qualify. A positive Bitcoin day with at least 55% advancing is bullish unless a block applies. Other markets are sideways.</p>
 <p class="space">The daily Bitcoin Fear &amp; Greed Index can only reduce exposure. Values at or below 20, at or above 80, missing data or readings over 36 hours old halve the sizing limits. This is a Bitcoin-specific risk check. It does not represent sentiment for individual coins.</p></section>
 <section class="card in"><h2>Position limits &amp; exits</h2>
 ${detail('Initial virtual balance','$100,000')}${detail('New positions','1 per 30 min · 6 total')}${detail('Maximum purchase','10% · 5% reduced')}${detail('Cash reserve for buys','25%')}${detail('Risk budget','Bull 0.25% · Sideways 0.15%')}${detail('Entry and exit cost','0.25% each')}
 <p class="space">Size by stop distance, using 2.5 times 14-bar ATR bounded to 1.5–6%. Sell half at 1.5 times initial risk, then tighten the trailing stop. Exit on a stop, loss of top-100 rank, a weak market while underwater, or a 24-hour time limit. After one hour exit if fees are uncovered or hourly momentum drops below −0.5%. Wait six hours before re-entry.</p>
 <p class="space">Checks happen at scan time. Gaps and missed scans can exceed loss limits. Virtual fills use aggregate quotes. No real orders or guaranteed returns.</p></section></div>`
}
