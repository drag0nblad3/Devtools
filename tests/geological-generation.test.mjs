import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGeologyNoise} from '../lib/geology-noise.mjs';
import {seedPlates,plateFields,advancePlates} from '../lib/tectonic-plates.mjs';
import {geologicalStep} from '../lib/geological-evolution.mjs';
import {selectGeologicalEpochs,geologyMetrics} from '../lib/geological-epochs.mjs';
import {evolveColumn,sampleColumn} from '../lib/stratigraphic-column.mjs';
import {createStructuralField} from '../lib/structural-geology.mjs';
import {growFractures} from '../lib/fracture-growth.mjs';
import {formDeposits} from '../lib/mineral-formation.mjs';
import {mineralizeFractures} from '../lib/mineral-veins.mjs';
import {transportPlacer} from '../lib/placer-transport.mjs';
import {classifyLithology} from '../lib/lithology-rules.mjs';
import {dissolveKarst} from '../lib/karst-dissolution.mjs';
import {transportCrust} from '../lib/crust-transport.mjs';
import {drainage} from '../lib/drainage.mjs';

const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e, a+' != '+b);
test('fast geology is seeded, stateless and identical across overlapping chunks',()=>{
 const g=createGeologyNoise({seed:17}),a=g.lattice({origin:[-8,-4],width:10,height:9,spacing:2}),b=g.lattice({origin:[0,0],width:7,height:7,spacing:2});
 for(const key of Object.keys(a.fields))for(let y=0;y<5;y++)for(let x=0;x<2;x++)assert.equal(a.fields[key][(y+4)*10+x+8],b.fields[key][y*7+x]);
 assert.deepEqual(g.sample(123,-45,20),createGeologyNoise({seed:17}).sample(123,-45,20));
 assert.notDeepEqual(g.sample(123,-45,20),createGeologyNoise({seed:18}).sample(123,-45,20));
 assert.notEqual(g.sample(123,-45,20).composition,g.sample(123,-45,200).composition);
 for(const v of Object.values(g.sample(123,-45,20)))assert.ok(Number.isFinite(v));
});
const plate=(id,x,vx,continental=1,vy=0)=>({id,x,y:1.5,vx,vy,continental,density:continental?2.7:3.1,age:.5,heat:.2,spin:0});
test('kinematic plate ownership, boundary types and subduction direction',()=>{
 const options={width:6,height:3,wrapX:false,plates:[plate(10,1.5,1),plate(20,4.5,-1,0)]};
 const a=plateFields(options);
 assert.equal(a.status,'complete');assert.equal(a.boundaries.length,3);
 assert.ok(a.boundaries.every(e=>e.kind==='convergent'&&e.convergence===2&&e.subductingCell===e.b));
 assert.deepEqual([...a.owner.slice(0,6)],[10,10,10,20,20,20]);
 assert.ok(plateFields({...options,plates:[plate(10,1.5,-1),plate(20,4.5,1)]}).boundaries.every(e=>e.kind==='divergent'));
 assert.ok(plateFields({...options,plates:[plate(10,1.5,0,1,1),plate(20,4.5,0,1,-1)]}).boundaries.every(e=>e.kind==='transform'));
 assert.equal(plateFields({...options,maxComparisons:0}).status,'budget');
});
test('seeded plate snapshots deterministic, periodic motion and finite epochs',()=>{
 const domain=seedPlates({width:32,height:18,count:9,seed:22});
 assert.deepEqual(domain,seedPlates({width:32,height:18,count:9,seed:22}));
 let current=domain,previous=null;
 for(let k=0;k<20;k++){
  const f=plateFields(current);assert.equal(f.status,'complete');
  previous=geologicalStep({...current,fields:f,previous,dt:5});
  assert.ok([...previous.elevation].every(Number.isFinite));
  current=advancePlates(current,5);assert.ok(current.plates.every(p=>p.x>=0&&p.x<32&&p.y>=0&&p.y<18));
 }
 const m=geologyMetrics({...current,fields:previous});
 assert.ok(m.landFraction>=0&&m.landFraction<=1);assert.ok(m.coastFraction>=0&&m.coastFraction<=1);
});
test('geological evolution accumulates uplift and rift strain in explicit fields',()=>{
 const domain={width:6,height:3,wrapX:false,plates:[plate(10,1.5,1),plate(20,4.5,-1)]},fields=plateFields(domain);
 const a=geologicalStep({...domain,fields,spread:0,dt:1,relaxation:0});
 assert.equal(a.elevation[2],166);assert.equal(a.elevation[0],150);
 const b=geologicalStep({...domain,fields,previous:a,spread:0,dt:1,relaxation:0});
 assert.equal(b.elevation[2],182);assert.ok(b.strain[2]>a.strain[2]);
});
test('epoch selector retains detached snapshots and observes target or budget',()=>{
 const criteria=[{id:'roughness',min:4,max:5,tolerance:4,weight:1}];
 const out=selectGeologicalEpochs({initial:{v:0},step:s=>({v:s.v+1}),measure:s=>({roughness:s.v}),criteria,interval:1,maxSteps:10,minScore:1,retain:3});
 assert.equal(out.status,'target');assert.equal(out.steps,4);assert.equal(out.epochs[0].state.v,4);
 const limited=selectGeologicalEpochs({initial:{v:0},step:s=>({v:s.v+1}),measure:s=>({roughness:s.v}),criteria,interval:2,maxSteps:3,minScore:1});
 assert.equal(limited.status,'budget');assert.equal(limited.epochs[0].step,3);
});
test('stratigraphic column records deposits, erosion, compaction and burial',()=>{
 const c=evolveColumn({base:-10,layers:[{rock:'mud',thickness:5,age:0}],events:[{kind:'deposit',rock:'sand',thickness:4,age:1},{kind:'compact',rock:'mud',factor:.6,age:2},{kind:'metamorphose',from:'mud',to:'slate',minBurial:4,age:3},{kind:'erode',thickness:1,age:4},{kind:'uplift',offset:2,age:5}]});
 assert.equal(c.surface,-2);assert.equal(c.eroded,1);assert.equal(c.compacted,2);assert.equal(c.metamorphosed,3);
 assert.equal(sampleColumn(c,-7).rock,'slate');assert.equal(sampleColumn(c,-3).rock,'sand');assert.equal(sampleColumn(c,-2),null);
 assert.equal(evolveColumn({maxLayers:1,events:[{kind:'deposit',rock:'a',thickness:1,age:1},{kind:'deposit',rock:'b',thickness:1,age:2}]}).status,'budget');
});
test('inverse fault offsets, fold heights and intrusion precedence',()=>{
 const f=createStructuralField({folds:[{direction:[1,0],amplitude:2,wavelength:4}],faults:[{origin:[0,0,0],normal:[1,0,0],slip:[0,3,0],width:2}],intrusions:[{center:[1,4,0],radii:[1,1,1],rock:'granite',heat:1}]});
 const p=f.sample([1,4,0]);near(p.reference[1],-1);near(p.fracture,.5);assert.equal(p.rock,'granite');assert.equal(p.heat,1);
 assert.equal(f.sample([-4,0,0]).rock,null);
});
test('seeded fractures preserve lineage and split finite energy',()=>{
 const options={seed:11,seeds:[{point:[0,0,0],direction:[1,0,0],energy:50}],bounds:[[-100,-100,-100],[100,100,100]],branchChance:.6,maxDepth:12,step:1};
 const a=growFractures(options);assert.deepEqual(a,growFractures(options));assert.ok(a.segments.length>1);
 for(const s of a.segments){near(Math.hypot(...s.to.map((v,i)=>v-s.from[i])),1);if(s.parent>=0)assert.deepEqual(s.from,a.segments[s.parent].to);assert.ok(s.energy>=0)}
 assert.equal(growFractures({...options,maxSegments:1}).status,'budget');
 assert.equal(growFractures({...options,resistance:()=>1000}).segments.length,0);
});
test('mineral formation gates by rock and overlapping rare conditions',()=>{
 const sites=[{id:'a',at:[0,0,0],rock:'granite',fields:{heat:.8,strain:.9}},{id:'b',at:[1,0,0],rock:'limestone',fields:{heat:.8,strain:.9}},{id:'c',at:[2,0,0],rock:'granite',fields:{heat:.2,strain:.9}}];
 const rules=[{id:'vein',resource:'gold',chance:1,grade:[.01,.03],volume:[10,20],rocks:['granite'],conditions:[{field:'heat',min:.7,max:1},{field:'strain',min:.7,max:1}]}];
 const a=formDeposits({seed:9,sites,rules});assert.equal(a.deposits.length,1);assert.equal(a.deposits[0].site,'a');near(a.deposits[0].quantity,a.deposits[0].grade*a.deposits[0].volume);
 assert.deepEqual(a,formDeposits({seed:9,sites:sites.slice().reverse(),rules}));
 assert.equal(formDeposits({sites,rules,maxChecks:0}).status,'budget');
});
test('vein allocation conserves mineral budget and respects physical radius cap',()=>{
 const segments=[{from:[0,0,0],to:[1,0,0]},{from:[1,0,0],to:[3,0,0]}];
 const v=mineralizeFractures({segments,quantity:100,radius:1,grade:.5});
 near(v.allocated,1.5*Math.PI);near(v.allocated+v.unallocated,100);
 assert.ok(v.veins.every(x=>x.radius<=1+1e-8));
 assert.equal(mineralizeFractures({segments,quantity:1,weights:[0,0]}).unallocated,1);
});
test('placer transport conserves mineral through branching drainage and outlets',()=>{
 const r=transportPlacer({receiver:[2,2,3,-1],source:[4,6,0,0],capture:[.25,0,.5,0]});
 assert.deepEqual([...r.deposit],[1,0,4.5,0]);near(r.retained+r.exported,10);
 assert.equal(transportPlacer({receiver:[1,0],source:[1,0],capture:[0,0]}).status,'cycle');
});
test('lithology ordered rules, fallback and budgets',()=>{
 const options={samples:[{heat:.9},{heat:.2},{}],rules:[{id:'hot',rock:'basalt',conditions:[{field:'heat',min:.7,max:1}]}],fallback:'sandstone'};
 assert.deepEqual(classifyLithology(options).rocks,['basalt','sandstone','sandstone']);
 assert.equal(classifyLithology({...options,maxChecks:1}).pending,2);
});
test('soluble rock dissolution respects water capacity and mass conservation',()=>{
 const r=dissolveKarst({receiver:[2,2,-1],water:[2,1,1],soluble:[10,1,10],capacityPerWater:2});
 assert.deepEqual([...r.removed],[4,1,3]);near(r.totalRemoved,8);near(r.exported,8);near(r.residual,0);
 assert.equal(dissolveKarst({receiver:[1,0],water:[1,1],soluble:[1,1],capacityPerWater:1}).status,'cycle');
});
test('both geological backends feed shared metrics, lithology, mineral and drainage tools',()=>{
 const width=24,height=16,n=width*height,fast=createGeologyNoise({seed:12,frequency:.08}).lattice({width,height}).fields;
 let domain=seedPlates({width,height,count:7,seed:12}),slow=null;
 for(let k=0;k<12;k++){slow=geologicalStep({...domain,fields:plateFields(domain),previous:slow,dt:5});domain=advancePlates(domain,5)}
 for(const fields of [fast,slow]){
  const metrics=geologyMetrics({width,height,fields});assert.ok(Number.isFinite(metrics.roughness));
  const samples=Array.from({length:n},(_,i)=>({heat:fields.heat[i],strain:fields.strain[i],composition:fields.composition[i]}));
  const lith=classifyLithology({samples,rules:[{id:'igneous',rock:'igneous',conditions:[{field:'composition',min:.5,max:1}]}],fallback:'sedimentary'});
  const sites=samples.map((s,i)=>({id:String(i),at:[i%width,fields.elevation[i],Math.floor(i/width)],rock:lith.rocks[i],fields:s}));
  const deposits=formDeposits({sites,rules:[{id:'ore',resource:'ore',chance:.1,grade:[.01,.05],volume:[1,10],conditions:[{field:'heat',min:0,max:1}]}]});assert.equal(deposits.status,'complete');
  const d=drainage({width,height,elevation:[...fields.elevation]});
  const source=new Float64Array(n);for(const p of deposits.deposits)source[Number(p.site)]+=p.quantity;
  const placer=transportPlacer({receiver:d.receiver,source,capture:new Float64Array(n).fill(.1)});assert.equal(placer.status,'complete');near(placer.residual,0);
 }
});

test('crust remap accounts for every old and new parcel',()=>{
 const options={width:4,height:1,owner:[0,0,1,1],continental:[1,1,0,0],age:[2,3,4,5],density:[2.7,2.7,3.1,3.1],velocities:[{id:0,vx:1,vy:0},{id:1,vx:-1,vy:0}]};
 const out=transportCrust(options);assert.deepEqual([...out.source],[-1,0,1,-1]);assert.deepEqual(out.lost,[2,3]);assert.equal(out.retained+out.lost.length+out.exported.length,4);assert.equal(out.retained+out.created.length,4);
 assert.deepEqual([...out.owner],[-1,0,0,-1]);
 const fixed=transportCrust({...options,dt:0});assert.deepEqual([...fixed.source],[0,1,2,3]);assert.equal(fixed.created.length,0);
 const wrap=transportCrust({...options,wrapX:true,velocities:[{id:0,vx:-1,vy:0},{id:1,vx:-1,vy:0}]});assert.deepEqual([...wrap.source],[1,2,3,0]);
});

test('mandatory epoch criteria prevent high weighted scores from accepting missing features',()=>{
 const criteria=[{id:'land',min:1,max:1,tolerance:1,weight:100},{id:'mountain',min:3,max:4,tolerance:100,weight:1,required:true}];
 const opts={initial:{v:0},step:s=>({v:s.v+1}),measure:s=>({land:1,mountain:s.v}),criteria,interval:1,minScore:.9};
 const reached=selectGeologicalEpochs({...opts,maxSteps:5});assert.equal(reached.steps,3);assert.equal(reached.status,'target');assert.deepEqual(reached.epochs[0].missingRequired,[]);
 const limited=selectGeologicalEpochs({...opts,maxSteps:2});assert.equal(limited.status,'budget');assert.deepEqual(limited.epochs[0].missingRequired,['mountain']);
});
