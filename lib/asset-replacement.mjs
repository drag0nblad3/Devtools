// Compare explicitly supplied keep, repair, and replace alternatives over
// a finite horizon. No stochastic reliability claim; consumer owns forecasts.
export function compareAssetAlternatives({alternatives,discount=0,horizon=20}){
 if(!Array.isArray(alternatives)||alternatives.length>10000||!Number.isFinite(discount)||discount<0||discount>1||!Number.isInteger(horizon)||horizon<1||horizon>1000)throw Error("invalid replacement analysis");
 const seen=new Set(),ranked=[];
 for(const a of alternatives){
  if(!a||typeof a.id!=="string"||!a.id||seen.has(a.id)||!["keep","repair","replace","upgrade"].includes(a.kind)||!Number.isFinite(a.capital)||a.capital<0||a.capital>1e12||!Number.isFinite(a.salvage??0)||(a.salvage??0)<0||!Array.isArray(a.periods)||a.periods.length!==horizon||typeof(a.feasible??true)!=="boolean")throw Error("invalid alternative");
  seen.add(a.id);let cost=a.capital,benefit=0,factor=1;
  for(const p of a.periods){if(!p||!["maintenance","operation","failure","service"].every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1e12))throw Error("invalid alternative period");factor/=1+discount;cost+=(p.maintenance+p.operation+p.failure)*factor;benefit+=p.service*factor}
  benefit+=(a.salvage??0)*factor;if(!Number.isFinite(benefit))throw Error("benefit overflow");if(a.feasible!==false)ranked.push({id:a.id,kind:a.kind,cost,benefit,net:benefit-cost});
 }
 return ranked.sort((a,b)=>b.net-a.net||(a.id<b.id?-1:a.id>b.id?1:0));
}
