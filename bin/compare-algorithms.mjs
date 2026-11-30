import {compareFields,compareBroadphase} from "../examples/algorithm-comparison.mjs";
try{
 const [name="all",raw="3",...extra]=process.argv.slice(2),repeats=Number(raw);
 if(extra.length||!["all","fields","collision"].includes(name))throw Error("Usage: compare-algorithms.mjs [all|fields|collision] [REPEATS]");
 const rows=[];
 if(name!=="collision")for(const sources of [1,16,256,4096])rows.push(compareFields({sources,repeats}));
 if(name!=="fields")for(const motion of [.05,.25,2,8])rows.push(compareBroadphase({motion,repeats}));
 console.log(JSON.stringify({engine:process.version,platform:process.platform,arch:process.arch,note:"Synthetic local timing; compare only on matched hardware and settings.",rows},null,2));
}catch(e){console.error(e.message);process.exitCode=1}
