// Portable reference kernel; see docs/advanced-game-systems-stage3.md.
export function advanceObservedObjective({objective,event,now,expectedRevision,authorize}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=512,uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!objective||!id(objective.id)||!id(objective.owner)||!["active","completed","expired","cancelled"].includes(objective.status)||!uint(objective.revision)||!uint(objective.progress)||!uint(objective.required)||objective.required<1||objective.progress>objective.required||objective.status==="active"&&objective.progress===objective.required||!id(objective.kind)||!uint(objective.startedAt)||!uint(now)||now<objective.startedAt||objective.deadline!==null&&(!uint(objective.deadline)||objective.deadline<objective.startedAt)||!Array.isArray(objective.receipts)||objective.receipts.length>10000||!objective.receipts.every(id)||new Set(objective.receipts).size!==objective.receipts.length||!uint(expectedRevision)||typeof authorize!=="function")throw Error("invalid objective");
 if(expectedRevision!==objective.revision)return {status:"stale"};
 if(objective.status!=="active")return {status:"terminal"};
 if(objective.revision===Number.MAX_SAFE_INTEGER)return {status:"revision_exhausted"};
 const next={...objective,receipts:[...objective.receipts],revision:objective.revision+1};
 if(objective.deadline!==null&&now>objective.deadline){next.status="expired";return {status:"advanced",objective:next}}
 if(event===null)return {status:"unchanged"};
 if(!id(event?.id)||!id(event.kind)||!id(event.owner)||!uint(event.tick)||event.tick>now||!uint(event.amount)||event.amount===0)throw Error("invalid observed event");
 if(event.tick<objective.startedAt||event.kind!==objective.kind||event.owner!==objective.owner)return {status:"irrelevant"};
 if(objective.receipts.includes(event.id))return {status:"duplicate"};
 if(!authorize({...event},{...objective,receipts:[...objective.receipts]}))return {status:"unauthorized"};
 if(next.receipts.length===10000)return {status:"receipt_limit"};
 next.receipts.push(event.id);next.progress+=Math.min(objective.required-objective.progress,event.amount);
 if(next.progress===next.required)next.status="completed";
 return {status:"advanced",objective:next};
}
