// Reproducible synthetic workload, not a consumer-game performance claim.
import {performance} from "node:perf_hooks";
import assert from "node:assert/strict";
import {buildDevelopmentIndex,analyzeDevelopmentIndex,createDevelopmentAnalyzer} from "../lib/development-index.mjs";
const files=Array.from({length:3000},(_,i)=>({path:"src/f"+i+".ts",source:Array.from({length:Math.min(i,4)},(_,j)=>'import "./f'+(i-j-1)+'.ts";').join("\n")+"\nexport function run"+i+"(){return "+i+";}"}));
const index=buildDevelopmentIndex({files});
const queries=Array.from({length:40},(_,i)=>({changed:["src/f"+(i*73)+".ts"],maxAffected:2000}));
const measure=fn=>{const start=performance.now(),result=fn();return {result,ms:performance.now()-start};};
const one=measure(()=>queries.map(q=>analyzeDevelopmentIndex({index,...q})));
const prepared=measure(()=>{const analyze=createDevelopmentAnalyzer(index);return queries.map(q=>analyze(q));});
assert.deepEqual(prepared.result,one.result);
console.log(JSON.stringify({kind:"synthetic-atlas-impact",files:index.files.length,edges:index.files.reduce((n,f)=>n+f.dependencies.length,0),queries:queries.length,affectedVisits:one.result.reduce((n,x)=>n+x.affected.length,0),graphPreparations:{oneOff:queries.length,prepared:1},oneOffMs:one.ms,preparedMs:prepared.ms,equivalent:true}));
