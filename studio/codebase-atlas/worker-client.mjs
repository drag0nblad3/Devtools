import {runAtlasTask} from "./worker-tasks.mjs";
// One disposable worker per operation. Termination cancels CPU-bound work.
export function openAtlasWorker(){
 if(typeof Worker!=="function")return null;
 const embedded=document.getElementById("atlas-worker-source")?.textContent;
 if(embedded){
  const url=URL.createObjectURL(new Blob([embedded],{type:"text/javascript"}));
  try{return {worker:new Worker(url,{type:"module"}),release:()=>URL.revokeObjectURL(url)};}
  catch(e){URL.revokeObjectURL(url);throw e;}
 }
 return {worker:new Worker(new URL("./index-worker.mjs",document.baseURI),{type:"module"}),release:()=>{}};
}
export async function executeAtlasTask(kind,payload,{signal,open=openAtlasWorker,fallback=runAtlasTask,onMode=()=>{}}={}){
 signal?.throwIfAborted();
 const local=async()=>{
  onMode("main-thread");
  // Let pending paint/cancel events run before a synchronous fallback.
  await new Promise(resolve=>setTimeout(resolve,0));signal?.throwIfAborted();
  return fallback(kind,payload);
 };
 let handle;
 try{handle=open();}catch{return local();}
 if(!handle)return local();
 const {worker,release}=handle;
 onMode("worker");
 try{
  return await new Promise((resolve,reject)=>{
   let finished=false;
   const finish=(fn,value)=>{
    if(finished)return;finished=true;signal?.removeEventListener("abort",abort);
    worker.onmessage=null;worker.onerror=null;worker.onmessageerror=null;
    fn(value);
   };
   const abort=()=>finish(reject,signal.reason??new DOMException("Aborted","AbortError"));
   worker.onmessage=e=>{const d=e.data;if(d?.ok===true)finish(resolve,d.result);else finish(reject,Error(d?.error??"Invalid worker response"));};
   worker.onerror=e=>{e.preventDefault?.();finish(reject,Object.assign(Error("Atlas worker unavailable"),{workerUnavailable:true}));};
   worker.onmessageerror=()=>finish(reject,Error("Atlas worker response could not be decoded"));
   signal?.addEventListener("abort",abort,{once:true});
   if(signal?.aborted){abort();return;}
   try{worker.postMessage({kind,payload});}catch(e){finish(reject,e);}
  });
 }catch(e){
  if(e?.workerUnavailable&&!signal?.aborted){
   // Browser policies may block module/blob workers. Stop the worker first.
   worker.terminate();release();handle=null;return local();
  }
  throw e;
 }finally{if(handle){worker.terminate();release();}}
}
