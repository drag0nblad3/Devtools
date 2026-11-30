// Fill explicit vacant or expired institutional roles using eligible willing
// candidates and local preferences. One role per person within this call.
export function assignSuccessors({roles,candidates,tick,maxChecks=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(roles)||roles.length>100000||!Array.isArray(candidates)||candidates.length>1000000||!qty(tick)||!qty(maxChecks))throw Error("invalid succession");
 const rows=new Map(),occupied=new Set(),ids=new Set(),adj=new Map(),receipts=[];
 for(const r of roles){
  if(!r||!tag(r.id)||rows.has(r.id)||r.holder!==null&&!tag(r.holder)||!qty(r.until)||!qty(r.term)||!r.term||!qty(tick+r.term)||!Number.isFinite(r.priority??0))throw Error("invalid role");
  const holder=r.until>tick?r.holder:null;if(holder!==null){if(occupied.has(holder))throw Error("duplicate incumbent");occupied.add(holder)}rows.set(r.id,{...r,holder});adj.set(r.id,[]);
 }
 for(const c of candidates){if(!c||!tag(c.id)||ids.has(c.id)||!rows.has(c.role)||!tag(c.person)||typeof c.eligible!=="boolean"||typeof c.willing!=="boolean"||!Number.isFinite(c.score))throw Error("invalid candidate");ids.add(c.id);adj.get(c.role).push(c)}
 let checks=0,stop=false;
 for(const r of [...rows.values()].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  if(r.holder!==null)continue;
  for(const c of adj.get(r.id).sort((a,b)=>b.score-a.score||(a.id<b.id?-1:1))){
   if(checks>=maxChecks){stop=true;break}checks++;if(!c.eligible||!c.willing||occupied.has(c.person))continue;
   r.holder=c.person;r.until=tick+r.term;occupied.add(c.person);receipts.push({role:r.id,person:c.person,until:r.until});break;
  }
 }
 return {status:stop?"budget":"complete",roles:[...rows.values()],receipts,checks};
}
