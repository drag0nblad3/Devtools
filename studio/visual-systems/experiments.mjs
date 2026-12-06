import {validateModel,runModel} from "./model.mjs";
const quantile=(sorted,p)=>{const i=(sorted.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return sorted[lo]+(sorted[hi]-sorted[lo])*(i-lo);};
function distribution(values){
 const sorted=[...values].sort((a,b)=>a-b);
 return {min:sorted[0],p10:quantile(sorted,.1),median:quantile(sorted,.5),p90:quantile(sorted,.9),max:sorted.at(-1),mean:sorted.reduce((a,b)=>a+b,0)/sorted.length};
}
const work=m=>m.stocks.length+m.events.length+m.checks.length+m.flows.reduce((n,f)=>n+1+f.inputs.length+f.outputs.length,0);
function budget(model,ticks,runs){
 if(!Number.isSafeInteger(ticks)||ticks<0||ticks>1000||!Number.isSafeInteger(runs)||runs<1||runs>256||Math.max(1,ticks)*runs*Math.max(1,work(model))>3000000)throw Error("Experiment work budget exceeded");
}
export function monteCarlo(raw,{ticks=60,runs=50,seed=1,overrides={},initial={}}={}){
 const model=validateModel(raw);budget(model,ticks,runs);
 if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw Error("Invalid seed");
 const stocks=new Map(model.stocks.map(s=>[s.id,{final:[],empty:0,full:0}]));
 const flows=new Map(model.flows.map(f=>[f.id,{executed:[],blocked:0}]));
 const checks=new Map(model.checks.map(c=>[c.id,0]));let allPass=0;
 for(let i=0;i<runs;i++){
  const result=runModel(model,{ticks,seed:(seed+i)>>>0,stochastic:true,overrides,initial,detail:false});
  const evaluation=evaluateChecks(model,result);if(evaluation.passed)allPass++;for(const c of evaluation.rows)if(c.passed)checks.set(c.id,checks.get(c.id)+1);
  for(const s of result.stockStats){const a=stocks.get(s.id);a.final.push(result.final[s.id]);if(s.emptyTicks)a.empty++;if(s.fullTicks)a.full++;}
  for(const f of result.totals){const a=flows.get(f.id);a.executed.push(f.executed);if(f.blockedTicks)a.blocked++;}
 }
 return {version:1,ticks,runs,seed,stocks:[...stocks].map(([id,a])=>({id,final:distribution(a.final),emptyRunFraction:a.empty/runs,fullRunFraction:a.full/runs})),flows:[...flows].map(([id,a])=>({id,executed:distribution(a.executed),blockedRunFraction:a.blocked/runs})),
 checks:model.checks.map(c=>({...c,passFraction:checks.get(c.id)/runs})),allChecksPassFraction:model.checks.length?allPass/runs:null,
 note:"Empirical distributions over consecutive seeded trials, not confidence intervals or real-world probabilities."};
}
// Fixed seed paired comparisons isolate parameter changes from random draws.
export function sweepRates(raw,{ticks=60,flow,values,stock,seed=1,stochastic=false}={}){
 const model=validateModel(raw);
 if(!model.flows.some(f=>f.id===flow)||!model.stocks.some(s=>s.id===stock)||!Array.isArray(values)||!values.length||values.length>64||new Set(values).size!==values.length)throw Error("Invalid sweep");
 budget(model,ticks,values.length);
 return {flow,stock,ticks,seed,stochastic,rows:[...values].sort((a,b)=>a-b).map(rate=>{
  const r=runModel(model,{ticks,seed,stochastic,overrides:{[flow]:rate},detail:false}),s=r.stockStats.find(s=>s.id===stock),f=r.totals.find(f=>f.id===flow);
  return {rate,final:r.final[stock],min:s.min,max:s.max,mean:s.mean,emptyTicks:s.emptyTicks,executed:f.executed,blockedTicks:f.blockedTicks,checksPassed:model.checks.length?evaluateChecks(model,r).passed:null};
 })};
}
// Derive diagnostics from exact receipts, never infer causality from correlation.
export function diagnoseRun(raw,result){
 const model=validateModel(raw);
 if(result?.version!==1||!Array.isArray(result.receipts)||result.receipts.length!==result.ticks||!Array.isArray(result.series)||result.series.length!==result.ticks+1)throw Error("Detailed run required");
 const groups=new Map();
 for(const receipt of result.receipts)for(const f of receipt.flows)for(const l of f.limiting){
  const key=JSON.stringify([f.id,l.stock,l.reason]),row=groups.get(key)??{flow:f.id,stock:l.stock,reason:l.reason,ticks:0,missedExecutions:0};row.ticks++;row.missedExecutions+=f.requested-f.executed;groups.set(key,row);
 }
 const balance=result.stockStats.map(s=>({id:s.id,opening:result.series[0].stocks[s.id],produced:s.produced,consumed:s.consumed,eventDelta:s.eventDelta,closing:result.final[s.id],balanced:result.series[0].stocks[s.id]+s.produced-s.consumed+s.eventDelta===result.final[s.id]}));
 const warnings=[];
 for(const stock of model.stocks){
  if(!model.flows.some(f=>f.outputs.some(p=>p.stock===stock.id)))warnings.push({id:stock.id,kind:"no producer",note:"May be an intentional finite reserve."});
  if(!model.flows.some(f=>f.inputs.some(p=>p.stock===stock.id)))warnings.push({id:stock.id,kind:"no consumer",note:"May be an intentional accumulated output."});
 }
 return {bottlenecks:[...groups.values()].sort((a,b)=>b.missedExecutions-a.missedExecutions||b.ticks-a.ticks||a.flow.localeCompare(b.flow)||a.stock.localeCompare(b.stock)),balance,warnings,
 note:"A blocked execution can have multiple simultaneous limiting ports; missed counts are not additive across bottlenecks."};
}

export function evaluateChecks(raw,result){
 const model=validateModel(raw),stocks=new Map(result.stockStats.map(s=>[s.id,s])),flows=new Map(result.totals.map(f=>[f.id,f]));
 const rows=model.checks.map(c=>{
  const actual=c.metric==="final"?result.final[c.target]:["min","max","emptyTicks","fullTicks"].includes(c.metric)?stocks.get(c.target)?.[c.metric]:flows.get(c.target)?.[c.metric];
  if(!Number.isFinite(actual))throw Error("Check result missing: "+c.id);
  return {...c,actual,passed:c.op==="gte"?actual>=c.value:c.op==="lte"?actual<=c.value:actual===c.value};
 });
 return {passed:rows.every(r=>r.passed),passedCount:rows.filter(r=>r.passed).length,failedCount:rows.filter(r=>!r.passed).length,rows};
}
