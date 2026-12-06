import {runGameplay,reproduceGameplay} from "./gameplay-regression.mjs";
import {minimizeFailure} from "./failure-reduction.mjs";
import {fingerprint} from "./state-fingerprint.mjs";
const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
export function gameplayFailureSignature(report){
 if(report.status!=="failed")return null;
 return fingerprint([report.phase,report.error,report.command===null?null:fingerprint(report.command)]);
}
// Consumer controls observations, rules, and coverage labels. Limits retain
// distinct failure examples rather than every complete trace.
export function diagnoseGameplayProgress(report,{minUnchanged=10}={}){
 if(!report||!Array.isArray(report.trace)||!Number.isSafeInteger(minUnchanged)||minUnchanged<2)throw Error("invalid progress diagnostic");
 let longest=0,streak=0,prior=null,observed=0;const keys=new Map();
 for(const row of report.trace){if(typeof row.progress!=="string")continue;observed++;streak=row.progress===prior?streak+1:1;prior=row.progress;longest=Math.max(longest,streak);keys.set(row.progress,(keys.get(row.progress)??0)+1)}
 const revisits=observed-keys.size;
 return {observed,distinct:keys.size,revisits,longestUnchanged:longest,stagnationCandidate:report.status==="limit"&&longest>=minUnchanged,limitCandidate:report.status==="limit"};
}
export function runPlaytestCampaign({adapter,scenario,policies,seeds,maxSteps=1000,maxRuns=10000,maxFailures=32,restoreEvery=0,classify=null,reduceTrials=100,startRun=0,maxWorkSteps=1000000,campaignRevision=null}){
 const u=n=>Number.isSafeInteger(n)&&n>=0;
 if(campaignRevision!==null&&!id(campaignRevision)||!Array.isArray(policies)||!policies.length||policies.length>128||!Array.isArray(seeds)||!seeds.length||seeds.length>10000||seeds.some(n=>!Number.isSafeInteger(n))||new Set(seeds.map(n=>n>>>0)).size!==seeds.length||![maxSteps,maxRuns,maxFailures,restoreEvery,reduceTrials,startRun,maxWorkSteps].every(u)||maxSteps<1||maxSteps>10000||maxRuns>100000||maxFailures>1000||reduceTrials>10000||maxWorkSteps>1000000000||classify!==null&&typeof classify!=="function")throw Error("invalid campaign");
 const seen=new Set();for(const p of policies){if(!id(p?.id)||seen.has(p.id)||typeof p.choose!=="function")throw Error("invalid policy");seen.add(p.id)}
 const ordered=[...policies].sort((a,b)=>a.id<b.id?-1:1),totalRuns=ordered.length*seeds.length;
 if(startRun>totalRuns)throw Error("invalid campaign offset");
 const planKey=fingerprint({adapter:{id:adapter.id,version:adapter.version},campaignRevision,policies:ordered.map(p=>p.id),seeds,maxSteps,restoreEvery});
 const groups=new Map(),coverage=new Map(),summaries=[];
 let runs=0,workSteps=0,omittedCoverage=0;
 // Reserve worst-case action attempts before each trusted run; this is
 // a deterministic work envelope, not a wall-clock or memory sandbox.
 const reserve=n=>{if(n>maxWorkSteps-workSteps)return false;workSteps+=n;return true};
 const execute=(p,seed,script=null)=>runGameplay(adapter,scenario,{seed,maxSteps,restoreEvery,...(script===null?{choose:p.choose}:{script})});
 for(let cursor=startRun;cursor<totalRuns&&runs<maxRuns;cursor++){
  if(!reserve(maxSteps))break;
  const p=ordered[Math.floor(cursor/seeds.length)],seed=seeds[cursor%seeds.length];runs++;
  const report=execute(p,seed);
  summaries.push({run:cursor,policy:p.id,seed,status:report.status,steps:report.steps,hash:report.hash??null,progress:diagnoseGameplayProgress(report)});
  if(classify)for(const row of report.trace){const key=classify(structuredClone(row.command));if(!id(key))throw Error("invalid coverage label");if(coverage.has(key)||coverage.size<10000)coverage.set(key,(coverage.get(key)??0)+1);else omittedCoverage++}
  const signature=gameplayFailureSignature(report);
  if(signature===null)continue;
  if(groups.has(signature)){groups.get(signature).count++;continue}
  if(groups.size>=maxFailures)continue;
  // Prioritize completing primary sessions over optional reduction.
  const primaryRemaining=Math.min(totalRuns-cursor-1,maxRuns-runs);
  const spare=()=>Math.max(0,maxWorkSteps-workSteps-primaryRemaining*maxSteps);
  let replay=null,reduction=null,diagnostic="budget";
  if(spare()>=maxSteps&&reserve(maxSteps)){
   replay=reproduceGameplay(adapter,scenario,report,{maxSteps,restoreEvery,choose:p.choose});
   diagnostic=replay.ok?"reproduced":"diverged";
   const commands=report.trace.map(r=>r.command);
   if(["preview","commit"].includes(report.phase)&&report.command!==null)commands.push(report.command);
   if(replay.ok&&reduceTrials&&["preview","commit","restore"].includes(report.phase)){
    // A script cannot attempt more than its length, but can perform a
    // terminal check afterwards. Reserve maxSteps per trial for simplicity.
    const trials=Math.min(reduceTrials,Math.floor(spare()/maxSteps));
    if(trials>0)reduction=minimizeFailure({commands,expected:signature,maxTrials:trials,maxCommands:maxSteps,run:script=>{if(!reserve(maxSteps))throw Error("reduction budget invariant");return gameplayFailureSignature(execute(p,seed,script))}});
   }
  }
  groups.set(signature,{signature,count:1,policy:p.id,seed,report,reproducible:replay===null?null:replay.ok,diagnostic,reduction});
 }
 const counts={complete:0,limit:0,failed:0,script_end:0};for(const s of summaries)counts[s.status]++;
 const next=startRun+runs;
 return {schema:1,planKey,campaignRevision,status:next<totalRuns?"budget":"complete",startRun,nextRun:next<totalRuns?next:null,totalRuns,workSteps,maxWorkSteps,runs,counts,summaries,omittedCoverage,coverage:Object.fromEntries([...coverage].sort(([a],[b])=>a<b?-1:1)),failures:[...groups.values()],omittedFailures:counts.failed-[...groups.values()].reduce((n,g)=>n+g.count,0)};
}
