import {summarizeRuns} from "./regression.mjs";
import {fingerprint} from "./simulation.mjs";
const label=s=>typeof s==="string"&&s.length>0&&s.length<=500;
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
// Trusted synchronous workload, measured from start to return. Validation is outside the timed interval.
export function benchmarkCase(spec,{warmup=1,repeats=5,hardware,clock=()=>performance.now()}={}){
 if(!spec||!["case","workload","engine","configuration"].every(k=>label(spec[k]))||typeof spec.run!=="function"||!label(hardware)||!integer(warmup,0,20)||!integer(repeats,1,100)||typeof clock!=="function")throw Error("invalid benchmark configuration");
 let reference=null,hash=null,lastMetrics=null;const samples=[];
 for(let i=0;i<warmup+repeats;i++){
  const start=clock(),result=spec.run(),end=clock();
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)throw Error("invalid benchmark clock");
  if(!result||typeof result.hash!=="string"||!/^[a-f0-9]{64}$/.test(result.hash)||!result.metrics||Object.getPrototypeOf(result.metrics)!==Object.prototype||Object.keys(result.metrics).length>256||Object.entries(result.metrics).some(([k,v])=>!label(k)||k.startsWith("time.")||!Number.isFinite(v)||v<0))throw Error("invalid benchmark result");
  const key=fingerprint({hash:result.hash,metrics:result.metrics});
  if(reference!==null&&key!==reference)throw Error("deterministic benchmark mismatch at run "+i);
  reference=key;hash=result.hash;lastMetrics={...result.metrics};
  if(i>=warmup)samples.push(end-start);
 }
 const timing=summarizeRuns(samples);
 const metrics={...lastMetrics,...Object.fromEntries(Object.entries(timing).filter(([k])=>k!=="count").map(([k,v])=>["time."+k+"_ms",v]))};
 return {case:spec.case,workload:spec.workload,engine:spec.engine,configuration:spec.configuration,hardware,hash,warmup,repeats,samples_ms:samples,metrics};
}
