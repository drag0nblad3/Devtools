export function compactLog(input,{context=2,maxLines=80,maxChars=12000}={}){
 if(typeof input!=="string"||![context,maxLines,maxChars].every(Number.isSafeInteger)||context<0||context>10||maxLines<4||maxLines>1000||maxChars<256||maxChars>100000)throw Error("invalid log settings");
 const lines=input.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,"").split(/\r?\n/),selected=new Set(),groups=new Map();
 const pattern=/\b(?:SCRIPT ERROR|Parse Error|AssertionError|FAIL(?:ED)?|FATAL|TypeError|ReferenceError|SyntaxError|ERROR:|not ok \d+)\b|(?:^|\s)ERROR:|##\[error\]/i;
 let hits=0;
 for(let i=0;i<lines.length;i++)if(pattern.test(lines[i])){
   hits++;const signature=lines[i].trim().replace(/^\d{4}-\d\d-\d\dT\S+\s+/,"").slice(0,500);
   if(groups.has(signature)){groups.get(signature).count++;continue}
   groups.set(signature,{line:i+1,count:1});
   for(let j=Math.max(0,i-context);j<=Math.min(lines.length-1,i+context);j++)selected.add(j);
 }
 const head=[...selected].sort((a,b)=>a-b);
 // Reserve tail space for final status, but retain earliest failure context.
 const tail=Array.from({length:Math.min(8,lines.length)},(_,i)=>Math.max(0,lines.length-8)+i);
 const keep=[...new Set([...head.slice(0,maxLines-8),...tail])].sort((a,b)=>a-b).slice(0,maxLines);
 const output=[];let chars=0;
 for(const i of keep){const line=(i+1)+": "+lines[i].slice(0,1000);if(chars+line.length+1>maxChars)break;output.push(line);chars+=line.length+1}
 return {totalLines:lines.length,errorHits:hits,uniqueErrors:groups.size,omittedLines:lines.length-output.length,errors:[...groups.entries()].slice(0,20).map(([message,x])=>({...x,message})),excerpt:output.join("\n")};
}

export function taskPlan(spec){
 if(!Array.isArray(spec.tasks)||!spec.tasks.length||spec.tasks.length>1000||!Number.isSafeInteger(spec.budget)||spec.budget<1)throw Error("invalid task plan");
 const by=new Map();for(const t of spec.tasks){if(typeof t.id!=="string"||! /^[a-zA-Z0-9_-]{1,80}$/.test(t.id)||by.has(t.id)||!Number.isSafeInteger(t.cost)||t.cost<1||!Number.isFinite(t.value)||t.value<0||!Array.isArray(t.depends??[])||!["pending","done","blocked"].includes(t.status??"pending"))throw Error("invalid task");by.set(t.id,{...t,depends:t.depends??[],status:t.status??"pending"})}
 const visiting=new Set(),visited=new Set();
 function visit(id){if(visiting.has(id))throw Error("dependency cycle");if(visited.has(id))return;const t=by.get(id);if(!t)throw Error("unknown dependency "+id);visiting.add(id);for(const d of t.depends)visit(d);visiting.delete(id);visited.add(id)}
 for(const id of by.keys())visit(id);
 const completed=new Set([...by.values()].filter(t=>t.status==="done").map(t=>t.id)),selected=[];
 let remaining=spec.budget;
 while(true){
   const ready=[...by.values()].filter(t=>t.status==="pending"&&!completed.has(t.id)&&t.cost<=remaining&&t.depends.every(d=>completed.has(d)));
   // Heuristic, not an optimal knapsack solver: prioritize value per estimated cost.
   ready.sort((a,b)=>b.value/b.cost-a.value/a.cost||b.value-a.value||a.id.localeCompare(b.id,"en"));
   if(!ready.length)break;const t=ready[0];selected.push(t.id);completed.add(t.id);remaining-=t.cost;
 }
 return {selected,estimatedCost:spec.budget-remaining,remaining,deferred:[...by.values()].filter(t=>t.status!=="done"&&!completed.has(t.id)).map(t=>({id:t.id,reason:t.status==="blocked"?"blocked":t.depends.some(d=>!completed.has(d))?"dependency":"budget"}))};
}

export function changePlan(changed,rules){
 if(!Array.isArray(changed)||!Array.isArray(rules))throw Error("invalid change plan");
 const hits=new Set(),unknown=[];
 for(const file of changed){if(typeof file!=="string"||!file||file.startsWith("/")||file.split("/").includes(".."))throw Error("invalid changed path");let matched=false;for(const r of rules){if(r.prefixes.some(p=>file===p||file.startsWith(p.endsWith("/")?p:p+"/"))){matched=true;for(const check of r.checks)hits.add(check)}}if(!matched)unknown.push(file)}
 return {checks:[...hits].sort(),unknown,fullSuite:unknown.length>0};
}
