// Ordered lithology rules classify explicit samples. No noise or tectonic dependency.
// Rules are prioritized by caller; stable IDs and explicit fallback.
export function classifyLithology({samples,rules,fallback,maxChecks=10000000}){
 if(!Array.isArray(samples)||samples.length>1000000||!Array.isArray(rules)||rules.length>256||typeof fallback!=="string"||!fallback||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid lithology settings");
 const ids=new Set();
 for(const r of rules){
  if(!r||typeof r.rock!=="string"||!r.rock||typeof r.id!=="string"||!r.id||ids.has(r.id)||!Array.isArray(r.conditions)||r.conditions.length>32)throw Error("invalid lithology rule");
  ids.add(r.id);for(const c of r.conditions)if(!c||typeof c.field!=="string"||!c.field||!Number.isFinite(c.min)||!Number.isFinite(c.max)||c.min>c.max)throw Error("invalid condition");
 }
 for(const s of samples)if(!s||typeof s!=="object"||Array.isArray(s)||Object.values(s).some(v=>!Number.isFinite(v)))throw Error("invalid lithology sample");
 const rocks=[],matches=[];let checks=0;
 for(const s of samples){
  let rock=fallback,match=null;
  for(const r of rules){
   if(checks>=maxChecks)return {status:"budget",rocks,matches,checks,pending:samples.length-rocks.length};checks++;
   if(r.conditions.every(c=>Object.hasOwn(s,c.field)&&s[c.field]>=c.min&&s[c.field]<=c.max)){rock=r.rock;match=r.id;break}
  }
  rocks.push(rock);matches.push(match);
 }
 return {status:"complete",rocks,matches,checks,pending:0};
}
