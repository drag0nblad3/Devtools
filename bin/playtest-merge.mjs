import {readFileSync,writeFileSync} from "node:fs";
import {mergePlaytestBatches} from "../lib/playtest-batch-report.mjs";
try{
 const [output,...inputs]=process.argv.slice(2);if(!output||!inputs.length||inputs.length>1000)throw Error("Usage: playtest-merge.mjs NEW_REPORT.json BATCH.json [BATCH.json ...]");
 const result=mergePlaytestBatches(inputs.map(path=>JSON.parse(readFileSync(path,"utf8"))));
 writeFileSync(output,JSON.stringify(result,null,2),{flag:"wx"});
 console.log(JSON.stringify({status:result.status,runs:result.runs,totalRuns:result.totalRuns,counts:result.counts,missing:result.missing,output}));
 if(result.status!=="complete"||result.counts.failed>0||result.counts.limit>0)process.exitCode=1;
}catch(e){console.error(String(e?.message??e).slice(0,500));process.exitCode=1}
