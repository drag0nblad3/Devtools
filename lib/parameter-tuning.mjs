import {runBatch} from "./simulation.mjs";
import {sealCheckpoint} from "./checkpoint.mjs";
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const seedsOk=s=>Array.isArray(s)&&s.length>0&&s.length<=10000&&s.every(Number.isSafeInteger)&&new Set(s.map(x=>x>>>0)).size===s.length;
const copy=v=>sealCheckpoint("candidate",1,v).state;
function evaluate(factory,candidate,seeds,metric,options,minComplete,constraints){
 const batch=runBatch(factory(copy(candidate.parameters)),seeds,options);
 let total=0,n=0,missing=0,violations=0;
 for(const r of batch.results){
  if(r.status!=="complete")continue;
  if(!Object.hasOwn(r.metrics,metric)){missing++;continue}
  total+=r.metrics[metric];n++;
  if(constraints.some(c=>!Object.hasOwn(r.metrics,c.metric)||(c.min!==undefined&&r.metrics[c.metric]<c.min)||(c.max!==undefined&&r.metrics[c.metric]>c.max)))violations++;
 }
 const score=n?total/n:null;
 if(score!==null&&!Number.isFinite(score))throw Error("objective overflow");
 const eligible=n/seeds.length>=minComplete&&missing===0&&violations===0;
 return {id:candidate.id,parameters:copy(candidate.parameters),score,eligible,samples:n,counts:batch.counts,missing,violations}
}
// Enumerated candidates; train and holdout seeds are disjoint. No holdout-based selection.
export function tuneParameters(factory,candidates,{trainSeeds,holdoutSeeds,metric,direction="maximize",baselineId=null,minComplete=1,constraints=[],trialOptions={},maxTrials=100000}={}){
 if(typeof factory!=="function"||!Array.isArray(candidates)||!candidates.length||candidates.length>1000||!seedsOk(trainSeeds)||!seedsOk(holdoutSeeds)||!label(metric)||!["maximize","minimize"].includes(direction)||!Number.isFinite(minComplete)||minComplete<=0||minComplete>1||!Array.isArray(constraints)||constraints.length>100||!Number.isSafeInteger(maxTrials)||maxTrials<1||maxTrials>1000000)throw Error("invalid tuning settings");
 const trainSet=new Set(trainSeeds.map(s=>s>>>0));if(holdoutSeeds.some(s=>trainSet.has(s>>>0)))throw Error("training and holdout seeds overlap");
 for(const c of constraints)if(!c||!label(c.metric)||c.min===undefined&&c.max===undefined||c.min!==undefined&&!Number.isFinite(c.min)||c.max!==undefined&&!Number.isFinite(c.max)||c.min!==undefined&&c.max!==undefined&&c.min>c.max)throw Error("invalid metric constraint");
 const ids=new Set(),list=candidates.map(c=>{if(!c||!label(c.id)||ids.has(c.id)||!Object.hasOwn(c,"parameters"))throw Error("invalid candidate");ids.add(c.id);return {id:c.id,parameters:copy(c.parameters)}});
 if(baselineId!==null&&!ids.has(baselineId))throw Error("unknown baseline");
 if(list.length*trainSeeds.length+holdoutSeeds.length*(baselineId===null?1:2)>maxTrials)throw Error("trial budget exceeded");
 const training=list.map(c=>evaluate(factory,c,trainSeeds,metric,trialOptions,minComplete,constraints));
 const ranked=training.filter(r=>r.eligible).sort((a,b)=>(direction==="maximize"?b.score-a.score:a.score-b.score)||(a.id<b.id?-1:1));
 if(!ranked.length)return {status:"no_eligible_candidate",training,selected:null,holdout:null};
 const winner=ranked[0],chosen=list.find(c=>c.id===winner.id),holdout=evaluate(factory,chosen,holdoutSeeds,metric,trialOptions,minComplete,constraints);
 const baseline=baselineId===null?null:baselineId===winner.id?structuredClone(holdout):evaluate(factory,list.find(c=>c.id===baselineId),holdoutSeeds,metric,trialOptions,minComplete,constraints);
 const delta=baseline?.score!==null&&baseline!==null&&holdout.score!==null?holdout.score-baseline.score:null;
 return {status:holdout.eligible?"evaluated":"holdout_failed",training,selected:winner.id,holdout,baseline,delta}
}
