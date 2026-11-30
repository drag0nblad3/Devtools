// Compare observed benchmark samples under explicit identical workload keys.
// Median and nearest-rank p95; no claim of statistical significance.
export function comparePerformance({baseline,candidate,limits,minSamples=5}){
 const t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(baseline)||!Array.isArray(candidate)||baseline.length>100000||candidate.length>100000||!Array.isArray(limits)||limits.length>100000||!Number.isSafeInteger(minSamples)||minSamples<1)throw Error("invalid performance comparison");
 function map(rows){const m=new Map();for(const r of rows){if(!r||!t(r.id)||m.has(r.id)||!t(r.workload)||!Array.isArray(r.samples)||r.samples.length>100000||!r.samples.every(x=>Number.isFinite(x)&&x>=0))throw Error("invalid benchmark");m.set(r.id,r)}return m}
 const a=map(baseline),b=map(candidate),ids=new Set(),results=[];
 const stat=s=>{const x=[...s].sort((a,b)=>a-b),i=x.length>>1;return {median:x.length%2?x[i]:x[i-1]/2+x[i]/2,p95:x[Math.ceil(.95*x.length)-1]}};
 for(const l of limits){if(!l||!t(l.id)||ids.has(l.id)||!["median","p95"].includes(l.metric)||!Number.isFinite(l.maxRatio)||l.maxRatio<1||!Number.isFinite(l.absoluteTolerance??0)||(l.absoluteTolerance??0)<0)throw Error("invalid limit");ids.add(l.id);const x=a.get(l.id),y=b.get(l.id);if(!x||!y||x.workload!==y.workload||x.samples.length<minSamples||y.samples.length<minSamples){results.push({id:l.id,status:"insufficient"});continue}const old=stat(x.samples)[l.metric],now=stat(y.samples)[l.metric],threshold=old*l.maxRatio+(l.absoluteTolerance??0);if(!Number.isFinite(threshold))throw Error("threshold overflow");results.push({id:l.id,status:now>threshold?"regression":"pass",baseline:old,candidate:now,ratio:old?now/old:null,threshold})}
 return {ok:results.every(r=>r.status==="pass"),results};
}
