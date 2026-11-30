// Persistent bilateral negotiation: offers and counters are explicit, private
// messages. Accepted terms are proposals for funded delivery contracts.
export function negotiatePurchases({negotiations=[],actions,tick,maxRecords=100000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(negotiations)||negotiations.length>maxRecords||!Array.isArray(actions)||actions.length>100000||!q(tick)||!q(maxRecords))throw Error("invalid negotiation");
 const rows=new Map(),ids=new Set(),receipts=[],accepted=[];
 const terms=n=>n&&q(n.quantity)&&n.quantity>0&&q(n.price)&&q(n.quantity*n.price)&&q(n.expires);
 for(const n of negotiations){if(!n||!t(n.id)||rows.has(n.id)||!t(n.buyer)||!t(n.seller)||n.buyer===n.seller||!t(n.good)||![n.buyer,n.seller].includes(n.proposer)||!terms(n)||!q(n.revision)||!["open","accepted","rejected","expired"].includes(n.state))throw Error("invalid negotiation record");rows.set(n.id,{...n,state:n.state==="open"&&n.expires<=tick?"expired":n.state})}
 for(const a of actions){
  if(!a||!t(a.id)||ids.has(a.id)||!t(a.negotiation)||!t(a.actor)||!["offer","counter","accept","reject"].includes(a.kind))throw Error("invalid action");ids.add(a.id);
  let n=rows.get(a.negotiation),status;
  if(a.kind==="offer"){
   if(!t(a.buyer)||!t(a.seller)||a.buyer===a.seller||!t(a.good)||![a.buyer,a.seller].includes(a.actor)||!terms(a)||a.expires<=tick)throw Error("invalid offer");
   status=n?"exists":rows.size>=maxRecords?"budget":"offered";
   if(status==="offered"){n={id:a.negotiation,buyer:a.buyer,seller:a.seller,good:a.good,proposer:a.actor,quantity:a.quantity,price:a.price,expires:a.expires,revision:0,state:"open"};rows.set(n.id,n)}
  }else{
   if(!q(a.expectedRevision)||a.kind==="counter"&&(!terms(a)||a.expires<=tick))throw Error("invalid negotiation response");
   status=!n?"unknown":n.state!=="open"?"already_"+n.state:n.revision!==a.expectedRevision?"stale":![n.buyer,n.seller].includes(a.actor)||a.actor===n.proposer?"authority":null;
   if(!status){if(!q(n.revision+1))throw Error("revision overflow");n.revision++;
    if(a.kind==="counter"){n.proposer=a.actor;n.quantity=a.quantity;n.price=a.price;n.expires=a.expires;status="countered"}
    else if(a.kind==="reject"){n.state="rejected";status="rejected"}
    else{n.state="accepted";status="accepted";accepted.push({contract:n.id,buyer:n.buyer,seller:n.seller,good:n.good,quantity:n.quantity,price:n.price,accepted:true})}
   }
  }
  receipts.push({id:a.id,status,revision:n?.revision??null});
 }
 return {negotiations:[...rows.values()],receipts,accepted};
}
