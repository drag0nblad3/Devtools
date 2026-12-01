// Regional exposure from explicit water levels and connected channels.
// No fluid dynamics or hidden terrain mutation. Land flooding and coastal
// salinity are forcing proposals; caller decides damage and conversion.
export function floodExposure({width,height,elevation,waterSources,maxCells=100000,damageDepth=2}){
 const n=width*height,finite=Number.isFinite;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||!Number.isSafeInteger(n)||n>1000000||!Number.isSafeInteger(maxCells)||maxCells<1||maxCells>1000000||elevation?.length!==n||!Array.from(elevation).every(finite)||!Array.isArray(waterSources)||waterSources.length>n||!finite(damageDepth)||damageDepth<=0)throw Error("invalid flood grid");
 if(n>maxCells)return {status:"budget",cells:[]};
 const levels=new Float64Array(n).fill(-Infinity),salt=new Float64Array(n),source=new Int32Array(n).fill(-1),heap=[],seen=new Set();
 const before=(a,b)=>a.level>b.level||a.level===b.level&&(a.salinity>b.salinity||a.salinity===b.salinity&&a.source<b.source);
 function push(v){let i=heap.length;heap.push(v);while(i){const p=(i-1)>>1;if(!before(v,heap[p]))break;heap[i]=heap[p];i=p}heap[i]=v}
 function pop(){const a=heap[0],v=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&before(heap[j+1],heap[j]))j++;if(!before(heap[j],v))break;heap[i]=heap[j];i=j}heap[i]=v}return a}
 for(const s of waterSources){if(!s||!Number.isSafeInteger(s.cell)||s.cell<0||s.cell>=n||seen.has(s.cell)||!finite(s.level)||!finite(s.salinity)||s.salinity<0||s.salinity>100)throw Error("invalid flood source");seen.add(s.cell);if(s.level>elevation[s.cell])push({cell:s.cell,level:s.level,salinity:s.salinity,source:s.cell})}
 let visited=0;
 while(heap.length){
  const r=pop(),i=r.cell;if(source[i]>=0)continue;source[i]=r.source;levels[i]=r.level;salt[i]=r.salinity;visited++;
  const x=i%width,y=Math.floor(i/width);
  for(const j of [x?i-1:-1,x+1<width?i+1:-1,y?i-width:-1,y+1<height?i+width:-1])if(j>=0&&source[j]<0&&r.level>elevation[j])push({...r,cell:j});
 }
 return {status:"complete",visited,cells:Array.from({length:n},(_,i)=>{const depth=source[i]<0?0:levels[i]-elevation[i];return {cell:i,depth,salinity:salt[i],source:source[i],damage:Math.min(1,depth/damageDepth)}})};
}
// Slowly accumulating soil degradation or recovery under persistent pressure.
// No fixed desertification outcome; outputs are bounded forcing modifiers.
export function soilConditionStep({condition,erosion=0,compaction=0,salt=0,cover=0,restoration=0,recovery=.025}){
 const r=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(![condition,erosion,compaction,salt,cover,restoration,recovery].every(r))throw Error("invalid soil condition");
 const damage=(1-cover*.7)*(.08*erosion+.045*compaction)+.04*salt,repair=recovery*cover+restoration*.1;
 const next=Math.max(0,Math.min(1,condition-condition*damage+(1-condition)*repair));
 return {condition:next,infiltrationMultiplier:.25+.75*next,productivityMultiplier:.2+.8*next,damage,repair};
}
