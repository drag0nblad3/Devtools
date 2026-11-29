import {parentPort,workerData} from "node:worker_threads";
import {runTrial} from "./simulation.mjs";
try{
 const {default:adapter}=await import(workerData.adapterURL);
 const results=workerData.group.map(({seed,index})=>({index,result:runTrial(adapter,seed,workerData.trialOptions)}));
 parentPort.postMessage({results});
}catch(e){parentPort.postMessage({error:String(e?.message??e).slice(0,1000)})}
