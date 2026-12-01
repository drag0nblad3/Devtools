// Explicit closed or drained shallow-water/sediment transport on a cardinal grid.
// All quantities are equal-area columns. Opening-stock flux, no hidden water.
export function hydraulicStep({width:w,height:h,ground,water,sediment,rain=0,evaporation=0,flowRate=.25,capacity=1,erosionRate=.1,depositionRate=.1,bedrock=null,outlets=[],maxCells=1000000}){
 const n=w*h,valid=(x,min=0,max=1e9)=>Number.isFinite(x)&&x>=min&&x<=max;
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||!Number.isSafeInteger(n)||!Number.isSafeInteger(maxCells)||maxCells<0||n>1000000||![ground,water,sediment].every(a=>a?.length===n)||![flowRate,erosionRate,depositionRate].every(x=>valid(x,0,1))||!valid(capacity)||!valid(rain)||!valid(evaporation,0,1)||bedrock!==null&&bedrock.length!==n||!Array.isArray(outlets)||outlets.some(i=>!Number.isInteger(i)||i<0||i>=n))throw Error("invalid hydraulic step");
 if(n>maxCells)return {status:"budget"};
 const g=Float64Array.from(ground),a=Float64Array.from(water),s=Float64Array.from(sediment),dw=new Float64Array(n),ds=new Float64Array(n),out=new Set(outlets);
 let beforeWater=0,beforeSolid=0,drainedWater=0,drainedSediment=0,evaporated=0,eroded=0,deposited=0;
 for(let i=0;i<n;i++){if(!valid(g[i],-1e9)||!valid(a[i])||!valid(s[i])||bedrock!==null&&(!valid(bedrock[i],-1e9)||bedrock[i]>g[i]))throw Error("invalid column");beforeWater+=a[i];beforeSolid+=g[i]+s[i];a[i]+=rain}
 for(let i=0;i<n;i++){
  if(!a[i])continue;
  if(out.has(i)){dw[i]-=a[i];ds[i]-=s[i];drainedWater+=a[i];drainedSediment+=s[i];continue}
  const x=i%w,y=Math.floor(i/w),head=g[i]+a[i],links=[];let demand=0;
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const j=yy*w+xx,drop=head-g[j]-a[j];if(drop>0){const q=drop*flowRate;links.push([j,q]);demand+=q}}
  const factor=demand>a[i]?a[i]/demand:1,moved=demand*factor;
  const target=capacity*moved;
  if(s[i]<target){const amount=Math.min((target-s[i])*erosionRate,Math.max(0,g[i]-(bedrock?.[i]??-1e9)));ds[i]+=amount;eroded+=amount}
  else{const amount=(s[i]-target)*depositionRate;ds[i]-=amount;deposited+=amount}
  // Transport opening sediment only, reserving deposition first.
  const available=Math.min(s[i],target>=s[i]?s[i]:s[i]-(s[i]-target)*depositionRate);
  for(const [j,q] of links){const v=q*factor,m=available*v/a[i];dw[i]-=v;dw[j]+=v;ds[i]-=m;ds[j]+=m}
 }
 return finish();
 function finish(){
  const next=Float64Array.from(g);
  for(let i=0;i<n;i++){
   if(!a[i]||out.has(i))continue;const x=i%w,y=Math.floor(i/w),head=g[i]+a[i];let demand=0;
   for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const j=yy*w+xx;demand+=Math.max(0,head-g[j]-a[j])*flowRate}
   const target=capacity*Math.min(a[i],demand);
   next[i]+=s[i]<target?-Math.min((target-s[i])*erosionRate,Math.max(0,g[i]-(bedrock?.[i]??-1e9))):(s[i]-target)*depositionRate;
  }
  let afterWater=0,afterSolid=0;for(let i=0;i<n;i++){a[i]=Math.max(0,a[i]+dw[i]);const e=a[i]*evaporation;a[i]-=e;evaporated+=e;s[i]=Math.max(0,s[i]+ds[i]);afterWater+=a[i];afterSolid+=next[i]+s[i]}
  return {status:"complete",ground:next,water:a,sediment:s,eroded,deposited,drainedWater,drainedSediment,evaporated,waterResidual:beforeWater+rain*n-afterWater-drainedWater-evaporated,solidResidual:beforeSolid-afterSolid-drainedSediment};
 }
}
