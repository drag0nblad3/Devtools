// Reserve freight fees from payer cash, release on authoritative completion
// or refund on cancellation. Fee policy independent from goods-price escrow.
export function settleCarrierFees({accounts,fees=[],actions}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(fees)||fees.length>1000000||!Array.isArray(actions)||actions.length>100000)throw Error("invalid fees");
 const cash=new Map(),book=new Map(),ids=new Set(),receipts=[];
 for(const a of accounts){if(!a||!t(a.id)||cash.has(a.id)||!q(a.cash)||!q(a.reserve??0))throw Error("invalid account");cash.set(a.id,{...a})}
 function valid(f){return f&&t(f.id)&&cash.has(f.payer)&&cash.has(f.carrier)&&f.payer!==f.carrier&&q(f.amount)}
 for(const f of fees){if(!valid(f)||book.has(f.id)||!["held","paid","refunded"].includes(f.state)||f.escrow!==(f.state==="held"?f.amount:0))throw Error("invalid fee");book.set(f.id,{...f})}
 for(const a of actions){
  if(!a||!t(a.id)||ids.has(a.id)||!t(a.fee)||!["hold","pay","refund"].includes(a.kind))throw Error("invalid fee action");ids.add(a.id);const f=book.get(a.fee);let status;
  if(a.kind==="hold"){
   const next={id:a.fee,payer:a.payer,carrier:a.carrier,amount:a.amount};if(!valid(next)||typeof a.approved!=="boolean")throw Error("invalid hold");
   const p=cash.get(a.payer);status=f?"exists":!a.approved?"authority":a.amount>Math.max(0,p.cash-(p.reserve??0))?"cash":"held";
   if(status==="held"){p.cash-=a.amount;book.set(a.fee,{...next,state:"held",escrow:a.amount})}
  }else{
   if(typeof a.approved!=="boolean")throw Error("invalid fee authorization");
   status=!f?"unknown":f.state!=="held"?"closed":!a.approved?"authority":a.kind==="pay"?"paid":"refunded";
   if(status==="paid"||status==="refunded"){const receiver=cash.get(status==="paid"?f.carrier:f.payer);if(!q(receiver.cash+f.escrow))throw Error("fee overflow");receiver.cash+=f.escrow;f.escrow=0;f.state=status}
  }
  receipts.push({id:a.id,status});
 }
 return {accounts:[...cash.values()],fees:[...book.values()],receipts};
}
