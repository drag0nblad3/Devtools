// Collect explicit asset verification evidence. Missing or incompatible
// results cannot be treated as passes. All settings/revisions are caller-owned.
export function gateAssetRelease({assets,evidence,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(assets)||assets.length>100000||!Array.isArray(evidence)||evidence.length>1000000||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid asset gate");
 const map=new Map(),ids=new Set(),results=[];let checks=0;
 for(const e of evidence){if(!e||!t(e.asset)||!t(e.check)||!t(e.revision)||!t(e.settings)||!["pass","fail","incomplete"].includes(e.status))throw Error("invalid evidence");const key=JSON.stringify([e.asset,e.check]);if(map.has(key))throw Error("duplicate evidence");map.set(key,e)}
 for(const a of assets){if(!a||!t(a.id)||ids.has(a.id)||!t(a.revision)||!Array.isArray(a.requires)||!a.requires.length||a.requires.length>1000)throw Error("invalid asset");ids.add(a.id);const seen=new Set(),rows=[];
  for(const c of a.requires){if(!c||!t(c.id)||seen.has(c.id)||!t(c.settings))throw Error("invalid required check");seen.add(c.id);if(checks>=maxChecks)return {status:"budget",ok:false,assets:[],checks};checks++;const e=map.get(JSON.stringify([a.id,c.id])),status=!e?"missing":e.revision!==a.revision||e.settings!==c.settings?"incompatible":e.status;rows.push({id:c.id,status})}
  results.push({id:a.id,ok:rows.every(r=>r.status==="pass"),checks:rows})
 }
 return {status:"complete",ok:results.every(a=>a.ok),assets:results,checks};
}
