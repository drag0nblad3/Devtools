// Portable reference kernel; see docs/advanced-game-systems-stage3.md.
export function planContinuousContacts({frames,limbs,minimumSupport,maxChanges,switchCost=0,maxChecks=200000}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(frames)||!frames.length||frames.length>1000||!Array.isArray(limbs)||!limbs.length||limbs.length>16||!uint(minimumSupport)||!uint(maxChanges)||!uint(maxChecks)||!Number.isFinite(switchCost)||switchCost<0)throw Error("invalid continuity request");
 const ls=new Map();for(const l of limbs){if(!id(l?.id)||ls.has(l.id)||typeof l.support!=="boolean")throw Error("invalid limb");ls.set(l.id,l.support)}
 if(minimumSupport>[...ls.values()].filter(Boolean).length)throw Error("impossible support requirement");
 let last=-1,checks=0,layer=[];
 const steps=[];
 for(const f of frames){if(!uint(f?.tick)||f.tick<=last||!Array.isArray(f.poses)||f.poses.length>2000)throw Error("invalid frame");last=f.tick;const ids=new Set(),valid=[];
  for(const p of f.poses){if(!id(p?.id)||ids.has(p.id)||!Number.isFinite(p.cost)||p.cost<0||!Array.isArray(p.contacts)||p.contacts.length!==ls.size)throw Error("invalid pose");ids.add(p.id);
   const used=new Set(),map=new Map();let support=0;
   for(const c of p.contacts){if(!ls.has(c?.limb)||map.has(c.limb)||c.anchor!==null&&!id(c.anchor)||c.anchor!==null&&used.has(c.anchor))throw Error("invalid contact");map.set(c.limb,c.anchor);if(c.anchor!==null){used.add(c.anchor);if(ls.get(c.limb))support++}}
   if(support>=minimumSupport)valid.push({id:p.id,cost:p.cost,map})
  }
  valid.sort((a,b)=>a.id<b.id?-1:1);const next=[];
  for(const p of valid){
   if(!steps.length){next.push({pose:p,cost:p.cost,parent:-1});continue}
   let best=null;
   for(let j=0;j<layer.length;j++){
    if(++checks>maxChecks)return {status:"budget",frames:[],checks:maxChecks};
    const prev=layer[j];let changes=0;for(const [limb,anchor] of p.map)if(prev.pose.map.get(limb)!==anchor)changes++;
    if(changes>maxChanges)continue;
    const cost=prev.cost+p.cost+changes*switchCost;if(!Number.isFinite(cost))throw Error("cost overflow");
    if(!best||cost<best.cost)best={pose:p,cost,parent:j};
   }
   if(best)next.push(best);
  }
  if(!next.length)return {status:"infeasible",tick:f.tick,frames:[],checks};
  steps.push(next);layer=next;
 }
 let j=0;for(let i=1;i<layer.length;i++)if(layer[i].cost<layer[j].cost)j=i;
 const cost=layer[j].cost,out=[];
 for(let i=steps.length-1;i>=0;i--){const p=steps[i][j];out.push({tick:frames[i].tick,pose:p.pose.id,contacts:[...p.pose.map].map(([limb,anchor])=>({limb,anchor}))});j=p.parent}
 return {status:"complete",cost,frames:out.reverse(),checks};
}
