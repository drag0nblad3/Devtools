// Standalone deterministic random-walk fixture, not a game balance model.
import {runBatch,replayCheck} from "../lib/simulation.mjs";
const adapter={
 create:()=>({position:0,steps:0}),
 step:(s,rng)=>({position:s.position+rng.int(3)-1,steps:s.steps+1}),
 done:s=>Math.abs(s.position)>=5||s.steps>=100,
 invariant:s=>Number.isInteger(s.position)&&s.steps<=100,
 metrics:s=>({score:s.position,duration:s.steps,reached:Math.abs(s.position)>=5?1:0})
};
const seeds=Array.from({length:256},(_,i)=>i+1);
const batch=runBatch(adapter,seeds,{maxSteps:100,traceEvery:10});
if(batch.counts.complete!==256||batch.results.some(r=>!replayCheck(adapter,r,{maxSteps:100,traceEvery:10}).ok))throw Error("simulation parity failed");
const {results,...summary}=batch;
console.log(JSON.stringify({...summary,replayed:results.length}));
