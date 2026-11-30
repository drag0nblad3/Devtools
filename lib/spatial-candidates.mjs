// Deterministic sparse Euclidean candidate graph. No imports.
export function spatialCandidatePairs(points,{neighbors=3,repair=true,maxDistance=Infinity,maxComparisons=40000000}={}){
 if(!Array.isArray(points)||!points.length||points.length>10000||!Number.isInteger(neighbors)||neighbors<0||neighbors>64||typeof repair!=="boolean"||!(maxDistance===Infinity||Number.isFinite(maxDistance)&&maxDistance>=0)||!Number.isSafeInteger(maxComparisons)||maxComparisons<0)throw Error("invalid candidate settings");
 const dim=points[0]?.length;
 if(![2,3].includes(dim)||points.some(p=>!Array.isArray(p)||p.length!==dim||p.some(x=>!Number.isFinite(x)||Math.abs(x)>1e12)))throw Error("invalid point");
 const n=points.length, required=n*(n-1)/2;
 if(required>maxComparisons)return {status:"budget",pairs:[],comparisons:0,components:n};
 const nearest=Array.from({length:n},()=>[]),parent=Int32Array.from({length:n},(_,i)=>i),pairs=new Map();
 let components=n,comparisons=0;
 function root(a){while(parent[a]!==a){parent[a]=parent[parent[a]];a=parent[a]}return a}
 function insert(i,j,d){if(!neighbors)return;const a=nearest[i];let k=a.findIndex(e=>d<e.d||d===e.d&&j<e.j);if(k<0)k=a.length;if(k>=neighbors)return;a.splice(k,0,{j,d});if(a.length>neighbors)a.pop()}
 function add(a,b,kind){const lo=Math.min(a,b),hi=Math.max(a,b),key=lo+":"+hi;if(pairs.has(key))return;pairs.set(key,{a:lo,b:hi,kind});const x=root(lo),y=root(hi);if(x!==y){parent[x]=y;components--}}
 const distance=(a,b)=>Math.hypot(...points[a].map((x,i)=>x-points[b][i]));
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const d=distance(i,j);comparisons++;if(d<=maxDistance){insert(i,j,d);insert(j,i,d)}}
 for(let i=0;i<n;i++)for(const e of nearest[i])add(i,e.j,"neighbor");
 // Exact complete geometric MST via Prim; retain only edges joining current components.
 // The distance cap remains hard, so disconnected islands can remain.
 if(repair&&components>1){
  if(maxComparisons-comparisons<required)return {status:"budget",pairs:[...pairs.values()],comparisons,components};
  const best=new Float64Array(n).fill(Infinity),from=new Int32Array(n).fill(-1),used=new Uint8Array(n);
  for(let step=0;step<n;step++){
   let v=-1;for(let i=0;i<n;i++)if(!used[i]&&(v<0||best[i]<best[v]))v=i;
   used[v]=1;if(from[v]>=0)add(from[v],v,"repair");
   for(let i=0;i<n;i++)if(!used[i]){const d=distance(v,i);comparisons++;if(d<=maxDistance&&(d<best[i]||d===best[i]&&v<from[i])){best[i]=d;from[i]=v}}
  }
 }
 return {status:components===1?"connected":"disconnected",pairs:[...pairs.values()].sort((a,b)=>a.a-b.a||a.b-b.b),comparisons,components};
}
