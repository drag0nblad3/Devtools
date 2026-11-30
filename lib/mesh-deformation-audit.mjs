// Compare rest and posed triangle geometry. Detect collapse/stretch,
 // not self-intersection or aesthetic quality.
export function auditMeshDeformation({rest,posed,indices,minAreaRatio=.05,maxEdgeRatio=3,maxChecks=1200000}){
 const v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
 if(!Array.isArray(rest)||rest.length>200000||!rest.every(v)||!Array.isArray(posed)||posed.length!==rest.length||!posed.every(v)||!Array.isArray(indices)||indices.length>400000||!Number.isFinite(minAreaRatio)||minAreaRatio<=0||minAreaRatio>1||!Number.isFinite(maxEdgeRatio)||maxEdgeRatio<1||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid deformation audit");
 if(indices.length*3>maxChecks)return {status:"budget",issues:[],checks:0};
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),len=(a,b)=>Math.hypot(...sub(a,b)),area=(a,b,c)=>{const u=sub(b,a),w=sub(c,a);return Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])*.5};let min=Infinity,max=0;const issues=[];
 for(let i=0;i<indices.length;i++){const f=indices[i];if(!Array.isArray(f)||f.length!==3||new Set(f).size!==3||!f.every(x=>Number.isSafeInteger(x)&&x>=0&&x<rest.length))throw Error("invalid face");const a=f.map(x=>rest[x]),b=f.map(x=>posed[x]),ar=area(...a),ap=area(...b);if(!Number.isFinite(ar)||!Number.isFinite(ap)||ar<=1e-15)throw Error("degenerate rest triangle");const ratio=ap/ar;if(!Number.isFinite(ratio))throw Error("ratio overflow");min=Math.min(min,ratio);let stretch=0;for(let k=0;k<3;k++){const j=(k+1)%3,x=len(a[k],a[j]),y=len(b[k],b[j]);if(!Number.isFinite(x)||!Number.isFinite(y)||x<=1e-15)throw Error("invalid edge");stretch=Math.max(stretch,y/x)}max=Math.max(max,stretch);if(ratio<minAreaRatio||stretch>maxEdgeRatio)issues.push({face:i,areaRatio:ratio,maxEdgeRatio:stretch})}
 return {status:"complete",ok:!issues.length,minAreaRatio:indices.length?min:null,maxEdgeRatio:indices.length?max:null,issues,checks:indices.length*3};
}
