// Portable reference kernel; see docs/advanced-game-systems-stage3.md.
export function selectImpostorView({direction,views,current=null,hysteresis=0}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,normal=v=>{if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x)||Math.abs(x)>1e12))throw Error("invalid direction");const n=Math.hypot(...v);if(n===0)throw Error("zero direction");return v.map(x=>x/n)};
 if(!Array.isArray(views)||!views.length||views.length>10000||current!==null&&!id(current)||!Number.isFinite(hysteresis)||hysteresis<0||hysteresis>Math.PI)throw Error("invalid impostor query");
 const d=normal(direction),seen=new Set(),rows=[];
 for(const v of views){if(!id(v?.id)||seen.has(v.id))throw Error("invalid view");seen.add(v.id);const n=normal(v.direction),angle=Math.acos(Math.max(-1,Math.min(1,n.reduce((s,x,i)=>s+x*d[i],0))));rows.push({id:v.id,angle})}
 if(current!==null&&!seen.has(current))throw Error("unknown current view");
 rows.sort((a,b)=>a.angle-b.angle||(a.id<b.id?-1:1));const best=rows[0],old=rows.find(r=>r.id===current),selected=old&&old.angle<=best.angle+hysteresis?old:best;
 return {id:selected.id,angle:selected.angle,best:best.id,changed:selected.id!==current};
}
