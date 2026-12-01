import {Graph,graphRoute} from "./graph-route.mjs";
import {terrainRouteCurrent} from "./terrain-navigation-tile.mjs";
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isSafeInteger);
const id=p=>p.join(":");
// Compose selected, current terrain tiles into the existing graph router.
// Only loaded/explicitly supplied nodes may be traversed. No second search.
export function routeTerrainTiles({tiles,start,goal,revisionAt,spacing=1,maxNodes=200000,maxEdges=2000000,maxExpansions=100000}){
 if(!Array.isArray(tiles)||tiles.length>100000||!point(start)||!point(goal)||typeof revisionAt!=="function"||!Number.isFinite(spacing)||spacing<=0||![maxNodes,maxEdges,maxExpansions].every(Number.isSafeInteger)||maxNodes<1||maxNodes>200000||maxEdges<0||maxEdges>2000000||maxExpansions<0)throw Error("invalid tile route");
 const result=status=>({status,path:[],dependencies:[],cost:null});
 if(!terrainRouteCurrent({dependencies:tiles,revisionAt}))return result("stale");
 const nodes=[],edges=[],index=new Map(),owners=[],tileIds=new Set();
 for(const tile of tiles){
  if(!Array.isArray(tile.nodes)||!Array.isArray(tile.edges)||tileIds.has(id(tile.chunk)))throw Error("invalid tile");
  tileIds.add(id(tile.chunk));
  for(const n of tile.nodes){
   if(!n||!point(n.point)||!Number.isFinite(n.height)||index.has(id(n.point)))throw Error("invalid tile node");
   if(nodes.length>=maxNodes)return result("budget");
   index.set(id(n.point),nodes.length);nodes.push({at:[n.point[0]*spacing,n.height,n.point[1]*spacing],region:tileIds.size-1});owners.push({point:n.point,chunk:tile.chunk,revision:tile.revision});
  }
 }
 for(const tile of tiles)for(const e of tile.edges){
  if(!e||!point(e.from)||!point(e.to)||!Number.isFinite(e.cost)||e.cost<=0)throw Error("invalid tile edge");
  const from=index.get(id(e.from)),to=index.get(id(e.to));
  if(from===undefined||id(owners[from].chunk)!==id(tile.chunk))throw Error("edge ownership");
  if(to===undefined)continue;
  if(edges.length>=maxEdges)return result("budget");
  edges.push({from,to,cost:e.cost});
 }
 const a=index.get(id(start)),b=index.get(id(goal));if(a===undefined||b===undefined)return result("unreachable");
 const graph=new Graph(nodes,edges),route=graphRoute(graph,a,b,{maxExpansions});
 if(route.status!=="found")return {...result(route.status),expanded:route.expanded};
 const path=[],dependencies=new Map(),visit=i=>{const owner=owners[i];path.push(owner.point.slice());dependencies.set(id(owner.chunk),{chunk:owner.chunk.slice(),revision:owner.revision})};
 visit(a);for(const e of route.edges)visit(graph.edges[e].to);
 return {status:"found",path,dependencies:[...dependencies.values()],cost:route.cost,expanded:route.expanded};
}
