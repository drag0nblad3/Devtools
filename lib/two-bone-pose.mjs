import {solveTwoBoneIK} from "./two-bone-ik.mjs";
// Solve two bone rotations relative to identity-rotation rest bones in the
// chain's parent frame. Preserve rest segment lengths, no twist constraints.
export function solveTwoBonePose({origin,restJoint,restEnd,target,pole}){
 const v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);if(![origin,restJoint,restEnd,target,pole].every(v))throw Error("invalid chain");
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);if(!Number.isFinite(n)||n<1e-12)throw Error("collapsed segment");return a.map(x=>x/n)};
 const inverse=q=>[-q[0],-q[1],-q[2],q[3]];
 const rotate=(q,p)=>{const a=q.slice(0,3),u=cross(a,p).map(x=>2*x),w=cross(a,u);return p.map((x,i)=>x+q[3]*u[i]+w[i])};
 function align(a,b){a=unit(a);b=unit(b);const d=Math.max(-1,Math.min(1,dot(a,b)));if(d< -1+1e-12){const axis=unit(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]));return [...axis,0]}const q=[...cross(a,b),1+d];return unit(q)}
 const a=sub(restJoint,origin),b=sub(restEnd,restJoint),ik=solveTwoBoneIK({origin,target,pole,upper:Math.hypot(...a),lower:Math.hypot(...b)}),upper=align(a,sub(ik.joint,origin)),lower=align(b,rotate(inverse(upper),sub(ik.end,ik.joint)));
 return {...ik,upper,lower};
}
