// Stateless coordinate-addressed geology. Integer-hashed lattice noise with
// independently named numeric channels; no per-chunk normalization.
const mix=x=>{x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0};
const hash=(seed,x,y,z)=>mix(seed^Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca77)^Math.imul(z,0xc2b2ae3d))/4294967295;
const lerp=(a,b,t)=>a+(b-a)*t;
const fade=t=>t*t*t*(t*(t*6-15)+10);
function noise(seed,x,y,z){
 const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),u=fade(x-a),v=fade(y-b),w=fade(z-c);
 const plane=k=>lerp(lerp(hash(seed,a,b,k),hash(seed,a+1,b,k),u),lerp(hash(seed,a,b+1,k),hash(seed,a+1,b+1,k),u),v);
 return lerp(plane(c),plane(c+1),w);
}
function fractal(seed,x,y,z,octaves,persistence,ridge=false){
 let total=0,weight=1,sum=0;
 for(let i=0;i<octaves;i++){let v=noise(mix(seed+i),x,y,z);if(ridge)v=1-Math.abs(v*2-1);sum+=v*weight;total+=weight;weight*=persistence;x*=2;y*=2;z*=2}
 return sum/total;
}
export function createGeologyNoise({seed=1,frequency=.01,octaves=4,persistence=.5,warp=.7,relief=1000}={}){
 if(!Number.isSafeInteger(seed)||!Number.isFinite(frequency)||frequency<=0||frequency>100||!Number.isInteger(octaves)||octaves<1||octaves>8||!Number.isFinite(persistence)||persistence<0||persistence>1||!Number.isFinite(warp)||warp<0||warp>100||!Number.isFinite(relief)||relief<=0||relief>1e9)throw Error("invalid geology noise");
 const s=mix(seed>>>0)^mix(Math.floor(seed/4294967296)>>>0),channel=(id,x,y,z,o=octaves,r=false)=>fractal(mix(s^id),x,y,z,o,persistence,r);
 function sample(x,z,depth=0){
  if(![x,z,depth].every(v=>Number.isFinite(v)&&Math.abs(v)<=1e7)||depth<0)throw Error("invalid geology point");
  let a=x*frequency,b=z*frequency;
  const dx=(channel(11,a*.5,b*.5,0,2)-.5)*warp,dz=(channel(12,a*.5,b*.5,0,2)-.5)*warp;a+=dx;b+=dz;
  const continent=channel(21,a*.25,b*.25,0),ridge=channel(22,a,b,0,octaves,true),detail=channel(23,a*2,b*2,0);
  const fault=Math.max(0,1-Math.abs(channel(24,a*.8,b*.8,0)*2-1)*9);
  const heat=channel(25,a*.6,b*.6,0),sediment=channel(26,a*.7,b*.7,0);
  const elevation=relief*((continent-.48)*1.6+Math.max(0,continent-.43)*ridge*1.8+(detail-.5)*.12);
  const d=depth*frequency,composition=channel(27,a,b,d),orePotential=channel(28,a*1.3,b*1.3,d*1.3);
  return {elevation,continental:continent>=.48?1:0,heat,strain:fault,sediment,composition,orePotential,age:channel(29,a*.4,b*.4,0),uplift:Math.max(0,continent-.43)*ridge};
 }
 function lattice({origin=[0,0],width,height,spacing=1}){
  if(!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isSafeInteger)||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>262144||!Number.isFinite(spacing)||spacing<=0)throw Error("invalid lattice");
  const fields={};for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const row=sample((origin[0]+x)*spacing,(origin[1]+y)*spacing);
   for(const [key,value] of Object.entries(row)){if(!fields[key])fields[key]=new Float64Array(width*height);fields[key][y*width+x]=value}
  }
  return {width,height,origin:origin.slice(),spacing,fields};
 }
 return {sample,lattice};
}
