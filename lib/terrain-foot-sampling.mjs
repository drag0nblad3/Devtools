// Sample explicit bilinear heightfield and local surface gradient.
// Coordinates are x/z in grid units, height is world y. No raycasts.
export function sampleTerrainFeet({width,height,heights,feet,cellSize=1,maxSlope=1,maxStep=1}){
 const q=Number.isSafeInteger,v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
 if(!q(width)||!q(height)||width<2||height<2||width*height>16000000||!ArrayBuffer.isView(heights)||heights.length!==width*height||!Array.isArray(feet)||feet.length>100000||!Number.isFinite(cellSize)||cellSize<=0||!Number.isFinite(maxSlope)||maxSlope<0||!Number.isFinite(maxStep)||maxStep<0)throw Error("invalid terrain");
 const ids=new Set(),samples=[];
 for(const f of feet){if(!f||typeof f.id!=="string"||!f.id||ids.has(f.id)||!v(f.position))throw Error("invalid foot");ids.add(f.id);const [x,y,z]=f.position,gx=x/cellSize,gz=z/cellSize;
  if(gx<0||gz<0||gx>width-1||gz>height-1){samples.push({id:f.id,status:"outside"});continue}
  const i=Math.min(width-2,Math.floor(gx)),j=Math.min(height-2,Math.floor(gz)),u=gx-i,w=gz-j,a=heights[j*width+i],b=heights[j*width+i+1],c=heights[(j+1)*width+i],d=heights[(j+1)*width+i+1];if(![a,b,c,d].every(Number.isFinite))throw Error("nonfinite height");
  const ground=(1-w)*(a+(b-a)*u)+w*(c+(d-c)*u),dx=((1-w)*(b-a)+w*(d-c))/cellSize,dz=((1-u)*(c-a)+u*(d-b))/cellSize,slope=Math.hypot(dx,dz),step=ground-y;
  if(![ground,slope,step].every(Number.isFinite))throw Error("terrain overflow");const length=Math.hypot(dx,1,dz);
  samples.push({id:f.id,status:slope>maxSlope?"steep":Math.abs(step)>maxStep?"step_limit":"reachable",position:[x,ground,z],normal:[-dx/length,1/length,-dz/length],slope,step})
 }
 return samples;
}
