// Four-connected equal-category raster regions and shared edge lengths.
// Labels are assigned in row-major discovery order; no dependencies.
export function labelGridRegions(width,height,values){
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||!Number.isSafeInteger(width*height)||width*height>2147483647||values?.length!==width*height)throw new RangeError("invalid grid");
  const n=width*height;
  for(let i=0;i<n;i++)if(!Number.isSafeInteger(values[i]))throw new TypeError("category must be a safe integer");
  const labels=new Int32Array(n);labels.fill(-1);
  const queue=new Int32Array(n),regions=[];
  for(let start=0;start<n;start++){
    if(labels[start]>=0)continue;
    const id=regions.length,category=values[start];let head=0,tail=1;queue[0]=start;labels[start]=id;
    let minX=width,minY=height,maxX=-1,maxY=-1,perimeter=0;
    function visit(i){if(values[i]!==category){perimeter++;return;}if(labels[i]<0){labels[i]=id;queue[tail++]=i;}}
    while(head<tail){
      const i=queue[head++],x=i%width,y=Math.floor(i/width);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      if(x>0)visit(i-1);else perimeter++;
      if(x+1<width)visit(i+1);else perimeter++;
      if(y>0)visit(i-width);else perimeter++;
      if(y+1<height)visit(i+width);else perimeter++;
    }
    regions.push({id,category,size:tail,minX,minY,maxX,maxY,perimeter});
  }
  const borderMap=new Map();
  function border(a,b){
    if(a===b)return;
    const lo=Math.min(a,b),hi=Math.max(a,b),key=lo+":"+hi;
    const edge=borderMap.get(key);
    if(edge)edge.length++;else borderMap.set(key,{a:lo,b:hi,length:1});
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;
    if(x+1<width)border(labels[i],labels[i+1]);
    if(y+1<height)border(labels[i],labels[i+width]);
  }
  return {labels,regions,borders:[...borderMap.values()]};
}
