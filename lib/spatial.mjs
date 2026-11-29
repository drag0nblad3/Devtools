export class SpatialHash{
 constructor(cellSize=4){if(!Number.isFinite(cellSize)||cellSize<=0)throw Error("invalid cell size");this.size=cellSize;this.cells=new Map();this.items=new Map()}
 key(x,y){return x+":"+y}
 box(x,y,r){if(![x,y,r].every(Number.isFinite)||r<0)throw Error("invalid coordinates");const a=Math.floor((x-r)/this.size),b=Math.floor((x+r)/this.size),c=Math.floor((y-r)/this.size),d=Math.floor((y+r)/this.size);if(![a,b,c,d].every(Number.isSafeInteger)||(b-a+1)*(d-c+1)>100000)throw Error("query too large");return [a,b,c,d]}
 put(id,x,y){const [a,,c]=this.box(x,y,0);const k=this.key(a,c),prev=this.items.get(id);if(prev&&prev.k!==k)this.remove(id);if(!this.cells.has(k))this.cells.set(k,new Set());this.cells.get(k).add(id);this.items.set(id,{id,x,y,k});return this}
 remove(id){const p=this.items.get(id);if(!p)return false;const bucket=this.cells.get(p.k);bucket.delete(id);if(!bucket.size)this.cells.delete(p.k);this.items.delete(id);return true}
 radius(x,y,r){const [a,b,c,d]=this.box(x,y,r),hits=[];let examined=0;for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)for(const id of this.cells.get(this.key(i,j))??[]){examined++;const p=this.items.get(id),distance=Math.hypot(p.x-x,p.y-y);if(distance<=r)hits.push({id,distance,x:p.x,y:p.y})}return {hits,examined,cells:(b-a+1)*(d-c+1)}}
}

export class LRU{
 constructor(capacity=128){if(!Number.isSafeInteger(capacity)||capacity<1)throw Error("invalid capacity");this.capacity=capacity;this.map=new Map();this.hits=0;this.misses=0}
 get(key){if(!this.map.has(key)){this.misses++;return undefined}const v=this.map.get(key);this.map.delete(key);this.map.set(key,v);this.hits++;return v}
 set(key,value){if(value===undefined)throw Error("undefined is reserved for misses");this.map.delete(key);this.map.set(key,value);if(this.map.size>this.capacity)this.map.delete(this.map.keys().next().value);return value}
 clear(){this.map.clear()}
}

export function schedule(tasks,budget){
 if(!Array.isArray(tasks)||!Number.isInteger(budget)||budget<1)throw Error("invalid schedule");
 let work=0;
 // Each task returns used work units and completion; no hidden asynchronous execution.
 const queue=tasks.slice();
 while(queue.length&&work<budget){
   const task=queue.shift(),r=task.step(1);
   if(!r||r.used!==1||typeof r.done!=="boolean")throw Error("task must account for one work unit");
   work++;if(!r.done)queue.push(task);
 }
 return {work,pending:queue};
}
