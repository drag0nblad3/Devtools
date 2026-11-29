import {Worker} from "node:worker_threads";
import {availableParallelism} from "node:os";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
// Dynamic scheduling of independent, trusted local module tasks.
// Results retain input ordering even when workers finish out of order.
export async function parallelMap(modulePath,inputs,{workers=Math.min(4,availableParallelism()),timeoutMs=120000}={}){
 if(typeof modulePath!=="string"||!modulePath||!Array.isArray(inputs)||inputs.length>100000||!Number.isSafeInteger(workers)||workers<1||workers>8||!Number.isSafeInteger(timeoutMs)||timeoutMs<100||timeoutMs>3600000)throw Error("invalid parallel map");
 if(!inputs.length)return [];
 const moduleURL=pathToFileURL(resolve(modulePath)).href,results=new Array(inputs.length),active=new Set();
 let cursor=0;
 try{
  await Promise.all(Array.from({length:Math.min(workers,inputs.length)},()=>new Promise((resolveTask,reject)=>{
   const worker=new Worker(new URL("./map-worker.mjs",import.meta.url),{workerData:{moduleURL}});
   active.add(worker);let current=-1,settled=false,timer;
   const finish=e=>{if(settled)return;settled=true;clearTimeout(timer);e?reject(e):resolveTask()};
   const dispatch=()=>{
    if(cursor===inputs.length){finish();return}
    current=cursor++;
    clearTimeout(timer);timer=setTimeout(()=>finish(Error("parallel map task timeout: "+current)),timeoutMs);
    try{worker.postMessage({index:current,input:inputs[current]})}catch(e){finish(e)}
   };
   timer=setTimeout(()=>finish(Error("parallel map startup timeout")),timeoutMs);
   worker.on("message",msg=>{
    if(settled)return;
    if(msg?.ready===true&&current===-1){dispatch();return}
    if(msg?.index!==current||current<0||!["complete","failed"].includes(msg.status)){finish(Error("worker result identity mismatch"));return}
    results[current]=msg.status==="complete"?{status:"complete",value:msg.value}:{status:"failed",error:String(msg.error).slice(0,1000)};
    dispatch()
   });
   worker.once("error",finish);
   worker.once("exit",code=>{active.delete(worker);finish(Error("worker exited: "+code))})
  })));
  if(Object.keys(results).length!==inputs.length)throw Error("incomplete map results");
  return results
 }finally{await Promise.allSettled([...active].map(w=>w.terminate()))}
}
