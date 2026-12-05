// Exact chord conflict audit across explicitly co-active input contexts.
// Engine adapters normalize physical keys/buttons and own actual dispatch.
// Modifier chords are exact matches, not ambiguous subset combinations.
const tag=v=>typeof v==="string"&&/^[a-zA-Z0-9_.-]{1,100}$/.test(v);
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const devices=["keyboard","mouse","gamepad","touch"];
export function auditInputBindings({contexts,bindings,coactive=[],required=[],maxBindings=10000,maxConflicts=1000,maxChecks=1000000}){
 if(!Array.isArray(contexts)||contexts.length>256||!contexts.every(tag)||new Set(contexts).size!==contexts.length||!Array.isArray(bindings)||bindings.length>maxBindings||!Array.isArray(coactive)||coactive.length>32768||!Array.isArray(required)||required.length>maxBindings||![maxBindings,maxConflicts,maxChecks].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000))throw Error("invalid input audit");
 const known=new Set(contexts),overlap=new Set(),pair=(a,b)=>[a,b].sort(cmp).join(":");
 for(const p of coactive){if(!Array.isArray(p)||p.length!==2||!p.every(c=>known.has(c))||p[0]===p[1])throw Error("invalid context pair");overlap.add(pair(...p))}
 const ids=new Set(),groups=new Map(),mapped=new Set(),duplicates=[];
 for(const b of bindings){
  if(!b||!tag(b.id)||ids.has(b.id)||!tag(b.action)||!known.has(b.context)||!devices.includes(b.device)||!tag(b.control)||!Array.isArray(b.modifiers??[])||(b.modifiers??[]).length>8||!(b.modifiers??[]).every(tag)||new Set(b.modifiers??[]).size!==(b.modifiers??[]).length)throw Error("invalid input binding");
  ids.add(b.id);const chord=JSON.stringify([b.device,b.control,[...(b.modifiers??[])].sort(cmp)]);const group=groups.get(chord)??[];group.push(b);groups.set(chord,group);mapped.add(JSON.stringify([b.context,b.action,b.device]));
 }
 const conflicts=[];let total=0,checks=0;
 for(const [chord,group] of [...groups].sort((a,b)=>cmp(a[0],b[0]))){
  group.sort((a,b)=>cmp(a.id,b.id));
  for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
   if(++checks>maxChecks)return {status:"budget",checks};
   const a=group[i],b=group[j];if(a.context!==b.context&&!overlap.has(pair(a.context,b.context)))continue;
   const row={a:a.id,b:b.id,chord:JSON.parse(chord),actions:[a.action,b.action],contexts:[a.context,b.context]};
   if(a.action===b.action){if(duplicates.length<maxConflicts)duplicates.push(row);continue}
   total++;if(conflicts.length<maxConflicts)conflicts.push(row);
  }
 }
 const missing=[],seen=new Set();
 for(const r of required){if(!r||!known.has(r.context)||!tag(r.action)||!devices.includes(r.device))throw Error("invalid required binding");const k=JSON.stringify([r.context,r.action,r.device]);if(seen.has(k))throw Error("duplicate requirement");seen.add(k);if(!mapped.has(k))missing.push({...r})}
 return {status:"complete",ok:total===0&&missing.length===0,conflicts,total,truncated:total>conflicts.length,duplicates,missing,checks};
}
