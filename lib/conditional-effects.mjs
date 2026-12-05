// Declarative, non-executable effect predicates over explicit scalar facts.
// Produces ordered action intentions, not authoritative mutations.
export function selectConditionalEffects({events,rules,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0,s=x=>typeof x==="string"||typeof x==="boolean"||typeof x==="number"&&Number.isFinite(x)||x===null;
 if(!Array.isArray(events)||events.length>100000||!Array.isArray(rules)||rules.length>100000||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid conditional effects");
 const map=new Map(),ids=new Set(),seen=new Set(),intents=[];let checks=0;
 for(const r of rules){if(!r||!t(r.id)||ids.has(r.id)||!t(r.on)||!t(r.action)||!Number.isFinite(r.priority??0)||!Array.isArray(r.when)||r.when.length>128)throw Error("invalid rule");ids.add(r.id);for(const p of r.when){if(!p||!t(p.fact)||!["eq","neq","lt","lte","gt","gte"].includes(p.op)||!s(p.value)||!["eq","neq"].includes(p.op)&&typeof p.value!=="number")throw Error("invalid predicate")}if(!map.has(r.on))map.set(r.on,[]);map.get(r.on).push(r)}
 for(const a of map.values())a.sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1));
 for(const e of events){if(!e||!t(e.id)||seen.has(e.id)||!t(e.kind)||!e.facts||typeof e.facts!=="object"||Array.isArray(e.facts)||Object.keys(e.facts).length>1000||!Object.values(e.facts).every(s))throw Error("invalid event");seen.add(e.id);const staged=[];
  for(const r of map.get(e.kind)??[]){if(checks+1+r.when.length>maxChecks)return {status:"budget",intents,checks,remaining:events.slice(seen.size-1).map(x=>x.id)};checks+=1+r.when.length;
   const match=r.when.every(p=>{if(!Object.hasOwn(e.facts,p.fact))return false;const x=e.facts[p.fact],y=p.value;if(p.op==="eq")return x===y;if(p.op==="neq")return x!==y;if(typeof x!=="number")return false;return p.op==="lt"?x<y:p.op==="lte"?x<=y:p.op==="gt"?x>y:x>=y});
   if(match)staged.push({id:JSON.stringify([e.id,r.id]),event:e.id,rule:r.id,action:r.action})
  }
  intents.push(...staged);
 }
 return {status:"complete",intents,checks,remaining:[]};
}
