// Conservative tile height range bounds deviation of both the original and
// reduced triangulated surfaces. Projection assumes caller-supplied distance
// to the nearest point, focal length in pixels, and a suitable camera model.
export function terrainLodErrors(mesh,steps=[1,2,4,8,16]){
 if(!mesh||!Number.isSafeInteger(mesh.columns)||!Number.isSafeInteger(mesh.rows)||mesh.columns<2||mesh.rows<2||mesh.columns*mesh.rows>300000||mesh.vertices?.length!==mesh.columns*mesh.rows||!Array.isArray(steps)||steps.length>32||!steps.every(s=>Number.isSafeInteger(s)&&s>=1&&s<=512)||new Set(steps).size!==steps.length)throw Error("invalid LOD input");
 const {columns:w,rows:h}=mesh;const heights=mesh.vertices.map(p=>{if(!Array.isArray(p)||!Number.isFinite(p[1]))throw Error("invalid vertex");return p[1]});
 return [...steps].sort((a,b)=>a-b).map(step=>{let error=0;if(step>1)for(let y=0;y<h-1;y+=step)for(let x=0;x<w-1;x+=step){let lo=Infinity,hi=-Infinity;for(let j=y;j<=Math.min(h-1,y+step);j++)for(let i=x;i<=Math.min(w-1,x+step);i++){const v=heights[j*w+i];lo=Math.min(lo,v);hi=Math.max(hi,v)}error=Math.max(error,hi-lo)}return {step,error}});
}
export function selectTerrainLod({errors,distance,focalPixels,maxPixels=2,visible=true,previousStep=null,hysteresis=.2}){
 if(!Array.isArray(errors)||!errors.length||errors.length>32||!errors.every(e=>e&&Number.isSafeInteger(e.step)&&e.step>=1&&Number.isFinite(e.error)&&e.error>=0)||new Set(errors.map(e=>e.step)).size!==errors.length||!Number.isFinite(distance)||distance<0||!Number.isFinite(focalPixels)||focalPixels<=0||!Number.isFinite(maxPixels)||maxPixels<=0||typeof visible!=="boolean"||!Number.isFinite(hysteresis)||hysteresis<0||hysteresis>=1)throw Error("invalid LOD policy");
 const sorted=[...errors].sort((a,b)=>a.step-b.step);
 if(sorted[0].step!==1||sorted[0].error!==0)throw Error("full detail required");
 if(!visible)return {status:"hidden",step:null};
 if(distance===0)return {status:"visible",step:1,pixels:0};
 const projected=e=>e.error*focalPixels/distance;
 const previous=sorted.find(e=>e.step===previousStep);
 const limit=previous?maxPixels*(1-hysteresis):maxPixels;
 const best=sorted.filter(e=>projected(e)<=limit).at(-1)??sorted[0];
 const chosen=previous&&previous.step>=best.step&&projected(previous)<=maxPixels*(1+hysteresis)?previous:best;
 return {status:"visible",step:chosen.step,pixels:projected(chosen)};
}
