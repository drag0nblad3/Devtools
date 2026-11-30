// Directed exposed cell edges, clockwise exterior in grid coordinates (+y down).
// Right-turn pairing keeps diagonal-only contacts separate. No dependencies.
export function traceCellBoundaries(width,height,mask){
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||!Number.isSafeInteger((width+1)*(height+1))||mask?.length!==width*height)throw new RangeError("invalid grid");
  for(let i=0;i<mask.length;i++)if(mask[i]!==0&&mask[i]!==1)throw new TypeError("mask must contain 0 or 1");
  const stride=width+1, edges=[], outgoing=new Map();
  function add(x,y,dir){
    const a=y*stride+x, b=a+[1,stride,-1,-stride][dir], e={a,b,dir,used:false};
    edges.push(e);if(!outgoing.has(a))outgoing.set(a,[]);outgoing.get(a).push(e);
  }
  function occupied(x,y){return x>=0&&y>=0&&x<width&&y<height&&mask[y*width+x]===1;}
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(occupied(x,y)){
    if(!occupied(x,y-1))add(x,y,0);
    if(!occupied(x+1,y))add(x+1,y,1);
    if(!occupied(x,y+1))add(x+1,y+1,2);
    if(!occupied(x-1,y))add(x,y+1,3);
  }
  const loops=[];
  function point(i){return [i%stride,Math.floor(i/stride)];}
  const priority=[1,0,3,2];
  for(const first of edges){
    if(first.used)continue;
    let e=first;const vertices=[];let twiceArea=0;
    do{
      if(e.used)throw Error("invalid boundary topology");
      e.used=true;
      const a=point(e.a),b=point(e.b);vertices.push(a);twiceArea+=a[0]*b[1]-b[0]*a[1];
      const next=outgoing.get(e.b);
      let chosen;
      for(const turn of priority){chosen=next.find(candidate=>candidate.dir===(e.dir+turn)%4);if(chosen)break;}
      if(!chosen)throw Error("open boundary");
      e=chosen;
    }while(e!==first);
    loops.push({vertices,signedArea:twiceArea/2,hole:twiceArea<0});
  }
  return loops;
}
