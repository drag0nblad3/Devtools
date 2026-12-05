// Build a deterministic radial creature rest skeleton from authored ring
// attachments and limb segment lengths. Geometry, physics and IK are separate.
export function generateCreatureBodyPlan({rings,bodyHeight=1,seed=1,variation=0,maxBones=512}){
 const n=x=>Number.isFinite(x)&&x>0,q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(rings)||rings.length>64||!n(bodyHeight)||!Number.isSafeInteger(seed)||!Number.isFinite(variation)||variation<0||variation>.5||!q(maxBones)||maxBones<1||maxBones>10000)throw Error("invalid body plan");
 const ids=new Set();let needed=1;
 for(const r of rings){if(!r||!t(r.id)||ids.has(r.id)||!q(r.count)||!r.count||r.count>64||!n(r.radius)||!Number.isFinite(r.height)||!Number.isFinite(r.angle??0)||!Array.isArray(r.segments)||!r.segments.length||r.segments.length>32||!r.segments.every(s=>s&&n(s.length)&&Number.isFinite(s.slope)&&Math.abs(s.slope)<=Math.PI/2&&n(s.radius)))throw Error("invalid limb ring");ids.add(r.id);needed+=r.count*r.segments.length}
 if(needed>maxBones)return {status:"budget",bones:[],limbs:[]};
 const bones=[{id:"body",parent:null,translation:[0,bodyHeight,0]}],limbs=[];let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 for(const r of rings){
  // One variation per ring keeps rotational symmetry.
  const scale=1+(random()*2-1)*variation;
  for(let i=0;i<r.count;i++){const angle=(r.angle??0)+2*Math.PI*i/r.count,d=[Math.cos(angle),0,Math.sin(angle)],attach=[r.radius*d[0],bodyHeight+r.height,r.radius*d[2]],points=[attach],joints=[],radii=[];
   let parent="body",offset=[attach[0],r.height,attach[2]],p=attach;
   for(let j=0;j<r.segments.length;j++){const s=r.segments[j],id=JSON.stringify([r.id,i,j]),delta=[d[0]*s.length*scale*Math.cos(s.slope),s.length*scale*Math.sin(s.slope),d[2]*s.length*scale*Math.cos(s.slope)];bones.push({id,parent,translation:offset});joints.push(id);radii.push(s.radius*scale);p=p.map((x,k)=>x+delta[k]);points.push(p);parent=id;offset=delta}
   radii.push(radii.at(-1)*.55);if(!points.flat().every(Number.isFinite))throw Error("body overflow");limbs.push({id:JSON.stringify([r.id,i]),ring:r.id,index:i,angle,joints,points,radii});
  }
 }
 return {status:"complete",bones,limbs};
}
