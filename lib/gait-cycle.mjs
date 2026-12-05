// Periodic local-space foot targets for explicit phase offsets.
// Stance moves backwards linearly; swing returns with smoothstep/lift.
// Not world foot locking, physical balance, terrain queries or IK.
export function sampleGaitCycle({limbs,phase,stride,lift,stance=.65}){
 const t=x=>typeof x==="string"&&x.length>0,v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite),u=x=>Number.isFinite(x)&&x>=0&&x<1;
 if(!Array.isArray(limbs)||limbs.length>512||!Number.isFinite(phase)||!Number.isFinite(stride)||stride<0||!Number.isFinite(lift)||lift<0||!Number.isFinite(stance)||stance<=0||stance>=1)throw Error("invalid gait");
 const ids=new Set(),feet=[];let support=0;
 for(const l of limbs){if(!l||!t(l.id)||ids.has(l.id)||!v(l.rest)||!u(l.offset))throw Error("invalid limb");ids.add(l.id);const raw=phase+l.offset;if(!Number.isFinite(raw))throw Error("phase overflow");const p=raw-Math.floor(raw),ground=p<stance;let dz,dy=0;if(ground){dz=stride*(.5-p/stance);support++}else{const a=(p-stance)/(1-stance),s=a*a*(3-2*a);dz=stride*(s-.5);dy=lift*Math.sin(Math.PI*a)}const position=[l.rest[0],l.rest[1]+dy,l.rest[2]+dz];if(!v(position))throw Error("foot overflow");feet.push({id:l.id,stance:ground,position})}
 return {feet,support};
}
