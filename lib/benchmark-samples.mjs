// Caller-clocked repeatable benchmark collection with warmups. Timing is
// empirical; identical workload labels do not prove identical hardware.
export function collectBenchmarkSamples({cases,clock,warmups=3,repetitions=20,maxRuns=100000}){
 const q=Number.isSafeInteger,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(cases)||cases.length>10000||typeof clock!=="function"||!q(warmups)||warmups<0||!q(repetitions)||repetitions<1||!q(maxRuns)||maxRuns<0)throw Error("invalid benchmark");
 const ids=new Set();for(const c of cases){if(!c||!t(c.id)||ids.has(c.id)||!t(c.workload)||typeof c.run!=="function")throw Error("invalid case");ids.add(c.id)}
 if(BigInt(cases.length)*(BigInt(warmups)+BigInt(repetitions))>BigInt(maxRuns))return {status:"budget",benchmarks:[],runs:0};
 const benchmarks=[];let runs=0,last=-Infinity;
 function read(){const x=clock();if(!Number.isFinite(x)||x<last)throw Error("invalid monotonic clock");last=x;return x}
 for(const c of cases){for(let i=0;i<warmups;i++){c.run();runs++}const samples=[];for(let i=0;i<repetitions;i++){const start=read();c.run();const elapsed=read()-start;if(!Number.isFinite(elapsed))throw Error("elapsed overflow");samples.push(elapsed);runs++}benchmarks.push({id:c.id,workload:c.workload,samples})}
 return {status:"complete",benchmarks,runs};
}
