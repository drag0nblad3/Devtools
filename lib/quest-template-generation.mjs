// Seeded bounded quest templates with explicit prerequisite slots and
// local fact eligibility; emits objective DAG data, not story text.
export function generateQuestTemplates({slots,templates,facts={},seed=1,maxChecks=100000}){
 const t=x=>typeof x==="string"&&x.length>0&&!["__proto__","constructor","prototype"].includes(x),q=x=>Number.isSafeInteger(x)&&x>=0,s=x=>x===null||typeof x==="string"||typeof x==="boolean"||typeof x==="number"&&Number.isFinite(x);
 if(!Array.isArray(slots)||slots.length>128||!Array.isArray(templates)||templates.length>10000||!facts||typeof facts!=="object"||Array.isArray(facts)||!Object.entries(facts).every(([k,v])=>t(k)&&s(v))||!Number.isSafeInteger(seed)||!q(maxChecks))throw Error("invalid quest generation");
 const slotMap=new Map(),groups=new Map(),ids=new Set();
 for(const a of slots){if(!a||!t(a.id)||slotMap.has(a.id)||!t(a.kind)||!Array.isArray(a.requires)||a.requires.length>128||new Set(a.requires).size!==a.requires.length||!a.requires.every(k=>slotMap.has(k)))throw Error("slots must be parent-first");slotMap.set(a.id,a);groups.set(a.kind,[])}
 for(const a of templates){if(!a||!t(a.id)||ids.has(a.id)||!t(a.kind)||!t(a.event)||!q(a.goal)||!a.goal||!q(a.weight)||!a.weight||a.weight>1000000||!a.when||typeof a.when!=="object"||Array.isArray(a.when)||!Object.entries(a.when).every(([k,v])=>t(k)&&s(v)))throw Error("invalid template");ids.add(a.id);if(groups.has(a.kind))groups.get(a.kind).push(a)}
 let rng=seed>>>0,checks=0;const objectives=[];for(const a of slots){const eligible=[];let total=0;for(const b of groups.get(a.kind).slice().sort((x,y)=>x.id<y.id?-1:1)){if(checks>=maxChecks)return {status:"budget",objectives:[],checks};checks++;if(Object.entries(b.when).every(([k,v])=>Object.hasOwn(facts,k)&&facts[k]===v)){eligible.push(b);total+=b.weight}}
  if(!eligible.length)return {status:"unavailable",slot:a.id,objectives:[],checks};rng=(Math.imul(rng,1664525)+1013904223)>>>0;let choice=Math.floor(rng/4294967296*total),selected=eligible.at(-1);for(const b of eligible){choice-=b.weight;if(choice<0){selected=b;break}}objectives.push({id:a.id,template:selected.id,kind:selected.event,goal:selected.goal,progress:0,requires:a.requires.slice()});
 }
 return {status:"complete",objectives,checks};
}
