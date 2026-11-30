// Settlement lifecycle hysteresis. Population and viability are observations;
// transitions are proposals, not implicit population removal or asset disposal.
export function evaluateSettlementContinuity({settlements,policy}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(settlements)||settlements.length>100000||!policy||!qty(policy.minimumPopulation)||!unit(policy.declineBelow)||!unit(policy.recoverAbove)||policy.recoverAbove<=policy.declineBelow||!qty(policy.declineTicks)||!policy.declineTicks||!qty(policy.abandonTicks)||policy.abandonTicks<policy.declineTicks)throw Error("invalid settlement continuity");
 const seen=new Set(),transitions=[];
 const next=settlements.map(s=>{
  if(!s||typeof s.id!=="string"||!s.id||seen.has(s.id)||!qty(s.population)||!unit(s.viability)||!["active","declining","abandoned"].includes(s.state)||!qty(s.badTicks??0)||!qty((s.badTicks??0)+1))throw Error("invalid settlement state");seen.add(s.id);
  const bad=s.population<policy.minimumPopulation||s.viability<policy.declineBelow,good=s.population>=policy.minimumPopulation&&s.viability>=policy.recoverAbove;
  const badTicks=bad?(s.badTicks??0)+1:good?0:s.badTicks??0;
  let state=s.state;
  if(!s.population&&(s.badTicks??0)>=policy.abandonTicks-1&&bad)state="abandoned";
  else if(s.state!=="abandoned"){if(good)state="active";else if(badTicks>=policy.declineTicks)state="declining"}
  // An abandoned site may only be reactivated by explicit founding/occupation.
  if(state!==s.state)transitions.push({id:s.id,from:s.state,to:state});
  return {...s,state,badTicks};
 });
 return {settlements:next,transitions};
}
