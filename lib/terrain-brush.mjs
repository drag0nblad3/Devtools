// Sparse reversible heightfield edits with bounded brush footprint.
// Integer heights; caller owns mesh/collision regeneration and persistence.
export function planTerrainBrush({width,height,heights,x,y,radius,delta,min=-1000000,max=1000000,maxCells=100000}){
 const q=Number.isSafeInteger;
 if(!q(width)||width<1||!q(height)||height<1||width*height>16000000||!(heights instanceof Int32Array)||heights.length!==width*height||!q(x)||x<0||x>=width||!q(y)||y<0||y>=height||!q(radius)||radius<0||radius>4096||!q(delta)||!q(min)||!q(max)||min< -2147483648||max>2147483647||min>max||!q(maxCells)||maxCells<0)throw Error("invalid terrain brush");
 const patch=[];let checks=0;
 for(let j=Math.max(0,y-radius);j<=Math.min(height-1,y+radius);j++)for(let i=Math.max(0,x-radius);i<=Math.min(width-1,x+radius);i++){if(checks>=maxCells)return {status:"budget",patch:[],checks};checks++;const d=Math.hypot(i-x,j-y);if(d>radius)continue;const index=j*width+i,from=heights[index];if(from<min||from>max)throw Error("height out of range");const change=radius===0?delta:Math.round(delta*(1-d/(radius+1))),to=Number(BigInt(from)+BigInt(change)>BigInt(max)?BigInt(max):BigInt(from)+BigInt(change)<BigInt(min)?BigInt(min):BigInt(from)+BigInt(change));if(to!==from)patch.push({index,from,to})}
 return {status:"complete",patch,checks};
}
export function applyTerrainPatch({heights,patch,reverse=false}){
 if(!(heights instanceof Int32Array)||!Array.isArray(patch)||patch.length>1000000||typeof reverse!=="boolean")throw Error("invalid terrain patch");
 const seen=new Set(),v=x=>Number.isSafeInteger(x)&&x>=-2147483648&&x<=2147483647;
 for(const p of patch){if(!p||!Number.isSafeInteger(p.index)||p.index<0||p.index>=heights.length||seen.has(p.index)||!v(p.from)||!v(p.to))throw Error("invalid patch entry");seen.add(p.index);if(heights[p.index]!== (reverse?p.to:p.from))return {status:"conflict",index:p.index}}
 for(const p of patch)heights[p.index]=reverse?p.from:p.to;return {status:"committed",changed:patch.length};
}
