// Read-only directional navigation on visible, enabled controls in an
// explicitly active scope. Rectangles use logical screen coordinates.
const tag=v=>typeof v==="string"&&v.length>0&&v.length<=160,cmp=(a,b)=>a<b?-1:a>b?1:0;
export function buildUINavigation({controls,scope,maxControls=1000,maxChecks=4000000}){
 if(!tag(scope)||!Array.isArray(controls)||!Number.isSafeInteger(maxControls)||maxControls<0||maxControls>10000||controls.length>maxControls||!Number.isSafeInteger(maxChecks)||maxChecks<0||maxChecks>100000000)throw Error("invalid navigation");
 const seen=new Set(),rows=[];
 for(const c of controls){
  if(!c||!tag(c.id)||seen.has(c.id)||!tag(c.scope)||![c.x,c.y,c.width,c.height].every(Number.isFinite)||c.width<=0||c.height<=0||c.visible!==undefined&&typeof c.visible!=="boolean"||c.enabled!==undefined&&typeof c.enabled!=="boolean")throw Error("invalid navigation control");seen.add(c.id);
  if(c.scope===scope&&c.visible!==false&&c.enabled!==false)rows.push({...c,cx:c.x+c.width/2,cy:c.y+c.height/2});
 }
 rows.sort((a,b)=>cmp(a.id,b.id));if(rows.length*(rows.length-1)*4>maxChecks)return {status:"budget",nodes:[]};
 const nodes=rows.map(a=>{
  const links={};for(const [dir,dx,dy] of [["left",-1,0],["right",1,0],["up",0,-1],["down",0,1]]){
   let best=null,score=Infinity;
   for(const b of rows){if(a===b)continue;const x=b.cx-a.cx,y=b.cy-a.cy,forward=x*dx+y*dy,side=Math.abs(x*dy-y*dx);if(forward<=0)continue;
    const s=forward+side*3+side*side/Math.max(1,forward);if(s<score){score=s;best=b.id}
   }links[dir]=best;
  }return {id:a.id,links};
 });
 return {status:"complete",nodes,scope};
}
export function auditUINavigation({nodes,entry,maxNodes=10000}){
 if(!Array.isArray(nodes)||!Number.isSafeInteger(maxNodes)||maxNodes<0||nodes.length>maxNodes||!tag(entry))throw Error("invalid navigation audit");
 const by=new Map();for(const n of nodes){if(!n||!tag(n.id)||by.has(n.id)||!n.links||!["left","right","up","down"].every(d=>n.links[d]===null||tag(n.links[d])))throw Error("invalid navigation node");by.set(n.id,n.links)}
 if(!by.has(entry))throw Error("unknown navigation entry");
 for(const links of by.values())for(const d of ["left","right","up","down"])if(links[d]!==null&&!by.has(links[d]))throw Error("dangling navigation link");
 const reached=new Set([entry]),queue=[entry];for(let i=0;i<queue.length;i++)for(const d of ["left","right","up","down"]){const k=by.get(queue[i])[d];if(k!==null&&!reached.has(k)){reached.add(k);queue.push(k)}}
 return {reachable:queue,unreachable:[...by.keys()].filter(k=>!reached.has(k)).sort(cmp)};
}
