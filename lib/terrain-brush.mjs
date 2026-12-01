// Sparse reversible heightfield edits. The same brush implementation is
// used for individual stamps and atomic multi-stamp strokes.
const q=Number.isSafeInteger;
function validateGrid({width,height,heights,min,max,maxCells}){
 if(!q(width)||width<1||!q(height)||height<1||width*height>16000000||!(heights instanceof Int32Array)||heights.length!==width*height||!q(min)||!q(max)||min< -2147483648||max>2147483647||min>max||!q(maxCells)||maxCells<0)throw Error("invalid terrain grid");
}
function validateStamp({x,y,radius,delta},width,height){
 if(!q(x)||x<0||x>=width||!q(y)||y<0||y>=height||!q(radius)||radius<0||radius>4096||!q(delta))throw Error("invalid terrain brush");
}
function stamp({width,height,x,y,radius,delta,min,max,maxCells,read,write}){
 let checks=0;
 for(let j=Math.max(0,y-radius);j<=Math.min(height-1,y+radius);j++)for(let i=Math.max(0,x-radius);i<=Math.min(width-1,x+radius);i++){
  if(checks>=maxCells)return {status:"budget",checks};checks++;
  const d=Math.hypot(i-x,j-y);if(d>radius)continue;const index=j*width+i,from=read(index);if(from<min||from>max)throw Error("height out of range");
  const change=radius===0?delta:Math.round(delta*(1-d/(radius+1))),sum=BigInt(from)+BigInt(change),to=Number(sum>BigInt(max)?BigInt(max):sum<BigInt(min)?BigInt(min):sum);
  if(to!==from)write(index,from,to);
 }
 return {status:"complete",checks};
}
export function planTerrainBrush({width,height,heights,x,y,radius,delta,min=-1000000,max=1000000,maxCells=100000}){
 validateGrid({width,height,heights,min,max,maxCells});validateStamp({x,y,radius,delta},width,height);
 const patch=[],result=stamp({width,height,x,y,radius,delta,min,max,maxCells,read:index=>heights[index],write:(index,from,to)=>patch.push({index,from,to})});
 return {...result,patch:result.status==="complete"?patch:[]};
}
// Stamps are evaluated in input order, with clamping at each stamp, but
// only net changes are published. No full heightfield clone is needed.
export function planTerrainStroke({width,height,heights,stamps,min=-1000000,max=1000000,maxCells=100000,maxChanges=100000}){
 validateGrid({width,height,heights,min,max,maxCells});
 if(!Array.isArray(stamps)||stamps.length>10000||!q(maxChanges)||maxChanges<0||maxChanges>1000000)throw Error("invalid terrain stroke");
 for(const s of stamps){if(!s||typeof s!=="object")throw Error("invalid stamp");validateStamp(s,width,height)}
 const staged=new Map();let checks=0,overflow=false;
 for(const s of stamps){
  const result=stamp({width,height,...{x:s.x,y:s.y,radius:s.radius,delta:s.delta},min,max,maxCells:maxCells-checks,read:i=>staged.get(i)?.to??heights[i],write:(index,from,to)=>{
   if(!staged.has(index)&&staged.size>=maxChanges){overflow=true;return}
   staged.set(index,{index,from:heights[index],to});
  }});
  checks+=result.checks;if(result.status!=="complete"||overflow)return {status:"budget",patch:[],checks};
 }
 return {status:"complete",patch:[...staged.values()].filter(p=>p.from!==p.to).sort((a,b)=>a.index-b.index),checks};
}
export function applyTerrainPatch({heights,patch,reverse=false}){
 if(!(heights instanceof Int32Array)||!Array.isArray(patch)||patch.length>1000000||typeof reverse!=="boolean")throw Error("invalid terrain patch");
 const seen=new Set(),v=x=>q(x)&&x>=-2147483648&&x<=2147483647;
 for(const p of patch){if(!p||!q(p.index)||p.index<0||p.index>=heights.length||seen.has(p.index)||!v(p.from)||!v(p.to))throw Error("invalid patch entry");seen.add(p.index);if(heights[p.index]!== (reverse?p.to:p.from))return {status:"conflict",index:p.index}}
 for(const p of patch)heights[p.index]=reverse?p.from:p.to;return {status:"committed",changed:patch.length};
}
