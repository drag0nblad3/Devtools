// Independent directed single-receiver flow accumulation. No grid, terrain,
// routing, randomness, or simulation framework dependencies.
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
export function accumulateFlow({receiver,input=null,retention=null,maxNodes=1000000}){
 if(!Array.isArray(receiver)||!receiver.length||receiver.length>1000000||!int(maxNodes,1,1000000))throw Error("invalid receiver graph");
 const n=receiver.length;
 if(receiver.some((v,i)=>!int(v,-1,n-1)||v===i)||input!==null&&(!Array.isArray(input)||input.length!==n||input.some(v=>!Number.isFinite(v)||v<0||v>1e9))||retention!==null&&(!Array.isArray(retention)||retention.length!==n||retention.some(v=>!Number.isFinite(v)||v<0||v>1)))throw Error("invalid flow data");
 if(n>maxNodes)return {status:"budget",visited:0};
 const indegree=new Int32Array(n),gross=Float64Array.from(input??new Array(n).fill(1)),held=new Float64Array(n),q=[];
 for(const j of receiver)if(j>=0)indegree[j]++;
 let totalInput=0;for(let i=0;i<n;i++){totalInput+=gross[i];if(!indegree[i])q.push(i)}
 for(let k=0;k<q.length;k++){
  const i=q[k],j=receiver[i];
  held[i]=j<0?gross[i]:gross[i]*(retention?.[i]??0);
  if(j>=0){gross[j]+=gross[i]-held[i];if(--indegree[j]===0)q.push(j)}
 }
 if(q.length!==n)return {status:"cycle",visited:q.length,unresolved:n-q.length};
 const outlets=[];let totalHeld=0;
 for(let i=0;i<n;i++){totalHeld+=held[i];if(receiver[i]<0)outlets.push({node:i,flow:gross[i]})}
 return {status:"complete",visited:n,gross:Array.from(gross),held:Array.from(held),outlets,totalInput,totalHeld,residual:totalInput-totalHeld}
}
