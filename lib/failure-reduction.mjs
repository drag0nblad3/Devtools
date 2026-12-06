// Deterministic deletion minimization, preserving a caller-defined failure signature.
export function minimizeFailure({commands,expected,run,maxTrials=200,maxCommands=10000}){
 const label=s=>typeof s==="string"&&s.length>0&&s.length<=1000;
 if(!Array.isArray(commands)||commands.length>maxCommands||!label(expected)||typeof run!=="function"||!Number.isSafeInteger(maxTrials)||maxTrials<1||maxTrials>10000||!Number.isSafeInteger(maxCommands)||maxCommands<1||maxCommands>100000)throw Error("invalid reduction");
 let current=structuredClone(commands),trials=0;
 const test=rows=>{if(trials>=maxTrials)return null;trials++;return run(structuredClone(rows))===expected};
 if(test(current)!==true)return {status:"not_reproduced",commands:current,trials};
 let granularity=2;
 while(current.length&&trials<maxTrials){
  const size=Math.ceil(current.length/granularity);let reduced=false;
  for(let i=0;i<current.length;i+=size){
   const next=current.slice(0,i).concat(current.slice(i+size)),same=test(next);
   if(same===null)return {status:"budget",commands:current,trials};
   if(same){current=next;granularity=Math.max(2,granularity-1);reduced=true;break}
  }
  if(!reduced){if(granularity>=current.length)return {status:"complete",commands:current,trials};granularity=Math.min(current.length,granularity*2)}
 }
 return {status:current.length?"budget":"complete",commands:current,trials};
}
