// Seeded planar or cylindrical plate domains; moving Voronoi sites approximate
// plate footprints. Boundary stresses are kinematic proxies, not solid mechanics.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function seedPlates({width,height,count=12,seed=1,wrapX=true,continentalFraction=.4,speed=.6}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||width*height>1000000||!Number.isInteger(count)||count<2||count>128||count>width*height||!Number.isSafeInteger(seed)||typeof wrapX!=="boolean"||!Number.isFinite(continentalFraction)||continentalFraction<0||continentalFraction>1||!Number.isFinite(speed)||speed<0||speed>100)throw Error("invalid plate seed");
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const plates=[],used=new Set();
 for(let i=0;i<count;i++){
  // Stratified starting positions avoid unbounded retries on small grids.
  let cell=Math.floor((i+rand())*width*height/count);while(used.has(cell))cell=(cell+1)%(width*height);used.add(cell);
  const angle=rand()*Math.PI*2,velocity=speed*(.3+.7*rand()),continental=rand()<continentalFraction?1:0;
  plates.push({id:i,x:cell%width+.5,y:Math.floor(cell/width)+.5,vx:Math.cos(angle)*velocity,vy:Math.sin(angle)*velocity,continental,density:continental?2.7:3.1,age:rand(),heat:rand()*.5,spin:(rand()-.5)*.04});
 }
 return {width,height,wrapX,plates};
}
export function plateFields({width,height,wrapX=true,plates,maxComparisons=50000000}){
 const n=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||n>1000000||typeof wrapX!=="boolean"||!Array.isArray(plates)||plates.length<2||plates.length>128||!Number.isSafeInteger(maxComparisons)||maxComparisons<0)throw Error("invalid plate domain");
 const ids=new Set();
 for(const p of plates){if(!p||!Number.isInteger(p.id)||p.id<0||p.id>2147483647||ids.has(p.id)||![p.x,p.y,p.vx,p.vy,p.density,p.age,p.heat,p.spin].every(Number.isFinite)||p.x<0||p.x>=width||p.y<0||p.y>=height||Math.abs(p.vx)>100||Math.abs(p.vy)>100||Math.abs(p.spin)>1||![0,1].includes(p.continental)||p.density<=0||p.age<0||p.age>1||p.heat<0||p.heat>1)throw Error("invalid plate");ids.add(p.id)}
 if(n*plates.length>maxComparisons)return {status:"budget",comparisons:0};
 const dx=(a,b)=>{const d=a-b;return wrapX?d-width*Math.floor(d/width+.5):d};
 const owner=new Int32Array(n),continental=new Uint8Array(n),age=new Float64Array(n),heat=new Float64Array(n),convergence=new Float64Array(n),divergence=new Float64Array(n),shear=new Float64Array(n),subduction=new Float64Array(n),strain=new Float64Array(n);
 for(let i=0;i<n;i++){
  const x=i%width+.5,y=Math.floor(i/width)+.5;let best=Infinity,k=-1;
  for(let j=0;j<plates.length;j++){const p=plates[j],d=dx(x,p.x)**2+(y-p.y)**2;if(d<best||d===best&&p.id<plates[k].id){best=d;k=j}}
  owner[i]=k;const p=plates[k];continental[i]=p.continental;age[i]=p.age;heat[i]=p.heat;
 }
 const boundaries=[];
 function compare(a,b,nx,ny){
  const p=plates[owner[a]],q=plates[owner[b]];if(p===q)return;
  function velocity(t,i){const x=i%width+.5,y=Math.floor(i/width)+.5;return [t.vx-t.spin*(y-t.y),t.vy+t.spin*dx(x,t.x)]}
  const u=velocity(p,a),v=velocity(q,b),rx=u[0]-v[0],ry=u[1]-v[1],normal=rx*nx+ry*ny,tangent=Math.abs(rx*ny-ry*nx);
  const c=Math.max(0,normal),d=Math.max(0,-normal);
  const kind=c>tangent*.5&&c>1e-9?"convergent":d>tangent*.5&&d>1e-9?"divergent":tangent>1e-9?"transform":"inactive";
  const sub=c>0&&(!p.continental||!q.continental)?(p.density>q.density||p.density===q.density&&p.age>q.age?a:p.density<q.density||p.age<q.age?b:p.id<q.id?a:b):-1;
  for(const i of [a,b]){convergence[i]=Math.max(convergence[i],c);divergence[i]=Math.max(divergence[i],d);shear[i]=Math.max(shear[i],tangent);strain[i]=Math.max(strain[i],Math.hypot(normal,tangent))}
  if(sub>=0)subduction[sub]=Math.max(subduction[sub],c);
  boundaries.push({a,b,plateA:p.id,plateB:q.id,kind,convergence:c,divergence:d,shear:tangent,subductingCell:sub});
 }
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const a=y*width+x;if(x+1<width)compare(a,a+1,1,0);else if(wrapX&&width>2)compare(a,y*width,1,0);if(y+1<height)compare(a,a+width,0,1)}
 return {status:"complete",width,height,wrapX,owner:Int32Array.from(owner,k=>plates[k].id),continental,age,heat,convergence,divergence,shear,subduction,strain,boundaries,comparisons:n*plates.length};
}
export function advancePlates(domain,dt=1){
 if(!Number.isFinite(dt)||dt<0||dt>1000)throw Error("invalid geological time");
 const {width,height,wrapX=true,plates}=domain;
 const bounce=(v,velocity,limit)=>{const p=((v%(limit*2))+limit*2)%(limit*2);return [clamp(p<=limit?p:limit*2-p,0,limit-1e-8),p<limit?velocity:-velocity]};
 return {...domain,plates:plates.map(p=>{
  const [x,vx]=wrapX?[((p.x+p.vx*dt)%width+width)%width,p.vx]:bounce(p.x+p.vx*dt,p.vx,width);
  const [y,vy]=bounce(p.y+p.vy*dt,p.vy,height);
  return {...p,x,y,vx,vy,age:Math.min(1,p.age+dt*.001),heat:Math.max(0,p.heat-dt*.0005)};
 })};
}
