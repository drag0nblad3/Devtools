// Produce conservative worker waves from maintenance plans. Impact sets are
// read-only evidence; direct targets and potential downstream overlaps both
// count as conflicts. Incomplete graphs are explicitly advisory.
import {createDevelopmentAnalyzer} from "../../lib/development-index.mjs";
import {checkIndex} from "./health.mjs";
export function buildAssignments(index,maintenance,{maxWorkers=4,maxPlans=20}={}){
 checkIndex(index);
 if(!Number.isSafeInteger(maxWorkers)||maxWorkers<1||maxWorkers>16||!Number.isSafeInteger(maxPlans)||maxPlans<1||maxPlans>100||!Array.isArray(maintenance?.plans))throw Error("Invalid assignment limits");
 const analyze=createDevelopmentAnalyzer(index);
 const waves=[],jobs=[],by=new Set(index.files.map(f=>f.path)),knownRevision=typeof index.revision==="string"&&/^[a-f0-9]{40}$/i.test(index.revision)&&index.dirty===false;
 for(const [i,p] of maintenance.plans.slice(0,maxPlans).entries()){
  if(!Array.isArray(p.paths)||!p.paths.length||!p.paths.every(x=>by.has(x)))throw Error("Invalid maintenance plan");
  const impact=analyze({changed:p.paths,maxAffected:10000});
  const scope=new Set([...p.paths,...impact.affected,...impact.tests,...impact.documentationReview.map(x=>x.path)]);
  const serial=!index.complete||impact.impactTruncated||!knownRevision||impact.unknownChanges.length>0||!impact.targetedSelectionReliable;
  // Keep waves in proposal order, and never move a job earlier than a
  // conflicting predecessor (including serial work).
  let min=0;
  for(const earlier of jobs)if(serial||earlier.serial||[...scope].some(x=>earlier.scope.has(x)))min=Math.max(min,earlier.wave+1);
  let wave=min;
  while(waves[wave]?.length>=maxWorkers)wave++;
  while(waves.length<=wave)waves.push([]);
  const id="atlas-"+String(i+1).padStart(2,"0");
  const task={id,wave:wave+1,kind:p.kind,reason:p.reason,targets:[...p.paths],tests:impact.tests.slice(0,50),testCount:impact.tests.length,docs:impact.documentationReview.slice(0,30).map(x=>x.path),
   affectedCount:impact.affected.length,serial,requiresFullRegression:true};
  jobs.push({wave,scope,serial,task});waves[wave].push(task);
 }
 return {version:1,project:String(index.label||"Imported index"),revision:index.revision??null,knownRevision,maxWorkers,completeIndex:index.complete,
 waves:waves.map((tasks,i)=>({number:i+1,tasks})),taskCount:jobs.length,
 note:"Waves are conservative suggestions from indexed dependencies, not proof of safe parallel editing. Recheck current revision, branch changes and shared files before assigning or merging. No tasks are executed."};
}
export function assignmentsMarkdown(plan){
 const safe=s=>String(s??"").replace(/[\r\n\x00-\x1f]/g," ").slice(0,1000);
 const lines=["# Codebase Atlas review assignments","","Project: "+safe(plan.project),"Base revision: "+safe(plan.revision??"unverified"),"Known clean revision: "+String(plan.knownRevision),"Index complete within scope: "+String(plan.completeIndex),"",plan.note,"",
 "## Shared contract","","- Inspect repository instructions and actual source before editing.","- Confirm the base revision; re-evaluate all assignments if it changed.","- Treat findings as hypotheses. Preserve behavior and existing public contracts unless explicitly authorized.","- Work on isolated branches; do not edit other workers' targets without coordination.","- Run targeted tests, then full regression; report commands, failures and blockers.","- Stop and report if the finding is a false positive or requires a wider change.","- Integrator must inspect cross-worker dependencies before merging.",""];
 for(const wave of plan.waves){
  lines.push("## Wave "+wave.number,"");
  for(const t of wave.tasks){
   lines.push("### "+t.id+" — "+safe(t.kind),"",safe(t.reason),"","Edit targets (review first):",...t.targets.map(x=>"- "+safe(x)),"","Candidate tests ("+t.testCount+" identified):",...(t.tests.length?t.tests.map(x=>"- "+safe(x)):["- No indexed test candidates; establish verification explicitly."]),"","Documentation review:",...(t.docs.length?t.docs.map(x=>"- "+safe(x)):["- No indexed documentation candidates."]),"","Potentially affected indexed files: "+t.affectedCount+". Full regression required.","");
  }
 }
 return lines.join("\n");
}
