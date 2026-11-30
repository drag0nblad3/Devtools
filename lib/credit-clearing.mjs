// Integer priority debt clearing over a closed account network.
// Synchronous rounds use opening cash and prior-round incoming payment estimates.
// Return only converged settlement; no cash mutation on budget exhaustion.
export function clearCreditNetwork({accounts,claims,maxRounds=1000,maxChecks=10000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(claims)||claims.length>1000000||!qty(maxRounds)||!qty(maxChecks))throw Error("invalid clearing");
 const rows=new Map(),ids=new Set(),out=new Map();
 for(const a of accounts){if(!a||!tag(a.id)||rows.has(a.id)||!qty(a.cash)||!qty(a.reserve??0))throw Error("invalid account");rows.set(a.id,a);out.set(a.id,[])}
 const totalCash=[...rows.values()].reduce((n,a)=>n+BigInt(a.cash),0n);
 if(totalCash>BigInt(Number.MAX_SAFE_INTEGER))throw Error("cash total overflow");
 for(const c of claims){if(!c||!tag(c.id)||ids.has(c.id)||!rows.has(c.from)||!rows.has(c.to)||c.from===c.to||!qty(c.amount)||!c.amount)throw Error("invalid claim");ids.add(c.id);out.get(c.from).push(c)}
 const dues=new Map();
 for(const [id,list] of out){list.sort((a,b)=>a.id<b.id?-1:1);dues.set(id,list.reduce((n,c)=>n+BigInt(c.amount),0n))}
 let paid=new Map(claims.map(c=>[c.id,0])),checks=0,rounds=0;
 // Fixed cumulative proportional shares via a stable weighted allocation
 // would not be monotone under largest remainders. Use strict ID priority
 // instead, guaranteeing monotone payment iteration.
 for(;rounds<maxRounds;rounds++){
  if(checks+claims.length+accounts.length>maxChecks)break;
  checks+=claims.length+accounts.length;
  const available=new Map(accounts.map(a=>[a.id,BigInt(a.cash)-BigInt(a.reserve??0)]));
  for(const c of claims)available.set(c.to,available.get(c.to)+BigInt(paid.get(c.id)));
  const next=new Map();let changed=false;
  for(const [id,list] of out){
   let left=available.get(id);if(left<0n)left=0n;if(left>dues.get(id))left=dues.get(id);
   for(const c of list){const n=left<BigInt(c.amount)?left:BigInt(c.amount);left-=n;next.set(c.id,Number(n));if(Number(n)!==paid.get(c.id))changed=true}
  }
  paid=next;
  if(!changed){
   const balances=new Map(accounts.map(a=>[a.id,BigInt(a.cash)]));
   const receipts=claims.map(c=>{const n=paid.get(c.id);balances.set(c.from,balances.get(c.from)-BigInt(n));balances.set(c.to,balances.get(c.to)+BigInt(n));return {...c,paid:n,unpaid:c.amount-n}});
   return {status:"complete",accounts:accounts.map(a=>({...a,cash:Number(balances.get(a.id))})),receipts,rounds:rounds+1,checks};
  }
 }
 return {status:"budget",accounts:null,receipts:[],rounds,checks};
}
