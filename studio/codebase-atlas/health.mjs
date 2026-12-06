// Pure report layer over the existing development index. No source execution.
import {analyzeDevelopmentIndex,allowedSourcePath} from "../../lib/development-index.mjs";
const isCode = f => ["source","cli","example","test"].includes(f.type);
const group = p => p.includes("/") ? p.split("/")[0] : "(root)";
function validSignals(s){
 return [1,2].includes(s.version)&&Number.isSafeInteger(s.decisionTokens)&&s.decisionTokens>=0&&
 Array.isArray(s.regions)&&s.regions.length<=1000&&s.regions.every(r=>typeof r.name==="string"&&[r.start,r.end,r.span,r.decisions].every(n=>Number.isSafeInteger(n)&&n>=0)&&r.start>=1&&r.end>=r.start&&r.span===r.end-r.start+1)&&
 Array.isArray(s.blocks)&&s.blocks.length<=256&&s.blocks.every(b=>typeof b.key==="string"&&/^[a-f0-9]{16}$/.test(b.key)&&Number.isSafeInteger(b.start)&&Number.isSafeInteger(b.end)&&b.start>=1&&b.end>=b.start&&(b.shape==null||typeof b.shape==="string"&&/^[a-f0-9]{16}$/.test(b.shape)));
}
export function checkIndex(index) {
 if(index?.version!==1 || !Array.isArray(index.files) || index.files.length>20000 ||
    !Array.isArray(index.omitted) || index.omitted.length>100000 || typeof index.complete!=="boolean") throw Error("Expected development-index version 1");
 const seen=new Set(); let edges=0, symbols=0, blocks=0;
 for(const f of index.files){
  if(!allowedSourcePath(f.path) || seen.has(f.path) ||
     !["source","cli","example","test","doc","config"].includes(f.type) ||
     !Number.isSafeInteger(f.lines) || f.lines<0 || !Number.isSafeInteger(f.chars) || f.chars<0 ||
     !Array.isArray(f.dependencies) || !Array.isArray(f.symbols) || !Array.isArray(f.terms) ||
     !f.dependencies.every(p=>typeof p==="string"&&p.length<=512) ||
     !f.symbols.every(s=>typeof s?.name==="string"&&Number.isSafeInteger(s.line)) ||
     !f.terms.every(t=>Array.isArray(t)&&typeof t[0]==="string"&&Number.isFinite(t[1])) ||
     (f.healthSignals!=null&&!validSignals(f.healthSignals)) ||
     (f.unresolvedHints!=null&&(!Array.isArray(f.unresolvedHints)||f.unresolvedHints.length>1024||!f.unresolvedHints.every(h=>typeof h?.kind==="string"&&h.kind.length<=32&&typeof h.value==="string"&&h.value.length<=512)))) throw Error("Malformed index record");
  seen.add(f.path); edges+=f.dependencies.length; symbols+=f.symbols.length;
  blocks+=f.healthSignals?.blocks.length??0;
  if(edges>250000||symbols>500000||blocks>1000000)throw Error("Index exceeds display budget");
 }
 return index;
}
// Iterative Kosaraju avoids stack overflows in deep dependency chains.
function cycles(graph, reverse){
 const visited=new Set(), order=[];
 for(const root of graph.keys()){
  if(visited.has(root))continue;
  visited.add(root); const stack=[[root,0]];
  while(stack.length){
   const frame=stack.at(-1), next=graph.get(frame[0]);
   if(frame[1]<next.length){const n=next[frame[1]++];if(!visited.has(n)){visited.add(n);stack.push([n,0]);}}
   else order.push(stack.pop()[0]);
  }
 }
 visited.clear();const groups=[];
 for(const root of order.reverse()){
  if(visited.has(root))continue;
  const component=[], stack=[root];visited.add(root);
  while(stack.length){const p=stack.pop();component.push(p);for(const n of reverse.get(p))if(!visited.has(n)){visited.add(n);stack.push(n);}}
  if(component.length>1||graph.get(root).includes(root))groups.push(component.sort());
 }
 return groups.sort((a,b)=>b.length-a.length||a[0].localeCompare(b[0]));
}
export function buildHealth(index,{large=500,fanOut=12,fanIn=15}={}){
 checkIndex(index);
 if(![large,fanOut,fanIn].every(n=>Number.isSafeInteger(n)&&n>0))throw Error("Invalid thresholds");
 const code=index.files.filter(isCode), by=new Map(code.map(f=>[f.path,f]));
 const graph=new Map(code.map(f=>[f.path,[...new Set(f.dependencies.filter(p=>by.has(p)))]]));
 const reverse=new Map(code.map(f=>[f.path,[]]));const boundaries=new Map();
 for(const [from,to] of graph)for(const p of to){
  reverse.get(p).push(from);
  const a=group(from),b=group(p);if(a!==b){const key=JSON.stringify([a,b]);const row=boundaries.get(key)??{from:a,to:b,count:0};row.count++;boundaries.set(key,row);}
 }
 const components=cycles(graph,reverse), cyclic=new Set(components.flat());
 const rows=code.map(f=>{
  const outgoing=graph.get(f.path).length,incoming=reverse.get(f.path).length;
  const reasons=[];
  if(f.lines>=large)reasons.push("large file");
  if(outgoing>=fanOut)reasons.push("high fan-out");
  if(incoming>=fanIn)reasons.push("high fan-in");
  if(cyclic.has(f.path))reasons.push("dependency cycle");
  return {path:f.path,type:f.type,lines:f.lines,chars:f.chars,incoming,outgoing,
   reasons,priority:reasons.length,dependencies:graph.get(f.path),dependents:reverse.get(f.path).sort()};
 }).sort((a,b)=>b.priority-a.priority||b.lines-a.lines||a.path.localeCompare(b.path));
 const audit=analyzeDevelopmentIndex({index});
 return {summary:{indexed:index.files.length,code:code.length,lines:code.reduce((s,f)=>s+f.lines,0),
  edges:[...graph.values()].reduce((s,a)=>s+a.length,0),flagged:rows.filter(r=>r.priority).length,
  cyclic:cyclic.size,omitted:index.omitted.length,complete:index.complete},
  rows,components,boundaries:[...boundaries.values()].sort((a,b)=>b.count-a.count||a.from.localeCompare(b.from)),
  architecture:audit.architecture,duplicates:audit.duplicateCandidates,unresolved:audit.unresolvedReferences,
  unresolvedHints:index.files.flatMap(f=>(f.unresolvedHints??[]).map(h=>({path:f.path,...h}))).slice(0,10000),
  unresolvedHintCount:index.files.reduce((n,f)=>n+(f.unresolvedHints?.length??0),0)};
}
export function compareIndexes(current,baseline){
 checkIndex(current);checkIndex(baseline);
 const a=new Map(baseline.files.map(f=>[f.path,f])), b=new Map(current.files.map(f=>[f.path,f]));
 const rows=[];
 for(const f of current.files){const old=a.get(f.path);if(!old||old.revision!==f.revision||old.lines!==f.lines)
 rows.push({path:f.path,state:old?"changed":"not in baseline",lines:f.lines,delta:old?f.lines-old.lines:null});}
 for(const f of baseline.files)if(!b.has(f.path))rows.push({path:f.path,state:"not in current",lines:null,delta:null});
 return {comparableCoverage:current.complete&&baseline.complete,rows:rows.sort((a,b)=>Math.abs(b.delta??0)-Math.abs(a.delta??0)||a.path.localeCompare(b.path))};
}
