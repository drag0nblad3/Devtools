// Export indexed triangular geometry as portable OBJ text. Validate finite
// positions and index bounds; topology/self-intersections need separate audit.
export function exportMeshOBJ({positions,indices,name="mesh"}){
 if(typeof name!=="string"||!/^[A-Za-z0-9_-]{1,100}$/.test(name)||!Array.isArray(positions)||positions.length>200000||!Array.isArray(indices)||indices.length>400000)throw Error("invalid OBJ mesh");
 const lines=["o "+name];for(const p of positions){if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw Error("invalid vertex");lines.push("v "+p.join(" "))}
 for(const f of indices){if(!Array.isArray(f)||f.length!==3||new Set(f).size!==3||!f.every(i=>Number.isSafeInteger(i)&&i>=0&&i<positions.length))throw Error("invalid triangle");lines.push("f "+f.map(i=>i+1).join(" "))}
 return lines.join("\n")+"\n";
}
