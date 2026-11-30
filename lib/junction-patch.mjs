// Flat junction patch with explicit approach mouths. All geometry in x,y,z.
// Mouths must fit a star-shaped perimeter; reject overlapping angular spans.
export function buildJunctionPatch({center,approaches,radius,uvScale=1}){
 if(!Array.isArray(center)||center.length!==3||center.some(x=>!Number.isFinite(x)||Math.abs(x)>1e12)||!Array.isArray(approaches)||approaches.length<2||approaches.length>64||!Number.isFinite(radius)||radius<=0||radius>1e9||!Number.isFinite(uvScale)||uvScale<=0)throw Error("invalid junction");
 const ids=new Set(),corners=[],mouths=[];
 for(const a of approaches){
  if(!a||typeof a.id!=="string"||!a.id||ids.has(a.id)||!Array.isArray(a.direction)||a.direction.length!==2||a.direction.some(x=>!Number.isFinite(x))||!Number.isFinite(a.width)||a.width<=0||a.width>1e9)throw Error("invalid approach");
  ids.add(a.id);
  const len=Math.hypot(...a.direction);if(!Number.isFinite(len)||len<=1e-9)throw Error("invalid direction");
  const dx=a.direction[0]/len,dz=a.direction[1]/len,half=a.width/2;
  const x=center[0]+dx*radius,z=center[2]+dz*radius;
  const left=[x-dz*half,center[1],z+dx*half],right=[x+dz*half,center[1],z-dx*half];
  const mouth={id:a.id,center:[x,center[1],z],left,right};mouths.push(mouth);
  for(const [side,p] of [["left",left],["right",right]])corners.push({id:a.id,side,p,angle:Math.atan2(p[2]-center[2],p[0]-center[0])});
 }
 corners.sort((a,b)=>a.angle-b.angle);
 for(let i=0;i<corners.length;i++){
  const a=corners[i],b=corners[(i+1)%corners.length],gap=(b.angle-a.angle+Math.PI*2)%(Math.PI*2);
  if(gap<1e-8||gap>=Math.PI-1e-8)throw Error("invalid junction angular gap");
  if(a.side==="right"&&(b.id!==a.id||b.side!=="left"))throw Error("overlapping approach mouths");
 }
 const vertices=[center.slice(),...corners.map(c=>c.p)],faces=[],smooth=[];
 const uv=vertices.map(p=>[(p[0]-center[0])/uvScale,(p[2]-center[2])/uvScale]);
 if(uv.some(p=>p.some(v=>!Number.isFinite(v))))throw Error("uv overflow");
 for(let i=0;i<corners.length;i++){faces.push([0,(i+1)%corners.length+1,i+1]);smooth.push(1)}
 return {vertices,faces,uv,smooth,mouths};
}
