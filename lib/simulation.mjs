import {summarizeRuns} from "./regression.mjs";
import {Random} from "./random.mjs";
import {fingerprint} from "./state-fingerprint.mjs";
export {Random,fingerprint};

export function runTrial(adapter,seed,{maxSteps=1000,traceEvery=0}={}){
 if(!Number.isSafeInteger(maxSteps)||maxSteps<1||maxSteps>1000000||!Number.isSafeInteger(traceEvery)||traceEvery<0)throw Error("invalid trial settings");
 for(const key of ["create","step","done","metrics"])if(typeof adapter?.[key]!=="function")throw Error("missing adapter "+key);
 const rng=new Random(seed),trace=[];
 let steps=0,state,phase="create";
 try{
  state=adapter.create(rng,seed);
  function check(){
   if(typeof adapter.invariant==="function"){
    const ok=adapter.invariant(state);
    if(ok!==true)throw Error(typeof ok==="string"?ok:"invariant failed");
   }
  }
  function capture(){trace.push({step:steps,hash:fingerprint({state,rng:rng.state})})}
  phase="initial";check();if(traceEvery)capture();
  phase="step";
  while(!adapter.done(state)&&steps<maxSteps){
   state=adapter.step(state,rng);steps++;check();if(traceEvery&&steps%traceEvery===0)capture();
  }
  phase="final";
  const status=adapter.done(state)?"complete":"limit";
  const metrics=adapter.metrics(state);
  if(!metrics||typeof metrics!=="object"||Array.isArray(metrics)||Object.values(metrics).some(v=>typeof v!=="number"||!Number.isFinite(v)))throw Error("metrics must be finite numeric values");
  const hash=fingerprint({state,rng:rng.state});
  if(traceEvery&&trace.at(-1)?.step!==steps)trace.push({step:steps,hash});
  return {seed,status,steps,metrics:{...metrics},hash,trace};
 }catch(e){return {seed,status:"failed",steps,phase,error:String(e?.message??e).slice(0,1000),trace}}
}
export function runBatch(adapter,seeds,options={}){
 if(!Array.isArray(seeds)||!seeds.length||seeds.length>10000||seeds.some(s=>!Number.isSafeInteger(s))||new Set(seeds.map(s=>s>>>0)).size!==seeds.length)throw Error("invalid or duplicate seeds");
 return summarizeTrials(seeds.map(seed=>runTrial(adapter,seed,options)));
}
export function summarizeTrials(results){
 const counts={complete:0,limit:0,failed:0},values=new Map();
 for(const r of results){
  counts[r.status]++;
  if(r.status!=="complete")continue;
  for(const [key,v] of Object.entries(r.metrics)){if(!values.has(key))values.set(key,[]);values.get(key).push(v)}
 }
 const metrics=Object.fromEntries([...values].map(([key,nums])=>{
  // summarizeRuns is designed for nonnegative durations; shift signed metrics first.
  const min=Math.min(...nums),shift=Math.min(0,min),s=summarizeRuns(nums.map(v=>v-shift));
  for(const k of ["min","median","p95","p99","max","mean"])s[k]+=shift;
  return [key,s];
 }));
 return {trials:results.length,counts,metrics,failures:results.filter(r=>r.status!=="complete").map(({seed,status,steps,phase,error})=>({seed,status,steps,phase,error})),results};
}
export function replayCheck(adapter,expected,options={}){
 const r=runTrial(adapter,expected.seed,options);
 const expectedTrace=expected.trace??[],actualTrace=r.trace??[];
 const first=expectedTrace.find((v,i)=>v.step!==actualTrace[i]?.step||v.hash!==actualTrace[i]?.hash);
 const same=r.status===expected.status&&r.steps===expected.steps&&r.hash===expected.hash&&r.error===expected.error&&r.phase===expected.phase&&fingerprint(r.metrics??{})===fingerprint(expected.metrics??{})&&expectedTrace.length===actualTrace.length&&!first;
 return {ok:same,firstDivergenceStep:first?.step??(same?null:Math.min(expected.steps,r.steps)),result:r};
}
