// Portable reference kernel; see docs/advanced-game-systems.md.
export function chooseCharacterTraits({slots,initial={},roll,maxChecks=20000}){
 if(!Array.isArray(slots)||slots.length>64||typeof roll!=="function"||!initial||!Number.isSafeInteger(maxChecks)||maxChecks<1)throw Error("invalid trait generation");
 const state=new Map(Object.entries(initial)),selected=[],ids=new Set();
 const scalar=v=>typeof v==="boolean"||typeof v==="string"||typeof v==="number"&&Number.isFinite(v);
 if([...state.values()].some(v=>!scalar(v)))throw Error("invalid initial trait");
 for(const s of slots){if(typeof s?.id!=="string"||!s.id||ids.has(s.id)||state.has(s.id)||!Array.isArray(s.choices)||!s.choices.length||s.choices.length>1000)throw Error("invalid trait slot");ids.add(s.id);const choices=new Set();for(const c of s.choices){if(!scalar(c?.value)||choices.has(c.value)||!Number.isSafeInteger(c.weight)||c.weight<0||!c.requires||typeof c.requires!=="object"||Array.isArray(c.requires)||Object.entries(c.requires).some(([k,v])=>!scalar(v)))throw Error("invalid trait option");choices.add(c.value)}}
 let checks=0;
 // Bounded weighted randomized depth-first search; complete assignments only.
 function search(i){if(i===slots.length)return true;const s=slots[i],eligible=[];
  for(const c of s.choices){if(++checks>maxChecks)return false;if(c.weight&&Object.entries(c.requires).every(([k,v])=>state.has(k)&&state.get(k)===v))eligible.push(c)}
  while(eligible.length){if(++checks>maxChecks)return false;const total=eligible.reduce((a,c)=>a+c.weight,0);if(!Number.isSafeInteger(total)||total>4294967296)throw Error("weight overflow");let n=roll(total);if(!Number.isInteger(n)||n<0||n>=total)throw Error("invalid random receipt");let j=0;while(n>=eligible[j].weight)n-=eligible[j++].weight;const c=eligible.splice(j,1)[0];state.set(s.id,c.value);selected.push({slot:s.id,value:c.value});if(search(i+1))return true;selected.pop();state.delete(s.id);if(checks>maxChecks)return false}
  return false
 }
 return search(0)?{status:"complete",traits:Object.fromEntries(state),selected:[...selected],checks}:{status:checks>maxChecks?"budget":"infeasible",traits:null,selected:[],checks:Math.min(checks,maxChecks)};
}
