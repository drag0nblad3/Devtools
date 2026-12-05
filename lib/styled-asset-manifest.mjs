// Portable reference kernel; see docs/advanced-game-systems-stage4.md.
export function buildStyledAssetManifest({selection,assets,materials}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!Array.isArray(selection)||selection.length>128||!Array.isArray(assets)||assets.length>10000||!Array.isArray(materials)||materials.length>1000)throw Error("invalid style manifest");
 const by=new Map(),mats=new Map();
 for(const m of materials){if(!id(m?.id)||mats.has(m.id)||!Array.isArray(m.baseColor)||m.baseColor.length!==3||m.baseColor.some(v=>!Number.isFinite(v)||v<0||v>1)||![m.roughness,m.metallic].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error("invalid material");mats.set(m.id,m)}
 for(const a of assets){if(!id(a?.id)||by.has(a.id)||!id(a.role)||!id(a.mesh)||!id(a.material)||!mats.has(a.material))throw Error("invalid asset");by.set(a.id,a)}
 const roles=new Set(),used=new Set(),parts=[];
 for(const s of selection){if(!id(s?.role)||roles.has(s.role)||!id(s.id))throw Error("invalid selection");roles.add(s.role);const a=by.get(s.id);if(!a||a.role!==s.role)return {status:"unbound",role:s.role,parts:[],materials:[]};used.add(a.material);parts.push({role:s.role,asset:a.id,mesh:a.mesh,material:a.material})}
 return {status:"complete",parts,materials:[...used].sort().map(k=>structuredClone(mats.get(k)))};
}
