import {createHash} from "node:crypto";
import {Random} from "./random.mjs";
import {fingerprint} from "./state-fingerprint.mjs";
// Stable, independently addressed 32-bit streams; no global random state.
// Paths are typed JSON arrays; ["a",1] differs from ["a","1"].
export function generationSeed(seed,path){
 if(!Number.isSafeInteger(seed)||!Array.isArray(path)||path.length>64||path.some(x=>!(typeof x==="string"&&x.length>0&&x.length<=256)&&!Number.isSafeInteger(x)))throw Error("invalid generation seed path");
 return createHash("sha256").update(JSON.stringify(["devtools-generation-v1",seed,path])).digest().readUInt32LE(0)
}
export function generationStream(seed,...path){return new Random(generationSeed(seed,path))}
export function weightedIndex(rng,weights){
 if(!Array.isArray(weights)||!weights.length||weights.length>100000||weights.some(w=>!Number.isSafeInteger(w)||w<0))throw Error("invalid weights");
 let total=0;for(const w of weights){total+=w;if(total>4294967296)throw Error("weight overflow")}
 if(!total)return -1;
 let roll=rng.int(total);
 if(!Number.isInteger(roll)||roll<0||roll>=total)throw Error("invalid random receipt");
 for(let i=0;i<weights.length;i++){if(roll<weights[i])return i;roll-=weights[i]}
 throw Error("invalid selection")
}
// Reproducible content identity includes generator version and configuration,
// not a timestamp or the order in which independent content was requested.
export function generationIdentity(generator,version,seed,config){
 if(typeof generator!=="string"||!generator||!Number.isSafeInteger(version)||version<1||!Number.isSafeInteger(seed))throw Error("invalid generator identity");
 return fingerprint({generator,version,seed,config})
}
