import {ScalarField} from "../lib/scalar-field.mjs";
import {SparseField} from "../lib/sparse-field.mjs";
import {PersistentBroadphase} from "../lib/persistent-broadphase.mjs";
import {sweepPairs} from "../lib/broadphase.mjs";
import {Random,fingerprint} from "../lib/simulation.mjs";
import {summarizeRuns} from "../lib/regression.mjs";
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const clock=()=>performance.now();
function elapsed(start){return clock()-start}
function samples(run,repeats){
 const reference=run(),times=[];
 for(let i=0;i<repeats;i++){const r=run();if(r.hash!==reference.hash||fingerprint(r.metrics)!==fingerprint(reference.metrics))throw Error("nondeterministic algorithm result");times.push(r.ms)}
 return {...reference.metrics,hash:reference.hash,timing_ms:summarizeRuns(times),samples_ms:times}
}
// Identical sources, exact same transport coefficients, independent executions.
export function compareFields({side=128,sources=1,steps=12,seed=19,repeats=3}={}){
 if(!integer(side,4,1000)||!integer(sources,1,side*side)||!integer(steps,1,100)||!integer(repeats,1,20)||side*side*steps>20000000)throw Error("invalid field workload");
 const rng=new Random(seed),cells=new Set();while(cells.size<sources)cells.add(rng.int(side*side));
 const points=[...cells].map(i=>[i%side,Math.floor(i/side)]);
 const dense=()=>{
  const f=new ScalarField(side,side);for(const [x,y] of points)f.add(x,y,0,1);
  const t=clock();for(let i=0;i<steps;i++)f.step({x:.125,y:.125,z:0});const ms=elapsed(t);
  const values=f.snapshot();return {values,ms,hash:fingerprint([...values]),metrics:{cellVisits:side*side*steps,active:values.reduce((n,v)=>n+(v!==0),0),mass:f.mass()}}
 };
 const sparse=()=>{
  const f=new SparseField(side,side,{capacity:side*side});for(const [x,y] of points)f.add(x,y,0,1);
  let visits=0;const t=clock();for(let i=0;i<steps;i++){f.begin({fractions:[.125,.125,.125,.125,0,0]});let r;do{r=f.advance(256);visits+=r.used}while(r.status==="pending");if(r.status!=="complete")throw Error("sparse step failed")}const ms=elapsed(t);
  const values=new Float64Array(side*side);for(const {cell:[x,y],value} of f.snapshot())values[x+y*side]=value;
  return {values,ms,hash:fingerprint([...values]),metrics:{cellVisits:visits,active:f.active,mass:f.mass()}}
 };
 const a=dense(),b=sparse();let maxError=0;
 for(let i=0;i<a.values.length;i++)maxError=Math.max(maxError,Math.abs(a.values[i]-b.values[i]));
 if(maxError>1e-10||Math.abs(a.metrics.mass-sources)>1e-7||Math.abs(b.metrics.mass-sources)>1e-7||a.metrics.active!==b.metrics.active)throw Error("field oracle mismatch");
 return {case:"field",side,sources,steps,seed,maxError,dense:samples(dense,repeats),sparse:samples(sparse,repeats)}
}
export function compareBroadphase({count=300,ticks=30,updates=20,motion=.25,domain=40,seed=73,repeats=3}={}){
 if(!integer(count,1,5000)||!integer(ticks,1,100)||!integer(updates,1,count)||!Number.isFinite(motion)||motion<0||motion>20||!integer(domain,4,10000)||!integer(repeats,1,20)||count*ticks>200000)throw Error("invalid collision workload");
 const rng=new Random(seed),initial=Array.from({length:count},(_,i)=>({id:String(i),min:Array.from({length:3},()=>rng.int(domain)-Math.floor(domain/2))})),moves=[];
 for(let t=0;t<ticks;t++)moves.push(Array.from({length:updates},()=>({i:rng.int(count),delta:Array.from({length:3},()=>(rng.int(3)-1)*motion)})));
 const box=(id,min)=>({id,min,max:min.map(v=>v+2)});
 const run=persistent=>{
  const boxes=initial.map(b=>box(b.id,b.min.slice())),index=persistent?new PersistentBroadphase({margin:1,cellSize:4,capacity:count}):null;
  let reindexed=0,updateChecks=0,pairChecks=0,hits=0;const hashes=[],start=clock();
  function put(b){const r=index.put(b.id,b.min,b.max);if(r.status!=="updated")throw Error("broadphase update "+r.status);reindexed+=Number(r.reindexed);updateChecks+=r.checks}
  if(index)for(const b of boxes)put(b);
  for(const frame of moves){
   for(const {i,delta} of frame){const b=boxes[i]=box(boxes[i].id,boxes[i].min.map((v,k)=>v+delta[k]));if(index)put(b)}
   const r=index?index.pairs():sweepPairs(boxes);if(r.status!=="complete")throw Error("pair budget");
   pairChecks+=r.checks;hits+=r.pairs.length;hashes.push(fingerprint(r.pairs.map(p=>JSON.stringify(p)).sort()))
  }
  return {hash:fingerprint(hashes),metrics:{reindexed,updateChecks,pairChecks,hits},ms:elapsed(start)}
 };
 const sweep=samples(()=>run(false),repeats),persistent=samples(()=>run(true),repeats);
 if(sweep.hash!==persistent.hash||sweep.hits!==persistent.hits)throw Error("broadphase oracle mismatch");
 return {case:"broadphase",count,ticks,updates,motion,domain,seed,sweep,persistent}
}
