// Portable reference kernel; see docs/advanced-game-systems-stage3.md.
export function deriveMaterialPalette({palette,recipes}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,vec=a=>Array.isArray(a)&&a.length===3&&a.every(v=>Number.isFinite(v)&&v>=0&&v<=1);
 if(!palette||typeof palette!=="object"||Array.isArray(palette)||Object.keys(palette).length>256||!Array.isArray(recipes)||recipes.length>256)throw Error("invalid palette");
 const colors=new Map();for(const [k,v] of Object.entries(palette)){if(!id(k)||!vec(v))throw Error("invalid color");colors.set(k,[...v])}
 const base=new Set(colors.keys()),materials=[];
 for(const r of recipes){
  if(!id(r?.id)||colors.has(r.id)||!id(r.a)||!id(r.b)||!colors.has(r.a)||!colors.has(r.b)||!Number.isFinite(r.mix)||r.mix<0||r.mix>1||!Number.isFinite(r.roughness)||r.roughness<0||r.roughness>1||!Number.isFinite(r.metallic)||r.metallic<0||r.metallic>1)throw Error("invalid material recipe");
  const a=colors.get(r.a),b=colors.get(r.b),color=a.map((v,i)=>v+(b[i]-v)*r.mix);colors.set(r.id,color);materials.push({id:r.id,baseColor:[...color],roughness:r.roughness,metallic:r.metallic});
 }
 return {palette:Object.fromEntries([...colors].filter(([k])=>base.has(k)).map(([k,v])=>[k,[...v]])),materials};
}
