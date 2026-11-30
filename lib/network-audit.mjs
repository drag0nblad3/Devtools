// Iterative Tarjan audit of an undirected multigraph. No dependencies.
// Edge IDs are input indices; parallel edges are distinct.
export function auditNetwork({nodeCount,edges}){
 if(!Number.isSafeInteger(nodeCount)||nodeCount<1||nodeCount>1000000||!Array.isArray(edges)||edges.length>2000000)throw Error("invalid network");
 const valid=i=>Number.isInteger(i)&&i>=0&&i<nodeCount,adj=Array.from({length:nodeCount},()=>[]);
 for(let i=0;i<edges.length;i++){
  const e=edges[i];if(!e||!valid(e.a)||!valid(e.b)||e.a===e.b)throw Error("invalid edge");
  adj[e.a].push([e.b,i]);adj[e.b].push([e.a,i]);
 }
 const disc=new Int32Array(nodeCount).fill(-1),low=new Int32Array(nodeCount),parent=new Int32Array(nodeCount).fill(-1),parentEdge=new Int32Array(nodeCount).fill(-1),children=new Int32Array(nodeCount),component=new Int32Array(nodeCount),subtree=new Int32Array(nodeCount),articulation=new Uint8Array(nodeCount),bridges=[],sizes=[];
 let clock=0;
 for(let root=0;root<nodeCount;root++){
  if(disc[root]>=0)continue;
  const id=sizes.length,start=clock,stack=[{v:root,next:0}];
  disc[root]=low[root]=clock++;component[root]=id;subtree[root]=1;
  while(stack.length){
   const frame=stack[stack.length-1],v=frame.v;
   if(frame.next<adj[v].length){
    const [w,e]=adj[v][frame.next++];if(e===parentEdge[v])continue;
    if(disc[w]>=0){low[v]=Math.min(low[v],disc[w]);continue}
    parent[w]=v;parentEdge[w]=e;children[v]++;disc[w]=low[w]=clock++;component[w]=id;subtree[w]=1;stack.push({v:w,next:0});
   }else{
    stack.pop();const p=parent[v];
    if(p<0){if(children[v]>1)articulation[v]=1;continue}
    subtree[p]+=subtree[v];low[p]=Math.min(low[p],low[v]);
    if(low[v]>disc[p])bridges.push({edge:parentEdge[v],component:id,side:subtree[v]});
    if(parent[p]>=0&&low[v]>=disc[p])articulation[p]=1;
   }
  }
  sizes.push(clock-start);
 }
 const cutVertices=[];for(let i=0;i<nodeCount;i++)if(articulation[i])cutVertices.push(i);
 bridges.sort((a,b)=>a.edge-b.edge);
 for(const b of bridges)b.otherSide=sizes[b.component]-b.side;
 return {components:sizes.length,component,sizes,bridges,cutVertices,cycleRank:edges.length-nodeCount+sizes.length};
}
