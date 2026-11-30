// Bill actual service deliveries at explicit integer tariffs. Transfers
// only existing money; unpaid service remains explicit rather than minted.
export function settleUtilityBills({accounts,deliveries,tariffs}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(deliveries)||deliveries.length>1000000||!Array.isArray(tariffs)||tariffs.length>100000)throw Error("invalid utility billing");
 const rows=new Map(),rates=new Map(),ids=new Set(),receipts=[];
 for(const a of accounts){if(!a||!t(a.id)||rows.has(a.id)||!q(a.cash)||!q(a.reserve??0))throw Error("invalid account");rows.set(a.id,{...a})}
 for(const x of tariffs){if(!x||!t(x.id)||rates.has(x.id)||!rows.has(x.provider)||!q(x.price))throw Error("invalid tariff");rates.set(x.id,x)}
 for(const d of deliveries){if(!d||!t(d.id)||ids.has(d.id)||!rows.has(d.consumer)||!rates.has(d.tariff)||!q(d.quantity))throw Error("invalid bill");ids.add(d.id);const rate=rates.get(d.tariff),a=rows.get(d.consumer),b=rows.get(rate.provider);if(a===b)throw Error("self billing");const billed=d.quantity*rate.price;if(!q(billed))throw Error("bill overflow");const paid=Math.min(billed,Math.max(0,a.cash-(a.reserve??0)));if(!q(b.cash+paid))throw Error("cash overflow");a.cash-=paid;b.cash+=paid;receipts.push({id:d.id,consumer:d.consumer,provider:rate.provider,quantity:d.quantity,billed,paid,arrears:billed-paid})}
 return {accounts:[...rows.values()],receipts};
}
