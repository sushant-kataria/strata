const names={BTC:'Bitcoin',ETH:'Ethereum',SOL:'Solana',LTC:'Litecoin',BCH:'Bitcoin Cash',AVAX:'Avalanche',NVDA:'NVIDIA',AAPL:'Apple',MSFT:'Microsoft',GOOGL:'Alphabet',AMZN:'Amazon',META:'Meta Platforms',TSLA:'Tesla',AMD:'Advanced Micro Devices',SPY:'SPDR S&P 500 ETF'};
const money=(n,d=2)=>'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}),sg=n=>n<0?'−':'+',pct=n=>sg(n)+Math.abs(100*n).toFixed(2)+'%',cash=n=>sg(n)+money(n),sum=a=>a.reduce((z,v)=>z+v,0),avg=a=>sum(a)/a.length,round=n=>Math.round(n*100)/100;
let data=archive,coins=false,live=false,bench='SPY',universe=Object.keys(archive.stocks).slice(0,-1);
const units=v=>coins?Math.floor(v*1e6)/1e6:Math.floor(v);
function switchData(crypto,feed=null){
  coins=crypto;live=!!feed;bench=coins?'BTC':'SPY';data=feed||(coins?digital:archive);
  universe=Object.keys(coins?digital.stocks:archive.stocks).filter(t=>t!=='SPY');
}
const date=i=>data.dates[i],px=(t,i)=>data.stocks[t][i][1],ret=(t,i,n)=>px(t,i)/px(t,i-n)-1,worth=(s,i=s.i)=>round(s.cash+sum(universe.map(t=>(s.lots[t]?.q||0)*px(t,i))));
function fresh(cap=100000,seed=true,i=coins?289:312){
 const s={cap,i,start:date(i),cash:cap,lots:{},log:[],points:[],auto:false,limit:20,stop:12,reserve:10,size:4,decided:'',seed};
 const first=seed?(coins?95:125):i;
 if(seed) (coins?[16,16,13,12,10,8]:[15,15,12,12,12,8,0,6]).forEach((w,j)=>{
   let t=universe[j],price=px(t,first),q=units(cap*w/100/price);
   if(q){s.lots[t]={q,cost:price};s.cash=round(s.cash-price*q);s.log.unshift({day:date(first),t,q,price,act:'Opening position',why:'Example basket at the closing price. Predates model decisions.'})}
 });
 for(let k=first;k<=i;k++)s.points.push({day:date(k),v:worth(s,k),b:px(bench,k)});
 return s
}
function factors(t,i){
 let a=Array.from({length:10},(_,k)=>ret(t,i-k,1)),mu=avg(a);
 return [ret(t,i,5)/.05,ret(t,i,20)/.10,(ret(t,i,10)-ret(bench,i,10))/.07,Math.sqrt(avg(a.map(x=>(x-mu)**2)))/.02]
}
function ideas(s){
 let i=s.i,total=worth(s),training=[];
 for(let j=Math.max(i-120,20);j<=i-5;j++)for(let a of universe)training.push({f:factors(a,j),y:ret(a,j+5,5)});
 return universe.map(t=>{
   let f=factors(t,i),past=training.map(r=>({d:sum(r.f.map((v,k)=>(v-f[k])**2)),y:r.y})).sort((a,b)=>a.d-b.d).slice(0,25).map(a=>a.y);
   let up=past.filter(y=>y>0).length,mean=avg(past),mom=ret(t,i,20),r=ret(t,i,10)-ret(bench,i,10),price=px(t,i),lot=s.lots[t],held=lot?.q||0,w=held*price/total,loss=lot?price/lot.cost-1:0;
   let q=0,priority=0,act='Hold',why='',risk='',score=up/25-.5+Math.max(-.15,Math.min(.15,mom))+Math.max(-.1,Math.min(.1,r));
   if(held&&loss<=-s.stop/100){act='Exit';q=-held;priority=10-loss;why='The position is down '+pct(loss).slice(1)+' from cost, beyond your '+s.stop+'% exit threshold.';risk='A rebound after the exit would be missed. A price gap can deepen the loss.'}
   else if(held&&w>s.limit/100){act='Trim';q=units(total*(s.limit-2)/100/price)-held;priority=8+w;why='This position makes up '+(w*100).toFixed(1)+'% of your account, above your '+s.limit+'% limit.';risk='Reducing concentration also reduces upside if the asset keeps rising.'}
   else if(held&&score<-.13&&mean<0){q=score<-.32?-held:-(coins?Math.min(held,Math.ceil(held*.33*1e6)/1e6):Math.ceil(held*.33));act=q===-held?'Exit':'Trim';priority=2-score;why=(25-up)+' of 25 similar setups failed to gain over the next five sessions. The average move was '+pct(mean)+'.';risk='Past patterns can reverse. Reducing exposure could miss a recovery.'}
   else if(score>.06&&mean>0&&up>=13){
     q=Math.max(0,units(Math.min(total*s.size*.0098,(total*s.limit/100-held*price)*.98,(s.cash-total*s.reserve/100)*.98)/(price*(coins?1.002:1.0005))));
     if(q*price<1)q=0;
     if(q){act=held?'Add to':'Buy';priority=1+score;why=up+' of 25 similar setups gained over the next five sessions, averaging '+pct(mean)+' across all 25.';risk='The weakest match lost '+pct(Math.abs(Math.min(0,...past))).slice(1)+'. A new loss could be larger.'}
   }
   q=+q.toFixed(6);return {act,t,q,priority,why,risk,mean,up,mom,r,price,w,pool:training.length,loss}
 }).sort((a,b)=>b.priority-a.priority)
}
function execute(s,p,quote,source,day){
 let {q,t,act,why}=p,lot=s.lots[t]||{q:0,cost:0},price=+(quote*(1+Math.sign(q)*(coins?.002:.0005))).toFixed(coins?5:2),amount=round(price*q);
 let entry={day,source,t,act,q,price,why,signal:p.price};
 if(q>0&&(amount>worth(s)*s.size/100+0.005||s.cash-amount<worth(s)*s.reserve/100||(lot.q+q)*price>worth(s)*s.limit/100)||lot.q+q<0||!Number.isFinite(price)||price<=0){
   entry.act='Cancelled';entry.why='Fill price or size failed the cash or exposure check.';entry.q=0;
 }else{
   s.cash=round(s.cash-amount);
   if(q>0)lot.cost=(lot.cost*lot.q+amount)/(lot.q+q);
   else entry.realized=round((price-lot.cost)*-q);
   lot.q=+(lot.q+q).toFixed(6);if(lot.q)s.lots[t]=lot;else delete s.lots[t];
 }
 s.log.unshift(entry);return entry
}
function advance(s,p,source){
 if(s.i>=data.dates.length-1)return;
 const day=date(s.i+1);
 if(p?.q)execute(s,p,data.stocks[p.t][s.i+1][0],source,day);
 else s.log.unshift({day:date(s.i),act:p?'Skipped':'Held cash & positions',t:p?.t,why:p?.why||'No eligible trade met the strategy rules.',source});
 s.i++;
 s.points.push({day,v:worth(s),b:px(bench,s.i)});
}
