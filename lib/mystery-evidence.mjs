// Finite candidate mystery, clues eliminate inconsistent explanations.
// Generate a bounded deterministic reveal plan from explicitly authored facts.
export function planMysteryEvidence({candidates,truth,clues,maxClues=20,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0,q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(candidates)||!candidates.length||candidates.length>100000||!t(truth)||!Array.isArray(clues)||clues.length>100000||!q(maxClues)||!q(maxChecks))throw Error("invalid mystery");
 const all=new Set();for(const id of candidates){if(!t(id)||all.has(id))throw Error("invalid candidate");all.add(id)}if(!all.has(truth))throw Error("unknown truth");
 const ids=new Set(),available=[];for(const c of clues){if(!c||!t(c.id)||ids.has(c.id)||!Array.isArray(c.consistent)||c.consistent.length>100000||!Number.isFinite(c.cost)||c.cost<=0)throw Error("invalid clue");ids.add(c.id);const set=new Set(c.consistent);if(set.size!==c.consistent.length||[...set].some(x=>!all.has(x)))throw Error("invalid clue candidates");if(set.has(truth))available.push({...c,set})}
 let possible=new Set(all),checks=0;const reveals=[],used=new Set();
 while(possible.size>1&&reveals.length<maxClues){
  let best=null;for(const c of available){if(used.has(c.id))continue;let eliminated=0;for(const x of possible){if(checks>=maxChecks)return {status:"budget",reveals,remaining:[...possible],checks};checks++;if(!c.set.has(x))eliminated++}const score=eliminated/c.cost;if(eliminated&&(!best||score>best.score||score===best.score&&c.id<best.clue.id))best={clue:c,score}}
  if(!best)break;used.add(best.clue.id);possible=new Set([...possible].filter(x=>best.clue.set.has(x)));reveals.push({id:best.clue.id,remaining:possible.size});
 }
 return {status:possible.size===1?"solved":reveals.length>=maxClues?"clue_limit":"ambiguous",reveals,remaining:[...possible],checks};
}
