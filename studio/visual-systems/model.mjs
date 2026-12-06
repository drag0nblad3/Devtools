// Deterministic stock/flow prototype. Integer units, discrete ticks, explicit priorities.
// Feedback is legal; products become available next tick. No source evaluation.
const idOK=s=>typeof s==="string"&&/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(s);
const qty=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000;
const signed=n=>Number.isSafeInteger(n)&&Math.abs(n)<=1000000000;
const label=s=>typeof s==="string"&&s.length>0&&s.length<=100;
export function validateModel(raw){
 if(raw?.version!==1||!label(raw.name)||!Array.isArray(raw.stocks)||raw.stocks.length>100||!Array.isArray(raw.flows)||raw.flows.length>200)throw Error("Invalid model or size limit");
 const stocks=new Map(),ids=new Set();
 const nodes=raw.stocks.map(s=>{
  if(!s||!idOK(s.id)||ids.has(s.id)||!label(s.name)||!qty(s.initial)||!qty(s.capacity)||s.initial>s.capacity)throw Error("Invalid stock: "+s?.id);
  ids.add(s.id);const row={id:s.id,name:s.name,initial:s.initial,capacity:s.capacity};stocks.set(s.id,row);return row;
 });
 const flows=raw.flows.map(f=>{
  if(!f||!idOK(f.id)||ids.has(f.id)||!label(f.name)||!qty(f.rate)||!Number.isSafeInteger(f.priority)||Math.abs(f.priority)>1000)throw Error("Invalid flow: "+f?.id);
  ids.add(f.id);
  const ports=rows=>{
   if(!Array.isArray(rows)||rows.length>100)throw Error("Invalid ports");
   const seen=new Set();return rows.map(p=>{
    if(!p||!stocks.has(p.stock)||seen.has(p.stock)||!qty(p.units)||p.units===0)throw Error("Invalid port: "+p?.stock);
    seen.add(p.stock);return {stock:p.stock,units:p.units};
   });
  };
  const inputs=ports(f.inputs),outputs=ports(f.outputs);
  if(!inputs.length&&!outputs.length)throw Error("Flow has no stock connections");
  // No same-stock input/output in a flow: express net conversion explicitly.
  if(inputs.some(p=>outputs.some(q=>q.stock===p.stock)))throw Error("Flow uses same stock on both sides");
  const gate=f.gate??null;
  if(gate!==null&&(!stocks.has(gate.stock)||!qty(gate.threshold)||!["gte","lt"].includes(gate.op)))throw Error("Invalid gate");
  const jitter=f.jitter??0;if(!qty(jitter))throw Error("Invalid flow variability");
  const driver=f.driver??null;
  if(driver!==null&&(!stocks.has(driver.stock)||!qty(driver.per)||driver.per===0||!qty(driver.increment)||!qty(driver.cap)))throw Error("Invalid productivity driver");
  return {id:f.id,name:f.name,rate:f.rate,priority:f.priority,inputs,outputs,gate:gate?{stock:gate.stock,threshold:gate.threshold,op:gate.op}:null,jitter,driver:driver?{stock:driver.stock,per:driver.per,increment:driver.increment,cap:driver.cap}:null};
 });
 const events=raw.events??[];
 if(!Array.isArray(events)||events.length>500)throw Error("Invalid event list");
 const flowIds=new Set(flows.map(f=>f.id)),eventIds=new Set();
 const schedule=events.map(e=>{
  if(!e||!idOK(e.id)||eventIds.has(e.id)||!Number.isSafeInteger(e.tick)||e.tick<1||e.tick>1000||!["stockDelta","setRate"].includes(e.kind))throw Error("Invalid scheduled event");
  eventIds.add(e.id);
  if(e.kind==="stockDelta"?(!stocks.has(e.target)||!signed(e.value)):(!flowIds.has(e.target)||!qty(e.value)))throw Error("Invalid event target or value");
  return {id:e.id,tick:e.tick,kind:e.kind,target:e.target,value:e.value};
 }).sort((a,b)=>a.tick-b.tick||(a.id<b.id?-1:1));
 const checks=raw.checks??[];
 if(!Array.isArray(checks)||checks.length>200)throw Error("Invalid model checks");
 const checkIds=new Set();
 const requirements=checks.map(c=>{
  const stockMetric=["final","min","max","emptyTicks","fullTicks"].includes(c?.metric),flowMetric=["executed","blockedTicks","gateTicks"].includes(c?.metric);
  if(!c||!idOK(c.id)||checkIds.has(c.id)||(!stockMetric&&!flowMetric)||!(stockMetric?stocks.has(c.target):flowIds.has(c.target))||!["gte","lte","eq"].includes(c.op)||!Number.isSafeInteger(c.value)||c.value<0||c.value>1000000000000)throw Error("Invalid model check");
  checkIds.add(c.id);return {id:c.id,target:c.target,metric:c.metric,op:c.op,value:c.value};
 });
 return {version:1,name:raw.name,stocks:nodes,flows,events:schedule,checks:requirements};
}
// Random access by seed, tick and stable flow ID. Independent of execution
// order and gates, enabling paired scenario comparisons.
export function sampleRate(seed,tick,id,rate,jitter){
 if(!jitter)return rate;
 let h=(seed^Math.imul(tick,0x9e3779b1))>>>0;
 for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619)>>>0;
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h=(h^(h>>>16))>>>0;
 const offset=Math.floor(h/4294967296*(2*jitter+1))-jitter;
 return Math.max(0,Math.min(1000000000,rate+offset));
}
export function runModel(raw,{ticks=60,overrides={},initial={},seed=1,stochastic=false,detail=true}={}){
 const model=validateModel(raw);
 if(!Number.isSafeInteger(ticks)||ticks<0||ticks>1000||!overrides||typeof overrides!=="object"||Array.isArray(overrides))throw Error("Invalid run settings");
 if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295||typeof stochastic!=="boolean"||typeof detail!=="boolean"||!initial||typeof initial!=="object"||Array.isArray(initial))throw Error("Invalid experiment settings");
 if(ticks*model.flows.reduce((n,f)=>n+1+f.inputs.length+f.outputs.length,0)>1000000)throw Error("Simulation work budget exceeded");
 const ids=new Set(model.flows.map(f=>f.id));for(const [id,value] of Object.entries(overrides))if(!ids.has(id)||!qty(value))throw Error("Invalid rate override");
 const ordered=[...model.flows].sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:1));
 const stock=new Map(model.stocks.map(s=>[s.id,s])),values=new Map(model.stocks.map(s=>[s.id,s.initial]));
 for(const [id,n] of Object.entries(initial)){if(!stock.has(id)||!qty(n)||n>stock.get(id).capacity)throw Error("Invalid initial override");values.set(id,n);}
 const rates=new Map(ordered.map(f=>[f.id,Object.hasOwn(overrides,f.id)?overrides[f.id]:f.rate]));
 const events=new Map();for(const e of model.events){const group=events.get(e.tick)??[];group.push(e);events.set(e.tick,group);}
 const stockStats=new Map(model.stocks.map(s=>[s.id,{id:s.id,min:values.get(s.id),max:values.get(s.id),sum:values.get(s.id),emptyTicks:0,fullTicks:0,produced:0,consumed:0,eventDelta:0}]));
 const snapshot=()=>Object.fromEntries(values);
 const series=[{tick:0,stocks:snapshot()}],totals=new Map(ordered.map(f=>[f.id,{id:f.id,requested:0,executed:0,blockedTicks:0,gateTicks:0}]));
 const receipts=[];
 for(let tick=1;tick<=ticks;tick++){
  const applied=[];
  for(const e of events.get(tick)??[]){
   if(e.kind==="setRate"){const before=rates.get(e.target);rates.set(e.target,e.value);if(detail)applied.push({...e,before,after:e.value,applied:e.value});}
   else{const before=values.get(e.target),after=Math.max(0,Math.min(stock.get(e.target).capacity,before+e.value));values.set(e.target,after);stockStats.get(e.target).eventDelta+=after-before;if(detail)applied.push({...e,before,after,applied:after-before});}
  }
  const start=new Map(values),remaining=new Map(values);
  // Opening capacity only: consumption cannot create same-tick output headroom.
  const headroom=new Map(model.stocks.map(s=>[s.id,s.capacity-start.get(s.id)]));
  const rows=[];
  for(const f of ordered){
   const nominal=rates.get(f.id),d=f.driver;
   // Saturate before multiplying: the unconstrained product may exceed safe integers.
   const groups=d?Math.floor(start.get(d.stock)/d.per):0;
   const room=d?Math.max(0,d.cap-nominal):0;
   const bonus=d&&groups&&d.increment?(groups>Math.floor(room/d.increment)?room:groups*d.increment):0;
   const base=d?Math.min(d.cap,nominal+bonus):nominal;
   const sampled=stochastic?sampleRate(seed,tick,f.id,base,f.jitter):base,rate=d?Math.min(d.cap,sampled):sampled,stat=totals.get(f.id);
   const enabled=!f.gate||(f.gate.op==="gte"?start.get(f.gate.stock)>=f.gate.threshold:start.get(f.gate.stock)<f.gate.threshold);
   let runs=enabled?rate:0;const limiting=[];
   if(enabled){
    for(const p of f.inputs)runs=Math.min(runs,Math.floor(remaining.get(p.stock)/p.units));
    for(const p of f.outputs)runs=Math.min(runs,Math.floor(headroom.get(p.stock)/p.units));
    if(runs<rate){
     for(const p of f.inputs)if(Math.floor(remaining.get(p.stock)/p.units)===runs)limiting.push({stock:p.stock,reason:"input"});
     for(const p of f.outputs)if(Math.floor(headroom.get(p.stock)/p.units)===runs)limiting.push({stock:p.stock,reason:"capacity"});
     stat.blockedTicks++;
    }
   }else stat.gateTicks++;
   for(const p of f.inputs){const n=p.units*runs;remaining.set(p.stock,remaining.get(p.stock)-n);values.set(p.stock,values.get(p.stock)-n);stockStats.get(p.stock).consumed+=n;}
   for(const p of f.outputs){const n=p.units*runs;headroom.set(p.stock,headroom.get(p.stock)-n);values.set(p.stock,values.get(p.stock)+n);stockStats.get(p.stock).produced+=n;}
   stat.requested+=rate;stat.executed+=runs;
   if(detail)rows.push({id:f.id,baseRate:nominal,drivenRate:base,requested:rate,executed:runs,enabled,limiting});
  }
  for(const [id,n] of values){
   if(!qty(n)||n>stock.get(id).capacity)throw Error("Stock invariant violated");
   const stat=stockStats.get(id);stat.min=Math.min(stat.min,n);stat.max=Math.max(stat.max,n);stat.sum+=n;if(n===0)stat.emptyTicks++;if(n===stock.get(id).capacity)stat.fullTicks++;
  }
  if(detail){series.push({tick,stocks:snapshot()});receipts.push({tick,flows:rows,events:applied});}
 }
 return {version:1,ticks,seed,stochastic,series:detail?series:[],totals:[...totals.values()],receipts,final:snapshot(),stockStats:[...stockStats.values()].map(({sum,...s})=>({...s,mean:sum/(ticks+1)}))};
}
export function compareScenarios(raw,{ticks=60,scenarios=[],seed=1,stochastic=false}={}){
 if(!Array.isArray(scenarios)||scenarios.length>12)throw Error("Invalid scenario count");
 const model=validateModel(raw);
 if(ticks*(scenarios.length+1)*model.flows.reduce((n,f)=>n+1+f.inputs.length+f.outputs.length,0)>2000000)throw Error("Scenario work budget exceeded");
 const baseline=runModel(model,{ticks,seed,stochastic,detail:false});
 const rows=scenarios.map(s=>{
  if(!s||!label(s.name))throw Error("Invalid scenario name");
  const result=runModel(model,{ticks,seed,stochastic,overrides:s.overrides,initial:s.initial,detail:false});
  return {name:s.name,final:result.final,delta:Object.fromEntries(Object.entries(result.final).map(([id,v])=>[id,v-baseline.final[id]])),totals:result.totals};
 });
 return {baseline:{final:baseline.final,totals:baseline.totals},scenarios:rows};
}
