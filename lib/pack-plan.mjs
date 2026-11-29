export function safePath(p){
 if(typeof p!=="string"||p.length>240||p.startsWith("/")||p.includes("\\")||p.split("/").some(s=>!s||s==="."||s===".."||! /^[A-Za-z0-9][A-Za-z0-9_.-]{0,100}$/.test(s)||s.endsWith(".")||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(s)))throw Error("unsafe relative path: "+p);
 return p;
}

export function packPlan(spec){
 if(typeof spec.name!=="string"||! /^[a-z][a-z0-9_-]{0,63}$/.test(spec.name)||!Array.isArray(spec.files)||!spec.files.length||spec.files.length>2048)throw Error("invalid pack specification");
 const files=spec.files.map(f=>({source:safePath(f.source),target:safePath(f.target??f.source)})).sort((a,b)=>a.target<b.target?-1:a.target>b.target?1:0);
 const targets=new Set(),dirs=new Map();
 for(const f of files){
   const key=f.target.toLowerCase();
   if(key==="pack.json"||targets.has(key)||dirs.has(key))throw Error("target collision: "+f.target);
   const bits=f.target.split("/");
   for(let i=1;i<bits.length;i++){
     const prefix=bits.slice(0,i).join("/"),k=prefix.toLowerCase();
     if(targets.has(k)||(dirs.has(k)&&dirs.get(k)!==prefix))throw Error("directory collision: "+prefix);
     dirs.set(k,prefix);
   }
   targets.add(key);
 }
 return {name:spec.name,files};
}
