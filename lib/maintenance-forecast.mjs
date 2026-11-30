// Forecast under constant assumed exposure; inspection estimates may be
// substituted for true condition. No implicit access to hidden asset state.
export function forecastMaintenance({assets,horizon=30,leadTime=0}){
 const unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(assets)||assets.length>100000||!Number.isFinite(horizon)||horizon<0||horizon>1e9||!Number.isFinite(leadTime)||leadTime<0||leadTime>1e9)throw Error("invalid forecast");
 const seen=new Set(),results=[];
 for(const a of assets){
  if(!a||typeof a.id!=="string"||!a.id||seen.has(a.id)||!unit(a.condition)||!unit(a.failure)||!unit(a.service)||!unit(a.target)||a.failure>a.service||a.service>a.target||!Number.isFinite(a.hazard)||a.hazard<0||a.hazard>1e6||!Number.isFinite(a.repairGain)||a.repairGain<=0||a.repairGain>1)throw Error("invalid forecast asset");
  seen.add(a.id);
  const time=threshold=>a.condition<=threshold?0:a.hazard===0||threshold===0?null:Math.log(a.condition/threshold)/a.hazard;
  const serviceAt=time(a.service),failureAt=time(a.failure),projected=a.condition*Math.exp(-a.hazard*horizon),atLead=a.condition*Math.exp(-a.hazard*leadTime);
  const due=serviceAt!==null&&serviceAt<=horizon+leadTime,urgent=failureAt!==null&&failureAt<=leadTime;
  const batches=due?Math.ceil(Math.max(0,a.target-atLead)/a.repairGain-1e-12):0;
  if(!Number.isSafeInteger(batches))throw Error("forecast batch overflow");
  results.push({id:a.id,serviceAt,failureAt,projected,atLead,due,urgent,batches:Math.max(0,batches)});
 }
 results.sort((a,b)=>Number(b.urgent)-Number(a.urgent)||(a.serviceAt??Infinity)-(b.serviceAt??Infinity)||(a.id<b.id?-1:a.id>b.id?1:0));
 return results;
}
