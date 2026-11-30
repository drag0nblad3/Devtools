// Explicit voluntary household transfers, formation and dissolution. People
// have stable identities; moves neither create people nor move money implicitly.
export function transitionHouseholds({households,requests}){
 const tag=v=>typeof v==="string"&&v.length>0,rows=new Map(),members=new Set(),ids=new Set();
 if(!Array.isArray(households)||households.length>100000||!Array.isArray(requests)||requests.length>100000)throw Error("invalid households");
 for(const h of households){if(!h||!tag(h.id)||rows.has(h.id)||!Array.isArray(h.members)||h.members.length>10000||!Number.isSafeInteger(h.capacity)||h.capacity<0)throw Error("invalid household");
  const people=new Set();for(const p of h.members){if(!tag(p)||members.has(p))throw Error("duplicate person");members.add(p);people.add(p)}rows.set(h.id,{...h,members:people});
 }
 const receipts=[];
 for(const q of requests){
  if(!q||!tag(q.id)||ids.has(q.id)||!tag(q.from)||!tag(q.to)||q.from===q.to||!Array.isArray(q.members)||!q.members.length||q.members.length>10000||!q.members.every(tag)||new Set(q.members).size!==q.members.length||typeof q.consent!=="boolean")throw Error("invalid household request");ids.add(q.id);
  const a=rows.get(q.from),b=rows.get(q.to);
  const status=!q.consent?"not_consented":!a||!b?"missing":q.members.some(p=>!a.members.has(p))?"membership":b.members.size+q.members.length>b.capacity?"capacity":"moved";
  if(status==="moved")for(const p of q.members){a.members.delete(p);b.members.add(p)}
  receipts.push({id:q.id,status,members:status==="moved"?q.members.slice():[]});
 }
 return {households:[...rows.values()].map(h=>({...h,members:[...h.members]})),receipts,empty:[...rows.values()].filter(h=>!h.members.size).map(h=>h.id)};
}
