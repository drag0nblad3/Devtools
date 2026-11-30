// Time-bounded canonical facts and explicit contradictory assertions.
// No semantic inference or hidden narrative truth; identifiers are caller-defined.
export function auditNarrativeFacts({facts,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(facts)||facts.length>100000||!q(maxChecks))throw Error("invalid narrative facts");
 const ids=new Set(),groups=new Map(),conflicts=[];let checks=0;
 for(const f of facts){if(!f||!t(f.id)||ids.has(f.id)||!t(f.subject)||!t(f.predicate)||!t(f.value)||!q(f.from)||f.to!==null&&(!q(f.to)||f.to<=f.from)||typeof f.canonical!=="boolean")throw Error("invalid fact");ids.add(f.id);if(!f.canonical)continue;const k=JSON.stringify([f.subject,f.predicate]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f)}
 for(const list of groups.values()){list.sort((a,b)=>a.from-b.from||(a.id<b.id?-1:1));for(let i=0;i<list.length;i++){const a=list[i];for(let j=i+1;j<list.length&&(a.to===null||list[j].from<a.to);j++){if(checks>=maxChecks)return {status:"budget",conflicts,checks};checks++;const b=list[j];if(a.value!==b.value)conflicts.push({a:a.id,b:b.id,subject:a.subject,predicate:a.predicate,from:b.from,to:a.to===null?b.to:b.to===null?a.to:Math.min(a.to,b.to)})}}}
 return {status:"complete",conflicts,checks};
}
