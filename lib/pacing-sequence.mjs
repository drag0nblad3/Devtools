// Deterministic beam search for a sequence of content beats under a budget.
// Explicit target intensity, prerequisites, unique beats and repetition costs.
export function planPacingSequence({beats,targets,budget,beamWidth=64,maxChecks=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0,u=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!Array.isArray(beats)||beats.length>10000||!Array.isArray(targets)||targets.length>128||!targets.every(u)||!q(budget)||!q(beamWidth)||beamWidth<1||beamWidth>1000||!q(maxChecks))throw Error("invalid pacing");
 const map=new Map();for(const b of beats){if(!b||!t(b.id)||map.has(b.id)||!t(b.kind)||!u(b.intensity)||!q(b.cost)||!Array.isArray(b.requires)||b.requires.length>128||!b.requires.every(t)||new Set(b.requires).size!==b.requires.length)throw Error("invalid beat");map.set(b.id,b)}
 for(const b of beats)for(const p of b.requires)if(!map.has(p)||p===b.id)throw Error("invalid beat prerequisite");
 let beam=[{ids:[],used:0,error:0,last:null}],checks=0;
 for(const target of targets){const next=[];for(const path of beam){const seen=new Set(path.ids);for(const b of beats){if(checks>=maxChecks)return {status:"budget",sequence:beam[0].ids,used:beam[0].used,error:beam[0].error,checks};checks++;if(seen.has(b.id)||b.cost>budget-path.used||!b.requires.every(x=>seen.has(x)))continue;next.push({ids:path.ids.concat(b.id),used:path.used+b.cost,error:path.error+Math.abs(target-b.intensity)+(path.last===b.kind ? .15 : 0),last:b.kind});if(next.length>=beamWidth*4){next.sort((a,b)=>a.error-b.error||a.used-b.used||(JSON.stringify(a.ids)<JSON.stringify(b.ids)?-1:JSON.stringify(a.ids)>JSON.stringify(b.ids)?1:0));next.length=beamWidth}}}
  if(!next.length)return {status:"shortfall",sequence:beam[0].ids,used:beam[0].used,error:beam[0].error,checks};
  next.sort((a,b)=>a.error-b.error||a.used-b.used||(JSON.stringify(a.ids)<JSON.stringify(b.ids)?-1:JSON.stringify(a.ids)>JSON.stringify(b.ids)?1:0));beam=next.slice(0,beamWidth);
 }
 return {status:"complete",sequence:beam[0].ids,used:beam[0].used,error:beam[0].error,checks};
}
