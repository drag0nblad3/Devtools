import {generationStream} from "./generation-seeds.mjs";
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
function components(w,h,cells){
 const seen=new Uint8Array(cells.length),parts=[];
 for(let i=0;i<cells.length;i++){
  if(!cells[i]||seen[i])continue;
  const q=[i];seen[i]=1;
  for(let k=0;k<q.length;k++){const a=q[k];for(const j of [a%w>0?a-1:-1,a%w+1<w?a+1:-1,a>=w?a-w:-1,a+w<cells.length?a+w:-1])if(j>=0&&cells[j]&&!seen[j]){seen[j]=1;q.push(j)}}
  parts.push(q)
 }
 return parts.sort((a,b)=>b.length-a.length||a[0]-b[0])
}
// Cellular automaton with explicit connectivity policy. Keep-largest discards
// islands; connect carves deterministic Manhattan links between representatives.
export function organicLayout({width:w,height:h,seed=1,density=.48,iterations=5,birth=5,survive=4,minArea=1,connectivity="connect",maxComponents=256}={}){
 if(!int(w,5,512)||!int(h,5,512)||w*h>262144||!Number.isFinite(density)||density<0||density>1||!int(iterations,0,32)||!int(birth,0,8)||!int(survive,0,8)||!int(minArea,1,w*h)||!["connect","largest","preserve"].includes(connectivity)||!int(maxComponents,1,4096))throw Error("invalid organic layout");
 const rng=generationStream(seed,"organic-layout"),a=new Uint8Array(w*h),b=new Uint8Array(w*h);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)a[y*w+x]=Number(rng.next()<density);
 let current=a,next=b;
 for(let t=0;t<iterations;t++){
  next.fill(0);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   let n=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(i||j)n+=current[(y+j)*w+x+i];
   next[y*w+x]=Number(n>=(current[y*w+x]?survive:birth))
  }
  [current,next]=[next,current]
 }
 const original=components(w,h,current),keep=original.filter(c=>c.length>=minArea);
 const discarded=original.length-keep.length;
 current.fill(0);for(const c of keep)for(const i of c)current[i]=1;
 let carved=0;
 if(!keep.length)return {status:"empty",width:w,height:h,floor:Array.from(current),components:0,discarded,carved};
 if(connectivity==="largest"){for(const c of keep.slice(1))for(const i of c)current[i]=0}
 if(connectivity==="connect"){
  if(keep.length>maxComponents)return {status:"budget",width:w,height:h,floor:Array.from(current),components:keep.length,discarded,carved};
  // Link each island to the nearest previously linked representative using
  // deterministic Manhattan metric; no guarantee of shortest global tunnel.
  const representative=c=>{let sx=0,sy=0;for(const i of c){sx+=i%w;sy+=Math.floor(i/w)}const x=sx/c.length,y=sy/c.length;let best=c[0],d=Infinity;for(const i of c){const k=Math.abs(i%w-x)+Math.abs(Math.floor(i/w)-y);if(k<d||k===d&&i<best){best=i;d=k}}return best};
  const points=keep.map(representative),linked=[points[0]];
  for(const p of points.slice(1)){
   let q=linked[0],best=Infinity;for(const i of linked){const d=Math.abs(i%w-p%w)+Math.abs(Math.floor(i/w)-Math.floor(p/w));if(d<best||d===best&&i<q){best=d;q=i}}
   let x=p%w,y=Math.floor(p/w),tx=q%w,ty=Math.floor(q/w);
   const dig=()=>{const i=y*w+x;if(!current[i]){current[i]=1;carved++}};
   while(x!==tx){x+=Math.sign(tx-x);dig()}while(y!==ty){y+=Math.sign(ty-y);dig()}linked.push(p)
  }
 }
 const final=components(w,h,current);
 return {status:"complete",width:w,height:h,floor:Array.from(current),components:final.length,discarded:discarded+(connectivity==="largest"?keep.length-1:0),carved}
}
