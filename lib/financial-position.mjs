// Snapshot marked asset/liability balances from explicit supplied valuations.
// Integer currency units; loan principal and accrued interest counted once.
export function financialPositions({accounts,loans,valuations=[]}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(loans)||loans.length>100000||!Array.isArray(valuations)||valuations.length>1000000)throw Error("invalid financial position");
 const rows=new Map(),seen=new Set(),assets=new Set();
 for(const a of accounts){if(!a||!tag(a.id)||rows.has(a.id)||!qty(a.cash))throw Error("invalid financial account");rows.set(a.id,{id:a.id,cash:a.cash,property:0,receivable:0,debt:0})}
 for(const l of loans){if(!l||!tag(l.id)||seen.has(l.id)||!rows.has(l.lender)||!rows.has(l.borrower)||l.lender===l.borrower||!qty(l.principal)||!qty(l.interest??0))throw Error("invalid financial loan");seen.add(l.id);const n=l.principal+(l.interest??0);rows.get(l.lender).receivable+=n;rows.get(l.borrower).debt+=n}
 for(const a of valuations){if(!a||!tag(a.id)||assets.has(a.id)||!rows.has(a.owner)||!qty(a.value))throw Error("invalid valuation");assets.add(a.id);rows.get(a.owner).property+=a.value}
 return [...rows.values()].map(a=>{const total=a.cash+a.property+a.receivable;if(![total,a.debt].every(qty))throw Error("financial position overflow");return {...a,assets:total,netWorth:total-a.debt}});
}
