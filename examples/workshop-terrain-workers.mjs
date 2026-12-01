import {fileURLToPath} from "node:url";
import {parallelMap} from "../lib/parallel-map.mjs";
import {createTerrainRebuildSession} from "./workshop-terrain-rebuild.mjs";
const worker=fileURLToPath(new URL("../lib/heightfield-mesh-worker.mjs",import.meta.url));
// Run real worker_threads using the existing parallel-map implementation.
// Edit while jobs are in flight; stale results cannot publish.
export async function runTerrainWorkers(){
 const session=createTerrainRebuildSession({width:65,height:65,chunkSize:16,maxInFlight:4});
 const first=session.edit({expected:0,stamps:[{x:8,y:8,radius:1,delta:3},{x:56,y:56,radius:1,delta:2}]});
 if(first.status!=="committed")throw Error("initial edit");
 const tasks=session.take(),pending=parallelMap(worker,tasks.map(t=>t.input),{workers:2});
 session.edit({expected:1,stamps:[{x:8,y:8,radius:0,delta:4}]});
 let results;try{results=await pending}catch(e){for(const t of tasks)session.finish(t,{status:"failed"});throw e}
 const firstResults=tasks.map((t,i)=>({id:t.job.id,...session.finish(t,results[i])}));
 const retry=session.take();let second;try{second=await parallelMap(worker,retry.map(t=>t.input),{workers:2})}catch(e){for(const t of retry)session.finish(t,{status:"failed"});throw e}
 const secondResults=retry.map((t,i)=>({id:t.job.id,...session.finish(t,second[i])}));
 return {firstResults,secondResults,stats:session.stats(),editedHeight:session.mesh("0:0")?.mesh.vertices.find(v=>v[0]===8&&v[2]===8)?.[1]};
}
