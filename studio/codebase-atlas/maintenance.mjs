import {createDevelopmentAnalyzer} from "../../lib/development-index.mjs";
import {checkIndex} from "./health.mjs";
// Rank concrete inspection candidates; never automatically refactor.
export function maintenanceReport(index,health,{regionLines=80,regionDecisions=20,maxCloneGroups=200,maxPlans=20}={}){
 checkIndex(index);
 if(![regionLines,regionDecisions,maxCloneGroups,maxPlans].every(n=>Number.isSafeInteger(n)&&n>0)||maxCloneGroups>1000||maxPlans>100)throw Error("Invalid maintenance limits");
 const rows=health.rows, by=new Map(rows.map(r=>[r.path,r])), metadata=index.files.filter(f=>f.healthSignals);
 const hotRegions=[], blocks=new Map(),shapes=new Map();let truncatedFiles=0;
 for(const f of metadata){
  const s=f.healthSignals;if(s.blocksTruncated)truncatedFiles++;
  for(const r of s.regions)if(r.span>=regionLines||r.decisions>=regionDecisions)hotRegions.push({path:f.path,...r});
  for(const block of s.blocks){
   let matches=blocks.get(block.key);
   if(!matches){matches=[];blocks.set(block.key,matches);}
   matches.push({path:f.path,start:block.start,end:block.end});
   if(block.shape){const list=shapes.get(block.shape)??[];list.push({path:f.path,start:block.start,end:block.end,key:block.key});shapes.set(block.shape,list);}
  }
 }
 hotRegions.sort((a,b)=>b.decisions-a.decisions||b.span-a.span||a.path.localeCompare(b.path)||a.start-b.start);
 // Each matching fingerprint is a candidate, not an AST match or a proof of
 // equivalence. Collapse overlapping windows with the same participating files.
 const candidates=[...blocks.values()].filter(a=>a.length>=2).sort((a,b)=>b.length-a.length||a[0].path.localeCompare(b[0].path)||a[0].start-b[0].start);
 const cloneGroups=[], recent=new Map();
 for(const occurrences of candidates){
  occurrences.sort((a,b)=>a.path.localeCompare(b.path)||a.start-b.start);
  const signature=JSON.stringify(occurrences.map(o=>o.path));
  const prior=recent.get(signature);
  if(prior&&prior.occurrences.every((p,i)=>occurrences[i].start<=p.end+1&&occurrences[i].end>=p.start-1)){
   prior.occurrences.forEach((p,i)=>{p.start=Math.min(p.start,occurrences[i].start);p.end=Math.max(p.end,occurrences[i].end);});prior.windows++;
   continue;
  }
  if(cloneGroups.length>=maxCloneGroups)continue;
  const g={occurrences,windows:1};cloneGroups.push(g);recent.set(signature,g);
 }
 // Structural candidates are deliberately separate from exact block matches.
 const structuralGroups=[];
 let structuralCandidateCount=0;
 for(const occurrences of shapes.values()){
  if(occurrences.length<2||new Set(occurrences.map(o=>o.path)).size<2||new Set(occurrences.map(o=>o.key)).size<2)continue;
  structuralCandidateCount++;
  if(structuralGroups.length>=maxCloneGroups)continue;
  const firstByPath=new Map();
  for(const o of occurrences)if(!firstByPath.has(o.path))firstByPath.set(o.path,o);
  structuralGroups.push({occurrences:[...firstByPath.values()].slice(0,100).map(({key,...o})=>o),fileCount:firstByPath.size});
 }
 structuralGroups.sort((a,b)=>b.fileCount-a.fileCount||a.occurrences[0].path.localeCompare(b.occurrences[0].path));
 const proposed=[];
 const add=(kind,paths,reason,priority)=>proposed.push({kind,paths:[...new Set(paths)].sort(),reason,priority});
 for(const component of health.components)add("cycle",component,"Inspect ownership and break unnecessary dependency cycles",100+Math.min(component.length,20));
 for(const paths of health.duplicates)add("whole-file duplicate",paths,"Compare duplicate implementations before selecting an authoritative owner",80+Math.min(paths.length,20));
 for(const g of cloneGroups)add("shared block",g.occurrences.map(o=>o.path),"Inspect matching source windows; consolidate only genuinely shared responsibilities",60+Math.min(g.windows,15));
 const worst=new Map();for(const h of hotRegions)if(!worst.has(h.path))worst.set(h.path,h);
 for(const r of rows){
  if(r.type==="test"||r.type==="example")continue;
  const h=worst.get(r.path);
  if(r.reasons.includes("large file")||h)add("module split",[r.path],h?"Review declaration region "+h.name+" at line "+h.start:"Review responsibility boundaries in large module",40+Math.min(20,Math.floor(r.lines/100))+(h?10:0));
  else if(r.reasons.includes("high fan-out"))add("coupling",[r.path],"Inspect dependency boundaries and injection opportunities",35+Math.min(20,r.outgoing));
 }
 // Prefer high-priority batches, avoid recommending overlapping edits.
 proposed.sort((a,b)=>b.priority-a.priority||a.kind.localeCompare(b.kind)||a.paths[0].localeCompare(b.paths[0]));
 const used=new Set(),plans=[],analyze=createDevelopmentAnalyzer(index);
 for(const p of proposed){
  if(plans.length>=maxPlans)break;
  if(p.paths.length>100||p.paths.some(x=>used.has(x)))continue;
  const impact=analyze({changed:p.paths,maxAffected:2000});
  const plan={...p,affected:impact.affected.length,tests:impact.tests.slice(0,50),testCount:impact.tests.length,
   docs:impact.documentationReview.slice(0,30).map(x=>x.path),impactTruncated:impact.impactTruncated,fullRegressionRequired:true,
   steps:["Inspect source and confirm ownership","Add or identify regression coverage","Make a behavior-preserving change","Run targeted tests, then full regression"]};
  plans.push(plan);p.paths.forEach(x=>used.add(x));
 }
 return {metadataFiles:metadata.length,codeFiles:rows.length,truncatedFiles,hotRegions:hotRegions.slice(0,1000),hotRegionCount:hotRegions.length,
 cloneGroups,structuralGroups,structuralCandidateCount,structuralMetadataFiles:metadata.filter(f=>f.healthSignals.version>=2).length,matchingFingerprints:candidates.length,cloneLimitReached:cloneGroups.length>=maxCloneGroups,plans,
 caveat:"Lexical inspection hints only; declaration spans and decision tokens are not measured cyclomatic complexity. Missing metadata and truncated scans reduce coverage."};
}
