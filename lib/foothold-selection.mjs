import {sampleTerrainFeet} from "./terrain-foot-sampling.mjs";
import {solveTwoBoneIK} from "./two-bone-ik.mjs";
// Local foothold candidates supplied by the caller. Reject bad terrain and
// unreachable targets; score remaining contacts against the desired step.
export function selectFoothold({terrain,origin,desired,pole,upper,lower,candidates,maxSlope=.8,maxStep=.4,maxCandidates=128}){
 const vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
 if(![origin,desired,pole].every(vec)||!Array.isArray(candidates)||candidates.length>10000||!Number.isSafeInteger(maxCandidates)||maxCandidates<0||!Number.isFinite(upper)||upper<=0||!Number.isFinite(lower)||lower<=0)throw Error("invalid foothold request");
 if(candidates.length>maxCandidates)return {status:"budget",selected:null,results:[]};
 const samples=sampleTerrainFeet({...terrain,feet:candidates,maxSlope,maxStep}),results=[];
 for(const s of samples){if(s.status!=="reachable"){results.push({id:s.id,status:s.status});continue}
  const ik=solveTwoBoneIK({origin,target:s.position,pole,upper,lower});if(ik.clamped){results.push({id:s.id,status:"unreachable"});continue}
  const distance=Math.hypot(...s.position.map((x,i)=>x-desired[i])),score=distance+s.slope*.25;if(!Number.isFinite(score))throw Error("score overflow");
  results.push({id:s.id,status:"eligible",position:s.position,normal:s.normal,score})
 }
 const eligible=results.filter(s=>s.status==="eligible").sort((a,b)=>a.score-b.score||(a.id<b.id?-1:1));
 return {status:eligible.length?"complete":"unavailable",selected:eligible[0]??null,results};
}
