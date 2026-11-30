import {planToolBundle} from "./tool-bundle.mjs";
import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
const sha=s=>typeof s==="string"&&/^[a-f0-9]{40}$/.test(s);
const hex=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
// Read-only lock: caller records an already verified source revision, not a git operation.
export function createToolLock(root,roots,revision){
 if(!sha(revision))throw Error("full commit SHA required");
 const plan=planToolBundle(root,roots);
 return sealCheckpoint("devtools-lock",1,{revision,roots:plan.roots,external:plan.external,files:plan.files.map(({source,target,sha256,bytes})=>({source,target,sha256,bytes}))})
}
export function auditToolLock(root,packet,{revision,destination=null}={}){
 if(!sha(revision))throw Error("full commit SHA required");
 const lock=openCheckpoint(packet,"devtools-lock",1);
 if(!sha(lock.revision)||!Array.isArray(lock.roots)||!Array.isArray(lock.files)||!Array.isArray(lock.external)||lock.files.length>512)throw Error("invalid tool lock");
 const prior=new Map();
 for(const row of lock.files){
  if(!row||typeof row.source!=="string"||typeof row.target!=="string"||!hex(row.sha256)||!Number.isSafeInteger(row.bytes)||row.bytes<0||prior.has(row.source))throw Error("invalid lock file");
  prior.set(row.source,row)
 }
 const plan=planToolBundle(root,lock.roots,{destination}),current=new Map(plan.files.map(row=>[row.source,row]));
 const sourceChanges=[];
 for(const [path,old] of prior){
  const row=current.get(path);
  if(!row)sourceChanges.push({path,status:"removed"});
  else if(row.sha256!==old.sha256||row.target!==old.target||row.bytes!==old.bytes)sourceChanges.push({path,status:"changed"})
 }
 for(const path of current.keys())if(!prior.has(path))sourceChanges.push({path,status:"added"});
 sourceChanges.sort((a,b)=>a.path<b.path?-1:1);
 const externalChanged=JSON.stringify(lock.external)!==JSON.stringify(plan.external),revisionMatches=revision===lock.revision;
 const destinationChanges=destination===null?null:plan.files.filter(f=>f.status!=="identical").map(f=>({path:f.target,status:f.status}));
 return {ok:revisionMatches&&!sourceChanges.length&&!externalChanged&&(destinationChanges===null||!destinationChanges.length),revisionMatches,lockedRevision:lock.revision,sourceChanges,externalChanged,destinationChanges,files:plan.files.length}
}
