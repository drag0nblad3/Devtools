// Deterministic greedy rectangles cover each occupied cell exactly once.
// This is not minimum rectangle partitioning; preserve material/type labels.
export function occupancyRegions(width,height,cells){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>2000000||!Array.isArray(cells)||cells.length!==width*height||cells.some(v=>!Number.isSafeInteger(v)||v<0||v>65535))throw Error("invalid occupancy");
 const used=new Uint8Array(cells.length),rects=[];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x,kind=cells[i];if(!kind||used[i])continue;
  let w=1,h=1;
  while(x+w<width&&!used[i+w]&&cells[i+w]===kind)w++;
  rows:while(y+h<height){const j=(y+h)*width+x;for(let k=0;k<w;k++)if(used[j+k]||cells[j+k]!==kind)break rows;h++}
  for(let j=y;j<y+h;j++)used.fill(1,j*width+x,j*width+x+w);
  rects.push({kind,x,y,width:w,height:h})
 }
 return rects
}
// Mark solid boundary cells adjacent to traversable floor, including diagonal
// corners if requested. Padding is explicit: no wall outside the input domain.
export function boundaryWalls(width,height,floor,{corners=true}={}){
 if(typeof corners!=="boolean")throw Error("invalid corner policy");
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>2000000||!Array.isArray(floor)||floor.length!==width*height||floor.some(v=>v!==0&&v!==1))throw Error("invalid floor mask");
 const walls=new Array(floor.length).fill(0);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(floor[y*width+x])continue;
  for(let j=-1;j<=1&&!walls[y*width+x];j++)for(let i=-1;i<=1;i++){
   if(!i&&!j||!corners&&i&&j||x+i<0||x+i>=width||y+j<0||y+j>=height)continue;
   if(floor[(y+j)*width+x+i]){walls[y*width+x]=1;break}
  }
 }
 return walls
}
