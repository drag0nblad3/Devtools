// Portable reference kernel; see docs/advanced-game-systems.md.
export function planContactSequence({contacts,anchors,maxReach,maxStep=Infinity}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e12);
 const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 if(!Array.isArray(contacts)||contacts.length>256||!Array.isArray(anchors)||anchors.length>4096||!Number.isFinite(maxReach)||maxReach<0||!(maxStep>=0))throw Error("invalid contact request");
 const ids=new Set();for(const a of anchors){if(typeof a?.id!=="string"||!a.id||ids.has(a.id)||!vec(a.position)||typeof a.kind!=="string")throw Error("invalid anchor");ids.add(a.id)}
 let prior=-1;for(const c of contacts){if(!Number.isSafeInteger(c?.tick)||c.tick<=prior||!vec(c.origin)||!vec(c.ideal)||typeof c.kind!=="string")throw Error("invalid contact");prior=c.tick}
 // Minimum total deviation subject to reach and step distance; no world physics implied.
 if(contacts.length*anchors.length*anchors.length>4000000)throw Error("contact search budget exceeded");
 let layer=[{cost:0,path:[],anchor:null}];
 for(const c of contacts){const next=[];
  for(const a of anchors){if(a.kind!==c.kind||dist(a.position,c.origin)>maxReach)continue;let best=null;
   for(const p of layer){if(p.anchor&&dist(p.anchor.position,a.position)>maxStep)continue;const cost=p.cost+dist(a.position,c.ideal);if(!best||cost<best.cost||cost===best.cost&&p.path.join("\u0000")<best.path.join("\u0000"))best={cost,path:p.path,anchor:a}}
   if(best)next.push({cost:best.cost,path:[...best.path,a.id],anchor:a})
  }if(!next.length)return {status:"infeasible",contacts:[]};layer=next;
 }
 layer.sort((a,b)=>a.cost-b.cost||(a.path.join("\u0000")<b.path.join("\u0000")?-1:1));return {status:"complete",cost:layer[0].cost,contacts:contacts.map((c,i)=>({tick:c.tick,anchor:layer[0].path[i]}))};
}
