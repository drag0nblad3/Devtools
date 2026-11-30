// Explicit, bounded fracture branching. Coordinates use x,y,z; caller
// supplies initial stress directions, growth preferences and rock resistance.
export function growFractures({seeds,bounds,step=1,maxSegments=1000,maxDepth=20,branchChance=.15,turn=.3,seed=1,resistance=()=>0}){
 if(!Array.isArray(seeds)||seeds.length>10000||!Array.isArray(bounds)||bounds.length!==2||bounds.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v)||Math.abs(v)>1e9))||bounds[0].some((v,i)=>v>=bounds[1][i])||!Number.isFinite(step)||step<=0||step>1e6||!Number.isInteger(maxSegments)||maxSegments<0||maxSegments>1000000||!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>10000||!Number.isFinite(branchChance)||branchChance<0||branchChance>1||!Number.isFinite(turn)||turn<0||turn>1||!Number.isSafeInteger(seed)||typeof resistance!=="function")throw Error("invalid fracture settings");
 const vec=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e9);
 const inside=p=>p.every((v,i)=>v>=bounds[0][i]&&v<=bounds[1][i]);
 const norm=d=>{const l=Math.hypot(...d);if(l<=1e-9)throw Error("zero fracture direction");return d.map(x=>x/l)};
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const queue=seeds.map((s,i)=>{if(!s||!vec(s.point)||!vec(s.direction)||!inside(s.point)||!Number.isFinite(s.energy)||s.energy<=0||s.energy>1e9)throw Error("invalid fracture seed");return {point:s.point.slice(),direction:norm(s.direction),energy:s.energy,depth:0,parent:-1,root:i}});
 const segments=[];let visited=0,stopped=0;
 for(let head=0;head<queue.length;head++){
  if(segments.length>=maxSegments)return {status:"budget",segments,visited,stopped,pending:queue.length-head};
  const t=queue[head];visited++;
  const end=t.point.map((v,i)=>v+t.direction[i]*step);
  if(!inside(end)||t.depth>=maxDepth){stopped++;continue}
  const r=resistance(end.slice());if(!Number.isFinite(r)||r<0||r>1e9)throw Error("invalid resistance");
  const energy=t.energy-step*(1+r);if(energy<0){stopped++;continue}
  const id=segments.length;segments.push({id,from:t.point,to:end,parent:t.parent,root:t.root,energy});
  if(energy===0||t.depth+1>=maxDepth)continue;
  const direction=()=>norm(t.direction.map(v=>v+(rand()*2-1)*turn));
  const branch=rand()<branchChance;
  const child={point:end,depth:t.depth+1,parent:id,root:t.root};
  queue.push({...child,direction:direction(),energy:branch?energy*.65:energy});
  if(branch)queue.push({...child,direction:direction(),energy:energy*.35});
 }
 return {status:"complete",segments,visited,stopped,pending:0};
}
