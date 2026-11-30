import {createHash} from "node:crypto";
function canonical(value,seen=new Set()){
 if(value===null||typeof value==="boolean"||typeof value==="string")return JSON.stringify(value);
 if(typeof value==="number"){if(!Number.isFinite(value))throw Error("nonfinite simulation state");return JSON.stringify(value)}
 if(typeof value!=="object"||seen.has(value))throw Error("non-JSON or cyclic simulation state");
 seen.add(value);let out;
 if(Array.isArray(value)){
  if(Object.keys(value).length!==value.length||Array.from({length:value.length},(_,i)=>i).some(i=>!Object.hasOwn(value,i)))throw Error("sparse or augmented array");
  out="["+value.map(v=>canonical(v,seen)).join(",")+"]";
 }else{
  if(Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)throw Error("state must be plain JSON");
  out="{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+canonical(value[k],seen)).join(",")+"}";
 }
 seen.delete(value);return out;
}
export function fingerprint(value){return createHash("sha256").update(canonical(value)).digest("hex")}
