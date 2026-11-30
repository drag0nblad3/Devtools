// Round open centerline corners with bounded quadratic fillets.
// No claim of obstacle clearance; samples must be checked in the consumer.
export function roundRoute({points,trim=1,fraction=.25,samples=4,maxPoints=200000}){
 if(!Array.isArray(points)||points.length<2||points.length>100000||!Number.isFinite(trim)||trim<0||!Number.isFinite(fraction)||fraction<=0||fraction>.5||!Number.isInteger(samples)||samples<2||samples>64||!Number.isSafeInteger(maxPoints)||maxPoints<2)throw Error("invalid route");
 for(const p of points)if(!Array.isArray(p)||p.length!==3||p.some(x=>!Number.isFinite(x)||Math.abs(x)>1e12))throw Error("invalid point");
 const lengths=[];
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],d=Math.hypot(b[0]-a[0],b[2]-a[2]);if(d<=1e-9)throw Error("zero horizontal segment");lengths.push(d)}
 const out=[points[0].slice()];let corners=0;
 function append(p){const last=out[out.length-1];if(p.every((v,i)=>v===last[i]))return;if(out.length>=maxPoints)throw Error("route point budget");out.push(p)}
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1],l=lengths[i-1],r=lengths[i];
  const dot=((b[0]-a[0])*(c[0]-b[0])+(b[2]-a[2])*(c[2]-b[2]))/(l*r);
  if(dot< -1+1e-10)throw Error("reversing route");
  const d=Math.min(trim,fraction*l,fraction*r);
  if(d===0||dot>1-1e-10){append(b.slice());continue}
  const start=lerp(b,a,d/l),end=lerp(b,c,d/r);
  append(start);
  for(let k=1;k<=samples;k++){const t=k/samples;append(lerp(lerp(start,b,t),lerp(b,end,t),t))}
  corners++;
 }
 append(points[points.length-1].slice());
 return {points:out,corners};
}
