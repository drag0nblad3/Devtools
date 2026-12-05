// Small bounded numeric trait catalog. Caller supplies actual parental traits
// and deterministic RNG. Inheritance is a stylized quantitative trait model.
const validId=id=>typeof id==="string"&&/^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(id);
export function inheritTraits({catalog,parents,rng}){
 if(!Array.isArray(catalog)||!catalog.length||catalog.length>256||!Array.isArray(parents)||parents.length<1||parents.length>2||!rng||typeof rng.next!=="function")throw Error("invalid trait inheritance");
 const seen=new Set(),out={};
 function draw(){const u=rng.next();if(!Number.isFinite(u)||u<0||u>=1)throw Error("invalid random receipt");return u}
 for(const t of [...catalog].sort((a,b)=>String(a?.id)<String(b?.id)?-1:String(a?.id)>String(b?.id)?1:0)){
  if(!t||!validId(t.id)||seen.has(t.id)||![t.min,t.max,t.mutationRate,t.mutationScale].every(Number.isFinite)||t.min>t.max||Math.abs(t.min)>1e9||Math.abs(t.max)>1e9||t.mutationRate<0||t.mutationRate>1||t.mutationScale<0||t.mutationScale>1e9)throw Error("invalid trait");
  seen.add(t.id);const values=parents.map(p=>{const v=p?.[t.id];if(!p||!Object.hasOwn(p,t.id)||!Number.isFinite(v)||v<t.min||v>t.max)throw Error("missing parent trait");return v});
  // Recombination samples one inherited value, then independent bounded mutation.
  let value=values.length===1?values[0]:values[draw()<.5?0:1];
  if(draw()<t.mutationRate)value+=(draw()*2-1)*t.mutationScale;
  Object.defineProperty(out,t.id,{value:Math.max(t.min,Math.min(t.max,value)),enumerable:true,writable:true,configurable:true});
 }
 return out;
}
