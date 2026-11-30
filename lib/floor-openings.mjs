import {occupancyRegions} from "./occupancy-regions.mjs";
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
// Explicit rectangular cuts in labelled floor slabs. Required landings are
// preserved and checked with exact four-neighbor footprint connectivity.
export function cutFloorOpenings({width:w,height:h,cells,openings=[],anchors=[],footprint=1,maxRemoved=2000000}){
 if(!int(w,1,2000000)||!int(h,1,2000000)||w*h>2000000||!Array.isArray(cells)||cells.length!==w*h||cells.some(v=>!int(v,0,65535))||!Array.isArray(openings)||openings.length>256||!Array.isArray(anchors)||anchors.length>4096||!int(footprint,1,255)||footprint%2!==1||!int(maxRemoved,0,2000000))throw Error("invalid floor opening specification");
 const ids=new Set();
 for(const o of openings){
  if(typeof o?.id!=="string"||!o.id||o.id.length>160||ids.has(o.id)||!int(o.x,0,w-1)||!int(o.y,0,h-1)||!int(o.width,1,w-o.x)||!int(o.height,1,h-o.y))throw Error("invalid opening");
  ids.add(o.id)
 }
 const anchorIds=new Set();
 for(const a of anchors){
  if(typeof a?.id!=="string"||!a.id||a.id.length>160||anchorIds.has(a.id)||!int(a.x,0,w-1)||!int(a.y,0,h-1))throw Error("invalid landing anchor");
  anchorIds.add(a.id)
 }
 // Each cell is visited at most once during the union scan, using a 2D
 // difference array instead of iterating overlapping rectangles repeatedly.
 const stride=w+1,delta=new Int32Array((w+1)*(h+1));
 for(const o of openings){
  const a=o.y*stride+o.x,b=a+o.width,c=(o.y+o.height)*stride+o.x,d=c+o.width;
  delta[a]++;delta[b]--;delta[c]--;delta[d]++
 }
 const next=cells.slice();let removed=0;
 for(let y=0;y<h;y++){
  let sum=0;for(let x=0;x<w;x++){const k=y*stride+x;sum+=delta[k];delta[k]=sum+(y?delta[k-stride]:0);if(delta[k]>0&&next[y*w+x]){if(removed>=maxRemoved)return {status:"budget",cells:null,removed};next[y*w+x]=0;removed++}}
 }
 const prefix=new Int32Array((w+1)*(h+1)),walk=new Uint8Array(w*h),radius=footprint>>1;
 for(let y=0;y<h;y++){let sum=0;for(let x=0;x<w;x++){sum+=Number(next[y*w+x]>0);prefix[(y+1)*stride+x+1]=prefix[y*stride+x+1]+sum}}
 for(let y=radius;y<h-radius;y++)for(let x=radius;x<w-radius;x++){
  const a=x-radius,b=y-radius,c=x+radius+1,d=y+radius+1;
  walk[y*w+x]=Number(prefix[d*stride+c]-prefix[b*stride+c]-prefix[d*stride+a]+prefix[b*stride+a]===footprint*footprint)
 }
 const unsupported=anchors.filter(a=>!walk[a.y*w+a.x]).map(a=>a.id);
 if(unsupported.length)return {status:"unsupported_landing",cells:null,removed,unsupported};
 if(anchors.length){
  const start=anchors[0].y*w+anchors[0].x,seen=new Uint8Array(w*h),q=[start];seen[start]=1;
  for(let i=0;i<q.length;i++){const a=q[i];for(const j of [a%w>0?a-1:-1,a%w+1<w?a+1:-1,a>=w?a-w:-1,a+w<walk.length?a+w:-1])if(j>=0&&walk[j]&&!seen[j]){seen[j]=1;q.push(j)}}
  const unreachable=anchors.filter(a=>!seen[a.y*w+a.x]).map(a=>a.id);
  if(unreachable.length)return {status:"disconnected_landing",cells:null,removed,unreachable}
 }
 return {status:"complete",cells:next,removed,regions:occupancyRegions(w,h,next)}
}
