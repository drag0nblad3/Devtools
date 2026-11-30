// Steady round-trip transport envelope. Explicit return duration, load and
// fleet count. Integer complete trips within a planning horizon, not routing.
export function estimateFleetThroughput({lanes,horizon}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(lanes)||lanes.length>100000||!q(horizon))throw Error("invalid fleet horizon");
 const ids=new Set();
 return lanes.map(l=>{
  if(!l||!t(l.id)||ids.has(l.id)||!q(l.vehicles)||!q(l.load)||!q(l.outbound)||!l.outbound||!q(l.returnTicks)||!l.returnTicks||!q(l.handling??0)||!q(l.outbound+l.returnTicks+(l.handling??0))||!q(l.dispatchLimit)||!q(l.demand))throw Error("invalid lane");ids.add(l.id);
  const cycle=l.outbound+l.returnTicks+(l.handling??0),trips=Math.floor(horizon/cycle),potential=BigInt(trips)*BigInt(l.vehicles)*BigInt(l.load),road=BigInt(l.dispatchLimit)*BigInt(horizon),demand=BigInt(l.demand);
  const served=[potential,road,demand].reduce((a,b)=>a<b?a:b);return {id:l.id,cycle,tripsPerVehicle:trips,served:Number(served),unmet:l.demand-Number(served),limits:[...(served===potential?["fleet"]:[]),...(served===road?["route"]:[]),...(served===demand?["demand"]:[])]};
 });
}
