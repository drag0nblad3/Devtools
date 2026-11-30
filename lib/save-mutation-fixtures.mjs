// Generate bounded, isolated malformed-save fixtures from a synthetic
// JSON-compatible seed record. Never read or modify actual player saves.
export function generateSaveMutations({state,paths,maxFixtures=1000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0&&!["__proto__","constructor","prototype"].includes(x);
 if(!state||typeof state!=="object"||Array.isArray(state)||!Array.isArray(paths)||paths.length>10000||!q(maxFixtures))throw Error("invalid fixtures");
 const encoded=JSON.stringify(state);if(typeof encoded!=="string"||encoded.length>1000000)throw Error("fixture too large");
 const fixtures=[],seen=new Set();
 for(const p of paths){if(!Array.isArray(p)||!p.length||p.length>64||!p.every(t))throw Error("invalid path");const key=JSON.stringify(p);if(seen.has(key))throw Error("duplicate path");seen.add(key);let original=state;for(const k of p){if(!original||typeof original!=="object"||!Object.hasOwn(original,k))throw Error("unknown field");original=original[k]}
  for(const [kind,value] of [["missing",null],["null",null],["wrong_type",typeof original==="string"?123:"invalid"],["negative",-1]]){
   if(fixtures.length>=maxFixtures)return {status:"budget",fixtures};if(kind!=="missing"&&Object.is(original,value))continue;
   const copy=JSON.parse(encoded);let at=copy;for(const k of p.slice(0,-1))at=at[k];const last=p.at(-1);
   if(kind==="missing"){if(Array.isArray(at)&&/^\d+$/.test(last))at.splice(Number(last),1);else delete at[last]}else at[last]=value;
   fixtures.push({id:JSON.stringify([p,kind]),path:p.slice(),kind,state:copy})
  }
 }
 return {status:"complete",fixtures};
}
