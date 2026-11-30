// Deterministic layered DAG layout. Typed edge editing is a separate
// authority layer. Cycles return explicitly; no visual crossing optimum.
export function layoutEditorGraph({nodes,edges,columnGap=80,rowGap=30,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0,n=x=>Number.isFinite(x)&&x>=0;
 if(!Array.isArray(nodes)||nodes.length>10000||!Array.isArray(edges)||edges.length>100000||!n(columnGap)||!n(rowGap)||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid layout");
 const map=new Map(),degrees=new Map(),children=new Map(),levels=new Map();let checks=0;
 for(const a of nodes){if(!a||!t(a.id)||map.has(a.id)||!n(a.width)||!a.width||!n(a.height)||!a.height)throw Error("invalid node");map.set(a.id,a);degrees.set(a.id,0);children.set(a.id,[]);levels.set(a.id,0)}
 const ids=new Set();for(const e of edges){if(!e||!t(e.id)||ids.has(e.id)||!map.has(e.from)||!map.has(e.to))throw Error("invalid edge");ids.add(e.id);degrees.set(e.to,degrees.get(e.to)+1);children.get(e.from).push(e.to)}
 const queue=[...map.keys()].filter(x=>!degrees.get(x)).sort();for(let i=0;i<queue.length;i++){const a=queue[i];for(const b of children.get(a)){if(checks>=maxChecks)return {status:"budget",nodes:[],checks};checks++;levels.set(b,Math.max(levels.get(b),levels.get(a)+1));degrees.set(b,degrees.get(b)-1);if(!degrees.get(b))queue.push(b)}}
 if(queue.length!==nodes.length)return {status:"cycle",nodes:[],checks};
 const rows=new Map();for(const [id,l] of levels){if(!rows.has(l))rows.set(l,[]);rows.get(l).push(map.get(id))}
 let x=0,height=0;const placements=[];for(const [level,list] of [...rows].sort((a,b)=>a[0]-b[0])){let y=0,w=0;for(const a of list.sort((a,b)=>a.id<b.id?-1:1)){placements.push({id:a.id,level,x,y,width:a.width,height:a.height});y+=a.height+rowGap;w=Math.max(w,a.width)}height=Math.max(height,y-rowGap);x+=w+columnGap}
 if(!Number.isFinite(x)||!Number.isFinite(height))throw Error("layout overflow");return {status:"complete",nodes:placements,width:Math.max(0,x-columnGap),height,checks};
}
