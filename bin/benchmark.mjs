import {benchmarkCase} from "../lib/benchmark-suite.mjs";
import {benchmarkNames,benchmarkSpec} from "../examples/benchmark-cases.mjs";
try{
 const [command,name,hardware,warmup="1",repeats="5",...rest]=process.argv.slice(2);
 if(command==="list"&&!name)console.log(JSON.stringify(benchmarkNames()));
 else if(command==="run"&&name&&hardware&&!rest.length){
  console.log(JSON.stringify(benchmarkCase(benchmarkSpec(name),{hardware,warmup:Number(warmup),repeats:Number(repeats)}),null,2));
 }else throw Error("Usage: benchmark.mjs list | run CASE HARDWARE_LABEL [WARMUP] [REPEATS]");
}catch(e){console.error(e.message);process.exitCode=1}
