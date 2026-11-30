// Directed stream topology from explicit acyclic receiver graph and flow.
// No imports; no terrain generation or hydrology solver.
export function streamNetwork({receiver,flow,threshold=1}){
 const n=receiver?.length;
 if(!Number.isSafeInteger(n)||n<1||n>1000000||flow?.length!==n||!Number.isFinite(threshold)||threshold<0)throw Error("invalid stream data");
 const incoming=new Int32Array(n),activeIn=new Int32Array(n),activeOut=new Uint8Array(n),queue=new Int32Array(n),order=new Int32Array(n);
 let head=0,tail=0,edgeCount=0;
 for(let i=0;i<n;i++){
  const j=receiver[i];if(!Number.isInteger(j)||j< -1||j>=n||j===i||!Number.isFinite(flow[i])||flow[i]<0)throw Error("invalid receiver or flow");
  if(j>=0){incoming[j]++;if(flow[i]>=threshold){activeOut[i]=1;activeIn[j]++;edgeCount++}}
 }
 for(let i=0;i<n;i++)if(!incoming[i])queue[tail++]=i;
 const maxOrder=new Int32Array(n),maxCount=new Int32Array(n);
 while(head<tail){
  const i=queue[head++],j=receiver[i];
  if(activeOut[i]){
   order[i]=Math.max(1,maxOrder[i]+(maxCount[i]>=2?1:0));
   if(order[i]>maxOrder[j]){maxOrder[j]=order[i];maxCount[j]=1}else if(order[i]===maxOrder[j])maxCount[j]++;
  }
  if(j>=0&&--incoming[j]===0)queue[tail++]=j;
 }
 if(tail!==n)return {status:"cycle",visited:tail};
 const nodes=[],segments=[];
 for(let i=0;i<n;i++)if((activeIn[i]||activeOut[i])&&(activeIn[i]!==1||!activeOut[i])){
  nodes.push({cell:i,incoming:activeIn[i],outgoing:activeOut[i],kind:!activeOut[i]?"outlet":!activeIn[i]?"source":"confluence"});
  if(!activeOut[i])continue;
  const cells=[i];let at=i;
  do{at=receiver[at];cells.push(at)}while(activeIn[at]===1&&activeOut[at]);
  segments.push({from:i,to:at,cells,order:order[i],startFlow:flow[i],endEdgeFlow:flow[cells[cells.length-2]]});
 }
 return {status:"complete",nodes,segments,edgeCount,order};
}
