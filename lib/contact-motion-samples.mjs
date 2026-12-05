// See docs/advanced-game-systems-stage8.md.
export function sampleContactMotion({frames,anchors,freeTargets,samplesPerInterval=4,lift=0,maxSamples=100000}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,u=n=>Number.isSafeInteger(n)&&n>=0,vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9);
 if(!Array.isArray(frames)||!frames.length||frames.length>1000||!Array.isArray(anchors)||anchors.length>100000||!Array.isArray(freeTargets)||freeTargets.length>100000||!u(samplesPerInterval)||samplesPerInterval<1||samplesPerInterval>256||!Number.isFinite(lift)||lift<0||lift>1e6||!u(maxSamples))throw Error("invalid motion");
 const by=new Map(),free=new Map();
 for(const a of anchors){if(!id(a?.id)||by.has(a.id)||!vec(a.position))throw Error("invalid anchor");by.set(a.id,a.position)}
 for(const f of freeTargets){if(!u(f?.tick)||!id(f.limb)||!vec(f.position))throw Error("invalid free target");const k=JSON.stringify([f.tick,f.limb]);if(free.has(k))throw Error("duplicate free target");free.set(k,f.position)}
 const rows=[];let last=-1,limbs=null;
 for(const f of frames){
  if(!u(f?.tick)||f.tick<=last||!Array.isArray(f.contacts)||!f.contacts.length||f.contacts.length>16)throw Error("invalid frame");last=f.tick;
  const map=new Map();for(const c of f.contacts){if(!id(c?.limb)||map.has(c.limb)||c.anchor!==null&&!by.has(c.anchor))throw Error("invalid contact");const p=c.anchor===null?free.get(JSON.stringify([f.tick,c.limb])):by.get(c.anchor);if(!p)return {status:"missing_target",samples:[]};map.set(c.limb,{anchor:c.anchor,p})}
  if(limbs===null)limbs=[...map.keys()].sort();else if(limbs.length!==map.size||limbs.some(l=>!map.has(l)))throw Error("limb mismatch");rows.push({tick:f.tick,map});
 }
 const count=((rows.length-1)*samplesPerInterval+1)*limbs.length;if(count>maxSamples)return {status:"budget",samples:[]};
 const out=[];
 for(let i=0;i<rows.length;i++){
  const a=rows[i],b=rows[i+1];
  for(let j=0;j<(b?samplesPerInterval:1);j++){
   const t=j/samplesPerInterval,s=t*t*(3-2*t),tick=b?a.tick+(b.tick-a.tick)*t:a.tick;
   for(const limb of limbs){const x=a.map.get(limb),y=b?b.map.get(limb):x,locked=x.anchor!==null&&x.anchor===y.anchor;const p=x.p.map((v,k)=>v+(y.p[k]-v)*s);if(!locked&&b&&x.p.some((v,k)=>v!==y.p[k]))p[1]+=lift*Math.sin(Math.PI*t);out.push({tick,limb,position:p,locked})}
  }
 }
 return {status:"complete",samples:out};
}
