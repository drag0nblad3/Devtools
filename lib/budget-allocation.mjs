import {generationStream} from "./generation-seeds.mjs";
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const label=x=>typeof x==="string"&&x.length>0&&x.length<=160;
// Exact integer completion counts. With an ideal uniform integer source,
// choices are proportional to the product of their specified weights.
// The deterministic PRNG is for reproducibility, not cryptographic randomness.
function below(rng,limit){
 if(limit===1n)return 0n;
 const bits=(limit-1n).toString(2).length,words=Math.ceil(bits/32),mask=(1n<<BigInt(bits))-1n;
 for(let attempt=0;attempt<128;attempt++){
  let n=0n;for(let i=0;i<words;i++)n=(n<<32n)|BigInt(rng.nextUint());n&=mask;if(n<limit)return n
 }
 return null
}
export function allocateBudget({domains,target,seed=1,maxWork=1000000}){
 if(!Array.isArray(domains)||!domains.length||domains.length>64||!int(target,0,20000)||!int(maxWork,1,10000000)||(domains.length+1)*(target+1)>500000)throw Error("invalid allocation problem");
 const seen=new Set();
 const rows=domains.map(d=>{
  if(!label(d?.id)||seen.has(d.id)||!int(d.min,0,20000)||!int(d.max,d.min,20000)||!int(d.step??1,1,20000))throw Error("invalid allocation domain");
  seen.add(d.id);const choices=[],step=d.step??1;
  if(Math.floor((d.max-d.min)/step)+1>1000)throw Error("allocation domain exceeds 1000 choices");
  if(d.weights!==undefined&&(!d.weights||Object.getPrototypeOf(d.weights)!==Object.prototype||Object.entries(d.weights).some(([k,w])=>String(Number(k))!==k||!int(Number(k),d.min,d.max)||(Number(k)-d.min)%step!==0||!int(w,0,1000000))))throw Error("invalid allocation weights");
  for(let v=d.min;v<=d.max&&v<=target;v+=step){const weight=d.weights&&Object.hasOwn(d.weights,v)?d.weights[v]:1;if(weight)choices.push({v,w:BigInt(weight)})}
  return {id:d.id,choices}
 });
 const n=rows.length,dp=Array.from({length:n+1},()=>Array(target+1).fill(0n));
 dp[n][0]=1n;let work=0;
 const fail=()=>({status:"budget",allocation:null,weight:null,work});
 for(let i=n-1;i>=0;i--)for(let total=0;total<=target;total++){
  let count=0n;
  for(const c of rows[i].choices){
   if(c.v>total)break;
   if(work>=maxWork)return fail();work++;count+=c.w*dp[i+1][total-c.v]
  }
  dp[i][total]=count
 }
 const ways=dp[0][target];if(!ways)return {status:"unsatisfiable",allocation:null,weight:"0",work};
 const rng=generationStream(seed,"numeric-allocation"),allocation=[];let remaining=target;
 for(let i=0;i<n;i++){
  let roll=below(rng,dp[i][remaining]);if(roll===null)return fail();
  let selected=false;
  for(const c of rows[i].choices){
   if(c.v>remaining)break;
   if(work>=maxWork)return fail();work++;
   const count=c.w*dp[i+1][remaining-c.v];
   if(roll<count){allocation.push({id:rows[i].id,value:c.v});remaining-=c.v;selected=true;break}roll-=count
  }
  if(!selected)throw Error("allocation invariant failed")
 }
 return {status:"complete",allocation,weight:ways.toString(),work}
}
