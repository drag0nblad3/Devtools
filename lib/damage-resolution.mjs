// Ordered integer damage components, per-type resistance, flat armor and
// shared shield. No random roll, targeting or automatic reactions.
export function resolveDamage({targets,hits}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(targets)||targets.length>100000||!Array.isArray(hits)||hits.length>100000)throw Error("invalid damage state");
 const rows=new Map(),ids=new Set(),receipts=[];
 for(const a of targets){if(!a||!t(a.id)||rows.has(a.id)||!q(a.hp)||!q(a.maxHP)||a.hp>a.maxHP||!q(a.shield)||!Array.isArray(a.defenses)||a.defenses.length>1000)throw Error("invalid target");const defenses=new Map();for(const d of a.defenses){if(!d||!t(d.type)||defenses.has(d.type)||!q(d.armor)||!Number.isSafeInteger(d.resistanceBps)||d.resistanceBps< -10000||d.resistanceBps>10000)throw Error("invalid defense");defenses.set(d.type,d)}rows.set(a.id,{...a,defenses})}
 for(const h of hits){if(!h||!t(h.id)||ids.has(h.id)||!rows.has(h.target)||!Array.isArray(h.components)||h.components.length>1000||typeof h.approved!=="boolean")throw Error("invalid hit");ids.add(h.id);const a=rows.get(h.target),components=[];let hpLoss=0,shieldLoss=0;const wasAlive=a.hp>0;
  for(const c of h.components){if(!c||!t(c.type)||!q(c.amount)||!q(c.pierce??0))throw Error("invalid damage component");if(!h.approved||!wasAlive)continue;const d=a.defenses.get(c.type)??{armor:0,resistanceBps:0},flat=Math.max(0,c.amount-Math.max(0,d.armor-(c.pierce??0))),adjusted=Number(BigInt(flat)*BigInt(10000-d.resistanceBps)/10000n);if(!q(adjusted))throw Error("damage overflow");const shield=Math.min(a.shield,adjusted),hp=Math.min(a.hp,adjusted-shield);a.shield-=shield;a.hp-=hp;hpLoss+=hp;shieldLoss+=shield;components.push({type:c.type,adjusted,shield,hp,overkill:adjusted-shield-hp})}
  receipts.push({id:h.id,target:h.target,status:!h.approved?"blocked":!wasAlive?"defeated":"applied",components,hpLoss,shieldLoss,defeated:wasAlive&&a.hp===0})
 }
 return {targets:[...rows.values()].map(({defenses,...a})=>({...a,defenses:[...defenses.values()]})),receipts};
}
