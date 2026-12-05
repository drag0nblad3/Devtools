// See docs/articulated-locomotion.md.
export function advanceLocomotionRecovery({state,observation,dt,config}){
 const modes=["walking","climbing","falling","down","rising"],n=x=>Number.isFinite(x)&&x>=0;
 if(!state||!modes.includes(state.mode)||!n(state.stableTime)||!n(state.elapsed)||!Number.isSafeInteger(state.revision)||state.revision<0||state.revision>=Number.MAX_SAFE_INTEGER||!n(dt)||dt<=0||dt>.1||!observation||!n(observation.tilt)||observation.tilt>Math.PI||!n(observation.speed)||!n(observation.angularSpeed)||!["walk","climb","stop"].includes(observation.request)||["support","grounded","riseClear","risePoseReached","climbAuthorized"].some(k=>typeof observation[k]!=="boolean")||!config||["fallTilt","uprightTilt","downSpeed","downAngularSpeed","settleTime","riseTime","riseTimeout"].some(k=>!n(config[k]))||config.uprightTilt>=config.fallTilt||config.fallTilt>Math.PI||config.riseTimeout<config.riseTime)throw Error("invalid recovery input");
 let mode=state.mode,stableTime=state.stableTime,elapsed=state.elapsed+dt,reason="hold";
 const resting=observation.grounded&&observation.speed<=config.downSpeed&&observation.angularSpeed<=config.downAngularSpeed;
 const upright=observation.tilt<=config.uprightTilt&&observation.support&&resting;
 const transition=(next,why)=>{mode=next;reason=why;stableTime=0;elapsed=0};
 if(mode==="walking"||mode==="climbing"){
  if(!observation.support||observation.tilt>=config.fallTilt)transition("falling","lost_balance");
  else if(mode==="climbing"&&(!observation.climbAuthorized||observation.request!=="climb"))transition(observation.grounded?"walking":"falling","detach");
  else if(mode==="walking"&&observation.request==="climb"&&observation.climbAuthorized)transition("climbing","authorized_grip");
 }else if(mode==="falling"){
  stableTime=resting?stableTime+dt:0;
  if(resting&&stableTime>=config.settleTime)transition(upright?"walking":"down","settled");
 }else if(mode==="down"){
  stableTime=resting?stableTime+dt:0;
  if(resting&&stableTime>=config.settleTime&&observation.support&&observation.riseClear)transition("rising","clear_supported_rise");
 }else{
  if(!observation.support||!observation.riseClear||elapsed>config.riseTimeout)transition(observation.grounded?"down":"falling","rise_aborted");
  else if(upright&&observation.risePoseReached&&elapsed>=config.riseTime)transition("walking","recovered");
 }
 return {state:{mode,stableTime,elapsed,revision:state.revision+1},reason,command:{enableGait:mode==="walking"||mode==="climbing",enableRise:mode==="rising",relax:mode==="falling"||mode==="down"}};
}
