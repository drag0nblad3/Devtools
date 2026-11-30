// Explicit funded capital commitments for approved public/private projects.
// Funds reserved once and disbursed from escrow, cancellation refunds remainder.
export function settleProjectFinance({accounts,projects=[],actions}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(projects)||projects.length>100000||!Array.isArray(actions)||actions.length>100000)throw Error("invalid finance");
 const cash=new Map(),book=new Map(),ids=new Set(),receipts=[];
 for(const a of accounts){if(!a||!t(a.id)||cash.has(a.id)||!q(a.cash)||!q(a.reserve??0))throw Error("invalid account");cash.set(a.id,{...a})}
 for(const p of projects){if(!p||!t(p.id)||book.has(p.id)||!cash.has(p.sponsor)||!q(p.budget)||!q(p.paid)||!q(p.escrow)||!q(p.refunded)||BigInt(p.paid)+BigInt(p.escrow)+BigInt(p.refunded)!==BigInt(p.budget)||!["funded","closed"].includes(p.state)||p.state==="closed"&&p.escrow!==0||p.state==="funded"&&p.refunded!==0)throw Error("invalid project funding");book.set(p.id,{...p})}
 for(const a of actions){if(!a||!t(a.id)||ids.has(a.id)||!t(a.project)||!["fund","pay","close"].includes(a.kind)||typeof a.approved!=="boolean")throw Error("invalid action");ids.add(a.id);let p=book.get(a.project),status,paid=0;
  if(a.kind==="fund"){if(!cash.has(a.sponsor)||!q(a.budget)||!a.budget)throw Error("invalid budget");const s=cash.get(a.sponsor);status=p?"exists":!a.approved?"authority":a.budget>Math.max(0,s.cash-(s.reserve??0))?"cash":"funded";if(status==="funded"){s.cash-=a.budget;book.set(a.project,{id:a.project,sponsor:a.sponsor,budget:a.budget,paid:0,escrow:a.budget,refunded:0,state:"funded"})}}
  else{if(a.kind==="pay"&&(!cash.has(a.payee)||!q(a.amount)))throw Error("invalid payout");status=!p?"unknown":p.state==="closed"?"closed":!a.approved?"authority":null;
   if(!status&&a.kind==="pay"){if(a.amount>p.escrow)status="budget";else{const r=cash.get(a.payee);if(!q(r.cash+a.amount))throw Error("cash overflow");r.cash+=a.amount;p.escrow-=a.amount;p.paid+=a.amount;paid=a.amount;status="paid"}}
   if(!status){const r=cash.get(p.sponsor);if(!q(r.cash+p.escrow))throw Error("cash overflow");r.cash+=p.escrow;p.refunded=p.escrow;p.escrow=0;p.state="closed";status="closed_refunded"}
  }
  receipts.push({id:a.id,status,paid});
 }
 return {accounts:[...cash.values()],projects:[...book.values()],receipts};
}
