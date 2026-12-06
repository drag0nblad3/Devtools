// Explicit, compact user-managed snapshots. No repository source or paths saved.
export function projectSnapshot(index,health,maintenance,thresholds,capturedAt=null){
 const label=String(index.label||"Imported index").slice(0,200);
 return {version:1,label,capturedAt,revision:typeof index.revision==="string"?index.revision.slice(0,100):null,dirty:index.dirty??null,
  complete:index.complete,thresholds:{...thresholds},indexed:health.summary.indexed,code:health.summary.code,lines:health.summary.lines,
  flagged:health.summary.flagged,cyclic:health.summary.cyclic,edges:health.summary.edges,omitted:health.summary.omitted,
  metadataFiles:maintenance.metadataFiles,regionCandidates:maintenance.hotRegionCount,cloneGroups:maintenance.cloneGroups.length};
}
export function validatePortfolio(data){
 if(data?.version!==1||!Array.isArray(data.snapshots)||data.snapshots.length>100)throw Error("Expected Atlas portfolio JSON (up to 100 snapshots)");
 const snapshots=data.snapshots.map(s=>{
  if(s?.version!==1||typeof s.label!=="string"||!s.label.trim()||s.label.length>200||
    !(s.revision===null||typeof s.revision==="string"&&s.revision.length<=100)||![true,false,null].includes(s.dirty)||
    typeof s.complete!=="boolean"||!(s.capturedAt==null||Number.isSafeInteger(s.capturedAt)&&s.capturedAt>=0&&s.capturedAt<=8640000000000000)||!["large","fanOut","fanIn"].every(k=>Number.isSafeInteger(s.thresholds?.[k])&&s.thresholds[k]>0)||
    !["indexed","code","lines","flagged","cyclic","edges","omitted","metadataFiles","regionCandidates","cloneGroups"].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)||
    s.flagged>s.code||s.cyclic>s.code||s.code>s.indexed||s.metadataFiles>s.code)throw Error("Malformed portfolio snapshot");
  return {version:1,label:s.label,capturedAt:s.capturedAt??null,revision:s.revision,dirty:s.dirty,complete:s.complete,thresholds:{large:s.thresholds.large,fanOut:s.thresholds.fanOut,fanIn:s.thresholds.fanIn},
   indexed:s.indexed,code:s.code,lines:s.lines,flagged:s.flagged,cyclic:s.cyclic,edges:s.edges,omitted:s.omitted,
   metadataFiles:s.metadataFiles,regionCandidates:s.regionCandidates,cloneGroups:s.cloneGroups};
 });
 return {version:1,snapshots};
}
export function saveProjectSnapshot(portfolio,snapshot){
 const {snapshots}=validatePortfolio(portfolio);
 const next=validatePortfolio({version:1,snapshots:[snapshot]}).snapshots[0];
 // Only immutable known revisions are safe to identify automatically.
 const same=s=>next.revision!==null&&next.dirty===false&&s.dirty===false&&s.label===next.label&&s.revision===next.revision;
 return validatePortfolio({version:1,snapshots:[next,...snapshots.filter(s=>!same(s))].slice(0,100)});
}
export function comparePortfolio(portfolio){
 const {snapshots}=validatePortfolio(portfolio);
 const thresholds=s=>[s.thresholds.large,s.thresholds.fanOut,s.thresholds.fanIn].join("/");
 return {sameThresholds:new Set(snapshots.map(thresholds)).size<=1,completeScopes:snapshots.every(s=>s.complete),
  rows:snapshots.map((s,i)=>({...s,position:i,flaggedPer100:s.code?100*s.flagged/s.code:null})).sort((a,b)=>a.label.localeCompare(b.label)||a.position-b.position)};
}

 // Preserve capture order; do not infer commit chronology or ancestry from a SHA.
export function portfolioTrends(portfolio){
 const {snapshots}=validatePortfolio(portfolio),groups=new Map();
 const thresholdKey=s=>[s.thresholds.large,s.thresholds.fanOut,s.thresholds.fanIn].join("/");
 const rate=s=>s.code?100*s.flagged/s.code:null;
 for(const s of [...snapshots].reverse()){
  const group=groups.get(s.label)??[],p=group.at(-1);
  const comparable=Boolean(p&&p.complete&&s.complete&&p.dirty===false&&s.dirty===false&&p.revision&&s.revision&&thresholdKey(p)===thresholdKey(s));
  group.push({...s,flaggedPer100:rate(s),comparableToPrevious:comparable,
   delta:comparable?{lines:s.lines-p.lines,code:s.code-p.code,cyclic:s.cyclic-p.cyclic,flaggedPer100:rate(s)==null||rate(p)==null?null:rate(s)-rate(p)}:null});
  groups.set(s.label,group);
 }
 return [...groups].map(([label,points])=>({label,points})).sort((a,b)=>a.label.localeCompare(b.label));
}
