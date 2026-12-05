// Reverse spatial dependency index; no automatic destruction or repair.
export class TerrainInfrastructureImpact{
 #by=new Map();#assets=new Map();
 register(id,cells){if(typeof id!=="string"||!id||this.#assets.has(id)||!Array.isArray(cells)||cells.length>100000||this.#assets.size>=100000)throw Error("invalid asset");const keys=new Set();for(const p of cells){if(!Array.isArray(p)||p.length!==2||!p.every(Number.isSafeInteger))throw Error("invalid cell");keys.add(p.join(":"))}this.#assets.set(id,keys);for(const k of keys){if(!this.#by.has(k))this.#by.set(k,new Set());this.#by.get(k).add(id)}}
 remove(id){const keys=this.#assets.get(id);if(!keys)return false;for(const k of keys){const s=this.#by.get(k);s.delete(id);if(!s.size)this.#by.delete(k)}this.#assets.delete(id);return true}
 affected(patch){if(!Array.isArray(patch)||patch.length>1000000)throw Error("invalid changes");const ids=new Set();for(const p of patch){if(!p||![p.x,p.y].every(Number.isSafeInteger)||!Number.isFinite(p.from)||!Number.isFinite(p.to))throw Error("invalid patch");if(p.from!==p.to)for(const id of this.#by.get(p.x+":"+p.y)??[])ids.add(id)}return [...ids].sort()}
}
