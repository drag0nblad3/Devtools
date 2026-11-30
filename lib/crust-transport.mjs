// Discrete forward transport of crust parcels. Each source cell is accounted
// for as retained, collision-displaced or exported; gaps receive new crust.
// This is an optional coarse remap, not conservative continuum tectonics.
export function transportCrust({width,height,owner,continental,age,density,velocities,dt=1,wrapX=false,newDensity=3.1}){
 const n=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||n>1000000||[owner,continental,age,density].some(a=>a?.length!==n)||!Array.isArray(velocities)||velocities.length>10000||!Number.isFinite(dt)||dt<0||dt>1000||typeof wrapX!=="boolean"||!Number.isFinite(newDensity)||newDensity<=0||newDensity>1000)throw Error("invalid crust settings");
 const motion=new Map();
 for(const p of velocities){if(!p||!Number.isInteger(p.id)||p.id<0||p.id>2147483647||motion.has(p.id)||![p.vx,p.vy].every(v=>Number.isFinite(v)&&Math.abs(v)<=1000))throw Error("invalid crust motion");motion.set(p.id,p)}
 for(let i=0;i<n;i++)if(!motion.has(owner[i])||![0,1].includes(continental[i])||!Number.isFinite(age[i])||age[i]<0||!Number.isFinite(density[i])||density[i]<=0||density[i]>1000)throw Error("invalid crust parcel");
 const source=new Int32Array(n).fill(-1),collisions=new Uint32Array(n),lost=[],exported=[];
 function preferred(a,b){return density[a]<density[b]||density[a]===density[b]&&(continental[a]>continental[b]||continental[a]===continental[b]&&(age[a]<age[b]||age[a]===age[b]&&a<b))}
 for(let i=0;i<n;i++){
  const p=motion.get(owner[i]);let x=i%width+Math.round(p.vx*dt),y=Math.floor(i/width)+Math.round(p.vy*dt);
  if(wrapX)x=((x%width)+width)%width;
  if(x<0||x>=width||y<0||y>=height){exported.push(i);continue}
  const j=y*width+x,a=source[j];
  if(a<0){source[j]=i;continue}
  collisions[j]++;
  if(preferred(i,a)){lost.push(a);source[j]=i}else lost.push(i);
 }
 const nextOwner=new Int32Array(n).fill(-1),nextContinental=new Uint8Array(n),nextAge=new Float64Array(n),nextDensity=new Float64Array(n).fill(newDensity),created=[];
 for(let j=0;j<n;j++){
  const i=source[j];if(i<0){created.push(j);continue}
  nextOwner[j]=owner[i];nextContinental[j]=continental[i];nextAge[j]=age[i]+dt;nextDensity[j]=density[i];
 }
 return {source,owner:nextOwner,continental:nextContinental,age:nextAge,density:nextDensity,collisions,lost,exported,created,retained:n-created.length};
}
