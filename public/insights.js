// Frozen snapshot for an accountable review. Never mix these marks with live results.
const firstReview=[
 {
  "side": "Buy",
  "symbol": "MORPHO",
  "t": 1797678492376,
  "px": 1.7243,
  "impact": 19.95,
  "amount": 8000,
  "why": "Score 92.9 / 100 · 17.47% over 24h · 1.71% over 1h",
  "net": 165.63,
  "one": -1.05,
  "four": -1.12,
  "comment": "The 17.47% daily rise ranked first, but the latest down candle had only 0.23× normal volume. Price fell in the first hour and later recovered. A tight exit could have sacrificed that recovery."
 },
 {
  "side": "Buy",
  "symbol": "UNI",
  "t": 1797678492376,
  "px": 4.4811749999999995,
  "impact": 19.95,
  "amount": 7998.4,
  "why": "Score 89.7 / 100 · 11.18% over 24h · 0.68% over 1h",
  "net": -19.95,
  "one": -1,
  "four": -0.69,
  "comment": "The daily gain masked a down candle. The first hour erased the initial momentum. The latest aggregate quote was back at the pre-cost entry price."
 },
 {
  "side": "Buy",
  "symbol": "PEPE",
  "t": 1797678492376,
  "px": 0.00000401,
  "impact": 19.94,
  "amount": 7996.8,
  "why": "Score 86.8 / 100 · 11.66% over 24h · 0.10% over 1h",
  "net": -19.94,
  "one": -0.48,
  "four": -1.09,
  "comment": "Kraken showed bearish engulfing. Its last close was 5.25% above the rounded aggregate quote. The simulator marked PEPE flat before costs despite movement on Kraken. Block low-precision entries."
 },
 {
  "side": "Buy",
  "symbol": "STRK",
  "t": 1797678720291,
  "px": 0.04633956,
  "impact": 19.94,
  "amount": 7996.64,
  "why": "Score 85.4 / 100 · 11.81% over 24h · 0.42% over 1h",
  "net": null,
  "one": 1.91,
  "four": 1.37,
  "comment": "An upper wick signaled rejection despite a positive 24h score. The initial rise faded. The rank exit closed the position and triggered a second cost."
 },
 {
  "side": "Buy",
  "symbol": "DOGE",
  "t": 1797678720291,
  "px": 0.0506392825,
  "impact": 19.94,
  "amount": 7995.04,
  "why": "Score 84 / 100 · 9.92% over 24h · 1.02% over 1h",
  "net": -105.19,
  "one": -0.77,
  "four": -1.08,
  "comment": "A high-volume up candle and apparent pullback recovery both failed. The next hour reversed. Confirmation alone would not have protected this entry. Limit position size."
 },
 {
  "side": "Buy",
  "symbol": "AERO",
  "t": 1797678720291,
  "px": 0.39703611499999997,
  "impact": 19.93,
  "amount": 7993.45,
  "why": "Score 82.9 / 100 · 11.01% over 24h · 0.36% over 1h",
  "net": 470.22,
  "one": 0.03,
  "four": 0.55,
  "comment": "A strong up day continued after a quiet first hour. This was the biggest winner. A stricter pullback rule could have missed it, so compare the opportunity cost of cash."
 },
 {
  "side": "Buy",
  "symbol": "VIRTUAL",
  "t": 1797679200251,
  "px": 0.3161353675,
  "impact": 19.93,
  "amount": 7990.68,
  "why": "Score 91.8 / 100 · 16.55% over 24h · 1.16% over 1h",
  "net": 13.16,
  "one": 1.02,
  "four": 1.25,
  "comment": "Kraken rose in the next hour, but late entry after a 16.55% rally left little gain on the aggregate mark. The open position gave back most of its peak."
 },
 {
  "side": "Buy",
  "symbol": "ETH",
  "t": 1797679200251,
  "px": 1572.34105,
  "impact": 19.92,
  "amount": 7989.09,
  "why": "Score 80.4 / 100 · 8.84% over 24h · 0.12% over 1h",
  "net": -106.35,
  "one": -0.24,
  "four": -0.28,
  "comment": "A flat hour and a down candle offered little evidence of continuation. The highest recorded aggregate mark never covered entry costs."
 },
 {
  "side": "Buy",
  "symbol": "FIL",
  "t": 1797679200251,
  "px": 0.46824168499999996,
  "impact": 19.92,
  "amount": 7987.5,
  "why": "Score 79.9 / 100 · 10.08% over 24h · -0.41% over 1h",
  "net": -207.53,
  "one": -0.28,
  "four": -0.36,
  "comment": "The hour was already negative and candle volume was just 0.37× normal. Daily strength outweighed both warning signs."
 },
 {
  "side": "Buy",
  "symbol": "TAO",
  "t": 1797679800304,
  "px": 180.6104,
  "impact": 19.92,
  "amount": 7987.15,
  "why": "Score 90.1 / 100 · 13.72% over 24h · 0.43% over 1h",
  "net": -239.26,
  "one": -0.8,
  "four": -0.99,
  "comment": "A genuine volume breakout at RSI 74.85 still reversed. It was the biggest open loss. A breakout is uncertain even with strong volume."
 },
 {
  "side": "Sell",
  "symbol": "STRK",
  "t": 1797696601134,
  "px": 0.04555582500000001,
  "impact": 19.7,
  "amount": 7861.39,
  "why": "Outside the top 100",
  "net": -135.25,
  "one": -0.35,
  "four": -2.28,
  "comment": "The only trigger was dropping outside rank 100. Kraken fell a further 2.28% in four hours and later recovered. Test a 30-minute grace period while keeping protective stops active."
 },
 {
  "side": "Buy",
  "symbol": "WLD",
  "t": 1797696601134,
  "px": 0.259525195,
  "impact": 19.78,
  "amount": 7930.94,
  "why": "Score 95.9 / 100 · 16.68% over 24h · 1.34% over 1h",
  "net": -171.99,
  "one": 0.5,
  "four": 0.15,
  "comment": "The replacement scored 95.9 after a 16.68% rise, but the latest candle closed down on high volume. Only a small early gain followed before the reversal."
 }
];
function postmortem(){
 return `<section class="card in post"><div class="between"><h2>Why the first trades lost money</h2>${link('overview','Back to overview')}</div>
 <p>AI 2.0 · Frozen at 2:20 PM IST on Dec 20, 2026. Values below stay fixed as the simulation continues. All 11 purchases occurred before the nearest-neighbour model had enough training history.</p>
 <div class="trio"><span><small>Price changes</small><strong>−$117.64</strong></span><span><small>Simulated costs</small><strong>−$238.82</strong></span><span><small>Net result</small><strong>−$356.46</strong></span></div>
 <p>AI 2.0 opened ten positions in about 22 minutes. Its daily momentum screen favoured coins that had already gained 8.84–17.47%. Seven of the eleven buys fell over the next hour on Kraken. The account held ten open positions with a combined −$221.21 and had one completed sale at −$135.25. Bitcoin fell 1.32% from the original launch.</p>
 <p>Expand a trade to see the original reason and the hindsight review. Price comparisons use the last completed five-minute Kraken close at the trade time and one and four hours later. Candle observations use completed 15-minute bars. They are separate from the CoinLore execution marks. Times in the rows follow your device.</p></section>
 <section class="card gap analysisCard">${title('All 12 decisions')}${firstReview.map(e=>`<details class="postrow"><summary><span class="${e.side==='Buy'?'pos':'neg'}">${e.side}</span><b>${e.symbol}</b><small>${stamp(e.t)}</small><span>${e.net===null?'See sale':delta(e.net,false)}</span></summary><div>
 ${detail('Simulated price',livePrice(e.px))}${detail('Amount',dollars(e.amount))}${detail('Cost included',dollars(e.impact))}${detail('Kraken move · 1h and 4h',delta(e.one)+' / '+delta(e.four))}
 <p><b>At the time</b> · ${esc(e.why)}</p><p><b>In hindsight</b> · ${esc(e.comment)}</p>${chartJump(e.symbol,'Open trade chart',2)}</div></details>`).join('')}</section>
 <section class="card gap in post"><h2>What the candle tests showed</h2><p>We tested the adaptive signals on about seven days of Kraken candles per asset through Dec 20. Each forecast used only completed earlier data. The comparison enters at the next open and measures four hours later, charging 0.25% each way. Signals on the same asset cannot overlap.</p>
 ${detail('11 purchased coins plus Bitcoin','19 / 43 positive · −0.05% mean') }${detail('12 additional liquid coins','6 / 16 positive · −0.22% mean')}
 <p>Breakouts led the original group. Range reversals led the second. Both groups lost money on average. This checks individual signals, excluding portfolio sizing, early exits and portfolio-wide filters. The samples overlap in calendar time and are too small to establish an advantage.</p>
 ${source('https://github.com/sushant-kataria/strata/blob/main/scripts/replay-signals.js','Test methodology')}</section>`
}
function adaptiveCard(){
 const arr=s.decisions||[];
 return learningSummary()+`<section class="card analysisCard"><div class="sectionTitle between"><h2>Model selection</h2>${link('rules','How switching works')}</div>
 <div class="auditNote">${esc(s.regime)} market · ${s.advancing??0} of ${s.eligible??0} eligible coins rising · ${esc(s.entryBlock||'Entry checks active')} · ${stamp(s.lastScan)}</div>
 <div class="findline listHead"><span>Coin</span><span>Regime</span><span>4h net est.</span><span>Model and decision</span></div>
 ${arr.map(c=>`<div class="findline"><button data-asset="${c.id}" class="sym">${esc(c.symbol)}</button><span>${esc(c.mode||'—')}</span><span>${delta(c.edge)}</span><div><b>${esc(c.model)}</b>${c.learned?' · Learned':''} · ${esc(c.candle||'No history')}${c.trigger?' · '+esc(c.trigger):''}<br>${esc(c.why)} ${chartJump(c.symbol,'Chart')}</div></div>`).join('')||'<div class="empty">No eligible finalists at this scan.</div>'}
 <div class="auditNote bottom">Estimates include 0.25% per side. Signals must clear both model and account limits. Select a symbol for candle data.</div></section>
 <section class="card in post gap"><div class="between"><h2>Forward checks</h2>${link('review','Review first trades')}</div>
 ${Object.entries(s.results).map(([name,r])=>{
 const mean=r.length?r.reduce((n,x)=>n+x,0)/r.length:null;
 const scale=r.length>=8&&mean<=0?'Observe only':r.length<12?'25%':mean>.15?'75%':'50%';
 return detail(name+' · '+r.length+' measured',delta(mean)+' · '+scale)
 }).join('')}
 <p>Average four-hour returns after costs on the latest 24 qualifying signals per model, including those observed while buying is blocked. The percentage beside each result is the share of the standard risk budget. ${s.paper.length} pending · ${s.excluded} missed observations.</p></section>`
}
function rules31(){
 return `<div class="rules"><section class="card in post"><h2>From 100 coins to six candidates</h2>
 <p>Every five minutes, start with the ${source('https://www.coinlore.com/methodology','CoinLore')} top 100. Exclude illiquid and pegged assets, duplicate tickers, prices below $0.0005 and moves beyond 10% daily or 3% hourly. Rank by volume, hourly movement and distance from Bitcoin’s daily return. Check up to three rising and three falling assets, filling spare slots from the rest.</p>
 <p>Use completed ${source('https://docs.kraken.com/api-reference/market-data/get-ohlc-data','Kraken')} 15-minute candles only. Skip missing histories or quotes more than 1.5% from the candle close. Live charts can include a forming candle.</p></section>
 <section class="card in post"><h2>Which model gets a vote?</h2>
 <p><b>Trend · Ridge regression.</b> Look for an uptrend and a recovery near the fast moving average. Fit a linear return model with a penalty on large coefficients.</p>
 <p><b>Range · Kernel regression.</b> Weigh past observations with similar relative strength, band distance and candle position. Require a lower-band recovery with a hammer shape, bullish engulfing or a close above the previous high.</p>
 <p><b>Breakout · Boosted trees.</b> Require a close above the prior 20 highs on at least 1.4 times typical volume near the top of an up candle. Fit ten successive shallow regression trees.</p>
 <p><b>Downtrend · Cash.</b> Skip long entries. These are testable rules, with no guarantee the selected model will perform best.</p></section>
 <section class="card in post"><div class="between"><h2>Forecast quality</h2>${link('learning','Learning journal')}</div>
 <p>Fit each model to up to 465 completed examples of the next four hours. Both the candle estimate and the estimate adjusted for the current quote must clear 0.15% after two 0.25% costs. Signs of exhaustion, weak volume and extreme volatility block entries.</p>
 <p>Record non-overlapping four-hour observations per asset even when market filters block new purchases. After eight measured signals a nonpositive mean puts the model in observation only. Use 25% of the risk budget in the first 12 samples, then 50% or 75% depending on the latest 24 results. Actual trades can differ due to exits. No guarantee of profitability.</p>
 ${link('review','Read the trade review')}</section>
 <section class="card in post"><h2>Exposure and exits</h2>
 <p>Stay in cash for new entries if fewer than 20 coins are eligible, less than 20% advance, or Bitcoin drops 2% hourly or 4% daily. Below 35% breadth or a Bitcoin day under −1%, halve size and skip breakouts. Extreme or missing ${sentimentLink()} Bitcoin sentiment halves size again.</p>
 <p>Limit risk to 0.25% before reductions, with a 9% size cap, at most two positions per model and six overall. Allow one purchase per 30 minutes. Stop opening positions after a 1.5% daily decline measured from UTC midnight.</p>
 <p>Use a 2.4 ATR stop bounded to 1.2–4%. Trim half at 1.5 times initial risk. Raise the stop to cover costs. Exit after four hours if costs are uncovered or momentum fades, after 30 minutes outside the top 100, or at 24 hours. Scans can miss prices and gaps can exceed stops.</p></section></div>`
}

function fillReview(e){
 const reviewed=s.v===2&&firstReview.find(a=>a.t===e.time&&a.symbol===e.symbol&&a.side===e.side);
 if(reviewed)return '<div class="space">'+detail('Kraken move · 1h / 4h',delta(reviewed.one)+' / '+delta(reviewed.four))+'<p>Review from Dec 20 at 2:20 PM IST · '+esc(reviewed.comment)+'</p></div>';
 if(!e.watchFrom)return '';
 const sell=e.side==='Sell';
 let note=sell?'Compared with selling later at the same cost rate. A positive value means selling later would have paid more.':'Hypothetical return if held to each check and sold, including both costs.';
 const show=h=>e['after'+h]!=null?delta(e['after'+h]):Date.now()-e.watchFrom>(60*h+12)*60000?'Missing':'Pending';
 const meta=(e.roundTrip!=null?detail('Closed position including trims',delta(e.roundTrip)):'')+(e.original!=null?detail('Original and trial estimates',delta(e.original)+' / '+delta(e.trial)):'')+(e.model?detail('Model',esc(e.model)):'')+(e.neighbors!=null?detail('25-neighbour estimate',delta(e.neighbors)):'')+(e.signalTime?detail('Candle close',stamp(e.signalTime)):'');
 const n=e.after4;
 if(n!=null)note+=' '+(sell?(n<0?'The sale avoided a further decline.':n>0?'The sale missed a rebound.':'No change at four hours.'):
    (n<=0?'The four-hour price did not cover costs.':'The four-hour price covered costs.'));
 return '<div class="space">'+meta+detail('1h follow-up',show(1))+detail('4h follow-up',show(4))+'<p>'+esc(note)+' CoinLore snapshots within 12 minutes after each checkpoint. Separate from actual P&amp;L.</p></div>'
}
