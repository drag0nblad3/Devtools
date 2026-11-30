// Conservative transport of a scalar mineral along an explicit drainage DAG.
// Capture fractions can depend on stream energy or rock/bed material externally.
export function transportPlacer({receiver,source,capture,maxNodes=1000000}){
 const n=receiver?.length;
 if(!Number.isSafeInteger(n)||n<1||n>1000000||source?.length!==n||capture?.length!==n||!Number.isSafeInteger(maxNodes)||maxNodes<0)throw Error("invalid placer settings");
 const incoming=new Int32Array(n),load=new Float64Array(n),deposit=new Float64Array(n),queue=new Int32Array(n);let total=0,head=0,tail=0;
 for(let i=0;i<n;i++){
  const j=receiver[i],s=source[i],c=capture[i];
  if(!Number.isInteger(j)||j< -1||j>=n||j===i||!Number.isFinite(s)||s<0||s>1e9||!Number.isFinite(c)||c<0||c>1)throw Error("invalid placer cell");
  if(j>=0)incoming[j]++;load[i]=s;total+=s;
 }
 if(n>maxNodes)return {status:"budget",visited:0};
 for(let i=0;i<n;i++)if(!incoming[i])queue[tail++]=i;
 let exported=0,retained=0;
 while(head<tail){
  const i=queue[head++],j=receiver[i];deposit[i]=load[i]*capture[i];retained+=deposit[i];
  const remainder=load[i]-deposit[i];if(j<0)exported+=remainder;else{load[j]+=remainder;if(--incoming[j]===0)queue[tail++]=j}
 }
 if(tail!==n)return {status:"cycle",visited:tail};
 return {status:"complete",deposit,load,total,retained,exported,residual:total-retained-exported,visited:n};
}
