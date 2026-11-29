import {parentPort,workerData} from "node:worker_threads";
const task=(await import(workerData.moduleURL)).default;
if(typeof task!=="function")throw Error("worker module must export a default function");
parentPort.on("message",async ({index,input})=>{
 try{const value=await task(input);parentPort.postMessage({index,status:"complete",value})}
 catch(e){parentPort.postMessage({index,status:"failed",error:String(e?.message??e).slice(0,1000)})}
});
parentPort.postMessage({ready:true});
