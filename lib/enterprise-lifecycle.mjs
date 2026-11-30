// Business viability from observed operating history, not an omniscient
// economy. Hysteretic proposals; never silently delete stock or employees.
export function evaluateEnterprises({businesses,policy}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(businesses)||businesses.length>100000||!policy||!qty(policy.distressTicks)||!policy.distressTicks||!qty(policy.expansionTicks)||!policy.expansionTicks||!Number.isFinite(policy.marginThreshold)||policy.marginThreshold<0||!qty(policy.minimumReserve))throw Error("invalid business policy");
 const ids=new Set(),proposals=[];
 const next=businesses.map(b=>{
  if(!b||typeof b.id!=="string"||!b.id||ids.has(b.id)||!qty(b.cash)||!qty(b.revenue)||!qty(b.expenses)||!qty(b.unmetDemand)||!qty(b.badTicks??0)||!qty(b.goodTicks??0)||!["active","distressed","closed"].includes(b.state))throw Error("invalid business");ids.add(b.id);
  const margin=b.revenue-b.expenses,bad=margin<0||b.cash<policy.minimumReserve,good=margin>=policy.marginThreshold&&b.unmetDemand>0&&b.cash>=policy.minimumReserve;
  const badTicks=bad?(b.badTicks??0)+1:0,goodTicks=good?(b.goodTicks??0)+1:0;
  if(!qty(badTicks)||!qty(goodTicks))throw Error("business counter overflow");
  let state=b.state;if(state!=="closed"){if(badTicks>=policy.distressTicks)state="distressed";else if(!bad)state="active";if(state==="distressed")proposals.push({id:b.id,kind:"restructure_or_close",margin});else if(goodTicks>=policy.expansionTicks)proposals.push({id:b.id,kind:"expand",margin})}
  return {...b,state,badTicks,goodTicks,margin};
 });
 return {businesses:next,proposals};
}
