// Explicit consenting founding and dissolution of institutions.
// Membership, funds and assets are not transferred by changing a charter.
export function reviseCharters({institutions,proposals,maxChanges=100000}){
 const tag=v=>typeof v==="string"&&v.length>0,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(institutions)||institutions.length>100000||!Array.isArray(proposals)||proposals.length>100000||!qty(maxChanges))throw Error("invalid charters");
 const rows=new Map(),seen=new Set(),receipts=[];
 for(const i of institutions){if(!i||!tag(i.id)||rows.has(i.id)||!tag(i.kind)||!["active","dissolved"].includes(i.state)||!qty(i.members)||!qty(i.assets)||!qty(i.cash)||!qty(i.liabilities)||!Array.isArray(i.rules)||!i.rules.every(tag))throw Error("invalid institution");rows.set(i.id,{...i,rules:i.rules.slice()})}
 let changed=0;
 for(const p of proposals){
  if(!p||!tag(p.id)||seen.has(p.id)||!tag(p.institution)||!["found","amend","dissolve"].includes(p.kind)||!qty(p.support)||!qty(p.required)||!p.required||typeof p.authorized!=="boolean"||!Array.isArray(p.rules)||!p.rules.every(tag)||p.kind==="found"&&!tag(p.type))throw Error("invalid charter proposal");seen.add(p.id);
  const i=rows.get(p.institution);let status=!p.authorized?"authority":p.support<p.required?"support":changed>=maxChanges?"budget":null;
  if(!status){
   if(p.kind==="found"){if(i)status="exists";else rows.set(p.institution,{id:p.institution,kind:p.type,state:"active",members:0,assets:0,cash:0,liabilities:0,rules:p.rules.slice()})}
   else if(!i||i.state!=="active")status="inactive";
   else if(p.kind==="amend")i.rules=p.rules.slice();
   else if(i.members||i.assets||i.cash||i.liabilities)status="unsettled";
   else i.state="dissolved";
  }
  if(!status){changed++;status="committed"}receipts.push({id:p.id,status});
 }
 return {institutions:[...rows.values()],receipts,changed};
}
