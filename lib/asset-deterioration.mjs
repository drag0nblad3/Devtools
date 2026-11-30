// Deterministic condition/age model for buildings, roads, machinery, etc.
// Rates are per caller-defined time unit; no inferred physical stress.
export function deteriorateAssets({assets,exposure,dt=1}){
 const unit=v=>Number.isFinite(v)&&v>=0&&v<=1,rate=v=>Number.isFinite(v)&&v>=0&&v<=1e6;
 if(!Array.isArray(assets)||assets.length>1000000||!Array.isArray(exposure)||exposure.length!==assets.length||!rate(dt))throw Error("invalid wear settings");
 const ids=new Set(),next=[],receipts=[];
 for(let i=0;i<assets.length;i++){
  const a=assets[i],e=exposure[i];
  if(!a||typeof a.id!=="string"||!a.id||ids.has(a.id)||!unit(a.condition)||!Number.isFinite(a.age)||a.age<0||a.age+dt>1e12||!rate(a.baseWear)||!rate(a.useWear)||!rate(a.weatherWear)||!rate(a.overloadWear??0)||!unit(a.failureThreshold)||!unit(a.operatingThreshold)||a.operatingThreshold<a.failureThreshold||!Number.isSafeInteger(a.capacity)||a.capacity<0||!e||!rate(e.use)||!rate(e.weather)||!rate(e.overload??0)||!unit(e.shock??0))throw Error("invalid asset or exposure");
  ids.add(a.id);
  const age=a.age+dt;
  // Exponential survival of condition under cumulative ordinary wear; shock is
  // an explicit instantaneous fractional loss independent of timestep.
  const hazard=a.baseWear+a.useWear*e.use+a.weatherWear*e.weather+(a.overloadWear??0)*(e.overload??0);
  const condition=a.condition*Math.exp(-hazard*dt)*(1-(e.shock??0));
  const state=condition<=a.failureThreshold?"failed":condition<a.operatingThreshold?"degraded":"operating";
  const fraction=state==="failed"?0:Math.min(1,condition/Math.max(a.operatingThreshold,1e-12));
  const before=a.condition<=a.failureThreshold?"failed":a.condition<a.operatingThreshold?"degraded":"operating";
  next.push({...a,age,condition});receipts.push({id:a.id,loss:a.condition-condition,from:before,to:state,capacity:a.capacity*fraction,changed:before!==state});
 }
 return {assets:next,receipts,failed:receipts.filter(x=>x.to==="failed").map(x=>x.id)};
}
