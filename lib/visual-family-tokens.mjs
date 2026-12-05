// Portable reference kernel; see docs/advanced-game-systems.md.
export function resolveVisualFamily({families,id,variant={}}){
 if(!Array.isArray(families)||families.length>4096||typeof id!=="string"||!variant||typeof variant!=="object"||Array.isArray(variant))throw Error("invalid visual family request");
 const byId=new Map(),token=v=>typeof v==="string"&&v.length>0&&v.length<=160||typeof v==="number"&&Number.isFinite(v)||typeof v==="boolean";
 for(const f of families){if(typeof f?.id!=="string"||!f.id||byId.has(f.id)||f.parent!==null&&typeof f.parent!=="string"||!f.tokens||typeof f.tokens!=="object"||Array.isArray(f.tokens)||Object.values(f.tokens).some(v=>!token(v))||!Array.isArray(f.locked)||f.locked.some(k=>typeof k!=="string")||Object.keys(f.tokens).length>256)throw Error("invalid style family");byId.set(f.id,f)}
 const chain=[],seen=new Set();let cur=id;
 while(cur!==null){if(seen.has(cur)||!byId.has(cur)||chain.length>=64)throw Error("style cycle or missing parent");seen.add(cur);const f=byId.get(cur);chain.unshift(f);cur=f.parent}
 const tokens=new Map(),locked=new Set();
 for(const f of chain){for(const [k,v] of Object.entries(f.tokens)){if(locked.has(k)&&tokens.get(k)!==v)throw Error("locked family token");tokens.set(k,v)}for(const k of f.locked){if(!tokens.has(k))throw Error("unknown locked token");locked.add(k)}}
 for(const [k,v] of Object.entries(variant)){if(!token(v)||!tokens.has(k)||locked.has(k)&&tokens.get(k)!==v)throw Error("invalid variant token");tokens.set(k,v)}
 return {family:id,lineage:chain.map(f=>f.id),tokens:Object.fromEntries(tokens),locked:[...locked].sort()};
}
