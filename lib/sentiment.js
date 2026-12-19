// Daily Bitcoin sentiment has limited influence. It can only reduce position size.
// https://alternative.me/crypto/fear-and-greed-index/
const hour=3600000;
export function parseSentiment(response,now){
 const row=response?.data?.[0],at=Number(row?.timestamp)*1000;
 if(!/^\d{1,3}$/.test(String(row?.value))||+row.value>100||
    !Number.isSafeInteger(at)||at>now||now-at>=36*hour)throw Error('invalid sentiment');
 return {at,value:+row.value,checked:now}
}
export async function mood(previous,now,read=fetch){
 const usable=previous?.at<=now&&now-previous.at<36*hour;
 if(usable&&previous.checked<=now&&now-previous.checked<hour)return previous;
 try{
  const r=await read('https://api.alternative.me/fng/?limit=1&format=json',
    {redirect:'error',cache:'no-store',signal:AbortSignal.timeout(3800)});
  if(!r.ok)throw Error('sentiment');
  const current=parseSentiment(await r.json(),now);
  if(usable&&current.at<previous.at)return previous;
  return current
 }catch{return usable?previous:null}
}
export const reducedRisk=reading=>!reading||reading.value<=20||reading.value>=80;

