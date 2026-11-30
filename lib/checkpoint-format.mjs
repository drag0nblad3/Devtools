import {fingerprint} from "./state-fingerprint.mjs";
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const int=n=>Number.isSafeInteger(n)&&n>=0;
export function sealCheckpoint(kind,version,state){
 if(!label(kind)||!int(version)||version<1)throw Error("invalid checkpoint format");
 const body={kind,version,state:structuredClone(state)};
 return {...body,hash:fingerprint(body)}
}
export function openCheckpoint(packet,kind,version){
 if(!packet||packet.kind!==kind||packet.version!==version||typeof packet.hash!=="string"||packet.hash!==fingerprint({kind:packet.kind,version:packet.version,state:packet.state}))throw Error("checkpoint format or integrity mismatch");
 return structuredClone(packet.state)
}
