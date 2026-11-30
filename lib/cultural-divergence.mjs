// Local cultural trait frequencies evolve through explicit contacts and
// independent drift; no universal fitness or normative ranking of cultures.
export function evolveCulture({communities,contacts,innovations=[],maxChecks=1000000}){
 const tag=v=>typeof v==="string"&&v.length>0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(communities)||communities.length>100000||!Array.isArray(contacts)||contacts.length>1000000||!Array.isArray(innovations)||innovations.length>100000||!qty(maxChecks))throw Error("invalid culture");
 const rows=new Map(),ids=new Set(),influence=new Map();
 for(const c of communities){if(!c||!tag(c.id)||rows.has(c.id)||!Array.isArray(c.traits)||c.traits.length>10000)throw Error("invalid community");const traits=new Map();for(const t of c.traits){if(!t||!tag(t.id)||traits.has(t.id)||!unit(t.frequency))throw Error("invalid trait");traits.set(t.id,t.frequency)}rows.set(c.id,{...c,traits});influence.set(c.id,new Map())}
 let checks=0;
 function accumulate(to,trait,target,weight){if(checks>=maxChecks)return false;checks++;const m=influence.get(to),v=m.get(trait)??{sum:0,weight:0};v.sum+=target*weight;v.weight+=weight;m.set(trait,v);return true}
 for(const c of contacts){
  if(!c||!tag(c.id)||ids.has(c.id)||!rows.has(c.from)||!rows.has(c.to)||c.from===c.to||!tag(c.trait)||!unit(c.weight))throw Error("invalid cultural contact");ids.add(c.id);
  if(!accumulate(c.to,c.trait,rows.get(c.from).traits.get(c.trait)??0,c.weight))return {status:"budget",communities:null,checks};
 }
 for(const v of innovations){if(!v||!tag(v.id)||ids.has(v.id)||!rows.has(v.community)||!tag(v.trait)||!unit(v.target)||!unit(v.weight))throw Error("invalid innovation");ids.add(v.id);if(!accumulate(v.community,v.trait,v.target,v.weight))return {status:"budget",communities:null,checks}}
 for(const [id,c] of rows)for(const [trait,v] of influence.get(id)){const old=c.traits.get(trait)??0,weight=Math.min(1,v.weight);if(weight)c.traits.set(trait,Math.max(0,Math.min(1,old*(1-weight)+(v.sum/v.weight)*weight)))}
 return {status:"complete",communities:[...rows.values()].map(c=>({...c,traits:[...c.traits].map(([id,frequency])=>({id,frequency}))})),checks};
}
