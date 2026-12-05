// Explicit ability charge and cooldown transactions, using an integer game
// clock. Refreshes are caller-authorized, never inferred from game time.
export function settleAbilities({abilities,actions,tick}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(abilities)||abilities.length>100000||!Array.isArray(actions)||actions.length>100000||!q(tick))throw Error("invalid abilities");
 const rows=new Map(),ids=new Set(),receipts=[];
 for(const a of abilities){if(!a||!t(a.id)||rows.has(a.id)||!q(a.charges)||!q(a.capacity)||a.charges>a.capacity||!q(a.readyAt)||!q(a.cooldown)||!q(tick+a.cooldown))throw Error("invalid ability");rows.set(a.id,{...a})}
 for(const a of actions){if(!a||!t(a.id)||ids.has(a.id)||!rows.has(a.ability)||!["use","restore"].includes(a.kind)||!q(a.amount)||!a.amount||typeof a.approved!=="boolean")throw Error("invalid ability action");ids.add(a.id);const b=rows.get(a.ability);let status,changed=0;
  if(!a.approved)status="blocked";else if(a.kind==="restore"){changed=Math.min(a.amount,b.capacity-b.charges);b.charges+=changed;status="restored"}else if(tick<b.readyAt)status="cooldown";else if(a.amount>b.charges)status="charges";else{b.charges-=a.amount;changed=a.amount;b.readyAt=tick+b.cooldown;status="used"}receipts.push({id:a.id,status,changed,charges:b.charges,readyAt:b.readyAt})}
 return {abilities:[...rows.values()],receipts};
}
