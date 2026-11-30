import {writeFileSync} from "node:fs";
import {pipeline,contentBatch} from "../examples/procedural-content.mjs";
try{
 const [mode,rawSeed="1",destination,...extra]=process.argv.slice(2),seed=Number(rawSeed);
 if(!["single","portfolio"].includes(mode)||!Number.isSafeInteger(seed)||extra.length)throw Error("Usage: procedural-example.mjs single|portfolio [SEED] [OUTPUT.json]");
 const r=mode==="single"?pipeline.run(seed,{}):contentBatch(seed);
 if(destination)writeFileSync(destination,JSON.stringify(r,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify(mode==="single"?{status:r.status,stage:r.stage,identity:r.identity,hash:r.hash,bytes:r.bytes,receipts:r.receipts}: {attempts:r.attempts,valid:r.valid,failed:r.failed,bins:r.bins,selected:r.selected.map(({seed,hash,score,bin})=>({seed,hash,score,bin}))},null,2));
 if(mode==="single"&&r.status!=="complete"||mode==="portfolio"&&!r.selected.length)process.exitCode=1
}catch(e){console.error(String(e?.message??e));process.exitCode=2}
