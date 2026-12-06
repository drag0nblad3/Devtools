import {benchmarkCase} from "./benchmark-suite.mjs";
// Compare bounded explicit settings on this hardware only. Canonical output
// hashes must match baseline; cost/quality counters may differ within limits.
export function calibrateHardware({candidates,baselineId,train,holdout,makeCase,hardware,repeats=5,warmup=1,maxRuns=10000,maxP95Ratio=1.10,minImprovement=.05,clock}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(candidates)||!candidates.length||candidates.length>128||!Array.isArray(train)||!train.length||!Array.isArray(holdout)||!holdout.length||train.length+holdout.length>128||typeof makeCase!=="function"||!id(hardware)||!u(repeats)||repeats<3||repeats>100||!u(warmup)||warmup>20||!u(maxRuns)||!Number.isFinite(maxP95Ratio)||maxP95Ratio<1||!Number.isFinite(minImprovement)||minImprovement<0||minImprovement>=1)throw Error("invalid calibration");
 const ids=new Set();for(const c of candidates){if(!id(c?.id)||ids.has(c.id)||!Object.hasOwn(c,"settings"))throw Error("invalid configuration");ids.add(c.id)}
 const baseline=candidates.find(c=>c.id===baselineId);if(!baseline)throw Error("missing baseline");
 const workloads=new Set();for(const w of [...train,...holdout]){if(!id(w?.id)||workloads.has(w.id)||!Array.isArray(w.limits??[])||(w.limits??[]).some(l=>!id(l.metric)||!Number.isFinite(l.max)||l.max<0))throw Error("invalid or overlapping workload");workloads.add(w.id)}
 const required=(train.length*candidates.length+holdout.length*2)*(warmup+repeats);
 if(required>maxRuns)return {status:"budget",required,runs:0,selected:null};
 let runs=0;const measure=(c,w)=>{const spec=makeCase(structuredClone(c),structuredClone(w));const r=benchmarkCase(spec,{hardware,repeats,warmup,...(clock===undefined?{}:{clock})});runs+=warmup+repeats;return r};
 const valid=(r,b,w)=>r.hash===b.hash&&r.case===b.case&&r.workload===b.workload&&r.engine===b.engine&&r.hardware===b.hardware&&(w.limits??[]).every(l=>Object.hasOwn(r.metrics,l.metric)&&r.metrics[l.metric]<=l.max);
 const ratio=(a,b)=>b===0?(a===0?1:null):a/b;
 const baseTrain=train.map(w=>measure(baseline,w));
 const assess=(c,ws,bs)=>{const rows=ws.map((w,i)=>{const b=bs[i],r=c.id===baselineId?b:measure(c,w);return {workload:w.id,valid:valid(r,b,w),medianRatio:ratio(r.metrics["time.median_ms"],b.metrics["time.median_ms"]),p95Ratio:ratio(r.metrics["time.p95_ms"],b.metrics["time.p95_ms"]),report:r}});
  const eligible=rows.every(r=>r.valid&&Number.isFinite(r.medianRatio)&&Number.isFinite(r.p95Ratio)&&r.p95Ratio<=maxP95Ratio),score=eligible?rows.reduce((s,r)=>s+r.medianRatio/rows.length,0):null;
  return {id:c.id,eligible,score,rows};
 };
 const training=candidates.map(c=>assess(c,train,baseTrain));
 if(!training.find(c=>c.id===baselineId)?.eligible)return {status:"baseline_failed",selected:null,runs,training};
 const ranked=training.filter(c=>c.eligible).sort((a,b)=>a.score-b.score||(a.id<b.id?-1:1));
 const proposed=ranked[0].score<=1-minImprovement?ranked[0].id:baselineId;
 const chosen=candidates.find(c=>c.id===proposed),baseHold=holdout.map(w=>measure(baseline,w)),validation=assess(chosen,holdout,baseHold);
 const baselineValidation=assess(baseline,holdout,baseHold);
 const approved=baselineValidation.eligible&&validation.eligible&&(proposed===baselineId||validation.score<=1-minImprovement);
 return {status:approved?"evaluated":"holdout_failed",selected:approved?proposed:null,proposed,runs,hardware,training,validation,baselineValidation};
}
