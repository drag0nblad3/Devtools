// See docs/advanced-game-systems-stage7.md.
export function blendJointWeights({vertices,joints,maxInfluences=4,maxChecks=1000000}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6),u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(vertices)||vertices.length>100000||vertices.some(v=>!vec(v))||!Array.isArray(joints)||!joints.length||joints.length>256||!u(maxInfluences)||maxInfluences<1||maxInfluences>4||!u(maxChecks))throw Error("invalid skin input");
 const seen=new Set();for(const j of joints){if(!u(j?.bone)||j.bone>65535||seen.has(j.bone)||!vec(j.position)||!Number.isFinite(j.radius)||j.radius<=0||j.radius>1e6)throw Error("invalid joint");seen.add(j.bone)}
 if(vertices.length*joints.length>maxChecks)return {status:"budget",weights:[],checks:0};
 const weights=[];
 for(const v of vertices){const distances=joints.map(j=>{const d=Math.hypot(...v.map((x,i)=>x-j.position[i]));return {bone:j.bone,d,weight:Math.max(0,1-d/j.radius)**2}});
  distances.sort((a,b)=>b.weight-a.weight||a.d-b.d||a.bone-b.bone);let selected=distances.filter(x=>x.weight>0).slice(0,maxInfluences);if(!selected.length)selected=[{bone:distances[0].bone,weight:1}];
  const sum=selected.reduce((s,x)=>s+x.weight,0),bones=selected.map(x=>x.bone),values=selected.map(x=>x.weight/sum);while(bones.length<4){bones.push(0);values.push(0)}weights.push({bones,weights:values});
 }
 return {status:"complete",weights,checks:vertices.length*joints.length};
}
