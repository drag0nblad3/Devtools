// Portable reference kernel; see docs/advanced-game-systems-stage4.md.
export function scheduleDetailChanges({objects,maxSwaps,maxCost}){
 const u=n=>Number.isSafeInteger(n)&&n>=0,id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!Array.isArray(objects)||objects.length>100000||!u(maxSwaps)||!u(maxCost))throw Error("invalid detail queue");
 const seen=new Set();
 for(const o of objects){if(!id(o?.id)||seen.has(o.id)||!u(o.revision)||!u(o.current)||!u(o.target)||!u(o.cost)||!Number.isFinite(o.importance)||o.importance<0||typeof o.ready!=="boolean")throw Error("invalid detail request");seen.add(o.id)}
 const rows=objects.filter(o=>o.current!==o.target).sort((a,b)=>Number(b.target<b.current)-Number(a.target<a.current)||b.importance-a.importance||(a.id<b.id?-1:1));
 let spent=0;const changes=[],pending=[];
 for(const o of rows){if(o.revision===Number.MAX_SAFE_INTEGER||!o.ready||changes.length>=maxSwaps||o.cost>maxCost-spent){pending.push(o.id);continue}spent+=o.cost;changes.push({id:o.id,expectedRevision:o.revision,from:o.current,to:o.target})}
 return {spent,changes,pending};
}
