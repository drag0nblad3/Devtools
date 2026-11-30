// Vein geometry and conserved mineral allocation along explicit fracture edges.
// Independent of the fracture generator; quantities are abstract volume*grade.
export function mineralizeFractures({segments,quantity,radius=.1,grade=1,weights=null}){
 if(!Array.isArray(segments)||segments.length>1000000||!Number.isFinite(quantity)||quantity<0||quantity>1e15||!Number.isFinite(radius)||radius<=0||radius>1e6||!Number.isFinite(grade)||grade<=0||grade>1||weights!==null&&weights.length!==segments.length)throw Error("invalid vein settings");
 const lengths=[],scores=[];let total=0;
 const point=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e9);
 for(let i=0;i<segments.length;i++){
  const s=segments[i],w=weights?.[i]??1;
  if(!s||!point(s.from)||!point(s.to)||!Number.isFinite(w)||w<0||w>1e9)throw Error("invalid vein edge");
  const length=Math.hypot(...s.to.map((v,j)=>v-s.from[j]));if(length<=0)throw Error("zero vein length");
  lengths.push(length);const score=length*w;scores.push(score);total+=score;
 }
 if(total===0||quantity===0)return {veins:[],allocated:0,unallocated:quantity};
 // Radius caps the assigned material per edge. Allocation is proportional to
 // length and affinity, without redistributing unused capacity.
 const veins=[];let allocated=0;
 for(let i=0;i<segments.length;i++){
  const capacity=Math.PI*radius*radius*lengths[i]*grade;
  const amount=Math.min(capacity,quantity*scores[i]/total,Math.max(0,quantity-allocated));
  if(amount===0)continue;
  const actualRadius=Math.sqrt(amount/(Math.PI*lengths[i]*grade));
  veins.push({edge:i,from:segments[i].from.slice(),to:segments[i].to.slice(),radius:actualRadius,grade,quantity:amount});
  allocated+=amount;
 }
 return {veins,allocated,unallocated:Math.max(0,quantity-allocated)};
}
