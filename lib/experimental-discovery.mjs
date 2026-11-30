// Seeded experiments use explicit local hypotheses and resources. No global
// technology tree discovery or access to hidden market/world information.
export function runExperiments({known,experiments,inventory,hours,seed=1,sessionId,maxTrials=100000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(known)||known.length>100000||!known.every(tag)||!Array.isArray(experiments)||experiments.length>100000||!Array.isArray(inventory)||inventory.length>100000||!qty(hours)||!Number.isSafeInteger(seed)||!tag(sessionId)||!qty(maxTrials))throw Error("invalid experiments");
 const opening=new Set(known),next=new Set(known),stock=new Map(),ids=new Set(),receipts=[];
 for(const g of inventory){if(!g||!tag(g.id)||stock.has(g.id)||!qty(g.quantity))throw Error("invalid experiment stock");stock.set(g.id,g.quantity)}
 for(const e of experiments){if(!e||!tag(e.id)||ids.has(e.id)||!tag(e.tech)||!Array.isArray(e.requires)||e.requires.length>1000||!e.requires.every(tag)||!qty(e.trials)||!qty(e.hours)||!e.hours||!Number.isFinite(e.chance)||e.chance<0||e.chance>1||!Array.isArray(e.materials)||e.materials.length>1000)throw Error("invalid experiment");ids.add(e.id);const seen=new Set();for(const m of e.materials){if(!m||!tag(m.id)||seen.has(m.id)||!qty(m.quantity)||!m.quantity)throw Error("invalid experiment bill");seen.add(m.id)}}
 function draw(id,i){let h=(seed>>>0)^Math.imul(Math.floor(seed/4294967296),0x9e3779b1);for(const c of JSON.stringify([sessionId,id,i]))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);return ((h^(h>>>15))>>>0)/4294967296}
 let used=0,hoursLeft=hours;
 for(const e of experiments){
  let trials=0,success=false;
  if(!next.has(e.tech)&&e.requires.every(t=>opening.has(t))){
   let allowed=Math.min(e.trials,maxTrials-used,Math.floor(hoursLeft/e.hours));for(const m of e.materials)allowed=Math.min(allowed,Math.floor((stock.get(m.id)??0)/m.quantity));
   for(let i=0;i<allowed;i++){trials++;if(draw(e.id,i)<e.chance){success=true;next.add(e.tech);break}}
   hoursLeft-=trials*e.hours;used+=trials;for(const m of e.materials)stock.set(m.id,(stock.get(m.id)??0)-trials*m.quantity);
  }
  receipts.push({id:e.id,tech:e.tech,trials,success});
 }
 return {known:[...next],inventory:[...stock].map(([id,quantity])=>({id,quantity})),receipts,hoursLeft,used};
}
