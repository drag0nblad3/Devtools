import {fillDepressions} from "./depression-fill.mjs";
import {accumulateFlow} from "./flow-accumulation.mjs";
import {chooseLandBiome} from "./ecosystem-biomes.mjs";
// Finite coarse regional grid. Coordinates share a consistent elevation unit
// (meters for lapse rate defaults); rainfall is model units per reference tick.
// Sea membership requires boundary-connected submergence, not height alone.
export function layoutEcologicalTerrain({width:w,height:h,elevation,seaLevel=0,latitudeNorth=65,latitudeSouth=10,equatorTemperature=28,polarCooling=38,lapseRate=.0065,baseRain=6,wind="east",rainShadow=.001,streamThreshold=45,lakeDepth=5,wetlandDepth=1,coastalDepth=80,maxCells=100000}){
 const n=w*h,finite=v=>Number.isFinite(v),int=v=>Number.isSafeInteger(v);
 if(!int(w)||!int(h)||w<2||h<2||!int(n)||n>1000000||!int(maxCells)||maxCells<1||maxCells>1000000||elevation?.length!==n||!Array.from(elevation).every(v=>finite(v)&&Math.abs(v)<=1e9)||![seaLevel,latitudeNorth,latitudeSouth,equatorTemperature,polarCooling,lapseRate,baseRain,rainShadow,streamThreshold,lakeDepth,wetlandDepth,coastalDepth].every(finite)||Math.abs(latitudeNorth)>90||Math.abs(latitudeSouth)>90||![polarCooling,lapseRate,baseRain,rainShadow,streamThreshold,lakeDepth,wetlandDepth,coastalDepth].every(v=>v>=0)||lakeDepth<=wetlandDepth||!["east","west"].includes(wind))throw Error("invalid ecology layout");
 if(n>maxCells)return {status:"budget",cells:[],edges:[]};
 const z=Array.from(elevation),sea=new Uint8Array(n),boundary=[],queue=[];
 function neighbors(i){const x=i%w,y=Math.floor(i/w),out=[];if(x)out.push(i-1);if(x+1<w)out.push(i+1);if(y)out.push(i-w);if(y+1<h)out.push(i+w);return out}
 for(let i=0;i<n;i++)if(i%w===0||i%w===w-1||i<w||i>=n-w){boundary.push(i);if(z[i]<seaLevel){sea[i]=1;queue.push(i)}}
 for(let k=0;k<queue.length;k++)for(const j of neighbors(queue[k]))if(!sea[j]&&z[j]<seaLevel){sea[j]=1;queue.push(j)}
 // Water bodies are inferred from priority-flood depth, not a simulated lake
 // level; an outlet to the ocean or the map boundary remains explicit.
 const flood=fillDepressions({width:w,height:h,elevation:z,outlets:[...new Set([...boundary,...queue])],maxVisits:maxCells});
 const temperature=new Float64Array(n),rain=new Float64Array(n);
 for(let y=0;y<h;y++){
  const lat=latitudeNorth+(latitudeSouth-latitudeNorth)*y/(h-1);let moisture=baseRain,previous=seaLevel;
  for(let k=0;k<w;k++){
   const x=wind==="east"?k:w-1-k,i=y*w+x,alt=Math.max(0,z[i]-seaLevel),rise=Math.max(0,z[i]-previous);
   if(sea[i])moisture=baseRain;
   const lift=Math.min(.8,rise*rainShadow),precip=Math.min(baseRain*2,moisture*(.4+lift));
   temperature[i]=equatorTemperature-polarCooling*Math.abs(lat)/90-lapseRate*alt;
   rain[i]=precip;moisture=Math.max(baseRain*.08,moisture*(1-lift*.75)+baseRain*.025);previous=z[i];
  }
 }
 const flow=accumulateFlow({receiver:flood.receiver,input:Array.from(rain,(v,i)=>sea[i]?0:v),maxNodes:maxCells});
 const cells=[];
 for(let i=0;i<n;i++){
  const depth=sea[i]?seaLevel-z[i]:Math.max(0,flood.elevation[i]-z[i]),shore=neighbors(i).some(j=>!sea[j]),freshNeighbor=neighbors(i).some(j=>!sea[j]&&flow.gross[j]>=streamThreshold);
  let biome;
  if(sea[i])biome=shore&&freshNeighbor&&depth<=coastalDepth?(depth<=wetlandDepth?"salt-marsh":"estuary"):depth<=coastalDepth?"coastal-sea":"open-ocean";
  else if(depth>=lakeDepth)biome="temperate-lake";
  else if(depth>=wetlandDepth)biome=temperature[i]<8?"peat-wetland":"freshwater-marsh";
  else if(flow.gross[i]>=streamThreshold&&flood.receiver[i]>=0)biome="freshwater-stream";
  else if(depth>0&&rain[i]<2)biome="seasonal-pond";
  else biome=chooseLandBiome({temperature:temperature[i],rain:rain[i],elevation:Math.max(0,z[i]-seaLevel)});
  const aquatic=["salt-marsh","estuary","coastal-sea","open-ocean","temperate-lake","peat-wetland","freshwater-marsh","freshwater-stream","seasonal-pond"].includes(biome);
  cells.push({id:"p"+i,index:i,x:i%w,y:Math.floor(i/w),biome,aquatic,marine:!!sea[i],elevation:z[i],temperature:temperature[i],rain:rain[i],depth,flow:flow.gross[i],receiver:flood.receiver[i]});
 }
 // Trace each dry cell to its first downstream wet patch in a single
 // outlet-to-headwater pass. No O(N*river length) repeated path walk.
 const downstream=new Int32Array(n).fill(-1);
 for(const i of flood.order){const j=flood.receiver[i];if(j>=0)downstream[i]=cells[j].aquatic?j:downstream[j]}
 const edges=[],seen=new Set();
 function edge(a,b,kind,rate){if(a<0||b<0||a===b)return;const key=a+":"+b+":"+kind;if(seen.has(key))return;seen.add(key);edges.push({from:cells[a].id,to:cells[b].id,kind,rate})}
 for(let i=0;i<n;i++){
  const c=cells[i];
  for(const j of neighbors(i))if(j>i){
   const d=cells[j];if(!c.aquatic&&!d.aquatic){edge(i,j,"land",.04);edge(j,i,"land",.04)}
   else if(c.aquatic!==d.aquatic){edge(c.aquatic?i:j,c.aquatic?j:i,"shore",.015)}
   else if(c.marine&&d.marine){edge(i,j,"water",.025);edge(j,i,"water",.025)}
  }
  if(downstream[i]>=0)edge(i,downstream[i],c.aquatic?"water":"runoff",c.aquatic?.06:.03);
 }
 return {status:"complete",width:w,height:h,cells,edges,seaCells:queue.length,filledCells:flood.raised,flowResidual:flow.residual};
}
