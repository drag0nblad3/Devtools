// Voluntary donations and endowment contributions. Restricted purposes
// remain separate balance buckets; no cash creation or automatic obligation.
export function fundInstitutions({donors,institutions,pledges}){
 const tag=v=>typeof v==="string"&&v.length>0,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(donors)||donors.length>100000||!Array.isArray(institutions)||institutions.length>100000||!Array.isArray(pledges)||pledges.length>100000)throw Error("invalid patronage");
 const ds=new Map(),is=new Map(),ids=new Set(),receipts=[];
 for(const d of donors){if(!d||!tag(d.id)||ds.has(d.id)||!qty(d.cash)||!qty(d.reserve??0))throw Error("invalid donor");ds.set(d.id,{...d})}
 for(const i of institutions){if(!i||!tag(i.id)||is.has(i.id)||!Array.isArray(i.funds)||i.funds.length>10000)throw Error("invalid institution");const funds=new Map();for(const f of i.funds){if(!f||!tag(f.purpose)||funds.has(f.purpose)||!qty(f.cash))throw Error("invalid restricted fund");funds.set(f.purpose,f.cash)}is.set(i.id,{...i,funds})}
 for(const p of pledges){
  if(!p||!tag(p.id)||ids.has(p.id)||!ds.has(p.donor)||!is.has(p.institution)||!tag(p.purpose)||!qty(p.amount)||typeof p.consent!=="boolean")throw Error("invalid pledge");ids.add(p.id);const d=ds.get(p.donor),i=is.get(p.institution);
  const amount=p.consent?Math.min(p.amount,Math.max(0,d.cash-(d.reserve??0))):0,after=(i.funds.get(p.purpose)??0)+amount;
  if(!qty(after))throw Error("fund overflow");if(amount){d.cash-=amount;i.funds.set(p.purpose,after)}receipts.push({id:p.id,amount,unfunded:p.amount-amount,status:!p.consent?"declined":amount===p.amount?"funded":"partial"});
 }
 return {donors:[...ds.values()],institutions:[...is.values()].map(i=>({...i,funds:[...i.funds].map(([purpose,cash])=>({purpose,cash}))})),receipts};
}
