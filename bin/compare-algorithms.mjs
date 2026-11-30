import {compareFields,compareBroadphase} from "../examples/algorithm-comparison.mjs";
try{
 const [name="all",raw="3",...extra]=process.argv.slice(2),repeats=Number(raw);
 if(extra.length||!["all","fields","collision","collision-scale"].includes(name))throw Error("Usage: compare-algorithms.mjs [all|fields|collision|collision-scale] [REPEATS]");
 const rows=[];
 if(name==="all"||name==="fields")for(const sources of [1,16,256,4096])rows.push(compareFields({sources,repeats}));
 if(name==="all"||name==="collision")for(const motion of [.05,.25,2,8])rows.push(compareBroadphase({motion,repeats}));
 if(name==="collision-scale")for(const count of [1500,5000])for(const motion of [.05,2])rows.push(compareBroadphase({count,ticks:20,updates:Math.ceil(count/15),domain:Math.ceil(40*Math.cbrt(count/300)),motion,repeats}));
 console.log(JSON.stringify({engine:process.version,platform:process.platform,arch:process.arch,note:"Synthetic local timing; compare only on matched hardware and settings.",rows},null,2));
}catch(e){console.error(e.message);process.exitCode=1}
