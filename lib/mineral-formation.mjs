// Formation rules over explicit geological conditions, independent of terrain
// backend. Candidate IDs and resource IDs control independent random draws.
const hash=(s,key)=>{let h=(s>>>0)^Math.imul(Math.floor(s/4294967296),0x9e3779b1);for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296};
export function formDeposits({seed=1,sites,rules,maxChecks=1000000,maxDeposits=100000}){
 if(!Number.isSafeInteger(seed)||!Array.isArray(sites)||sites.length>1000000||!Array.isArray(rules)||rules.length>256||!Number.isSafeInteger(maxChecks)||maxChecks<0||!Number.isSafeInteger(maxDeposits)||maxDeposits<0)throw Error("invalid formation settings");
 const id=v=>typeof v==="string"&&v.length>0&&v.length<=128;
 const range=a=>Array.isArray(a)&&a.length===2&&a.every(v=>Number.isFinite(v)&&v>=0&&v<=1e12)&&a[0]<=a[1];
 const siteIds=new Set(),ruleIds=new Set();
 for(const s of sites){
  if(!s||!id(s.id)||siteIds.has(s.id)||!Array.isArray(s.at)||s.at.length!==3||s.at.some(v=>!Number.isFinite(v)||Math.abs(v)>1e9)||!s.fields||typeof s.fields!=="object"||Array.isArray(s.fields)||Object.values(s.fields).some(v=>!Number.isFinite(v))||!id(s.rock))throw Error("invalid deposit site");
  siteIds.add(s.id);
 }
 for(const r of rules){
  if(!r||!id(r.id)||ruleIds.has(r.id)||!id(r.resource)||!Number.isFinite(r.chance)||r.chance<0||r.chance>1||!range(r.grade)||r.grade[1]>1||!range(r.volume)||r.volume[0]<=0||!Array.isArray(r.conditions)||r.conditions.length>32||!Array.isArray(r.rocks??[])||(r.rocks??[]).some(v=>!id(v)))throw Error("invalid formation rule");
  for(const c of r.conditions)if(!c||!id(c.field)||!Number.isFinite(c.min)||!Number.isFinite(c.max)||c.min>c.max)throw Error("invalid formation condition");
  ruleIds.add(r.id);
 }
 const deposits=[];let checks=0,eligible=0;
 const ordered=[...sites].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),catalog=[...rules].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 for(const s of ordered)for(const r of catalog){
  if(checks>=maxChecks)return {status:"budget",deposits,checks,eligible,reason:"checks"};checks++;
  if(r.rocks?.length&&!r.rocks.includes(s.rock)||r.conditions.some(c=>!Object.hasOwn(s.fields,c.field)||s.fields[c.field]<c.min||s.fields[c.field]>c.max))continue;
  eligible++;
  const key=JSON.stringify([s.id,r.id]);if(hash(seed,key+"chance")>=r.chance)continue;
  if(deposits.length>=maxDeposits)return {status:"budget",deposits,checks,eligible,reason:"deposits"};
  const grade=r.grade[0]+(r.grade[1]-r.grade[0])*hash(seed,key+"grade"),volume=r.volume[0]+(r.volume[1]-r.volume[0])*hash(seed,key+"volume");
  deposits.push({id:key,site:s.id,rule:r.id,resource:r.resource,at:s.at.slice(),rock:s.rock,grade,volume,quantity:grade*volume});
 }
 return {status:"complete",deposits,checks,eligible};
}
