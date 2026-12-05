// Explicit cross-product of scenario dimensions and seeds; bounded execution.
// Cases are isolated by caller and failures retain reproducing coordinates.
export function runScenarioMatrix({dimensions,seeds,run,maxCases=10000,maxFailures=100}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(dimensions)||dimensions.length>32||!Array.isArray(seeds)||!seeds.length||seeds.length>10000||!seeds.every(Number.isSafeInteger)||new Set(seeds).size!==seeds.length||typeof run!=="function"||!q(maxCases)||!q(maxFailures))throw Error("invalid matrix");
 const ids=new Set();for(const d of dimensions){if(!d||!t(d.id)||ids.has(d.id)||!Array.isArray(d.values)||!d.values.length||d.values.length>1000||!d.values.every(v=>typeof v==="string"||typeof v==="boolean"||typeof v==="number"&&Number.isFinite(v))||new Set(d.values).size!==d.values.length)throw Error("invalid dimension");ids.add(d.id)}
 let cases=0,passed=0,failed=0,stopped=false;const failures=[],values=[];
 function visit(i){if(stopped)return;if(i<dimensions.length){for(const value of dimensions[i].values){values.push(value);visit(i+1);values.pop();if(stopped)break}return}
  for(const seed of seeds){if(cases>=maxCases){stopped=true;return}const config=Object.fromEntries(dimensions.map((d,j)=>[d.id,values[j]]));let result;
   try{result=run({config:{...config},seed});if(!result||typeof result.ok!=="boolean")throw Error("invalid case result")}catch(e){result={ok:false,reason:String(e?.message??e).slice(0,500)}}
   cases++;if(result.ok)passed++;else{failed++;if(failures.length<maxFailures)failures.push({config,seed,reason:String(result.reason??"failed").slice(0,500)})}
  }
 }
 visit(0);return {status:stopped?"budget":"complete",cases,passed,failed,failures,omittedFailures:failed-failures.length};
}
