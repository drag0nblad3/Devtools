import {sweep} from "./sweep.mjs";
import {inspect} from "./geometry.mjs";
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const n=Math.hypot(...a);if(n<1e-9||!Number.isFinite(n))throw Error("invalid direction");return mul(a,1/n)};
export function branchTree(spec={}){
 const {seed=1,depth=3,children=3,length=3,radius=.22,shrink=.64,taper=.55,spread=.85,segments=12,bend=.2,maxTriangles=12000}=spec;
 if(!Number.isSafeInteger(seed)||!Number.isInteger(depth)||depth<0||depth>4||!Number.isInteger(children)||children<1||children>4||!Number.isInteger(segments)||segments<6||segments>32||![length,radius,shrink,taper,spread,bend].every(Number.isFinite)||length<=0||radius<=0||radius>length*.25||shrink<=0||shrink>=.9||taper<=0||taper>=.9||spread<.15||spread>1.2||bend<0||bend>.35||!Number.isSafeInteger(maxTriangles)||maxTriangles<1)throw Error("invalid branching recipe");
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const branches=[],tips=[];let triangles=0;
 function visit(start,axis,len,r,level,parent){
   const helper=Math.abs(axis[1])<.9?[0,1,0]:[1,0,0],u=norm(cross(axis,helper)),v=norm(cross(axis,u));
   const angle=rand()*Math.PI*2,side=add(mul(u,Math.cos(angle)),mul(v,Math.sin(angle)));
   // Modest quadratic deflection, sampled at four stations.
   const path=Array.from({length:4},(_,i)=>{const t=i/3,at=add(start,add(mul(axis,len*t),mul(side,len*bend*t*t)));const rr=r*(1-(1-taper)*t);return {at,rx:rr,rz:rr}});
   const resolution=Math.max(6,Math.round(segments*Math.pow(.8,level))),mesh=sweep({segments:resolution,path}),report=inspect(mesh);
   if(!report.ok)throw Error("invalid branch topology");
   triangles+=report.triangles;if(triangles>maxTriangles)throw Error("branch triangle budget exceeded");
   const id="branch_"+branches.length;branches.push({id,parent,level,mesh,report,path});
   if(level===depth){tips.push({branch:id,at:path.at(-1).at.slice(),direction:axis.slice()});return}
   const offset=rand()*Math.PI*2;
   for(let k=0;k<children;k++){
     const phi=offset+2*Math.PI*k/children+(rand()-.5)*.2;
     const radial=add(mul(u,Math.cos(phi)),mul(v,Math.sin(phi)));
     const childAxis=norm(add(mul(axis,Math.cos(spread)),mul(radial,Math.sin(spread))));
     const t=.70+.27*(k/Math.max(1,children-1)),origin=add(start,add(mul(axis,len*t),mul(side,len*bend*t*t)));
     visit(origin,childAxis,len*shrink*(.88+.24*rand()),r*taper*.82,level+1,id);
   }
 }
 visit([0,0,0],[0,1,0],length,radius,0,null);
 return {seed,branches,tips,triangles};
}
