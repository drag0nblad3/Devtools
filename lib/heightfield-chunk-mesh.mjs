// Detached heightfield-window mesh with one-vertex normal halo. Output
// follows terrainChunk's world-coordinate lattice and upward winding.
const q=Number.isSafeInteger;
export function chunkWindowBounds({width,height,chunkSize,x,y}){
 if(![width,height,chunkSize,x,y].every(q)||width<2||height<2||width*height>16000000||chunkSize<1||chunkSize>512||x<0||y<0||x*chunkSize>=width-1||y*chunkSize>=height-1)throw Error("invalid chunk bounds");
 const x0=x*chunkSize,y0=y*chunkSize,x1=Math.min(width-1,x0+chunkSize),y1=Math.min(height-1,y0+chunkSize),left=Math.max(0,x0-1),top=Math.max(0,y0-1),right=Math.min(width-1,x1+1),bottom=Math.min(height-1,y1+1);
 return {x:left,y:top,width:right-left+1,height:bottom-top+1,core:{x0,y0,x1,y1}};
}
export function meshHeightfieldChunk({worldWidth,worldHeight,chunkSize,x,y,window,spacing=1,heightScale=1,uvScale=1,maxVertices=300000}){
 const bounds=chunkWindowBounds({width:worldWidth,height:worldHeight,chunkSize,x,y});
 if(!window||![spacing,heightScale,uvScale].every(v=>Number.isFinite(v)&&v>0)||!q(maxVertices)||maxVertices<0||["x","y","width","height"].some(k=>window[k]!==bounds[k])||!(window.heights instanceof Int32Array)||window.heights.length!==bounds.width*bounds.height)throw Error("invalid chunk window");
 const {x0,y0,x1,y1}=bounds.core,columns=x1-x0+1,rows=y1-y0+1;if(columns*rows>maxVertices)return {status:"budget"};
 const read=(i,j)=>window.heights[(j-bounds.y)*bounds.width+i-bounds.x]*heightScale;
 const vertices=[],normals=[],uv=[],faces=[];
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
  const l=Math.max(0,i-1),r=Math.min(worldWidth-1,i+1),t=Math.max(0,j-1),b=Math.min(worldHeight-1,j+1),dx=(read(r,j)-read(l,j))/((r-l)*spacing),dz=(read(i,b)-read(i,t))/((b-t)*spacing),n=Math.hypot(dx,1,dz),p=[i*spacing,read(i,j),j*spacing],u=[p[0]/uvScale,p[2]/uvScale];
  if(!p.every(Number.isFinite)||!u.every(Number.isFinite)||!Number.isFinite(n))throw Error("mesh overflow");vertices.push(p);normals.push([-dx/n,1/n,-dz/n]);uv.push(u);
 }
 for(let j=0;j<rows-1;j++)for(let i=0;i<columns-1;i++){const a=j*columns+i,b=a+1,d=a+columns,e=d+1;faces.push([a,d,b],[b,d,e])}
 return {status:"complete",chunk:[x,y],columns,rows,vertices,normals,uv,faces};
}
