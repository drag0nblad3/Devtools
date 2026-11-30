// Incremental atomic work batches. Each order consumes materials and labor
// before adding condition or permanent upgrade capacity. No hidden resources.
export function performMaintenance({assets,inventory,orders,labor,maxBatches=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(assets)||assets.length>100000||!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(orders)||orders.length>100000||!qty(labor)||!qty(maxBatches))throw Error("invalid work settings");
 const byId=new Map(),stock=new Map(),seen=new Set(),receipts=[];
 for(const a of assets){if(!a||typeof a.id!=="string"||!a.id||byId.has(a.id)||!unit(a.condition)||!qty(a.level)||!qty(a.capacity))throw Error("invalid work asset");byId.set(a.id,{...a})}
 for(const s of inventory){if(!s||typeof s.id!=="string"||!s.id||stock.has(s.id)||!qty(s.quantity))throw Error("invalid stock");stock.set(s.id,s.quantity)}
 for(const o of orders){
  if(!o||typeof o.id!=="string"||!o.id||seen.has(o.id)||!byId.has(o.asset)||!["repair","upgrade"].includes(o.kind)||!qty(o.remaining)||!qty(o.labor)||o.labor===0||!Array.isArray(o.materials)||o.materials.length>10000||o.kind==="repair"&&(!unit(o.gain)||o.gain===0)||o.kind==="upgrade"&&(!qty(o.capacityGain)||!qty(o.levelGain)||o.levelGain===0))throw Error("invalid work order");
  seen.add(o.id);const mats=new Set();
  for(const m of o.materials){if(!m||typeof m.id!=="string"||!m.id||mats.has(m.id)||!qty(m.quantity)||m.quantity===0)throw Error("invalid material bill");mats.add(m.id)}
 }
 let used=0,laborLeft=labor;
 for(const o of orders){
  const a=byId.get(o.asset),useful=o.kind==="repair"?Math.ceil(Math.max(0,1-a.condition)/o.gain):o.remaining;
  let count=Math.min(o.remaining,useful,maxBatches-used,Math.floor(laborLeft/o.labor));
  for(const m of o.materials)count=Math.min(count,Math.floor((stock.get(m.id)??0)/m.quantity));
  const before=a.condition;
  if(o.kind==="repair")a.condition=Math.min(1,a.condition+count*o.gain);
  else{a.capacity+=count*o.capacityGain;a.level+=count*o.levelGain;if(!qty(a.capacity)||!qty(a.level))throw Error("upgrade overflow")}
  const materials=o.materials.map(m=>({id:m.id,quantity:m.quantity*count}));
  for(const m of materials)stock.set(m.id,(stock.get(m.id)??0)-m.quantity);
  const spent=count*o.labor;laborLeft-=spent;used+=count;
  const remaining=o.kind==="repair"&&a.condition===1?0:o.remaining-count;
  receipts.push({id:o.id,asset:o.asset,kind:o.kind,batches:count,remaining,labor:spent,materials,conditionGain:a.condition-before,status:remaining===0?"complete":count?"partial":"blocked"});
 }
 return {assets:[...byId.values()],inventory:[...stock].map(([id,quantity])=>({id,quantity})),receipts,laborLeft,used};
}
