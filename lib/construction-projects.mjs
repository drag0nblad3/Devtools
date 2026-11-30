// Persistent staged construction. Material/labor bills apply per work batch.
// Dependencies and stage completion are explicit; new assets are caller-owned.
export function advanceConstruction({projects,inventory,labor,maxBatches=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(projects)||projects.length>100000||!Array.isArray(inventory)||inventory.length>100000||!qty(labor)||!qty(maxBatches))throw Error("invalid construction");
 const rows=new Map(),stock=new Map(),receipts=[],completed=[],work=[];
 for(const g of inventory){if(!g||typeof g.id!=="string"||!g.id||stock.has(g.id)||!qty(g.quantity))throw Error("invalid construction stock");stock.set(g.id,g.quantity)}
 for(const p of projects){
  if(!p||typeof p.id!=="string"||!p.id||rows.has(p.id)||!Array.isArray(p.stages)||!p.stages.length||p.stages.length>1024||!qty(p.stage)||p.stage>p.stages.length||!qty(p.progress)||!Array.isArray(p.requires??[])||(p.requires??[]).length>10000||!Number.isFinite(p.priority??0))throw Error("invalid construction project");
  for(const s of p.stages){
   if(!s||!qty(s.batches)||s.batches===0||!qty(s.labor)||s.labor===0||!Array.isArray(s.materials)||s.materials.length>10000)throw Error("invalid construction stage");
   const seen=new Set();for(const m of s.materials){if(!m||typeof m.id!=="string"||!m.id||seen.has(m.id)||!qty(m.quantity)||m.quantity===0)throw Error("invalid stage bill");seen.add(m.id)}
  }
  if(p.stage===p.stages.length?p.progress!==0:p.progress>=p.stages[p.stage].batches)throw Error("invalid stage progress");
  const copy={...p};rows.set(p.id,copy);work.push(copy);
 }
 for(const p of work){
  const seen=new Set();for(const id of p.requires??[]){if(!rows.has(id)||id===p.id||seen.has(id))throw Error("invalid project dependency");seen.add(id)}
 }
 // Check for dependency cycles before any work.
 const incoming=new Map(work.map(p=>[p.id,(p.requires??[]).length])),outgoing=new Map(work.map(p=>[p.id,[]])),queue=[];
 for(const p of work)for(const id of p.requires??[])outgoing.get(id).push(p.id);
 for(const [id,n] of incoming)if(!n)queue.push(id);
 for(let i=0;i<queue.length;i++)for(const id of outgoing.get(queue[i])){const n=incoming.get(id)-1;incoming.set(id,n);if(!n)queue.push(id)}
 if(queue.length!==work.length)return {status:"cycle",projects:null,receipts:[]};
 // Only prerequisites complete at opening are usable during this tick.
 const ready=new Set(work.filter(p=>p.stage===p.stages.length).map(p=>p.id));
 let used=0,laborLeft=labor;
 for(const p of work.slice().sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:a.id>b.id?1:0))){
  if(ready.has(p.id)){receipts.push({id:p.id,status:"already_complete",batches:0});continue}
  if((p.requires??[]).some(id=>!ready.has(id))){receipts.push({id:p.id,status:"prerequisite",batches:0});continue}
  const start=p.stage;let batches=0,spent=0;const consumed=new Map();
  // One stage per tick: handoff occurs at the next tick.
  const s=p.stages[start];let count=Math.min(s.batches-p.progress,maxBatches-used,Math.floor(laborLeft/s.labor));
  for(const m of s.materials)count=Math.min(count,Math.floor((stock.get(m.id)??0)/m.quantity));
  for(const m of s.materials){const amount=count*m.quantity;stock.set(m.id,(stock.get(m.id)??0)-amount);consumed.set(m.id,amount)}
  spent=count*s.labor;batches=count;used+=count;laborLeft-=spent;p.progress+=count;
  if(p.progress===s.batches){p.stage++;p.progress=0}
  if(p.stage===p.stages.length)completed.push(p.id);
  receipts.push({id:p.id,status:p.stage===p.stages.length?"complete":p.stage!==start?"stage_complete":count?"partial":"blocked",batches,labor:spent,materials:[...consumed].map(([id,quantity])=>({id,quantity})),stage:p.stage,progress:p.progress});
 }
 return {status:"complete",projects:work,inventory:[...stock].map(([id,quantity])=>({id,quantity})),laborLeft,used,receipts,completed};
}
