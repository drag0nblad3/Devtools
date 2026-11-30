// Exact linear translation of two axis-aligned boxes over normalized time.
// Relative motion and slab intersection; no rotation or collision response.
export function sweptBoxes({a,b,deltaA=[0,0,0],deltaB=[0,0,0]}){
 const vec=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e12);
 const box=p=>p&&vec(p.min)&&vec(p.max)&&p.min.every((v,i)=>v<=p.max[i]);
 if(!box(a)||!box(b)||!vec(deltaA)||!vec(deltaB))throw Error("invalid swept boxes");
 const d=deltaA.map((v,i)=>v-deltaB[i]);
 let enter=-Infinity,exit=Infinity,axis=-1,sign=0;
 const overlapping=a.min.every((v,i)=>v<=b.max[i]&&a.max[i]>=b.min[i]);
 if(overlapping)return {time:0,normal:null,initialOverlap:true};
 for(let i=0;i<3;i++){
  if(d[i]===0){if(a.max[i]<b.min[i]||a.min[i]>b.max[i])return null;continue}
  const t1=(b.min[i]-a.max[i])/d[i],t2=(b.max[i]-a.min[i])/d[i],lo=Math.min(t1,t2),hi=Math.max(t1,t2);
  if(lo>enter){enter=lo;axis=i;sign=d[i]>0?-1:1}exit=Math.min(exit,hi);
  if(enter>exit)return null;
 }
 if(enter<0||enter>1||exit<0)return null;
 const normal=[0,0,0];normal[axis]=sign;
 return {time:enter,normal,initialOverlap:false};
}
