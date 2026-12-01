// Global bilinear regional elevation + caller-provided seamless local relief.
// No per-chunk normalization. Explicit clamp at finite regional boundaries.
export function createRegionalTerrainSampler({width,height,elevation,spacing,origin=[0,0],detail=()=>0,detailScale=1}){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<2||height<2||width*height>1000000||elevation?.length!==width*height||!Number.isFinite(spacing)||spacing<=0||!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isFinite)||typeof detail!=="function"||!Number.isFinite(detailScale))throw Error("invalid regional sampler");
 const values=Float64Array.from(elevation);if(!values.every(Number.isFinite))throw Error("invalid elevations");
 return (x,y)=>{if(!Number.isFinite(x)||!Number.isFinite(y))throw Error("invalid coordinate");const a=Math.min(width-1,Math.max(0,(x-origin[0])/spacing)),b=Math.min(height-1,Math.max(0,(y-origin[1])/spacing)),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,r=Math.min(i+1,width-1),t=Math.min(j+1,height-1),z=(values[j*width+i]*(1-u)+values[j*width+r]*u)*(1-v)+(values[t*width+i]*(1-u)+values[t*width+r]*u)*v+detail(x,y)*detailScale;if(!Number.isFinite(z))throw Error("invalid detail");return z}
}
