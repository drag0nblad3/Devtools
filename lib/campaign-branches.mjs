// Stateful campaign cursor with explicit facts and resource costs.
// Branch transitions are atomic and revisioned; no implicit rewards.
export function advanceCampaign({nodes,state,commands}){
 const t=x=>typeof x==="string"&&x.length>0&&!["__proto__","constructor","prototype"].includes(x),q=x=>Number.isSafeInteger(x)&&x>=0,s=x=>x===null||typeof x==="string"||typeof x==="boolean"||typeof x==="number"&&Number.isFinite(x);
 const facts=x=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.entries(x).every(([k,v])=>t(k)&&s(v));
 if(!Array.isArray(nodes)||!nodes.length||nodes.length>10000||!Array.isArray(commands)||commands.length>100000||!state||!t(state.node)||!q(state.revision)||!q(state.budget)||!facts(state.facts)||!Array.isArray(state.visited)||!state.visited.every(t))throw Error("invalid campaign");
 const map=new Map(),ids=new Set(),receipts=[];for(const n of nodes){if(!n||!t(n.id)||map.has(n.id)||typeof n.terminal!=="boolean"||!Array.isArray(n.edges)||n.edges.length>1000)throw Error("invalid node");map.set(n.id,n)}
 for(const n of nodes){const seen=new Set();for(const e of n.edges){if(!e||!t(e.id)||seen.has(e.id)||!map.has(e.to)||!q(e.cost)||!facts(e.when)||!facts(e.set)||typeof e.once!=="boolean")throw Error("invalid edge");seen.add(e.id)}}
 if(!map.has(state.node)||state.visited.some(x=>!map.has(x)))throw Error("unknown node");
 let cursor={...state,facts:{...state.facts},visited:[...new Set(state.visited.concat(state.node))]};const visited=new Set(cursor.visited);
 const available=()=>map.get(cursor.node).terminal?[]:map.get(cursor.node).edges.filter(e=>e.cost<=cursor.budget&&(!e.once||!visited.has(e.to))&&Object.entries(e.when).every(([k,v])=>Object.hasOwn(cursor.facts,k)&&cursor.facts[k]===v));
 for(const c of commands){if(!c||!t(c.id)||ids.has(c.id)||!t(c.edge)||!q(c.expected)||typeof c.approved!=="boolean")throw Error("invalid command");ids.add(c.id);const e=available().find(e=>e.id===c.edge),status=c.expected!==cursor.revision?"stale":!c.approved?"blocked":!e?"unavailable":"committed";if(status==="committed"){if(!q(cursor.revision+1))throw Error("revision overflow");cursor.node=e.to;cursor.budget-=e.cost;Object.assign(cursor.facts,e.set);cursor.revision++;visited.add(e.to)}receipts.push({id:c.id,status,node:cursor.node,revision:cursor.revision})}
 cursor.visited=[...visited];return {state:cursor,available:available().map(e=>e.id),terminal:map.get(cursor.node).terminal,receipts};
}
