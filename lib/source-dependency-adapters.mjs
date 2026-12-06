// Conservative lexical adapters. Resolve only unique indexed candidates.
// No package installation, config execution, or implicit filesystem access.
export const DEPENDENCY_ADAPTER_VERSION=1;
const parent=p=>p.split("/").slice(0,-1).join("/");
const join=(a,b)=>[a,b].filter(Boolean).join("/");
function normalized(p){
 const out=[];
 for(const part of p.split("/")){if(!part||part===".")continue;if(part===".."){if(!out.length)return null;out.pop();}else out.push(part);}
 return out.join("/");
}
export function extractDependencyHints(path,source){
 const hints=[],seen=new Set();
 const add=(kind,value)=>{const key=kind+":"+value;if(value.length<=512&&!seen.has(key)&&hints.length<1024){seen.add(key);hints.push({kind,value});}};
 if(path.endsWith(".py")){
  // Single-line import statements; ignore comments and aliases, not arbitrary Python expressions.
  for(const line of source.split(/\r?\n/)){
   const from=/^\s*from\s+([.]*[A-Za-z_][\w.]*|[.]+)\s+import\s+(.+)$/.exec(line);
   if(from){
    add("python",from[1]);
    for(const part of from[2].replace(/#.*/,"").replace(/[()]/g,"").split(",")){
     const m=/^\s*([A-Za-z_]\w*)(?:\s+as\s+\w+)?\s*$/.exec(part);
     if(m)add("python-member",from[1]+(from[1].endsWith(".")?"":".")+m[1]);
    }
   }else{
    const im=/^\s*import\s+(.+)$/.exec(line);
    if(im)for(const part of im[1].replace(/#.*/,"").split(",")){
     const m=/^\s*([A-Za-z_][\w.]*)(?:\s+as\s+\w+)?\s*$/.exec(part);
     if(m)add("python",m[1]);
    }
   }
  }
 }else if(/\.(?:gd|gdshader)$/.test(path)){
  for(const line of source.split(/\r?\n/)){
   if(/^\s*#(?!include\b)/.test(line))continue;
   for(const m of line.matchAll(/["']res:\/\/([^"'\r\n]+)["']/g))add("godot",m[1]);
   for(const m of line.matchAll(/\b(?:preload|load)\s*\(\s*["']([^"':\r\n]+)["']/g))add("godot-relative",m[1]);
  }
 }else if(/\.(?:js|jsx|ts|tsx|mts|cts|mjs|cjs)$/.test(path)){
  for(const m of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*|\brequire\s*\(\s*)["']((?:@\/|~\/)[^"'\r\n]+)["']/g))add("alias",m[1]);
 }
 return hints;
}
export function createDependencyResolver(rows){
 const paths=new Set(rows.map(f=>f.path));
 const godotRoots=rows.filter(f=>f.path==="project.godot"||f.path.endsWith("/project.godot")).map(f=>parent(f.path)).sort((a,b)=>b.length-a.length);
 const unique=candidates=>{const matches=[...new Set(candidates.filter(p=>p&&paths.has(p)))];return matches.length===1?matches[0]:null;};
 const jsExtensions=[".ts",".tsx",".js",".jsx",".mjs",".cjs",".mts",".cts"];
 function js(base){
  if(paths.has(base))return base;
  if(/\.(?:js|jsx|mjs|cjs)$/.test(base)){
   const stem=base.replace(/\.[^.]+$/,""), ext=base.endsWith(".mjs")?[".mts"]:base.endsWith(".cjs")?[".cts"]:[".ts",".tsx"];
   return unique(ext.map(e=>stem+e));
  }
  return unique(jsExtensions.flatMap(e=>[base+e,base+"/index"+e]));
 }
 function python(path,value){
  const dots=/^\.+/.exec(value)?.[0].length??0;
  const module=value.slice(dots).replaceAll(".","/");
  const dir=parent(path);
  let roots;
  if(dots){const p=normalized(join(dir,"../".repeat(dots-1)));if(p===null)return null;roots=[p];}
  else roots=["","src"];
  return unique(roots.flatMap(root=>{const base=join(root,module);return [base+".py",join(base,"__init__.py")];}));
 }
 function godot(path,value){
  const root=godotRoots.find(r=>!r||path.startsWith(r+"/"));
  if(root!==undefined){const p=normalized(join(root,value));return p&&paths.has(p)?p:null;}
  return unique([value,join("godot-lab",value)]);
 }
 return function resolveRow(f){
  const dependencies=new Set(),unresolvedHints=[];
  for(const ref of f.rawDependencies??f.dependencies){
   // Legacy Godot guesses are replaced by the root-aware hints below.
   if(f.dependencyHints?.some(h=>h.kind==="godot"&&ref==="godot-lab/"+h.value))continue;
   dependencies.add(/\.(?:js|jsx|ts|tsx|mts|cts|mjs|cjs)$/.test(f.path)?js(ref)??ref:ref);
  }
  for(const h of f.dependencyHints??[]){
   let target=null;
   if(h.kind==="python"||h.kind==="python-member")target=python(f.path,h.value);
   else if(h.kind==="godot")target=godot(f.path,h.value);
   else if(h.kind==="godot-relative"){const p=normalized(join(parent(f.path),h.value));if(paths.has(p))target=p;}
   else if(h.kind==="alias"){
    // A convention, not tsconfig interpretation. Uncertain aliases are reported,
    // not silently treated as confirmed dependencies.
    unresolvedHints.push(h);continue;
   }
   if(target)dependencies.add(target);
   else if(h.kind!=="python-member")unresolvedHints.push(h);
  }
  return {...f,rawDependencies:f.rawDependencies??f.dependencies,dependencies:[...dependencies].sort(),unresolvedHints};
 };
}
