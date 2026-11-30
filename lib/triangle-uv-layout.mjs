// Deterministic per-face planar charts in a padded square atlas. Duplicates
// vertices at seams; preserves skin weights and optional source normals.
// Not a low-distortion island unwrap or texture baking algorithm.
export function layoutTriangleUVs({positions,indices,influences=null,normals=null,chartSize=32,padding=2,maxPixels=16000000}){
 const v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite),q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(positions)||positions.length>200000||!positions.every(v)||!Array.isArray(indices)||indices.length>400000||!q(chartSize)||chartSize<2||chartSize>1024||!q(padding)||padding>1024||!q(maxPixels)||influences!==null&&(!Array.isArray(influences)||influences.length!==positions.length)||normals!==null&&(!Array.isArray(normals)||normals.length!==positions.length||!normals.every(v)))throw Error("invalid UV input");
 const columns=Math.max(1,Math.ceil(Math.sqrt(indices.length))),cell=chartSize+2*padding,width=columns*cell;if(width*width>maxPixels)return {status:"budget",mesh:null};
 const out={positions:[],indices:[],uvs:[],sourceVertices:[],...(influences?{influences:[]}:{}),...(normals?{normals:[]}:{})},charts=[];
 const sub=(a,b)=>a.map((n,i)=>n-b[i]),dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),unit=a=>{const l=Math.hypot(...a);if(!Number.isFinite(l)||l<1e-12)throw Error("collapsed chart");return a.map(n=>n/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 for(let i=0;i<indices.length;i++){const f=indices[i];if(!Array.isArray(f)||f.length!==3||new Set(f).size!==3||!f.every(k=>q(k)&&k<positions.length))throw Error("invalid triangle");
  const [a,b,c]=f.map(k=>positions[k]),x=unit(sub(b,a)),z=unit(cross(x,sub(c,a))),y=cross(z,x),local=[a,b,c].map(p=>[dot(sub(p,a),x),dot(sub(p,a),y)]);
  const min=[0,1].map(k=>Math.min(...local.map(p=>p[k]))),max=[0,1].map(k=>Math.max(...local.map(p=>p[k]))),span=Math.max(max[0]-min[0],max[1]-min[1]),scale=(chartSize-1)/span,px=i%columns*cell+padding+.5,py=Math.floor(i/columns)*cell+padding+.5,start=out.positions.length;
  for(let k=0;k<3;k++){const j=f[k];out.positions.push(positions[j].slice());out.uvs.push([(px+(local[k][0]-min[0])*scale)/width,(py+(local[k][1]-min[1])*scale)/width]);out.sourceVertices.push(j);if(influences)out.influences.push(structuredClone(influences[j]));if(normals)out.normals.push(normals[j].slice())}
  out.indices.push([start,start+1,start+2]);charts.push({face:i,x:px-.5,y:py-.5,width:chartSize,height:chartSize});
 }
 return {status:"complete",mesh:out,width,height:width,charts};
}
