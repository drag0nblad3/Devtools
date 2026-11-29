export function summarize(samples){
 if(!Array.isArray(samples)||!samples.length||samples.some(x=>!Number.isFinite(x)||x<0))throw Error("invalid samples");
 const sorted=[...samples].sort((a,b)=>a-b),q=p=>sorted[Math.max(0,Math.ceil(p*sorted.length)-1)];
 return {count:sorted.length,min:sorted[0],mean:sorted.reduce((s,v)=>s+v,0)/sorted.length,p50:q(.5),p95:q(.95),p99:q(.99),max:sorted.at(-1)};
}

export function compareProbe(a,b){
 const keys=["case","renderer","width","height","seed","camera","samples","warmup"];
 if(keys.some(k=>a[k]===undefined||b[k]===undefined||JSON.stringify(a[k])!==JSON.stringify(b[k])))throw Error("incompatible probe conditions");
 const metrics=["mesh_nodes","surfaces","triangles","draw_calls","render_objects","render_primitives","frame_ms_p50","frame_ms_p95","frame_ms_p99"];
 const changes={};for(const k of metrics){if(!Number.isFinite(a.metrics?.[k])||!Number.isFinite(b.metrics?.[k])||a.metrics[k]<0||b.metrics[k]<0)throw Error("invalid metric "+k);changes[k]={before:a.metrics[k],after:b.metrics[k],delta:b.metrics[k]-a.metrics[k],percent:a.metrics[k]===0?null:100*(b.metrics[k]-a.metrics[k])/a.metrics[k]}}
 return {case:a.case,changes,note:"Frame pacing is runner-specific. Compare on the same hardware and engine; matching metadata does not prove identical devices."};
}
