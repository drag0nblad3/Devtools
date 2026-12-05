// Portable reference kernel; see docs/advanced-game-systems-stage2.md.
export function partitionRuleSources({facts,operations,rules}){
 const plain=o=>o&&typeof o==="object"&&!Array.isArray(o);
 const id=s=>typeof s==="string"&&/^[A-Za-z][A-Za-z0-9_.-]{0,79}$/.test(s)&&!["constructor","prototype","__proto__"].includes(s);
 if(!plain(facts)||!plain(operations)||!Array.isArray(rules)||rules.length>1000)throw Error("invalid rule source");
 const seen=new Set(),groups=new Map();let nodes=0;
 function expr(e,refs,depth=0){
  if(++nodes>20000||depth>32||!plain(e))throw Error("invalid expression");
  const keys=Object.keys(e);
  if(keys.length===1&&Object.hasOwn(e,"literal")){const v=e.literal;if(!["string","boolean","number"].includes(typeof v)||typeof v==="number"&&!Number.isFinite(v))throw Error("invalid literal");return {literal:v}}
  if(keys.length===1&&Object.hasOwn(e,"fact")){if(!id(e.fact)||!Object.hasOwn(facts,e.fact))throw Error("unknown fact");refs.add(e.fact);return {fact:e.fact}}
  if(keys.length!==2||!Object.hasOwn(e,"op")||!Object.hasOwn(e,"args")||!id(e.op)||!Array.isArray(e.args))throw Error("invalid expression node");
  return {op:e.op,args:e.args.map(a=>expr(a,refs,depth+1))};
 }
 const sorted=o=>Object.fromEntries(Object.keys(o).sort().map(k=>[k,o[k]]));
 for(const [k,t] of Object.entries(facts))if(!id(k)||!["string","boolean","number"].includes(t))throw Error("invalid fact declaration");
 for(const [k,s] of Object.entries(operations)){if(!id(k)||!plain(s)||Object.entries(s).some(([a,t])=>!id(a)||!["string","boolean","number"].includes(t)))throw Error("invalid operation declaration")}
 for(const r of rules){if(!plain(r)||!id(r.id)||seen.has(r.id)||!id(r.event)||!Number.isSafeInteger(r.priority??0)||!Array.isArray(r.emit)||r.emit.length>128)throw Error("invalid rule");seen.add(r.id);
  let g=groups.get(r.event);if(!g){g={refs:new Set(),ops:new Set(),rules:[]};groups.set(r.event,g)}
  const when=expr(r.when??{literal:true},g.refs),emit=r.emit.map(o=>{if(!plain(o)||!id(o.op)||!Object.hasOwn(operations,o.op)||!plain(o.args))throw Error("invalid operation");g.ops.add(o.op);return {op:o.op,args:Object.fromEntries(Object.keys(o.args).sort().map(k=>[k,expr(o.args[k],g.refs)]))}});
  g.rules.push({id:r.id,event:r.event,priority:r.priority??0,when,emit});
 }
 return {version:1,events:[...groups].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([event,g])=>({event,program:{facts:sorted(Object.fromEntries([...g.refs].map(k=>[k,facts[k]]))),operations:sorted(Object.fromEntries([...g.ops].map(k=>[k,sorted(operations[k])]))),rules:g.rules.sort((a,b)=>a.priority-b.priority||(a.id<b.id?-1:1))}}))};
}
