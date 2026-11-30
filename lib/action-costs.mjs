// Atomic action-budget and resource consumption. Explicit reset/credit
// authority; no guessed regeneration, phase rules or partial debit.
export function settleActionCosts({actors,actions}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(actors)||actors.length>100000||!Array.isArray(actions)||actions.length>100000)throw Error("invalid action costs");
 const rows=new Map(),ids=new Set(),receipts=[];
 for(const a of actors){if(!a||!t(a.id)||rows.has(a.id)||!Array.isArray(a.resources)||a.resources.length>1000)throw Error("invalid actor");const stock=new Map();for(const r of a.resources){if(!r||!t(r.id)||stock.has(r.id)||!q(r.amount)||!q(r.capacity)||r.amount>r.capacity)throw Error("invalid resource");stock.set(r.id,{...r})}rows.set(a.id,{...a,resources:stock})}
 for(const a of actions){if(!a||!t(a.id)||ids.has(a.id)||!rows.has(a.actor)||!["spend","credit","reset"].includes(a.kind)||typeof a.approved!=="boolean"||!Array.isArray(a.resources)||a.resources.length>1000)throw Error("invalid action");ids.add(a.id);const row=rows.get(a.actor),seen=new Set();for(const r of a.resources){if(!r||!t(r.id)||seen.has(r.id)||!row.resources.has(r.id)||!q(r.amount))throw Error("invalid action resource");seen.add(r.id)}
  const status=!a.approved?"blocked":a.kind==="spend"&&a.resources.some(r=>row.resources.get(r.id).amount<r.amount)?"insufficient":"committed",deltas=[];
  if(status==="committed")for(const r of a.resources){const s=row.resources.get(r.id),old=s.amount;s.amount=a.kind==="spend"?old-r.amount:a.kind==="credit"?old+Math.min(r.amount,s.capacity-old):Math.min(r.amount,s.capacity);deltas.push({id:r.id,delta:s.amount-old})}
  receipts.push({id:a.id,status,deltas})
 }
 return {actors:[...rows.values()].map(a=>({...a,resources:[...a.resources.values()]})),receipts};
}
