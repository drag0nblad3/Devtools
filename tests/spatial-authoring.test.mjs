import { test } from 'node:test';
import assert from 'node:assert/strict';
import { squaredDistanceField } from '../lib/distance-field.mjs';
import { traceCellBoundaries } from '../lib/cell-boundaries.mjs';
import { labelGridRegions } from '../lib/grid-regions.mjs';

test('exact clearance matches brute force on 1120 small grids', () => {
  for(let w=1;w<=8;w++) for(let h=1;h<=7;h++) for(let seed=0;seed<20;seed++){
    const mask=Array.from({length:w*h},(_,i)=>((i*31+seed*17+i*i*7)%23)<seed%8?1:0);
    const result=squaredDistanceField(w,h,mask);
    for(let i=0;i<result.length;i++){
      let best=Infinity;
      for(let j=0;j<mask.length;j++) if(mask[j]) best=Math.min(best,(i%w-j%w)**2+(Math.floor(i/w)-Math.floor(j/w))**2);
      assert.equal(result[i],best);
    }
  }
});
test('large clearance grid with one off-center source',()=>{
  const w=512,h=384,mask=new Uint8Array(w*h);mask[73*w+29]=1;
  const result=squaredDistanceField(w,h,mask);
  for(let i=0;i<result.length;i++) assert.equal(result[i],(i%w-29)**2+(Math.floor(i/w)-73)**2);
});
test('boundary area and perimeter exhaustive on 3 by 3 grids',()=>{
  for(let bits=0;bits<512;bits++){
    const mask=Array.from({length:9},(_,i)=>(bits>>i)&1),loops=traceCellBoundaries(3,3,mask);
    let perimeter=0,area=0;
    for(let i=0;i<9;i++)if(mask[i]){
      area++;const x=i%3,y=Math.floor(i/3);
      perimeter+=4-(x>0?mask[i-1]:0)-(x<2?mask[i+1]:0)-(y>0?mask[i-3]:0)-(y<2?mask[i+3]:0);
    }
    assert.equal(loops.reduce((a,l)=>a+l.signedArea,0),area);
    assert.equal(loops.reduce((a,l)=>a+l.vertices.length,0),perimeter);
    for(const loop of loops)for(let i=0;i<loop.vertices.length;i++){
      const a=loop.vertices[i],b=loop.vertices[(i+1)%loop.vertices.length];
      assert.equal(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]),1);
    }
  }
});
test('boundary holes and diagonal contacts',()=>{
  const ring=traceCellBoundaries(3,3,[1,1,1,1,0,1,1,1,1]);
  assert.deepEqual(ring.map(l=>[l.signedArea,l.hole]),[[9,false],[-1,true]]);
  assert.equal(traceCellBoundaries(2,2,[1,0,0,1]).length,2);
  assert.deepEqual(traceCellBoundaries(1,1,[0]),[]);
});
test('region labels, categories and shared borders exhaustive',()=>{
  for(let bits=0;bits<512;bits++){
    const v=Array.from({length:9},(_,i)=>(bits>>i)&1),o=labelGridRegions(3,3,v);
    assert.equal(o.regions.reduce((a,r)=>a+r.size,0),9);
    assert.equal(o.regions.reduce((a,r)=>a+r.perimeter,0),12+2*o.borders.reduce((a,e)=>a+e.length,0));
    for(let i=0;i<9;i++){
      assert.equal(o.regions[o.labels[i]].category,v[i]);
      // Independent flood fill from each cell, exact membership oracle.
      const seen=new Set([i]),queue=[i];
      for(let j=0;j<queue.length;j++){
        const k=queue[j],x=k%3,y=Math.floor(k/3);
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const nx=x+dx,ny=y+dy,n=ny*3+nx;
          if(nx>=0&&nx<3&&ny>=0&&ny<3&&v[n]===v[i]&&!seen.has(n)){seen.add(n);queue.push(n);}
        }
      }
      for(let j=0;j<9;j++)assert.equal(o.labels[i]===o.labels[j],seen.has(j));
    }
  }
});
test('independent modules compose without modifying supplied raster',()=>{
  const cells=new Uint8Array([1,1,1,1,0,1,1,1,1]);
  const distances=squaredDistanceField(3,3,cells);
  const regions=labelGridRegions(3,3,cells);
  const loops=traceCellBoundaries(3,3,cells);
  assert.equal(distances[4],1);
  assert.equal(regions.regions.length,2);
  assert.equal(regions.borders[0].length,4);
  assert.equal(loops.filter(l=>l.hole).length,1);
  assert.deepEqual([...cells],[1,1,1,1,0,1,1,1,1]);
});
test('validation rejects malformed grids and values',()=>{
  for(const fn of [squaredDistanceField,traceCellBoundaries,labelGridRegions]){
    assert.throws(()=>fn(0,2,[]));assert.throws(()=>fn(2,2,[0]));assert.throws(()=>fn(1,1,[NaN]));
  }
  for(const fn of [squaredDistanceField,traceCellBoundaries])assert.throws(()=>fn(1,1,[2]));
  assert.deepEqual([...squaredDistanceField(1,2,[0,0])],[Infinity,Infinity]);
});
