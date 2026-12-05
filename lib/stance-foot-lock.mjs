// Persist ground contacts across stance frames. Swing targets are supplied
// by the caller; touchdown requires explicit accepted terrain sample.
export function advanceFootLocks({locks=[],feet,tick}){
 const t=x=>typeof x==="string"&&x.length>0,v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite),q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(locks)||locks.length>10000||!Array.isArray(feet)||feet.length>10000||!q(tick))throw Error("invalid locks");
 const old=new Map(),ids=new Set(),next=[],targets=[];
 for(const l of locks){if(!l||!t(l.id)||old.has(l.id)||!v(l.position)||!q(l.since)||l.since>tick)throw Error("invalid lock");old.set(l.id,l)}
 for(const f of feet){if(!f||!t(f.id)||ids.has(f.id)||typeof f.stance!=="boolean"||!v(f.swing)||f.touchdown!==null&&!v(f.touchdown))throw Error("invalid foot");ids.add(f.id);
  const existing=old.get(f.id);
  if(!f.stance){targets.push({id:f.id,position:f.swing.slice(),status:"swing"});continue}
  if(existing){next.push({...existing,position:existing.position.slice()});targets.push({id:f.id,position:existing.position.slice(),status:"locked"});continue}
  if(f.touchdown===null){targets.push({id:f.id,position:f.swing.slice(),status:"unsupported"});continue}
  next.push({id:f.id,position:f.touchdown.slice(),since:tick});targets.push({id:f.id,position:f.touchdown.slice(),status:"touchdown"});
 }
 return {locks:next,targets};
}
