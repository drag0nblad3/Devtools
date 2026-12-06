// Optional local regression command. Reads one bounded JSON model, writes only stdout.
import {readFileSync,statSync} from "node:fs";
import {validateModel,runModel} from "./model.mjs";
import {evaluateChecks} from "./experiments.mjs";
try{
 const [path,...args]=process.argv.slice(2);
 if(!path)throw Error("Usage: node studio/visual-systems/check.mjs MODEL.json [--ticks N] [--seed N] [--stochastic]");
 const options={ticks:60,seed:1,stochastic:false},seen=new Set();
 for(let i=0;i<args.length;i++){
  const arg=args[i];if(seen.has(arg))throw Error("Duplicate option: "+arg);seen.add(arg);
  if(arg==="--stochastic"){options.stochastic=true;continue;}
  if(arg!=="--ticks"&&arg!=="--seed")throw Error("Unknown option: "+arg);
  const value=args[++i];if(!/^\d+$/.test(value??""))throw Error("Invalid numeric option: "+arg);
  options[arg.slice(2)]=Number(value);
 }
 if(statSync(path).size>1000000)throw Error("Model exceeds 1 MB");
 const model=validateModel(JSON.parse(readFileSync(path,"utf8")));
 if(!model.checks.length)throw Error("Model contains no acceptance checks");
 const result=runModel(model,{...options,detail:false}),checks=evaluateChecks(model,result);
 console.log(JSON.stringify({model:model.name,options,checks,final:result.final,stockStats:result.stockStats,totals:result.totals},null,2));
 if(!checks.passed)process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=2;}
