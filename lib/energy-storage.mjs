// Integer energy store with explicit charging/discharging conversion losses.
// No simultaneous discharge of newly charged energy.
export function balanceEnergyStorage({stores,supply,demand}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(stores)||stores.length>100000||!q(supply)||!q(demand))throw Error("invalid storage");
 const ids=new Set(),rows=[],receipts=[];let served=Math.min(supply,demand),excess=supply-served,unmet=demand-served,loss=0;
 for(const s of stores){if(!s||!t(s.id)||ids.has(s.id)||!q(s.capacity)||!q(s.energy)||s.energy>s.capacity||!q(s.chargeLimit)||!q(s.dischargeLimit)||!q(s.chargeBps)||s.chargeBps<1||s.chargeBps>10000||!q(s.dischargeBps)||s.dischargeBps<1||s.dischargeBps>10000)throw Error("invalid store");ids.add(s.id);rows.push({...s})}
 const floor=(n,b)=>Number(BigInt(n)*BigInt(b)/10000n),ceil=(n,b)=>{const k=(BigInt(n)*10000n+BigInt(b)-1n)/BigInt(b);return Number(k>BigInt(Number.MAX_SAFE_INTEGER)?BigInt(Number.MAX_SAFE_INTEGER):k)};
 for(const s of rows){let charge=0,stored=0,withdrawn=0,delivered=0;
  if(unmet){withdrawn=Math.min(s.energy,s.dischargeLimit,ceil(unmet,s.dischargeBps));delivered=floor(withdrawn,s.dischargeBps);if(!delivered)withdrawn=0;s.energy-=withdrawn;unmet-=delivered;served+=delivered}
  else if(excess&&s.energy<s.capacity){charge=Math.min(excess,s.chargeLimit,ceil(s.capacity-s.energy,s.chargeBps));stored=floor(charge,s.chargeBps);if(!stored)charge=0;s.energy+=stored;excess-=charge}
  const lost=charge-stored+withdrawn-delivered;if(!q(loss+lost))throw Error("loss overflow");loss+=lost;receipts.push({id:s.id,charge,stored,withdrawn,delivered,lost});
 }
 return {stores:rows,served,unmet,excess,loss,receipts};
}
