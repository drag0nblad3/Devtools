// Portable reference kernel; see docs/advanced-game-systems-stage2.md.
export function placeInventoryGrid({width,height,items,blocked=[],candidate=null,maxCells=100000}){
 const uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!uint(width)||!uint(height)||width<1||height<1||!uint(maxCells)||width*height>maxCells||!Array.isArray(items)||items.length>maxCells||!Array.isArray(blocked)||blocked.length>maxCells)throw Error("invalid inventory grid");
 const grid=new Map(),ids=new Set(),inside=(x,y)=>uint(x)&&uint(y)&&x<width&&y<height;
 for(const b of blocked){if(!inside(b?.x,b?.y))throw Error("invalid blocked cell");grid.set(b.y*width+b.x,null)}
 function cells(i){if(typeof i?.id!=="string"||!i.id||!uint(i.x)||!uint(i.y)||!uint(i.w)||!uint(i.h)||i.w<1||i.h<1||i.x>width-i.w||i.y>height-i.h)return null;const a=[];for(let y=i.y;y<i.y+i.h;y++)for(let x=i.x;x<i.x+i.w;x++)a.push(y*width+x);return a}
 for(const i of items){const a=cells(i);if(!a||ids.has(i.id)||a.some(k=>grid.has(k)))throw Error("invalid occupied grid");ids.add(i.id);for(const k of a)grid.set(k,i.id)}
 if(candidate===null)return {status:"valid",occupied:grid.size};
 if(typeof candidate.id!=="string"||!candidate.id||!uint(candidate.expectedRevision)||!uint(candidate.revision))throw Error("invalid placement proposal");
 if(candidate.expectedRevision!==candidate.revision)return {status:"stale"};
 const previous=items.find(i=>i.id===candidate.id);
 if(previous&&!(candidate.w===previous.w&&candidate.h===previous.h||candidate.w===previous.h&&candidate.h===previous.w))return {status:"shape_mismatch"};
 const a=cells(candidate);if(!a)return {status:"out_of_bounds"};
 if(a.some(k=>grid.has(k)&&grid.get(k)===null))return {status:"blocked"};
 const conflicts=[...new Set(a.filter(k=>grid.has(k)&&grid.get(k)!==candidate.id).map(k=>grid.get(k)))].sort();
 if(conflicts.length)return {status:"occupied",conflicts};
 return {status:"proposed",expectedRevision:candidate.revision,placement:{id:candidate.id,x:candidate.x,y:candidate.y,w:candidate.w,h:candidate.h}};
}
