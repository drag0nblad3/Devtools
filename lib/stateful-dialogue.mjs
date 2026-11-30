// Stateful branching dialogue with scalar facts and explicit choice effects.
// Atomic revision check, no scripts, reflection, or implicit mutations.
export function advanceDialogue({nodes,state,choices,maxSteps=100000}){
 const t=x=>typeof x==="string"&&x.length>0&&x.length<=160&&!["__proto__","constructor","prototype"].includes(x),scalar=x=>x===null||typeof x==="boolean"||typeof x==="string"||typeof x==="number"&&Number.isFinite(x),q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(nodes)||!nodes.length||nodes.length>100000||!Array.isArray(choices)||choices.length>100000||!q(maxSteps)||!state||!t(state.node)||!q(state.revision)||!state.facts||Array.isArray(state.facts)||typeof state.facts!=="object"||!Object.entries(state.facts).every(([k,v])=>t(k)&&scalar(v)))throw Error("invalid dialogue");
 const map=new Map(),ids=new Set();
 for(const n of nodes){if(!n||!t(n.id)||map.has(n.id)||typeof n.terminal!=="boolean"||!Array.isArray(n.choices)||n.choices.length>10000)throw Error("invalid dialogue node");map.set(n.id,n)}
 if(!map.has(state.node))throw Error("unknown node");
 for(const n of nodes){const seen=new Set();for(const c of n.choices){if(!c||!t(c.id)||seen.has(c.id)||!map.has(c.to)||!c.when||typeof c.when!=="object"||Array.isArray(c.when)||!Object.entries(c.when).every(([k,v])=>t(k)&&scalar(v))||!c.set||typeof c.set!=="object"||Array.isArray(c.set)||!Object.entries(c.set).every(([k,v])=>t(k)&&scalar(v)))throw Error("invalid choice");seen.add(c.id)}}
 let cursor={node:state.node,revision:state.revision,facts:{...state.facts}},steps=0;const receipts=[];
 function available(){const n=map.get(cursor.node);return n.terminal?[]:n.choices.filter(c=>Object.entries(c.when).every(([k,v])=>Object.hasOwn(cursor.facts,k)&&cursor.facts[k]===v))}
 for(const a of choices){if(!a||!t(a.id)||ids.has(a.id)||!t(a.choice)||!q(a.expected)||typeof a.approved!=="boolean")throw Error("invalid dialogue action");ids.add(a.id);const c=available().find(c=>c.id===a.choice);const status=a.expected!==cursor.revision?"stale":!a.approved?"blocked":!c?"unavailable":steps>=maxSteps?"budget":"committed";if(status==="committed"){if(!q(cursor.revision+1))throw Error("revision overflow");cursor={node:c.to,revision:cursor.revision+1,facts:{...cursor.facts,...c.set}};steps++}receipts.push({id:a.id,status,node:cursor.node,revision:cursor.revision})}
 return {state:cursor,available:available().map(c=>c.id),terminal:map.get(cursor.node).terminal,receipts};
}
