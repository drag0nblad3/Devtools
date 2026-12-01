import {structuralCascade} from "./structure.mjs";
// Explicit rock/support cells and strictly downward support links. A gameplay
// collapse proposal, not a continuum/fracture or real engineering solver.
export function terrainSupport({cells,removed=[],maxRounds=100}){
 if(!Array.isArray(cells)||cells.length>20000)throw Error("invalid support cells");
 const key=(x,y,z)=>[x,y,z].join(":"),by=new Map();
 for(const c of cells){if(!c||![c.x,c.y,c.z].every(Number.isSafeInteger)||!Number.isFinite(c.mass)||c.mass<0||!Number.isFinite(c.strength)||c.strength<=0||typeof c.anchor!=="boolean")throw Error("invalid cell");const id=key(c.x,c.y,c.z);if(by.has(id))throw Error("duplicate cell");by.set(id,c)}
 const nodes=[...by].map(([id,c])=>({id,mass:c.mass,anchor:c.anchor})),links=[];
 for(const [id,c] of by)if(!c.anchor)for(const [dx,dz] of [[0,0],[-1,0],[1,0],[0,-1],[0,1]]){const to=key(c.x+dx,c.y-1,c.z+dz),b=by.get(to);if(b)links.push({id:id+">"+to,from:id,to,capacity:b.strength,share:(dx||dz)?0.5:1})}
 if(!nodes.length)return {status:"stable",destroyed:[],broken:[],rounds:[]};
 return structuralCascade(nodes,links,{removed,maxRounds});
}
