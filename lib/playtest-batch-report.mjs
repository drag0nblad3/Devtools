// Revision-bound aggregation of trusted local campaign reports; gaps and omissions stay explicit.
export function mergePlaytestBatches(batches,{maxSummaries=100000,maxFailures=1000,maxCoverage=10000}={}){
 const u=n=>Number.isSafeInteger(n)&&n>=0,hash=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s),id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!Array.isArray(batches)||!batches.length||batches.length>1000||![maxSummaries,maxFailures,maxCoverage].every(u)||maxSummaries>1280000||maxFailures>10000||maxCoverage>100000)throw Error("invalid batch merge");
 const base=batches[0],keys=["complete","limit","failed","script_end"];
 if(base?.schema!==1||!hash(base.planKey)||!id(base.campaignRevision)||!u(base.totalRuns)||base.totalRuns<1||base.totalRuns>1280000)throw Error("revision-bound campaign reports required");
 for(const b of batches){
  if(b?.schema!==1||b.planKey!==base.planKey||b.campaignRevision!==base.campaignRevision||b.totalRuns!==base.totalRuns||!u(b.startRun)||!u(b.runs)||b.startRun+b.runs>b.totalRuns||!u(b.workSteps)||!u(b.maxWorkSteps)||b.workSteps>b.maxWorkSteps||b.nextRun!==(b.startRun+b.runs<b.totalRuns?b.startRun+b.runs:null)||b.status!==(b.nextRun===null?"complete":"budget")||!Array.isArray(b.summaries)||b.summaries.length!==b.runs||!Array.isArray(b.failures)||!b.counts||!b.coverage||!u(b.omittedFailures)||!u(b.omittedCoverage))throw Error("incompatible or malformed batch");
 }
 const size=batches.reduce((n,b)=>n+b.runs,0);if(size>maxSummaries)return {status:"budget",requiredSummaries:size};
 const counts={complete:0,limit:0,failed:0,script_end:0},summaries=[],coverage=new Map(),groups=new Map(),missing=[];
 let cursor=0,workSteps=0,omittedCoverage=0,omittedFailures=0;
 for(const b of [...batches].sort((a,b)=>a.startRun-b.startRun)){
  if(b.runs===0)continue;
  if(b.startRun<cursor)throw Error("overlapping campaign batches");
  if(b.startRun>cursor)missing.push({startRun:cursor,endRun:b.startRun});
  cursor=b.startRun+b.runs;
  const local={complete:0,limit:0,failed:0,script_end:0};
  for(let i=0;i<b.summaries.length;i++){const s=b.summaries[i];if(s?.run!==b.startRun+i||!keys.includes(s.status)||!id(s.policy)||!Number.isSafeInteger(s.seed))throw Error("invalid summary");local[s.status]++;summaries.push(structuredClone(s))}
  for(const k of keys){if(local[k]!==b.counts[k])throw Error("batch count mismatch");counts[k]+=local[k]}
  workSteps+=b.workSteps;omittedCoverage+=b.omittedCoverage;omittedFailures+=b.omittedFailures;
  for(const [key,n] of Object.entries(b.coverage)){if(!id(key)||!u(n))throw Error("invalid coverage");if(coverage.has(key)||coverage.size<maxCoverage)coverage.set(key,(coverage.get(key)??0)+n);else omittedCoverage+=n}
  let retained=0;const seen=new Set();
  for(const f of b.failures){
   if(!hash(f?.signature)||seen.has(f.signature)||!u(f.count)||f.count<1||!f.report||f.report.status!=="failed"||!id(f.policy)||!Number.isSafeInteger(f.seed)||![true,false,null].includes(f.reproducible))throw Error("invalid failure group");
   seen.add(f.signature);retained+=f.count;
   const old=groups.get(f.signature);
   if(old){old.count+=f.count;old.reproducedExamples+=Number(f.reproducible===true);old.divergedExamples+=Number(f.reproducible===false);old.unverifiedExamples+=Number(f.reproducible===null)}
   else if(groups.size<maxFailures)groups.set(f.signature,{signature:f.signature,count:f.count,example:structuredClone(f),reproducedExamples:Number(f.reproducible===true),divergedExamples:Number(f.reproducible===false),unverifiedExamples:Number(f.reproducible===null)});
   else omittedFailures+=f.count;
  }
  if(retained+b.omittedFailures!==local.failed)throw Error("failure count mismatch");
 }
 if(cursor<base.totalRuns)missing.push({startRun:cursor,endRun:base.totalRuns});
 if(![workSteps,omittedCoverage,omittedFailures,...coverage.values()].every(u))throw Error("merged counter overflow");
 return {schema:1,planKey:base.planKey,campaignRevision:base.campaignRevision,status:missing.length?"partial":"complete",totalRuns:base.totalRuns,runs:summaries.length,missing,counts,workSteps,summaries,coverage:Object.fromEntries([...coverage].sort(([a],[b])=>a<b?-1:1)),failures:[...groups.values()],omittedCoverage,omittedFailures};
}
