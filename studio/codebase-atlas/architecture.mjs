// User-defined architecture constraints. Prefixes are literal path components,
// not regexes or executable expressions. Only resolved indexed code edges count.
import {checkIndex} from "./health.mjs";
const idOk=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(s);
const prefixOk=s=>typeof s==="string"&&s.length<=512&&/^[A-Za-z0-9_.\/-]+$/.test(s)&&!s.split("/").some(x=>!x||x==="."||x==="..");
const under=(p,root)=>p===root||p.startsWith(root+"/");
export function validateArchitecturePolicy(policy){
 if(policy?.version!==1||!Array.isArray(policy.layers)||policy.layers.length>100||!Array.isArray(policy.rules)||policy.rules.length>500)throw Error("Expected architecture policy version 1");
 const ids=new Set(),prefixes=new Set();
 const layers=policy.layers.map(l=>{
  if(!l||!idOk(l.id)||ids.has(l.id)||!Array.isArray(l.prefixes)||!l.prefixes.length||l.prefixes.length>100||!l.prefixes.every(prefixOk))throw Error("Invalid layer");
  ids.add(l.id);for(const p of l.prefixes){if(prefixes.has(p))throw Error("Duplicate layer prefix: "+p);prefixes.add(p);}
  return {id:l.id,prefixes:[...l.prefixes]};
 });
 const ruleIds=new Set();
 const rules=policy.rules.map(r=>{
  if(!r||!idOk(r.id)||ruleIds.has(r.id)||!ids.has(r.from)||!Array.isArray(r.allow)||r.allow.length>100||!r.allow.every(x=>ids.has(x))||!["warning","error"].includes(r.severity))throw Error("Invalid architecture rule");
  ruleIds.add(r.id);return {id:r.id,from:r.from,allow:[...new Set(r.allow)],severity:r.severity};
 });
 return {version:1,layers,rules};
}
export function architectureReport(index,health,rawPolicy){
 checkIndex(index);
 const policy=validateArchitecturePolicy(rawPolicy);
 const prefixes=policy.layers.flatMap(l=>l.prefixes.map(p=>({prefix:p,id:l.id}))).sort((a,b)=>b.prefix.length-a.prefix.length||a.prefix.localeCompare(b.prefix));
 const assigned=new Map(),counts=new Map(policy.layers.map(l=>[l.id,0]));
 for(const f of health.rows){const layer=prefixes.find(p=>under(f.path,p.prefix))?.id??null;assigned.set(f.path,layer);if(layer)counts.set(layer,counts.get(layer)+1);}
 const rules=new Map();for(const r of policy.rules){const a=rules.get(r.from)??[];a.push({...r,allowed:new Set(r.allow)});rules.set(r.from,a);}
 let checked=0,unclassifiedEdges=0,violationCount=0,errorCount=0;const violations=[],links=new Map();
 for(const f of health.rows){
  const from=assigned.get(f.path);
  for(const path of f.dependencies){
   const to=assigned.get(path);if(!from||!to){unclassifiedEdges++;continue;}
   checked++;
   const key=JSON.stringify([from,to]);const link=links.get(key)??{from,to,count:0};link.count++;links.set(key,link);
   for(const rule of rules.get(from)??[])if(!rule.allowed.has(to)){
    violationCount++;if(rule.severity==="error")errorCount++;
    if(violations.length<10000)violations.push({rule:rule.id,severity:rule.severity,from:f.path,to:path,fromLayer:from,toLayer:to});
   }
  }
 }
 const unclassified=health.rows.filter(r=>!assigned.get(r.path)).map(r=>r.path);
 return {policy,checked,unclassifiedEdges,unclassified,layerCounts:[...counts].map(([id,files])=>({id,files})),links:[...links.values()],violations,violationCount,errorCount,truncated:violationCount>violations.length,completeIndex:index.complete,
 note:"Only resolved indexed code dependencies are evaluated. Unclassified and unresolved paths are not proof of policy compliance. Include the source layer in allow if internal imports are permitted."};
}
// Directory explorer returns direct children, aggregating their descendants.
export function directoryView(health,prefix=""){
 if(prefix!==""&&!prefixOk(prefix))throw Error("Invalid directory");
 const nodes=new Map(),owners=new Map(),rows=health.rows.filter(r=>!prefix||r.path.startsWith(prefix+"/"));
 for(const r of rows){
  const rest=prefix?r.path.slice(prefix.length+1):r.path,part=rest.split("/")[0],path=prefix?prefix+"/"+part:part,kind=rest.includes("/")?"directory":"file";
  const n=nodes.get(path)??{path,kind,files:0,lines:0,flagged:0,incoming:0,outgoing:0};
  n.files++;n.lines+=r.lines;if(r.priority)n.flagged++;nodes.set(path,n);owners.set(r.path,path);
 }
 const edges=new Map();let externalIn=0,externalOut=0;
 for(const f of health.rows)for(const target of f.dependencies){
  const a=owners.get(f.path),b=owners.get(target);
  if(a===b)continue;
  if(a)nodes.get(a).outgoing++;if(b)nodes.get(b).incoming++;
  if(a&&b){const key=JSON.stringify([a,b]);const e=edges.get(key)??{from:a,to:b,count:0};e.count++;edges.set(key,e);}
  else if(a)externalOut++;else if(b)externalIn++;
 }
 return {prefix,children:[...nodes.values()].sort((a,b)=>b.lines-a.lines||a.path.localeCompare(b.path)),edges:[...edges.values()].sort((a,b)=>b.count-a.count||a.from.localeCompare(b.from)||a.to.localeCompare(b.to)),externalIn,externalOut};
}
