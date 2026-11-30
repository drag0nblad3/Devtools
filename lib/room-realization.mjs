import {topologyIndex} from "./scenario-topology.mjs";
import {generationStream} from "./generation-seeds.mjs";
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const odd=(n,a,b)=>int(n,a,b)&&n%2===1;
// Room sizes vary by address, independently of edge order or other rooms.
// Floor and doorway geometry is intentionally a 2D integer footprint.
export function realizeRooms(graph,{pitch=11,minRoom=3,maxRoom=7,corridor=1,seed=1}={}){
 topologyIndex(graph);
 if(!odd(pitch,5,63)||!odd(minRoom,3,pitch-2)||!odd(maxRoom,minRoom,pitch-2)||!odd(corridor,1,minRoom)||graph.width*graph.height*pitch*pitch>2000000)throw Error("invalid room realization");
 const width=graph.width*pitch,height=graph.height*pitch,floor=new Uint8Array(width*height),rooms=[],corridors=[];
 const center=id=>[id%graph.width*pitch+(pitch>>1),Math.floor(id/graph.width)*pitch+(pitch>>1)];
 const fill=(x,y,w,h)=>{for(let j=y;j<y+h;j++)floor.fill(1,j*width+x,j*width+x+w)};
 for(const id of [...graph.rooms].sort((a,b)=>a-b)){
  const rng=generationStream(seed,"room",id),[cx,cy]=center(id),w=minRoom+2*rng.int((maxRoom-minRoom)/2+1),h=minRoom+2*rng.int((maxRoom-minRoom)/2+1),x=cx-(w>>1),y=cy-(h>>1);
  fill(x,y,w,h);rooms.push({id,center:[cx,cy],rect:[x,y,w,h]})
 }
 const edges=graph.edges.map(([a,b])=>[Math.min(a,b),Math.max(a,b)]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 for(const [a,b] of edges){
  const [ax,ay]=center(a),[bx,by]=center(b);
  const x=ax===bx?ax-(corridor>>1):ax,y=ay===by?ay-(corridor>>1):ay,w=ax===bx?corridor:bx-ax+1,h=ay===by?corridor:by-ay+1;
  fill(x,y,w,h);corridors.push({a,b,rect:[x,y,w,h]})
 }
 return {width,height,pitch,rooms,corridors,floor:Array.from(floor)}
}
// Measure actual grid connectivity, exact room-boundary crossings, and
// clearance for an axis-aligned odd square footprint; not a physics oracle.
export function auditRoomRealization(graph,layout,{footprint=1}={}){
 topologyIndex(graph);
 const {width:w,height:h,pitch,rooms,floor}=layout??{};
 if(!odd(pitch,5,63)||w!==graph.width*pitch||h!==graph.height*pitch||w*h>2000000||!Array.isArray(floor)||floor.length!==w*h||floor.some(v=>v!==0&&v!==1)||!Array.isArray(rooms)||rooms.length!==graph.rooms.length||!odd(footprint,1,pitch))throw Error("invalid realized layout");
 const ids=new Set(graph.rooms),centers=new Map();
 for(const room of rooms){
  const [x,y]=room.center??[];
  if(!ids.has(room.id)||centers.has(room.id)||!int(x,0,w-1)||!int(y,0,h-1)||Math.floor(y/pitch)*graph.width+Math.floor(x/pitch)!==room.id)throw Error("invalid room center");
  centers.set(room.id,y*w+x)
 }
 const radius=footprint>>1,walk=new Uint8Array(w*h),prefix=new Int32Array((w+1)*(h+1)),stride=w+1;
 // Integral image: footprint check O(1) per cell, independent of radius.
 for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=floor[y*w+x];prefix[(y+1)*stride+x+1]=prefix[y*stride+x+1]+row}}
 for(let y=radius;y<h-radius;y++)for(let x=radius;x<w-radius;x++){
  const a=x-radius,b=y-radius,c=x+radius+1,d=y+radius+1;
  walk[y*w+x]=Number(prefix[d*stride+c]-prefix[b*stride+c]-prefix[d*stride+a]+prefix[b*stride+a]===footprint*footprint)
 }
 const crossings=new Set(),expected=new Set(graph.edges.map(([a,b])=>Math.min(a,b)+":"+Math.max(a,b)));
 const owner=i=>Math.floor(Math.floor(i/w)/pitch)*graph.width+Math.floor((i%w)/pitch);
 let floorCells=0,walkableCells=0,unexpectedFloor=0;
 for(let i=0;i<floor.length;i++)if(floor[i]){
  floorCells++;if(walk[i])walkableCells++;
  if(!ids.has(owner(i)))unexpectedFloor++;
  for(const j of [i%w+1<w?i+1:-1,i+w<floor.length?i+w:-1])if(j>=0&&floor[j]&&owner(i)!==owner(j))crossings.add(owner(i)+":"+owner(j))
 }
 const start=centers.get(graph.start),seen=new Uint8Array(w*h),queue=[];
 if(walk[start]){queue.push(start);seen[start]=1}
 for(let k=0;k<queue.length;k++){const i=queue[k];for(const j of [i%w>0?i-1:-1,i%w+1<w?i+1:-1,i>=w?i-w:-1,i+w<walk.length?i+w:-1])if(j>=0&&walk[j]&&!seen[j]){seen[j]=1;queue.push(j)}}
 const unreachable=graph.rooms.filter(id=>!seen[centers.get(id)]),missingEdges=[...expected].filter(x=>!crossings.has(x)),extraEdges=[...crossings].filter(x=>!expected.has(x));
 return {ok:!unreachable.length&&!missingEdges.length&&!extraEdges.length&&!unexpectedFloor,floorCells,walkableCells,reachableCells:queue.length,unreachable,missingEdges,extraEdges,unexpectedFloor}
}
