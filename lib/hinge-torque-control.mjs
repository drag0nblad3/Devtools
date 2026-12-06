// See docs/articulated-locomotion.md.
export function planHingeTorque({angle,relativeSpeed,target,min,max,maxTorque,kp,kd,limitGain=kp}){
 if(![angle,relativeSpeed,target,min,max,maxTorque,kp,kd,limitGain].every(Number.isFinite)||min>=max||min< -Math.PI||max>Math.PI||angle< -Math.PI||angle>Math.PI||maxTorque<0||kp<0||kd<0||limitGain<0)throw Error("invalid hinge control");
 const goal=Math.max(min,Math.min(max,target));let torque=kp*(goal-angle)-kd*relativeSpeed;
 if(angle<=min)torque=Math.max(0,torque,limitGain*(min-angle)-kd*Math.min(relativeSpeed,0));
 if(angle>=max)torque=Math.min(0,torque,limitGain*(max-angle)-kd*Math.max(relativeSpeed,0));
 torque=Math.max(-maxTorque,Math.min(maxTorque,torque));
 return {target:goal,torque,limited:goal!==target||Math.abs(torque)===maxTorque||angle<=min||angle>=max};
}
