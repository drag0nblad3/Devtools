import {thermalErosion} from "./thermal-erosion.mjs";
// Propose a closed-region conservative integer patch; no direct mutation.
// Heights are equal-area column amounts. No water or geotechnical solver.
export function erosionTerrainPatch({x,y,width,height,sample,bedrock=null,talus=1,rate=.25,iterations=1,maxVisits=1000000}){
 if(![x,y,width,height].every(Number.isSafeInteger)||width<1||height<1||width*height>1000000||!Number.isSafeInteger(x+width)||!Number.isSafeInteger(y+height)||typeof sample!=="function"||bedrock!==null&&typeof bedrock!=="function")throw Error("invalid deformation area");
 const initial=[],rock=bedrock?[]:null;
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const v=sample(x+i,y+j);if(!Number.isSafeInteger(v)||Math.abs(v)>1e9)throw Error("invalid height");initial.push(v);
  if(rock){const b=bedrock(x+i,y+j);if(!Number.isSafeInteger(b)||b>v||Math.abs(b)>1e9)throw Error("invalid bedrock");rock.push(b)}
 }
 const result=thermalErosion({width,height,elevation:initial,bedrock:rock,talus,rate,iterations,maxVisits});
 if(result.status!=="complete")return {status:result.status,patch:[]};
 const rounded=result.elevation.map((v,i)=>Math.max(rock?.[i]??-Infinity,Math.floor(v))),sum=values=>values.reduce((a,b)=>a+b,0);
 const residual=sum(initial)-sum(rounded);if(!Number.isSafeInteger(residual)||residual<0||residual>rounded.length)throw Error("quantization residual");
 const order=result.elevation.map((v,i)=>({i,f:v-rounded[i]})).sort((a,b)=>b.f-a.f||a.i-b.i);
 for(let i=0;i<residual;i++)rounded[order[i].i]++;
 const patch=[];for(let i=0;i<initial.length;i++)if(initial[i]!==rounded[i])patch.push({x:x+i%width,y:y+Math.floor(i/width),from:initial[i],to:rounded[i]});
 return {status:"complete",patch,moved:result.moved,visits:result.visits,residual:sum(initial)-sum(rounded)};
}
