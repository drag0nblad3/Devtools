export function plan(name) {
 const common=[{id:"import",args:["--headless","--import"],timeout:180000}];
 if(name==="Frostgame"||name==="BtechMobile") return [...common,{id:"tests",args:["--headless","-s","tests/run_tests.gd"],timeout:300000,requiredFile:"tests/run_tests.gd"},{id:"smoke",args:["--headless","--quit-after","60"],timeout:120000}];
 if(name==="Sporelike")return [...common,{id:"smoke",args:["--headless","--fixed-fps","60","--quit-after","900","--","--smoke"],timeout:180000,marker:"smoke: generation",minimum:3}];
 throw Error("Unsupported project: "+name);
}

export function assess(step,log,code,failed=false) {
 const errors=log.split(/\r?\n/).filter(l=>/SCRIPT ERROR|Parse Error|^\s*ERROR\b/.test(l)&&!(/^\s*ERROR\b/.test(l)&&/resources still in use at exit/i.test(l)));
 const markers=step.marker?log.split(/\r?\n/).filter(l=>l.includes(step.marker)).length:0;
 return {ok:!failed&&code===0&&errors.length===0&&(!step.marker||markers>=step.minimum),code,errors:errors.slice(0,10),markers};
}

export function renderRows(log) {
 const rows=[];
 for(const line of log.split(/\r?\n/)){
 const m=line.match(/^\s*render_stats\s+(.+)$/);if(!m)continue;
 const row={};
 for(const token of m[1].trim().split(/\s+/)){
 const x=token.match(/^([a-z_]+)=([0-9]+(?:\.[0-9]+)?)(k|ms)?$/);
 if(x)row[x[1]]=Number(x[2])*(x[3]==="k"?1000:1);
 }
 if(!["mode","draws","prims","objects"].every(k=>Number.isFinite(row[k])))throw Error("Incomplete render_stats row");
 rows.push(row);
 }
 return rows;
}

export function compare(before,after) {
 if(before.mode!==after.mode)throw Error("Graphics modes differ");
 const keys=["draws","prims","objects","meshes","multimeshes","lights","particles","processing_nodes"];
 return Object.fromEntries(keys.filter(k=>Number.isFinite(before[k])&&Number.isFinite(after[k])).map(k=>[k,{before:before[k],after:after[k],delta:after[k]-before[k],percent:before[k]===0?null:100*(after[k]-before[k])/before[k]}]));
}

export function voxelRows(log){
 const rows={};let expected=null;
 for(const l of log.split(/\r?\n/)){
 if(l.startsWith("VOXEL_COUNT|")){
 const parts=l.split("|"),id=parts[1],voxels=Number(parts[3]),detail=Number(parts[4]),pitch=Number(parts[5]);
 if(parts.length!==6||!id||Object.hasOwn(rows,id)||!Number.isSafeInteger(voxels)||voxels<=0||!Number.isSafeInteger(detail)||detail<0||!Number.isFinite(pitch)||pitch<=0)throw Error("Invalid voxel record: "+l);
 Object.defineProperty(rows,id,{value:{name:parts[2],voxels,detail,pitch},enumerable:true});
 }else if(l.startsWith("VOXEL_COUNT_COMPLETE|")){
 if(expected!==null)throw Error("Duplicate completion marker");expected=Number(l.split("|")[1]);
 }}
 if(!Number.isSafeInteger(expected)||expected<=0||expected!==Object.keys(rows).length)throw Error("Incomplete voxel report");
 return rows;
}
