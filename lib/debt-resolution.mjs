// Explicit approved write-offs and collateral transfers. No automatic seizure,
// valuation or legal priority. Asset IDs are unique; cash is not created.
export function resolveDebt({loans,assets,orders}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(loans)||loans.length>100000||!Array.isArray(assets)||assets.length>100000||!Array.isArray(orders)||orders.length>100000)throw Error("invalid debt resolution");
 const book=new Map(),property=new Map(),ids=new Set(),receipts=[];
 for(const l of loans){if(!l||!tag(l.id)||book.has(l.id)||!tag(l.lender)||!tag(l.borrower)||l.lender===l.borrower||!qty(l.principal)||!qty(l.interest)||!qty(l.principal+l.interest))throw Error("invalid debt");book.set(l.id,{...l})}
 for(const a of assets){if(!a||!tag(a.id)||property.has(a.id)||!tag(a.owner))throw Error("invalid property");property.set(a.id,{...a})}
 for(const o of orders){
  if(!o||!tag(o.id)||ids.has(o.id)||!book.has(o.loan)||!qty(o.amount)||!o.amount||typeof o.approved!=="boolean"||o.asset!==null&&!property.has(o.asset))throw Error("invalid resolution");ids.add(o.id);
  const l=book.get(o.loan),a=o.asset===null?null:property.get(o.asset),balance=l.principal+l.interest;
  const status=!o.approved?"not_approved":o.amount>balance?"balance":a&&a.owner!==l.borrower?"ownership":"resolved";
  let principal=0,interest=0;
  if(status==="resolved"){interest=Math.min(o.amount,l.interest);principal=o.amount-interest;l.interest-=interest;l.principal-=principal;if(!l.principal&&!l.interest&&"carry" in l)l.carry=0;if(a)a.owner=l.lender}
  receipts.push({id:o.id,status,principal,interest,asset:status==="resolved"?o.asset:null});
 }
 return {loans:[...book.values()],assets:[...property.values()],receipts};
}
