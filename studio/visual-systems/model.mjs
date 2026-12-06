// Deterministic stock/flow prototype. Integer units, discrete ticks, explicit priorities.
// Feedback is legal; products become available next tick. No source evaluation.
const idOK=s=>typeof s==="string"&&/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(s);
const qty=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000;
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
  return {id:f.id,name:f.name,rate:f.rate,priority:f.priority,inputs,outputs,gate:gate?{stock:gate.stock,threshold:gate.threshold,op:gate.op}:null};
 });
 return {version:1,name:raw.name,stocks:nodes,flows};
}
export function runModel(raw,{ticks=60,overrides={}}={}){
 const model=validateModel(raw);
 if(!Number.isSafeInteger(ticks)||ticks<0||ticks>1000||!overrides||typeof overrides!=="object"||Array.isArray(overrides))throw Error("Invalid run settings");
 if(ticks*model.flows.reduce((n,f)=>n+1+f.inputs.length+f.outputs.length,0)>1000000)throw Error("Simulation work budget exceeded");
 const ids=new Set(model.flows.map(f=>f.id));for(const [id,value] of Object.entries(overrides))if(!ids.has(id)||!qty(value))throw Error("Invalid rate override");
 const ordered=[...model.flows].sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:1));
 const stock=new Map(model.stocks.map(s=>[s.id,s])),values=new Map(model.stocks.map(s=>[s.id,s.initial]));
 const snapshot=()=>Object.fromEntries(values);
 const series=[{tick:0,stocks:snapshot()}],totals=new Map(ordered.map(f=>[f.id,{id:f.id,requested:0,executed:0,blockedTicks:0,gateTicks:0}]));
 const receipts=[];
 for(let tick=1;tick<=ticks;tick++){
  const start=new Map(values),remaining=new Map(values);
  // Opening capacity only: consumption cannot create same-tick output headroom.
  const headroom=new Map(model.stocks.map(s=>[s.id,s.capacity-start.get(s.id)]));
  const rows=[];
  for(const f of ordered){
   const rate=Object.hasOwn(overrides,f.id)?overrides[f.id]:f.rate,stat=totals.get(f.id);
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
   for(const p of f.inputs){const n=p.units*runs;remaining.set(p.stock,remaining.get(p.stock)-n);values.set(p.stock,values.get(p.stock)-n);}
   for(const p of f.outputs){const n=p.units*runs;headroom.set(p.stock,headroom.get(p.stock)-n);values.set(p.stock,values.get(p.stock)+n);}
   stat.requested+=rate;stat.executed+=runs;
   rows.push({id:f.id,requested:rate,executed:runs,enabled,limiting});
  }
  for(const [id,n] of values)if(!qty(n)||n>stock.get(id).capacity)throw Error("Stock invariant violated");
  series.push({tick,stocks:snapshot()});receipts.push({tick,flows:rows});
 }
 return {version:1,ticks,series,totals:[...totals.values()],receipts,final:snapshot()};
}
export function compareScenarios(raw,{ticks=60,scenarios=[]}={}){
 if(!Array.isArray(scenarios)||scenarios.length>12)throw Error("Invalid scenario count");
 const model=validateModel(raw);
 if(ticks*(scenarios.length+1)*model.flows.reduce((n,f)=>n+1+f.inputs.length+f.outputs.length,0)>2000000)throw Error("Scenario work budget exceeded");
 const baseline=runModel(model,{ticks});
 const rows=scenarios.map(s=>{
  if(!s||!label(s.name))throw Error("Invalid scenario name");
  const result=runModel(model,{ticks,overrides:s.overrides});
  return {name:s.name,final:result.final,delta:Object.fromEntries(Object.entries(result.final).map(([id,v])=>[id,v-baseline.final[id]])),totals:result.totals};
 });
 return {baseline:{final:baseline.final,totals:baseline.totals},scenarios:rows};
}
