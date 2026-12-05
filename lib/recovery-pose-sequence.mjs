// Explicit support-gated authored get-up poses.
export function planRecoverySequence({profile,state,observations,support,clear,dt}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,n=v=>Number.isFinite(v)&&v>=0;
 if(!profile||!id(profile.id)||!Array.isArray(profile.stages)||!profile.stages.length||profile.stages.length>32||!state||state.profile!==profile.id||!Number.isSafeInteger(state.stage)||state.stage<0||state.stage>profile.stages.length||!n(state.elapsed)||!n(state.stable)||!Array.isArray(observations)||observations.length>128||!Array.isArray(support)||!support.every(id)||typeof clear!=="boolean"||!n(dt)||dt<=0||dt>.1)throw Error("invalid recovery sequence");
 const joints=new Map();
 for(const o of observations){if(!id(o?.id)||joints.has(o.id)||![o.angle,o.speed,o.min,o.max,o.maxTorque].every(Number.isFinite)||o.angle< -Math.PI||o.angle>Math.PI||o.min< -Math.PI||o.max>Math.PI||o.min>=o.max||o.maxTorque<0)throw Error("invalid observed joint");joints.set(o.id,o)}
 const seen=new Set();
 for(const s of profile.stages){
  if(!id(s?.id)||seen.has(s.id)||!Array.isArray(s.requires)||!s.requires.every(id)||!n(s.hold)||!n(s.timeout)||s.timeout<=s.hold||!n(s.angleTolerance)||s.angleTolerance===0||!n(s.speedTolerance)||!Array.isArray(s.targets)||!s.targets.length||s.targets.length>128)throw Error("invalid stage");
  seen.add(s.id);const ids=new Set();
  for(const t of s.targets){const o=joints.get(t?.id);if(!o||ids.has(t.id)||!Number.isFinite(t.angle)||t.angle<o.min||t.angle>o.max||!n(t.torque)||t.torque>o.maxTorque||!n(t.kp)||!n(t.kd))throw Error("invalid recovery target");ids.add(t.id)}
 }
 if(state.stage===profile.stages.length)return {status:"complete",state:{...state},commands:[]};
 const stage=profile.stages[state.stage],known=new Set(support);
 if(!clear||!stage.requires.every(k=>known.has(k)))return {status:"blocked",state:{...state,stable:0},commands:[]};
 const elapsed=state.elapsed+dt;
 if(elapsed>stage.timeout)return {status:"timeout",state:{...state,elapsed,stable:0},commands:[]};
 const reached=stage.targets.every(t=>{const o=joints.get(t.id);return Math.abs(o.angle-t.angle)<=stage.angleTolerance&&Math.abs(o.speed)<=stage.speedTolerance});
 const stable=reached?state.stable+dt:0;
 if(reached&&stable>=stage.hold){const next=state.stage+1;return {status:next===profile.stages.length?"complete":"advanced",state:{profile:profile.id,stage:next,elapsed:0,stable:0},commands:[]}}
 return {status:"driving",state:{...state,elapsed,stable},commands:stage.targets.map(t=>({...t}))};
}
