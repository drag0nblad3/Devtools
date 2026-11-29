import {Graph,graphRoute,PortalRouter} from "../lib/graph-route.mjs";
// 12 regions, each a 16x16 local lattice, connected by one directed pair of portals.
const nodes=[],edges=[],n=16,regions=12;
const link=(a,b,cost=1)=>{edges.push({from:a,to:b,cost},{from:b,to:a,cost})};
for(let r=0;r<regions;r++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const id=nodes.length;nodes.push({at:[r*n+x,0,y],region:r});if(x)link(id-1,id);if(y)link(id-n,id)}
for(let r=0;r<regions-1;r++)link(r*n*n+8*n+n-1,(r+1)*n*n+8*n);
const graph=new Graph(nodes,edges),router=new PortalRouter(nodes,edges,{capacity:256});
let direct=0,portal=0,local=0,hits=0;
for(let i=0;i<120;i++){const start=(i%8)*n,goal=nodes.length-1-(i%6)*n;const a=graphRoute(graph,start,goal),b=router.query(start,goal);if(a.status!==b.status||Math.abs(a.cost-b.cost)>1e-8)throw Error("portal cost mismatch");direct+=a.expanded;portal+=b.expanded;local+=b.localExpanded;hits+=b.hits}
console.log(JSON.stringify({nodes:nodes.length,queries:120,directExpansions:direct,portalExpansions:portal,localExpansions:local,totalPortalWork:portal+local,cacheHits:hits}));
