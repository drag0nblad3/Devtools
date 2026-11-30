// Classify authoritative cash transfers into actor income/expense categories.
// Opening and closing cash reconciliation; no invented income or valuation.
export function summarizeCashflows({opening,closing,transfers}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(opening)||opening.length>100000||!Array.isArray(closing)||closing.length!==opening.length||!Array.isArray(transfers)||transfers.length>1000000)throw Error("invalid cashflows");
 const rows=new Map(),seen=new Set(),ids=new Set();
 for(const a of opening){if(!a||!tag(a.id)||rows.has(a.id)||!qty(a.cash))throw Error("invalid opening account");rows.set(a.id,{id:a.id,opening:a.cash,closing:null,income:0n,expense:0n,categories:new Map()})}
 for(const a of closing){if(!a||!rows.has(a.id)||seen.has(a.id)||!qty(a.cash))throw Error("invalid closing account");seen.add(a.id);rows.get(a.id).closing=a.cash}
 function add(r,kind,n,income){const c=r.categories.get(kind)??{kind,income:0n,expense:0n};const key=income?"income":"expense";r[key]+=n;c[key]+=n;r.categories.set(kind,c)}
 for(const t of transfers){if(!t||!tag(t.id)||ids.has(t.id)||!rows.has(t.from)||!rows.has(t.to)||t.from===t.to||!tag(t.kind)||!qty(t.paid))throw Error("invalid cash transfer");ids.add(t.id);const n=BigInt(t.paid);add(rows.get(t.from),t.kind,n,false);add(rows.get(t.to),t.kind,n,true)}
 const safe=n=>{if(n>BigInt(Number.MAX_SAFE_INTEGER)||n< -BigInt(Number.MAX_SAFE_INTEGER))throw Error("cashflow overflow");return Number(n)};
 const accounts=[...rows.values()].map(r=>({id:r.id,opening:r.opening,closing:r.closing,income:safe(r.income),expense:safe(r.expense),net:safe(r.income-r.expense),residual:safe(BigInt(r.opening)+r.income-r.expense-BigInt(r.closing)),categories:[...r.categories.values()].map(c=>({kind:c.kind,income:safe(c.income),expense:safe(c.expense)}))}));
 return {accounts,balanced:accounts.every(a=>a.residual===0)};
}
