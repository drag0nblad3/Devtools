// See docs/locomotion-performance.md.
export function auditSweptLimbBounds({motions,obstacles,maxChecks=100000,maxDepth=12,tolerance=.01}){
 const v=x=>Array.isArray(x)&&x.length===3&&x.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e8);
 if(!Array.isArray(motions)||motions.length>128||!Array.isArray(obstacles)||obstacles.length>100000||!Number.isSafeInteger(maxChecks)||maxChecks<0||!Number.isSafeInteger(maxDepth)||maxDepth<0||maxDepth>24||!Number.isFinite(tolerance)||tolerance<=0)throw Error("invalid swept query");
 const ids=new Set();for(const o of obstacles){if(typeof o?.id!=="string"||ids.has(o.id)||!v(o.min)||!v(o.max)||o.min.some((x,i)=>x>o.max[i]))throw Error("invalid obstacle");ids.add(o.id)}
 const seen=new Set();for(const m of motions){if(typeof m?.id!=="string"||seen.has(m.id)||![m.a0,m.b0,m.a1,m.b1].every(v)||!Number.isFinite(m.radius)||m.radius<0||m.radius>1e6)throw Error("invalid limb sweep");seen.add(m.id)}
 const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);let checks=0;
 for(const m of motions)for(const o of obstacles){
  const stack=[[0,1,0]];
  while(stack.length){if(checks>=maxChecks)return {status:"budget",checks};checks++;
   const [lo,hi,d]=stack.pop(),p=[lerp(m.a0,m.a1,lo),lerp(m.b0,m.b1,lo),lerp(m.a0,m.a1,hi),lerp(m.b0,m.b1,hi)];
   // A linearly interpolated segment is contained in the convex hull of these four endpoints.
   if([0,1,2].some(k=>Math.max(...p.map(x=>x[k]))+m.radius<o.min[k]||Math.min(...p.map(x=>x[k]))-m.radius>o.max[k]))continue;
   if(d===maxDepth||Math.max(Math.hypot(...p[0].map((x,k)=>x-p[2][k])),Math.hypot(...p[1].map((x,k)=>x-p[3][k])))<=tolerance)return {status:"possible_contact",limb:m.id,obstacle:o.id,interval:[lo,hi],checks};
   const mid=(lo+hi)/2;stack.push([mid,hi,d+1],[lo,mid,d+1]);
  }
 }
 return {status:"clear",checks};
}
