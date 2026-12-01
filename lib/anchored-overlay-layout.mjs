// Placement for tooltips, context menus and floating labels. All coordinates
// use one screen-space coordinate system. No engine UI or text measurement.
const rect=r=>r&&[r.x,r.y,r.width,r.height].every(Number.isFinite)&&r.width>=0&&r.height>=0;
const area=(a,b)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
export function placeAnchoredOverlay({viewport,anchor,size,obstacles=[],gap=8,preferred=["bottom","top","right","left"]}){
 if(!rect(viewport)||!rect(anchor)||!size||![size.width,size.height,gap].every(v=>Number.isFinite(v)&&v>=0)||!Array.isArray(obstacles)||obstacles.length>10000||!obstacles.every(rect)||!Array.isArray(preferred)||!preferred.length||new Set(preferred).size!==preferred.length||!preferred.every(x=>["bottom","top","right","left"].includes(x)))throw Error("invalid overlay placement");
 const width=Math.min(size.width,viewport.width),height=Math.min(size.height,viewport.height),cx=anchor.x+anchor.width/2,cy=anchor.y+anchor.height/2;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const candidates=preferred.map((side,index)=>{
  const x=side==="left"?anchor.x-gap-width:side==="right"?anchor.x+anchor.width+gap:cx-width/2,y=side==="top"?anchor.y-gap-height:side==="bottom"?anchor.y+anchor.height+gap:cy-height/2;
  const box={x:clamp(x,viewport.x,viewport.x+viewport.width-width),y:clamp(y,viewport.y,viewport.y+viewport.height-height),width,height};
  const covered=area(box,anchor),occlusion=obstacles.reduce((s,r)=>s+area(box,r),0),shift=Math.abs(box.x-x)+Math.abs(box.y-y);
  return {side,box,covered,occlusion,shift,index};
 }).sort((a,b)=>a.covered-b.covered||a.occlusion-b.occlusion||a.shift-b.shift||a.index-b.index);
 const {index,...best}=candidates[0];return {...best,clipped:size.width>width||size.height>height};
}
