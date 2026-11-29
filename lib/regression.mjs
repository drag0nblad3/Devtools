// Benchmark reports: explicit identity, finite scalar metrics, repeatable budgets.
export function compareReports(baseline,current,rules){
 if(!baseline||!current||!Array.isArray(rules)||!rules.length)throw Error("invalid regression input");
 const identity=["case","workload","engine","configuration"];
 for(const k of identity)if(typeof baseline[k]!=="string"||!baseline[k]||baseline[k]!==current[k])throw Error("incompatible "+k);
 const seen=new Set(),checks=[];
 for(const rule of rules){
  const {metric,direction="lower",relative=0,absolute=0,limit,kind="deterministic"}=rule;
  if(typeof metric!=="string"||!metric||seen.has(metric)||!["lower","higher","equal"].includes(direction)||!["deterministic","timing"].includes(kind)||!Number.isFinite(relative)||relative<0||!Number.isFinite(absolute)||absolute<0||limit!==undefined&&!Number.isFinite(limit))throw Error("invalid metric rule");
  seen.add(metric);
  if(kind==="timing"&&(typeof baseline.hardware!=="string"||!baseline.hardware||baseline.hardware!==current.hardware))throw Error("timing requires matched hardware identity");
  const a=baseline.metrics?.[metric],b=current.metrics?.[metric];
  if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0)throw Error("missing or invalid metric: "+metric);
  const allowance=Math.max(Math.abs(a)*relative,absolute);
  const delta=b-a;
  const regression=direction==="lower"?delta>allowance:direction==="higher"?-delta>allowance:Math.abs(delta)>allowance;
  const limitFailed=limit===undefined?false:direction==="higher"?b<limit:direction==="equal"?Math.abs(b-limit)>allowance:b>limit;
  checks.push({metric,kind,baseline:a,current:b,delta,percent:a===0?null:100*delta/a,allowance,ok:!regression&&!limitFailed});
 }
 return {case:baseline.case,ok:checks.every(c=>c.ok),checks,failed:checks.filter(c=>!c.ok).map(c=>c.metric)};
}
export function summarizeRuns(runs){
 if(!Array.isArray(runs)||!runs.length||runs.length>10000||runs.some(v=>!Number.isFinite(v)||v<0))throw Error("invalid runs");
 const x=runs.slice().sort((a,b)=>a-b),q=p=>x[Math.max(0,Math.ceil(x.length*p)-1)];
 return {count:x.length,min:x[0],median:q(.5),p95:q(.95),p99:q(.99),max:x.at(-1),mean:x.reduce((s,v)=>s+v,0)/x.length};
}
