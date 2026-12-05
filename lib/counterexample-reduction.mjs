// Deterministic bounded deletion-based reduction of an actual failing script.
// Callback must replay from a fresh state and match the intended failure.
export function reduceCounterexample({script,fails,maxChecks=10000}){
 if(!Array.isArray(script)||script.length>100000||typeof fails!=="function"||!Number.isSafeInteger(maxChecks)||maxChecks<1)throw Error("invalid counterexample");
 let current=structuredClone(script),checks=0,granularity=2;
 const verify=s=>{checks++;return fails(structuredClone(s))===true};
 if(!verify(current))return {status:"not_reproduced",script:current,checks};
 if(current.length&&checks<maxChecks&&verify([]))return {status:"complete",script:[],checks};
 while(current.length>=2&&checks<maxChecks){
  const chunk=Math.ceil(current.length/granularity);let removed=false;
  for(let start=0;start<current.length&&checks<maxChecks;start+=chunk){const trial=current.slice(0,start).concat(current.slice(start+chunk));if(verify(trial)){current=trial;granularity=Math.max(2,granularity-1);removed=true;break}}
  if(removed)continue;if(granularity>=current.length)break;granularity=Math.min(current.length,granularity*2);
 }
 return {status:checks>=maxChecks?"budget":"complete",script:current,checks,originalLength:script.length};
}
