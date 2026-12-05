// Portable reference kernel; see docs/advanced-game-systems.md.
export function compileRuleProgram({facts,operations,rules}){
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),id=x=>typeof x==="string"&&/^[A-Za-z][A-Za-z0-9_.-]{0,79}$/.test(x)&&!["constructor","prototype","__proto__"].includes(x);
 const types=["number","string","boolean"],valid=(v,t)=>typeof v===t&&(t!=="number"||Number.isFinite(v));
 if(!facts||!operations||!Array.isArray(rules)||rules.length>1000)throw Error("invalid program");
 const fs=new Map(Object.entries(facts)),os=new Map(Object.entries(operations));
 for(const [k,t] of fs)if(!id(k)||!types.includes(t))throw Error("invalid fact declaration");
 for(const [k,s] of os){if(!id(k)||!s||typeof s!=="object"||Array.isArray(s))throw Error("invalid operation");for(const [a,t] of Object.entries(s))if(!id(a)||!types.includes(t))throw Error("invalid argument declaration")}
 let nodes=0;const dependencies=new Set();
 function expression(e,depth=0){
  if(++nodes>20000||depth>32||!e||typeof e!=="object"||Array.isArray(e))throw Error("invalid expression");
  if(own(e,"literal")){const v=e.literal,t=typeof v;if(!types.includes(t)||!valid(v,t))throw Error("invalid literal");return {type:t,read:()=>v}}
  if(own(e,"fact")){const k=e.fact,t=fs.get(k);if(!t)throw Error("unknown fact "+k);dependencies.add(k);return {type:t,read:c=>c[k]}}
  if(!Array.isArray(e.args))throw Error("invalid operands");const a=e.args.map(x=>expression(x,depth+1)),op=e.op;
  const binary=t=>a.length===2&&a.every(x=>x.type===t);
  let type,fn;
  if(["add","sub","mul","div","lt","lte","gt","gte"].includes(op)&&binary("number")){type=["lt","lte","gt","gte"].includes(op)?"boolean":"number";fn=(x,y)=>op==="add"?x+y:op==="sub"?x-y:op==="mul"?x*y:op==="div"?x/y:op==="lt"?x<y:op==="lte"?x<=y:op==="gt"?x>y:x>=y}
  else if(["eq","neq"].includes(op)&&a.length===2&&a[0].type===a[1].type){type="boolean";fn=(x,y)=>op==="eq"?x===y:x!==y}
  else if(["and","or"].includes(op)&&a.length>=1&&a.every(x=>x.type==="boolean")){type="boolean";fn=(...v)=>op==="and"?v.every(Boolean):v.some(Boolean)}
  else if(op==="not"&&a.length===1&&a[0].type==="boolean"){type="boolean";fn=x=>!x}
  else throw Error("unsupported or mistyped expression "+op);
  return {type,read:c=>{const v=fn(...a.map(x=>x.read(c)));if(!valid(v,type))throw Error("expression result invalid");return v}}
 }
 const seen=new Set(),compiled=rules.map(r=>{
  if(!r||!id(r.id)||seen.has(r.id)||!id(r.event)||!Number.isSafeInteger(r.priority??0)||!Array.isArray(r.emit)||r.emit.length>128)throw Error("invalid rule");seen.add(r.id);
  const when=expression(r.when??{literal:true});if(when.type!=="boolean")throw Error("nonboolean condition");
  const emit=r.emit.map(o=>{const spec=os.get(o?.op);if(!spec||!o.args||Object.keys(o.args).length!==Object.keys(spec).length)throw Error("unknown operation or wrong arity");const args=Object.entries(spec).map(([k,t])=>{if(!own(o.args,k))throw Error("missing argument");const e=expression(o.args[k]);if(e.type!==t)throw Error("argument type mismatch");return [k,e]});return {op:o.op,args}});
  return {id:r.id,event:r.event,priority:r.priority??0,when,emit};
 }).sort((a,b)=>a.priority-b.priority||(a.id<b.id?-1:a.id>b.id?1:0));
 const required=[...dependencies].sort();
 return Object.freeze({dependencies:Object.freeze(required),evaluate(event,context,{maxIntents=1000}={}){
  if(!id(event)||!context||!Number.isSafeInteger(maxIntents)||maxIntents<0)throw Error("invalid evaluation");
  for(const k of required)if(!own(context,k)||!valid(context[k],fs.get(k)))return {status:"missing_or_invalid_fact",fact:k,intents:[]};
  const intents=[];
  try{for(const r of compiled)if(r.event===event&&r.when.read(context)){if(intents.length+r.emit.length>maxIntents)return {status:"budget",intents:[]};for(const o of r.emit)intents.push({rule:r.id,op:o.op,args:Object.fromEntries(o.args.map(([k,e])=>[k,e.read(context)]))})}}catch(e){return {status:"evaluation_error",message:e.message,intents:[]}}
  return {status:"complete",intents};
 }});
}
