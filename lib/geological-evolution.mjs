// Surface evolution from explicit kinematic fields. A bounded local model:
// material uplift/subsidence, thermal relaxation and strain accumulation.
export function geologicalStep({width,height,wrapX=false,fields,previous=null,dt=1,upliftRate=8,riftRate=3,subductionRate=12,relaxation=.02,spread=2}){
 const n=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||n>1000000||typeof wrapX!=="boolean"||![dt,upliftRate,riftRate,subductionRate,relaxation].every(v=>Number.isFinite(v)&&v>=0&&v<=10000)||dt>100||relaxation>1||!Number.isInteger(spread)||spread<0||spread>16)throw Error("invalid geological step");
 const names=["continental","age","heat","convergence","divergence","shear","subduction","strain"];
 for(const name of names){const a=fields?.[name];if(a?.length!==n)throw Error("missing geology field "+name);for(const v of a)if(!Number.isFinite(v)||v<0||v>1e6)throw Error("invalid geology field")}
 for(const name of ["elevation","heat","strain","sediment","uplift"]){
  if(previous===null)break;const a=previous[name];if(a?.length!==n)throw Error("invalid previous geology");
  for(const v of a)if(!Number.isFinite(v)||Math.abs(v)>1e12||name!=="elevation"&&v<0)throw Error("invalid previous field");
 }
 const smooth=values=>{
  let a=Float64Array.from(values),b=new Float64Array(n);
  for(let k=0;k<spread;k++){
   for(let i=0;i<n;i++){
    const x=i%width,y=Math.floor(i/width);let sum=a[i]*4,count=4;
    if(x>0||wrapX){sum+=a[y*width+(x+width-1)%width];count++}
    if(x+1<width||wrapX){sum+=a[y*width+(x+1)%width];count++}
    if(y>0){sum+=a[i-width];count++}if(y+1<height){sum+=a[i+width];count++}
    b[i]=sum/count;
   }[a,b]=[b,a];
  }return a;
 };
 const c=smooth(fields.convergence),d=smooth(fields.divergence),sub=smooth(fields.subduction),fault=smooth(fields.strain);
 const elevation=new Float64Array(n),heat=new Float64Array(n),strain=new Float64Array(n),sediment=new Float64Array(n),uplift=new Float64Array(n),continental=Float64Array.from(fields.continental),age=Float64Array.from(fields.age);
 const decay=Math.exp(-relaxation*dt);
 for(let i=0;i<n;i++){
  const base=continental[i]?150:-650,old=previous?.elevation[i]??base;
  const change=dt*(c[i]*upliftRate-d[i]*riftRate-sub[i]*subductionRate);
  elevation[i]=base+(old-base)*decay+change;
  heat[i]=Math.min(1,(previous?.heat[i]??fields.heat[i])*decay+dt*(d[i]*.02+sub[i]*.01));
  strain[i]=Math.min(1,(previous?.strain[i]??0)*decay+dt*fault[i]*.03);
  uplift[i]=Math.max(0,(previous?.uplift[i]??0)*decay+Math.max(0,change));
  sediment[i]=Math.min(1,(previous?.sediment[i]??0)*decay+dt*(elevation[i]<0?.002:0)+dt*d[i]*.002);
 }
 return {elevation,continental,age,heat,strain,sediment,uplift,composition:Float64Array.from(continental,v=>v?.35:.7),orePotential:Float64Array.from(heat,(v,i)=>Math.min(1,v*.6+strain[i]*.4))};
}
