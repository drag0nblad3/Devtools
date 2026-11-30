// Skills and technical knowledge can decay without use or preservation.
// Explicit practice and archival floors, separate from invention/adoption.
export function retainKnowledge({records,dt=1}){
 const unit=v=>Number.isFinite(v)&&v>=0&&v<=1,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(records)||records.length>1000000||!Number.isFinite(dt)||dt<0||dt>1e9)throw Error("invalid knowledge retention");
 const ids=new Set(),changes=[];
 const next=records.map(r=>{
  if(!r||!tag(r.owner)||!tag(r.topic)||!unit(r.level)||!unit(r.floor)||r.floor>r.level||!Number.isFinite(r.decay)||r.decay<0||r.decay>1e6||!unit(r.practice)||!unit(r.threshold))throw Error("invalid knowledge record");
  const id=JSON.stringify([r.owner,r.topic]);if(ids.has(id))throw Error("duplicate knowledge record");ids.add(id);
  const level=r.floor+(r.level-r.floor)*Math.exp(-r.decay*(1-r.practice)*dt);
  const known=level>=r.threshold;if(known!==(r.level>=r.threshold))changes.push({owner:r.owner,topic:r.topic,known});return {...r,level,known};
 });
 return {records:next,changes};
}
