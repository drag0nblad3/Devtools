// Local dissolution proxy over a directed acyclic water-flow graph. Dissolved
// rock is bounded by stock and water's remaining carrying capacity.
export function dissolveKarst({receiver,water,soluble,capacityPerWater,rate=1,maxNodes=1000000}){
 const n=receiver?.length;
 if(!Number.isSafeInteger(n)||n<1||n>1000000||water?.length!==n||soluble?.length!==n||!Number.isFinite(capacityPerWater)||capacityPerWater<0||capacityPerWater>1e9||!Number.isFinite(rate)||rate<0||rate>1||!Number.isSafeInteger(maxNodes)||maxNodes<0)throw Error("invalid karst settings");
 const incoming=new Int32Array(n),flow=new Float64Array(n),load=new Float64Array(n),removed=new Float64Array(n),remaining=new Float64Array(n),queue=new Int32Array(n);let head=0,tail=0,exported=0,totalRemoved=0;
 for(let i=0;i<n;i++){
  const j=receiver[i];if(!Number.isInteger(j)||j< -1||j>=n||j===i||!Number.isFinite(water[i])||water[i]<0||water[i]>1e9||!Number.isFinite(soluble[i])||soluble[i]<0||soluble[i]>1e9)throw Error("invalid karst cell");
  if(j>=0)incoming[j]++;flow[i]=water[i];remaining[i]=soluble[i];
 }
 if(n>maxNodes)return {status:"budget",visited:0};
 for(let i=0;i<n;i++)if(!incoming[i])queue[tail++]=i;
 while(head<tail){
  const i=queue[head++],j=receiver[i],room=Math.max(0,flow[i]*capacityPerWater-load[i]);
  const amount=Math.min(remaining[i]*rate,room);removed[i]=amount;remaining[i]-=amount;load[i]+=amount;totalRemoved+=amount;
  if(j<0)exported+=load[i];else{flow[j]+=flow[i];load[j]+=load[i];if(--incoming[j]===0)queue[tail++]=j}
 }
 if(tail!==n)return {status:"cycle",visited:tail};
 return {status:"complete",removed,remaining,flow,load,totalRemoved,exported,residual:totalRemoved-exported,visited:n};
}
