// Pure immutable-generation manifest planner. Stage all changed region files
// before publishing a new root manifest. The existing save layer owns I/O.
const label=v=>typeof v==="string"&&/^[a-zA-Z0-9_-]{1,160}$/.test(v),q=Number.isSafeInteger;
export function planRegionCommit({current,expected,changes}){
 if(!current||!q(current.generation)||current.generation<0||!q(expected)||!Array.isArray(current.regions)||current.regions.length>100000||!Array.isArray(changes)||changes.length>100000)throw Error("invalid region manifest");
 const map=new Map();for(const r of current.regions){if(!r||!label(r.id)||!label(r.file)||!q(r.generation)||r.generation<0||r.generation>current.generation||map.has(r.id))throw Error("invalid region reference");map.set(r.id,{...r})}
 if(expected!==current.generation)return {status:"stale"};
 if(!q(expected+1))throw Error("generation overflow");
 const generation=expected+1,seen=new Set(),writes=[];
 for(const c of changes){if(!c||!label(c.id)||seen.has(c.id)||typeof c.remove!=="boolean")throw Error("invalid change");seen.add(c.id);if(c.remove){map.delete(c.id);continue}const file="g"+generation+"_"+c.id;if(!label(file))throw Error("file identity too long");const row={id:c.id,file,generation};map.set(c.id,row);writes.push(row)}
 if(map.size>100000)return {status:"budget"};
 return {status:"planned",generation,writes:writes.map(r=>({...r})),manifest:{generation,regions:[...map.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)}};
}
export function admitRegionManifest({plan,receipts}){
 if(!plan||plan.status!=="planned"||!Array.isArray(receipts)||receipts.length!==plan.writes.length)return {status:"incomplete"};
 const done=new Map(receipts.map(r=>[r.file,r]));
 if(done.size!==receipts.length||plan.writes.some(w=>{const r=done.get(w.file);return !r||r.status!=="stored"||r.generation!==w.generation}))return {status:"incomplete"};
 return {status:"ready",manifest:plan.manifest};
}
