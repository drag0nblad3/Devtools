// CPU reference linear blend skinning: poseWorld * inverseBind * restPoint.
// Intended for offline fixture validation, not per-frame rendering.
export function deformSkin({positions,influences,joints,maxChecks=2000000}){
 const vec=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite),t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(positions)||positions.length>200000||!positions.every(p=>vec(p,3))||!Array.isArray(influences)||influences.length!==positions.length||!Array.isArray(joints)||joints.length>65535||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid skin deformation");
 const map=new Map(),out=[];let checks=0;
 const mul=(a,b)=>Array.from({length:16},(_,i)=>{const row=i%4,col=i>>2;return a[row]*b[col*4]+a[4+row]*b[col*4+1]+a[8+row]*b[col*4+2]+a[12+row]*b[col*4+3]});
 for(const j of joints){if(!j||!t(j.id)||map.has(j.id)||!vec(j.pose,16)||!vec(j.inverseBind,16)||[j.pose,j.inverseBind].some(m=>m[3]!==0||m[7]!==0||m[11]!==0||m[15]!==1))throw Error("invalid joint matrix");const m=mul(j.pose,j.inverseBind);if(!m.every(Number.isFinite))throw Error("matrix overflow");map.set(j.id,m)}
 for(let i=0;i<positions.length;i++){const ws=influences[i],p=positions[i];if(!Array.isArray(ws)||!ws.length||ws.length>8)throw Error("invalid weights");if(checks+ws.length>maxChecks)return {status:"budget",positions:[],checks};let sum=0,result=[0,0,0];const seen=new Set();
  for(const w of ws){if(!w||!map.has(w.bone)||seen.has(w.bone)||!Number.isFinite(w.weight)||w.weight<0)throw Error("invalid weight");seen.add(w.bone);sum+=w.weight;const m=map.get(w.bone);for(let k=0;k<3;k++)result[k]+=w.weight*(m[k]*p[0]+m[k+4]*p[1]+m[k+8]*p[2]+m[k+12]);checks++}
  if(!Number.isFinite(sum)||sum<=0)throw Error("zero weights");result=result.map(v=>v/sum);if(!vec(result,3))throw Error("position overflow");out.push(result);
 }
 return {status:"complete",positions:out,checks};
}
