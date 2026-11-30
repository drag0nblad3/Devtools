// Seeded shipment risk using local route hazard and actual cargo exposure.
// Draws stable by shipment ID and journey ID, independent of iteration order.
export function assessCargoLoss({shipments,seed=1,journeyId,maxUnits=1000000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0,unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!Array.isArray(shipments)||shipments.length>100000||!Number.isSafeInteger(seed)||!tag(journeyId)||!qty(maxUnits))throw Error("invalid cargo risk");
 const ids=new Set();let units=0;
 for(const s of shipments){if(!s||!tag(s.id)||ids.has(s.id)||!qty(s.quantity)||!unit(s.risk)||!unit(s.protection))throw Error("invalid shipment risk");ids.add(s.id);if(s.quantity>maxUnits-units)return {status:"budget",receipts:[]};units+=s.quantity}
 function hash(id){let h=(seed>>>0)^Math.imul(Math.floor(seed/4294967296),0x9e3779b1);for(const c of JSON.stringify([journeyId,id]))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
 const receipts=[];
 for(const s of shipments){let state=hash(s.id),lost=0;const risk=s.risk*(1-s.protection);for(let i=0;i<s.quantity;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;if(state/4294967296<risk)lost++}receipts.push({id:s.id,lost,delivered:s.quantity-lost})}
 return {status:"complete",receipts,units};
}
