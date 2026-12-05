// See docs/advanced-game-systems-stage7.md.
export function enumerateContactPoses({limbs,options,minimumSupport,maxPoses=2000,maxChecks=100000}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(limbs)||!limbs.length||limbs.length>16||!Array.isArray(options)||options.length>10000||!u(minimumSupport)||!u(maxPoses)||maxPoses>2000||!u(maxChecks))throw Error("invalid contact candidates");
 const by=new Map();for(const l of limbs){if(!id(l?.id)||by.has(l.id)||typeof l.support!=="boolean")throw Error("invalid limb");by.set(l.id,[])}
 const seen=new Set();for(const o of options){if(!by.has(o?.limb)||o.anchor!==null&&!id(o.anchor)||!Number.isFinite(o.cost)||o.cost<0)throw Error("invalid option");const k=JSON.stringify([o.limb,o.anchor]);if(seen.has(k))throw Error("duplicate option");seen.add(k);by.get(o.limb).push(o)}
 const ordered=[...limbs].sort((a,b)=>a.id<b.id?-1:1);
 if(minimumSupport>ordered.filter(l=>l.support).length)throw Error("invalid support count");
 for(const a of by.values())a.sort((x,y)=>x.anchor===y.anchor?0:x.anchor===null?-1:y.anchor===null?1:x.anchor<y.anchor?-1:1);
 const used=new Set(),path=[],poses=[];let checks=0,status="complete";
 function walk(i,support,cost){
  if(++checks>maxChecks){status="budget";return}
  if(support+ordered.length-i<minimumSupport)return;
  if(i===ordered.length){if(support>=minimumSupport){if(poses.length>=maxPoses){status="pose_limit";return}poses.push({id:"pose-"+poses.length,cost,contacts:path.map(c=>({...c}))})}return}
  const l=ordered[i];
  for(const o of by.get(l.id)){if(++checks>maxChecks){status="budget";return}if(o.anchor!==null&&used.has(o.anchor))continue;const next=cost+o.cost;if(!Number.isFinite(next))throw Error("cost overflow");if(o.anchor!==null)used.add(o.anchor);path.push({limb:l.id,anchor:o.anchor});walk(i+1,support+(l.support&&o.anchor!==null?1:0),next);path.pop();if(o.anchor!==null)used.delete(o.anchor);if(status!=="complete")return}
 }
 walk(0,0,0);return {status:status==="complete"&&!poses.length?"infeasible":status,poses:status==="complete"?poses:[],checks:Math.min(checks,maxChecks)};
}
