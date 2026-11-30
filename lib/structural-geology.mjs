// Coordinate-addressed structural geology. The inverse displacement field
// maps present coordinates into the undeformed stratigraphic reference frame.
export function createStructuralField({folds=[],faults=[],intrusions=[]}={}){
 if(!Array.isArray(folds)||folds.length>64||!Array.isArray(faults)||faults.length>128||!Array.isArray(intrusions)||intrusions.length>128)throw Error("invalid structures");
 const number=v=>Number.isFinite(v)&&Math.abs(v)<=1e9;
 const vector=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(number);
 const normal=a=>{const l=Math.hypot(...a);if(l<1e-9)throw Error("zero direction");return a.map(x=>x/l)};
 const F=folds.map(f=>{if(!f||!vector(f.direction,2)||!number(f.amplitude)||!number(f.wavelength)||f.wavelength<=0||!number(f.phase??0))throw Error("invalid fold");return {...f,direction:normal(f.direction)}});
 const T=faults.map(f=>{if(!f||!vector(f.origin,3)||!vector(f.normal,3)||!vector(f.slip,3)||!number(f.width)||f.width<=0)throw Error("invalid fault");return {...f,origin:f.origin.slice(),normal:normal(f.normal),slip:f.slip.slice()}});
 const I=intrusions.map(i=>{if(!i||!vector(i.center,3)||!vector(i.radii,3)||i.radii.some(r=>r<=0)||typeof i.rock!=="string"||!i.rock||!number(i.heat??0)||(i.heat??0)<0)throw Error("invalid intrusion");return {...i,center:i.center.slice(),radii:i.radii.slice()}});
 function sample(point){
  if(!vector(point,3))throw Error("invalid structural point");
  const p=point.slice();let fracture=0,heat=0,rock=null;
  // Last listed fault is newest. Undo newer displacements first.
  for(let i=T.length-1;i>=0;i--){const f=T[i],d=p.reduce((sum,v,j)=>sum+(v-f.origin[j])*f.normal[j],0);fracture=Math.max(fracture,Math.max(0,1-Math.abs(d)/f.width));if(d>=0)for(let j=0;j<3;j++)p[j]-=f.slip[j]}
  for(const f of F){const phase=(p[0]*f.direction[0]+p[2]*f.direction[1])*2*Math.PI/f.wavelength+(f.phase??0);p[1]-=Math.sin(phase)*f.amplitude}
  for(const i of I){const d=point.reduce((sum,v,j)=>sum+((v-i.center[j])/i.radii[j])**2,0);if(d<=1)rock=i.rock;heat=Math.max(heat,(i.heat??0)*Math.exp(-d))}
  return {reference:p,fracture,heat,rock};
 }
 return {sample};
}
