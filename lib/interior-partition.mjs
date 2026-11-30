// Seeded axis-aligned recursive interior partition. Shared-wall portals connect
// every leaf via a tree. Coordinates integer, rooms occupy half-open rectangles.
export function partitionInterior({width,height,minSize=3,maxRooms=12,seed=1}){
 if(![width,height,minSize,maxRooms,seed].every(Number.isSafeInteger)||width<1||height<1||width*height>1000000||minSize<1||maxRooms<1||maxRooms>10000)throw Error("invalid interior");
 if(width<minSize||height<minSize)return {status:"shortfall",rooms:[],doors:[]};
 let state=seed>>>0;const rnd=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)};
 const rooms=[{id:0,x:0,y:0,width,height}],splits=[];let next=1;
 while(rooms.length<maxRooms){
  const candidates=rooms.filter(r=>r.width>=2*minSize||r.height>=2*minSize).sort((a,b)=>b.width*b.height-a.width*a.height||a.id-b.id);
  if(!candidates.length)break;
  const r=candidates[0],vertical=r.width>=2*minSize&&(r.height<2*minSize||r.width>=r.height),length=vertical?r.width:r.height,cut=minSize+rnd(length-2*minSize+1);
  const a={...r,id:next++},b={...r,id:next++};
  if(vertical){a.width=cut;b.x+=cut;b.width-=cut}else{a.height=cut;b.y+=cut;b.height-=cut}
  rooms.splice(rooms.indexOf(r),1,a,b);splits.push({a,b,vertical});
 }
 // For every historical split, find one pair of final leaves with shared wall.
 const doors=[];
 const inside=(r,p)=>r.x>=p.x&&r.y>=p.y&&r.x+r.width<=p.x+p.width&&r.y+r.height<=p.y+p.height;
 // Raster ownership gives O(area + number of split-wall cells) lookup.
 const owner=new Int32Array(width*height);
 for(const r of rooms)for(let y=r.y;y<r.y+r.height;y++)owner.fill(r.id,y*width+r.x,y*width+r.x+r.width);
 for(const s of splits){
  const p=s.a,q=s.b;
  if(s.vertical){const y=p.y+rnd(p.height),x=q.x;doors.push({a:owner[y*width+x-1],b:owner[y*width+x],from:[x-1,y],to:[x,y]})}
  else{const x=p.x+rnd(p.width),y=q.y;doors.push({a:owner[(y-1)*width+x],b:owner[y*width+x],from:[x,y-1],to:[x,y]})}
 }
 return {status:rooms.length===maxRooms?"complete":"shortfall",rooms:rooms.sort((a,b)=>a.id-b.id),doors,owner};
}
