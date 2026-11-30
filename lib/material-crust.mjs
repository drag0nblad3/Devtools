// Explicit per-cell material state. Advance rigid plate translations with
// subcell residuals, collision mass receipts and mantle exchange. No imports.
export function advanceMaterialCrust({width,height,wrapX=false,state,dt=1,mantleDensity=3.1,newThickness=1,maxCells=1000000}){
 const n=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||n>1000000||typeof wrapX!=="boolean"||!Number.isFinite(dt)||dt<0||dt>100||!Number.isFinite(mantleDensity)||mantleDensity<=0||mantleDensity>100||!Number.isFinite(newThickness)||newThickness<=0||newThickness>10000||!Number.isSafeInteger(maxCells)||maxCells<0)throw Error("invalid material crust");
 const {plates,owner,thickness,density,age,continental,heat}=state??{};
 if(!Array.isArray(plates)||!plates.length||plates.length>256||[owner,thickness,density,age,continental,heat].some(a=>a?.length!==n))throw Error("invalid crust state");
 const table=new Map();
 for(const p of plates){
  if(!p||!Number.isInteger(p.id)||p.id<0||p.id>2147483647||table.has(p.id)||![p.vx,p.vy,p.rx??0,p.ry??0].every(Number.isFinite)||Math.abs(p.vx)>100||Math.abs(p.vy)>100||Math.abs(p.rx??0)>.5||Math.abs(p.ry??0)>.5)throw Error("invalid material plate");
  const dx=p.vx*dt+(p.rx??0),dy=p.vy*dt+(p.ry??0),ix=Math.round(dx),iy=Math.round(dy);
  table.set(p.id,{ix,iy,next:{...p,rx:dx-ix,ry:dy-iy}});
 }
 let before=0;
 for(let i=0;i<n;i++){
  if(!table.has(owner[i])||!Number.isFinite(thickness[i])||thickness[i]<=0||thickness[i]>1e9||!Number.isFinite(density[i])||density[i]<=0||density[i]>100||!Number.isFinite(age[i])||age[i]<0||age[i]>1e12||![0,1].includes(continental[i])||!Number.isFinite(heat[i])||heat[i]<0||heat[i]>1)throw Error("invalid material cell");
  before+=thickness[i]*density[i];
 }
 if(n>maxCells)return {status:"budget",visits:0};
 const nextOwner=new Int32Array(n).fill(-1),nextThickness=new Float64Array(n),nextDensity=new Float64Array(n),nextAge=new Float64Array(n),nextHeat=new Float64Array(n),nextContinental=new Uint8Array(n),mass=new Float64Array(n),source=new Int32Array(n).fill(-1),collisions=new Uint32Array(n),subduction=new Float64Array(n),accretion=new Float64Array(n),created=[],events=[];
 let exportedMass=0,subductedMass=0,createdMass=0;
 function put(i,j){source[j]=i;nextOwner[j]=owner[i];nextThickness[j]=thickness[i];nextDensity[j]=density[i];nextAge[j]=age[i]+dt;nextHeat[j]=heat[i];nextContinental[j]=continental[i];mass[j]=thickness[i]*density[i]}
 function preferable(i,j){return continental[i]>nextContinental[j]||continental[i]===nextContinental[j]&&(density[i]<nextDensity[j]||density[i]===nextDensity[j]&&(age[i]<nextAge[j]-dt||age[i]===nextAge[j]-dt&&i<source[j]))}
 for(let i=0;i<n;i++){
  const p=table.get(owner[i]);let x=i%width+p.ix,y=Math.floor(i/width)+p.iy;
  if(wrapX)x=((x%width)+width)%width;
  const m=thickness[i]*density[i];
  if(x<0||x>=width||y<0||y>=height){exportedMass+=m;continue}
  const j=y*width+x;
  if(source[j]<0){put(i,j);continue}
  collisions[j]++;
  if(continental[i]&&nextContinental[j]){
   // Preserve both continental masses; keep dominant parcel identity and mix properties.
   const old=mass[j],volume=nextThickness[j]+thickness[i],combined=old+m,h=(nextHeat[j]*old+heat[i]*m)/combined;
   if(preferable(i,j)){source[j]=i;nextOwner[j]=owner[i];nextAge[j]=age[i]+dt}
   nextThickness[j]=volume;nextDensity[j]=combined/volume;nextHeat[j]=h;mass[j]=combined;accretion[j]+=m;
  }else if(preferable(i,j)){
   subduction[j]+=mass[j];subductedMass+=mass[j];put(i,j);
  }else{subduction[j]+=m;subductedMass+=m}
 }
 // Fill gaps from nearest surviving material using a multi-source Manhattan flood.
 // If all parcels left the map, choose the lowest plate ID. New oceanic crust
 // does not inherit the neighbor's continental flag or material.
 const q=new Int32Array(n);let head=0,tail=0;
 for(let i=0;i<n;i++)if(nextOwner[i]>=0)q[tail++]=i;
 if(!tail){const first=Math.min(...table.keys());nextOwner[0]=first;q[tail++]=0}
 function visit(a,b){if(nextOwner[b]>=0)return;nextOwner[b]=nextOwner[a];q[tail++]=b}
 while(head<tail){const i=q[head++],x=i%width,y=Math.floor(i/width);if(x>0||wrapX)visit(i,y*width+(x+width-1)%width);if(x+1<width||wrapX)visit(i,y*width+(x+1)%width);if(y>0)visit(i,i-width);if(y+1<height)visit(i,i+width)}
 let after=0;
 for(let i=0;i<n;i++){
  if(source[i]<0){nextThickness[i]=newThickness;nextDensity[i]=mantleDensity;nextHeat[i]=1;mass[i]=newThickness*mantleDensity;createdMass+=mass[i];created.push(i)}
  if(nextThickness[i]>1e9||nextAge[i]>1e12)throw Error("crust state limit exceeded");
  after+=mass[i];
  if(collisions[i])events.push({cell:i,kind:subduction[i]&&accretion[i]?"mixed":subduction[i]?"subduction":"accretion",subductedMass:subduction[i],accretedMass:accretion[i],collisions:collisions[i]});
 }
 return {status:"complete",state:{plates:[...table.values()].map(p=>p.next),owner:nextOwner,thickness:nextThickness,density:nextDensity,age:nextAge,continental:nextContinental,heat:nextHeat},source,collisions,subduction,accretion,created,events,before,after,exportedMass,subductedMass,createdMass,residual:before+createdMass-subductedMass-exportedMass-after,visits:n};
}
