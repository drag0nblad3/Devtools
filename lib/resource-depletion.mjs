// Immutable extraction ledger. Stable deposit IDs; explicit rejected requests.
export function extractResources({deposits,requests}){
 if(!Array.isArray(deposits)||!Array.isArray(requests)||deposits.length>1000000||requests.length>1000000)throw Error("invalid extraction");
 const stock=new Map(),seen=new Set(),receipts=[];
 for(const d of deposits){if(!d||typeof d.id!=="string"||stock.has(d.id)||!Number.isFinite(d.quantity)||d.quantity<0||d.quantity>1e15)throw Error("invalid stock");stock.set(d.id,{...d})}
 for(const q of requests){
  if(!q||typeof q.id!=="string"||seen.has(q.id)||typeof q.deposit!=="string"||!Number.isFinite(q.amount)||q.amount<0||q.amount>1e15)throw Error("invalid extraction request");
  seen.add(q.id);const d=stock.get(q.deposit);
  if(!d){receipts.push({id:q.id,status:"missing",extracted:0});continue}
  const before=d.quantity,after=Math.max(0,before-q.amount),extracted=before-after;d.quantity=after;
  receipts.push({id:q.id,status:extracted>=q.amount?"complete":"partial",extracted,remaining:after});
 }
 return {deposits:[...stock.values()],receipts};
}
