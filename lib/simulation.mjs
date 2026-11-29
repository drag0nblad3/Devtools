import {createHash} from "node:crypto";
import {summarizeRuns} from "./regression.mjs";

// Portable, explicitly seeded PRNG. State may be checkpointed.
export class Random {
 constructor(seed){if(!Number.isSafeInteger(seed))throw Error("invalid seed");this.state=seed>>>0}
 nextUint(){this.state=(Math.imul(this.state,1664525)+1013904223)>>>0;return this.state}
 next(){return this.nextUint()/4294967296}
 int(max){
  if(!Number.isSafeInteger(max)||max<1||max>4294967296)throw Error("invalid integer range");
  const limit=Math.floor(4294967296/max)*max;let x;do{x=this.nextUint()}while(x>=limit);return x%max;
 }
}
function canonical(value,seen=new Set()){
 if(value===null||typeof value==="boolean"||typeof value==="string")return JSON.stringify(value);
 if(typeof value==="number"){if(!Number.isFinite(value))throw Error("nonfinite simulation state");return JSON.stringify(value)}
 if(typeof value!=="object"||seen.has(value))throw Error("non-JSON or cyclic simulation state");
 seen.add(value);let out;
 if(Array.isArray(value)){
  if(Object.keys(value).length!==value.length||Array.from({length:value.length},(_,i)=>i).some(i=>!Object.hasOwn(value,i)))throw Error("sparse or augmented array");
  out="["+value.map(v=>canonical(v,seen)).join(",")+"]";
 }else{
  if(Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)throw Error("state must be plain JSON");
  out="{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+canonical(value[k],seen)).join(",")+"}";
 }
 seen.delete(value);return out;
}
export function fingerprint(value){return createHash("sha256").update(canonical(value)).digest("hex")}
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
