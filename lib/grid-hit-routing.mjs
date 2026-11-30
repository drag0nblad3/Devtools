// Z-ordered rectangular hit testing over explicitly visible enabled controls.
// Modal group ownership prevents input leaking to underlying panels.
export function routePanelHits({controls,points,modal=null,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0,n=Number.isFinite;
 if(!Array.isArray(controls)||controls.length>100000||!Array.isArray(points)||points.length>100000||modal!==null&&!t(modal)||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid hit routing");
 const ids=new Set(),rows=[];for(const c of controls){if(!c||!t(c.id)||ids.has(c.id)||!t(c.group)||![c.x,c.y,c.width,c.height,c.z].every(n)||c.width<0||c.height<0||!n(c.x+c.width)||!n(c.y+c.height)||typeof c.enabled!=="boolean"||typeof c.visible!=="boolean")throw Error("invalid control");ids.add(c.id);if(c.enabled&&c.visible&&(modal===null||c.group===modal))rows.push(c)}
 rows.sort((a,b)=>b.z-a.z||(a.id<b.id?-1:1));const hits=[];let checks=0;
 for(const p of points){if(!p||!n(p.x)||!n(p.y))throw Error("invalid point");let hit=null;for(const c of rows){if(checks>=maxChecks)return {status:"budget",hits,checks};checks++;if(p.x>=c.x&&p.x<c.x+c.width&&p.y>=c.y&&p.y<c.y+c.height){hit=c.id;break}}hits.push(hit)}
 return {status:"complete",hits,checks};
}
