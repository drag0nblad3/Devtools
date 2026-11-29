import {Worker} from "node:worker_threads";
import {availableParallelism} from "node:os";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {summarizeTrials} from "./simulation.mjs";

// Trusted local adapter module exports a deterministic adapter as default.
// No eval, arbitrary source strings or remote module URLs.
export async function runParallel(adapterPath,seeds,{workers=Math.min(4,availableParallelism()),timeoutMs=120000,trialOptions={}}={}){
 if(typeof adapterPath!=="string"||!adapterPath||!Array.isArray(seeds)||!seeds.length||seeds.length>10000||seeds.some(s=>!Number.isSafeInteger(s))||new Set(seeds.map(s=>s>>>0)).size!==seeds.length||!Number.isInteger(workers)||workers<1||workers>8||!Number.isSafeInteger(timeoutMs)||timeoutMs<100||timeoutMs>3600000)throw Error("invalid parallel settings");
 const adapterURL=pathToFileURL(resolve(adapterPath)).href;
 const count=Math.min(workers,seeds.length),groups=Array.from({length:count},()=>[]);
 seeds.forEach((seed,index)=>groups[index%count].push({seed,index}));
 const active=new Set(),results=new Array(seeds.length);
 try{
  await Promise.all(groups.map(group=>new Promise((resolve,reject)=>{
   const worker=new Worker(new URL("./trial-worker.mjs",import.meta.url),{workerData:{adapterURL,group,trialOptions}});
   active.add(worker);
   let settled=false;
   const finish=(error,data)=>{
    if(settled)return;settled=true;clearTimeout(timer);
    if(error){reject(error);return}
    try{
     if(!Array.isArray(data)||data.length!==group.length)throw Error("worker result count mismatch");
     for(let i=0;i<group.length;i++){
      const {index,seed}=group[i],row=data[i];
      if(row.index!==index||row.result?.seed!==seed||!["complete","limit","failed"].includes(row.result?.status))throw Error("worker result identity mismatch");
      results[index]=row.result;
     }
     resolve();
    }catch(e){reject(e)}
   };
   const timer=setTimeout(()=>finish(Error("simulation worker timeout")),timeoutMs);
   worker.once("message",data=>finish(data?.error?Error(data.error):null,data?.results));
   worker.once("error",e=>finish(e));
   worker.once("exit",code=>{active.delete(worker);if(!settled)finish(Error("simulation worker exited before result: "+code))});
  })));
  if(results.some(x=>!x)||Object.keys(results).length!==seeds.length)throw Error("incomplete simulation batch");
  return {...summarizeTrials(results),workers:count};
 }finally{
  // Stop all siblings on worker failure/timeout, and do not leave threads alive.
  await Promise.allSettled([...active].map(w=>w.terminate()));
 }
}
