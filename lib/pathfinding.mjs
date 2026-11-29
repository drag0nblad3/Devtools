export class Heap {
 constructor(){this.a=[];this.sequence=0}
 less(a,b){return a.f<b.f||a.f===b.f&&(a.h<b.h||a.h===b.h&&a.seq<b.seq)}
 push(id,g,h){const v={id,g,h,f:g+h,seq:this.sequence++};let i=this.a.length;this.a.push(v);while(i){const p=(i-1)>>1;if(!this.less(v,this.a[p]))break;this.a[i]=this.a[p];i=p}this.a[i]=v}
 pop(){if(!this.a.length)return null;const v=this.a[0],x=this.a.pop();if(this.a.length){let i=0;while(i*2+1<this.a.length){let j=i*2+1;if(j+1<this.a.length&&this.less(this.a[j+1],this.a[j]))j++;if(!this.less(this.a[j],x))break;this.a[i]=this.a[j];i=j}this.a[i]=x}return v}
}

export class Grid {
 constructor(width,height,costs=null,diagonal=true){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>2000000)throw Error("invalid grid size");
  this.width=width;this.height=height;this.n=width*height;this.diagonal=!!diagonal;
  if(costs!==null&&costs.length!==this.n)throw Error("invalid costs length");
  this.costs=new Float64Array(this.n);let min=Infinity;
  for(let i=0;i<this.n;i++){const c=costs===null?1:costs[i];if(!Number.isFinite(c)||c<0||c>1e12)throw Error("cost must be finite nonnegative");this.costs[i]=c;if(c>0)min=Math.min(min,c)}
  this.minimum=Number.isFinite(min)?min:0;
 }
 id(x,y){return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<this.width&&y<this.height?y*this.width+x:-1}
 xy(id){return [id%this.width,Math.floor(id/this.width)]}
 pass(id){return Number.isInteger(id)&&id>=0&&id<this.n&&this.costs[id]>0}
 heuristic(a,b){const dx=Math.abs(a%this.width-b%this.width),dy=Math.abs(Math.floor(a/this.width)-Math.floor(b/this.width));return this.minimum*(this.diagonal?Math.max(dx,dy)+(Math.SQRT2-1)*Math.min(dx,dy):dx+dy)}
 neighbors(id,visit){const w=this.width,x=id%w,y=Math.floor(id/w),p=i=>this.costs[i]>0,L=x>0&&p(id-1),R=x<w-1&&p(id+1),U=y>0&&p(id-w),D=y<this.height-1&&p(id+w);
  if(L)visit(id-1,1);if(R)visit(id+1,1);if(U)visit(id-w,1);if(D)visit(id+w,1);
  if(this.diagonal){if(L&&U&&p(id-w-1))visit(id-w-1,Math.SQRT2);if(R&&U&&p(id-w+1))visit(id-w+1,Math.SQRT2);if(L&&D&&p(id+w-1))visit(id+w-1,Math.SQRT2);if(R&&D&&p(id+w+1))visit(id+w+1,Math.SQRT2)}
 }
}

export class Search {
 constructor(grid,start,goal,options={}){
  const {weight=1,maxExpansions=Infinity,allowed=null}=options;
  if(!Number.isFinite(weight)||weight<0||weight>5||!(maxExpansions===Infinity||Number.isInteger(maxExpansions)&&maxExpansions>=0)||allowed!==null&&typeof allowed!=="function")throw Error("invalid search options");
  this.grid=grid;this.start=start;this.goal=goal;this.weight=weight;this.allowed=allowed;this.limit=maxExpansions;this.expanded=0;this.pushed=0;this.stale=0;this.status="pending";this.open=new Heap();this.g=new Float64Array(grid.n).fill(Infinity);this.parent=new Int32Array(grid.n).fill(-1);
  if(!grid.pass(start)||!grid.pass(goal)||allowed&&(!allowed(start)||!allowed(goal))){this.status="unreachable";return}
  this.g[start]=0;this.open.push(start,0,grid.heuristic(start,goal)*weight);this.pushed++;
 }
 step(budget=1000){
  if(!Number.isInteger(budget)||budget<1)throw Error("invalid step budget");
  let work=0;
  while(this.status==="pending"&&work<budget){
   if(this.expanded>=this.limit){this.status="budget";break}
   const entry=this.open.pop();if(!entry){this.status="unreachable";break}work++;
   const {id,g}=entry;if(g!==this.g[id]){this.stale++;continue}
   this.expanded++;if(id===this.goal){this.status="found";break}
   this.grid.neighbors(id,(next,length)=>{if(this.allowed&&!this.allowed(next))return;const cost=g+length*this.grid.costs[next];if(cost<this.g[next]){this.g[next]=cost;this.parent[next]=id;this.open.push(next,cost,this.grid.heuristic(next,this.goal)*this.weight);this.pushed++}});
  }
  return this.status;
 }
 result(){const path=[];if(this.status==="found"){for(let i=this.goal;i!==-1;i=this.parent[i])path.push(i);path.reverse()}return {status:this.status,path,cost:this.status==="found"?this.g[this.goal]:null,expanded:this.expanded,pushed:this.pushed,stale:this.stale}}
}

export function findPath(grid,start,goal,options={}){const q=new Search(grid,start,goal,options);while(q.status==="pending")q.step(4096);return q.result()}

export function flowField(grid,goals){
 if(!Array.isArray(goals)||!goals.length||goals.some(g=>!grid.pass(g)))throw Error("invalid goals");
 const dist=new Float64Array(grid.n).fill(Infinity),next=new Int32Array(grid.n).fill(-1),heap=new Heap();let expanded=0;
 for(const goal of new Set(goals)){dist[goal]=0;heap.push(goal,0,0)}
 while(heap.a.length){const {id,g}=heap.pop();if(g!==dist[id])continue;expanded++;grid.neighbors(id,(prev,length)=>{const cost=g+length*grid.costs[id];if(cost<dist[prev]){dist[prev]=cost;next[prev]=id;heap.push(prev,cost,0)}})}
 return {dist,next,expanded};
}

export function coarseRoute(grid,start,goal,{factor=4,halo=1,fallback=true,maxExpansions=Infinity,maxCostRatio=null}={}){
 if(!Number.isInteger(factor)||factor<2||factor>64||!Number.isInteger(halo)||halo<0||halo>16||!(maxExpansions===Infinity||Number.isInteger(maxExpansions)&&maxExpansions>=0))throw Error("invalid coarse options");
 if(maxCostRatio!==null&&(!Number.isFinite(maxCostRatio)||maxCostRatio<1))throw Error("invalid route cost ratio");
 if(!grid.pass(start)||!grid.pass(goal))return {...findPath(grid,start,goal),strategy:"invalid",coarseExpanded:0,refineExpanded:0};
 const w=Math.ceil(grid.width/factor),h=Math.ceil(grid.height/factor),costs=new Float64Array(w*h);
 const block=id=>Math.floor(Math.floor(id/grid.width)/factor)*w+Math.floor(id%grid.width/factor);
 for(let i=0;i<grid.n;i++)if(grid.pass(i))costs[block(i)]=1;
 const c=new Grid(w,h,costs,grid.diagonal),coarse=findPath(c,block(start),block(goal),{maxExpansions});
 const remaining=maxExpansions-coarse.expanded;
 let refine={status:coarse.status,path:[],cost:null,expanded:0,pushed:0,stale:0};
 if(coarse.status==="found"){
  const mask=new Uint8Array(w*h);
  for(const id of coarse.path){const [x,y]=c.xy(id);for(let j=Math.max(0,y-halo);j<=Math.min(h-1,y+halo);j++)for(let i=Math.max(0,x-halo);i<=Math.min(w-1,x+halo);i++)mask[j*w+i]=1}
  refine=findPath(grid,start,goal,{allowed:id=>mask[block(id)]!==0,maxExpansions:remaining});
 }
 const lowerBound=grid.heuristic(start,goal);
 const certified=refine.status==="found"&&(maxCostRatio===null||refine.cost<=lowerBound*maxCostRatio+1e-9);
 if(certified||refine.status!=="found"&&(!fallback||refine.status==="budget"))return {...refine,strategy:"corridor",coarseExpanded:coarse.expanded,refineExpanded:refine.expanded,expanded:coarse.expanded+refine.expanded,certifiedRatio:maxCostRatio===null?null:refine.status==="found"?maxCostRatio:null};
 // A requested cost-ratio guard is independent of reachability fallback. If the
 // admissible lower bound cannot certify a corridor, perform exact A* or report budget.
 const full=findPath(grid,start,goal,{maxExpansions:remaining-refine.expanded});
 return {...full,strategy:refine.status==="found"?"quality_fallback":"fallback",coarseExpanded:coarse.expanded,refineExpanded:refine.expanded,expanded:coarse.expanded+refine.expanded+full.expanded,certifiedRatio:full.status==="found"?1:null};
}

export function verifyPath(grid,path,start,goal){
 if(!path.length||path[0]!==start||path.at(-1)!==goal||!path.every(id=>grid.pass(id)))return null;
 let cost=0;
 for(let i=1;i<path.length;i++){let length=0;grid.neighbors(path[i-1],(id,d)=>{if(id===path[i])length=d});if(!length)return null;cost+=length*grid.costs[path[i]]}
 return cost;
}

export function randomGrid(seed,w,h,density=.2){
 let x=seed>>>0;const rand=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296},c=Array.from({length:w*h},()=>rand()<density?0:1+Math.floor(rand()*4));c[0]=c[c.length-1]=1;return new Grid(w,h,c);
}
