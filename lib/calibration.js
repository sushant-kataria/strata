// Return units are percentage points. No order state or future data enters predict().
export const modes=['Trend','Range','Breakout'];
export const round=x=>+x.toFixed(5);
const limit=(x,max)=>Math.max(-max,Math.min(max,x));
const features=(raw,setup)=>[1,limit(raw+.5,2)/2,setup?1:0];
export const fresh=()=>({weights:[0,0,0],n:0});
export function predict(model,raw,setup){
 const x=features(raw,setup);
 return round(raw+limit(model.weights.reduce((n,w,i)=>n+w*x[i],0),.5))
}
// Discounted, regularized online gradient update with clipped residuals.
// Grade the prediction stored at decision time separately from fitting this observation.
export function fit(model,raw,setup,actual){
 if(![raw,actual].every(Number.isFinite))throw Error('invalid calibration sample');
 const x=features(raw,setup),err=limit(actual-predict(model,raw,setup),2);
 const rate=.064/(1+x.reduce((s,v)=>s+v*v,0));
 model.weights=model.weights.map((w,i)=>round(limit(w*.993+rate*x[i]*err,.5)));
 model.n++;
 return model
}
