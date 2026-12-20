const points=x=>Number.isFinite(x)?x.toFixed(3)+' pp':'—';
function learningSummary(full=false){
 const l=s.learning;
 if(!l)return '<section class="card in post gap"><h2>Learning journal</h2><p>Waiting for the first scheduled scan with decision tracking.</p></section>';
 const active=l.models.filter(m=>m.active).length;
 return `<section class="card in post gap learn"><div class="between"><h2>Learning journal</h2>${full?link('overview','Back to overview'):link('learning','Inspect decisions →')}</div>
 <div class="learnFacts">${[['Forecasts logged',l.total],['Awaiting 4h price',l.waiting],['Live updates',l.trained],['Corrections in use',active+' / 3']].map(([label,n])=>'<span><small>'+label+'</small><strong>'+n+'</strong></span>').join('')}</div>
 <p>${!s.enabled?'Paused. No new outcomes are recorded.':active?'Validated models adjust their forecasts automatically. Other models are still being tested.':'Original forecasts guide trades while corrections are tested against live prices.'} ${l.queue} pending training samples · ${l.expired} missing outcomes · Since ${stamp(l.started)}</p></section>`
}
function journalBlock(titleText,rows,key,emptyText){
 return `<section class="card gap analysisCard">${title(titleText)}${rows.map(r=>`<details class="postrow lesson" data-key="${key}-${r.id}-${r.t}">
 <summary><span>${r.bought?'Buy':'Skip'}</span><b>${esc(r.symbol)}</b><small>${stamp(r.t)}</small><span>${r.actual!=null?delta(r.actual):r.status?'Expired':delta(r.used)}</span></summary><div>
 <p>${esc(r.reason)} · ${esc(r.regime)} market · ${esc(r.mode)} · ${esc(r.candle)} · ${esc(r.setup||'No setup')}</p>
 ${detail('Entry quote',livePrice(r.price))}${detail('Original forecast',delta(r.raw))}${detail('Trial forecast · update '+r.revision,delta(r.trial))}
 ${detail(r.learned?'Used learned forecast':'Used original forecast',delta(r.used))}
 ${r.actual!=null?detail('4h return after costs',delta(r.actual))+detail('Later quote · '+stamp(r.end),livePrice(r.mark))+detail('Forecast missed by',points(Math.abs(r.used-r.actual)))+detail('More accurate',Math.abs(r.trial-r.actual)===Math.abs(r.raw-r.actual)?'Tie':Math.abs(r.trial-r.actual)<Math.abs(r.raw-r.actual)?'Trial':'Original'):detail('Check due',stamp(r.t+14400000))}
 <p>${r.status==='Missed price'?'No fresh price within the measurement window. Excluded from training.':r.status==='Learned'?'Used once to update the '+esc(r.mode)+' model.':r.sample?'Queued for training if a fresh price arrives.':'Overlaps another decision on the same coin. Excluded from training.'}</p>
 ${chartJump(r.symbol,'Price chart',3.1)}</div></details>`).join('')||'<div class="empty">'+emptyText+'</div>'}</section>`
}
function learningPage(){
 const l=s.learning;
 if(!l)return learningSummary(true);
 const prior=l.training;
 return learningSummary(true)+`<div class="learnModels gap">${l.models.map(m=>`<section class="card in post">
 <div class="between"><h2>${esc(m.mode)}</h2><span class="tag ${m.active?'pos':''}">${m.active?'In use':m.ready?'Original active':'Testing'}</span></div>
 <p>${m.updates} live updates · ${m.n} validation samples</p>
 ${detail('Original error',points(m.base))}${detail('Trial error',points(m.trial))}${detail('Chart setups',m.setups+' / 4 needed')}${detail('Closed positions',m.closed)}${detail('Mean realized return',delta(m.returnPct))}${detail('Extra size reduction',m.size<1?'50%':'None')}
 </section>`).join('')}</div>
 <section class="card in post gap"><h2>How the model changes</h2>
 <p>Every fresh, priced finalist gets a four-hour check, even when the strategy skips it. The simulation measures a hypothetical hold after 0.25% costs each way. Stops and early sales can give the portfolio a different result. Overlapping forecasts for one coin count once, with purchases taking priority.</p>
 <p>Each update adjusts the model’s bias, its response to the original estimate and its response to a confirmed setup. Error is the average absolute gap in percentage points (pp). Lower is better.</p>
 <p>To affect trades, the trial must reduce error by more than 2% across at least 12 live samples, three coins and three four-hour time windows, with no worse error across at least four setups. It returns to the original forecast if it fails these checks. Only the latest 48 samples per model within 30 days count.</p>
 <p>Corrections are capped at ±0.50 percentage points. Original entry rules still apply. After at least four closed positions, a negative mean over the last eight halves that model’s allocation until it recovers.</p>
 ${prior?`<p><b>Historical training</b> · ${prior.n} examples from Kraken candles across 24 coins. On ${prior.test.n} later examples, error was ${points(prior.test.base)} originally and ${points(prior.test.trial)} with correction. Historical results cannot activate a model.</p>`:''}
 ${l.changes.map(x=>detail(stamp(x.time)+' · '+esc(x.mode),esc(x.what))).join('')}</section>`+
 journalBlock('Training history · 4h return',l.lessons,'fit','The first training results appear after four hours.')+
 journalBlock('Pending decisions · forecast',l.pending,'wait','No priced decisions waiting.')+
 journalBlock('Recent decisions · 4h return',l.recent,'done','No completed checks yet.')
}
