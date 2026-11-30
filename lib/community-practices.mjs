// Generic communal practices (ritual, meeting, festival, study, charity).
// Attendance requires explicit willingness, time, venue and consumables.
export function holdCommunityPractices({people,venues,inventory,events,maxChecks=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(people)||people.length>100000||!Array.isArray(venues)||venues.length>100000||!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(events)||events.length>100000||!qty(maxChecks))throw Error("invalid practices");
 const ps=new Map(),vs=new Map(),stock=new Map(),ids=new Set(),receipts=[];
 for(const p of people){if(!p||!tag(p.id)||ps.has(p.id)||!qty(p.hours))throw Error("invalid participant");ps.set(p.id,{...p})}
 for(const v of venues){if(!v||!tag(v.id)||vs.has(v.id)||!qty(v.seats)||!qty(v.hours))throw Error("invalid venue");vs.set(v.id,{...v})}
 for(const g of inventory){if(!g||!tag(g.id)||stock.has(g.id)||!qty(g.quantity))throw Error("invalid community stock");stock.set(g.id,g.quantity)}
 for(const e of events){
  if(!e||!tag(e.id)||ids.has(e.id)||!vs.has(e.venue)||!tag(e.practice)||!qty(e.hours)||!e.hours||!qty(e.minimum)||!Array.isArray(e.willing)||e.willing.length>100000||new Set(e.willing).size!==e.willing.length||e.willing.some(id=>!ps.has(id))||!Array.isArray(e.materials)||e.materials.length>1000||!Number.isFinite(e.priority??0))throw Error("invalid event");ids.add(e.id);
  const seen=new Set();for(const m of e.materials){if(!m||!tag(m.id)||seen.has(m.id)||!qty(m.perAttendee)||!qty(m.fixed??0))throw Error("invalid practice bill");seen.add(m.id)}
 }
 let checks=0,stopped=false;
 for(const e of [...events].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  const v=vs.get(e.venue);let cap=v.hours>=e.hours?v.seats:0;
  for(const m of e.materials){const n=(stock.get(m.id)??0)-(m.fixed??0);cap=Math.min(cap,n<0?0:m.perAttendee?Math.floor(n/m.perAttendee):cap)}
  const attendees=[];
  for(const id of e.willing){if(attendees.length>=cap||stopped)break;if(checks>=maxChecks){stopped=true;break}checks++;if(ps.get(id).hours>=e.hours)attendees.push(id)}
  if(stopped||!attendees.length||attendees.length<e.minimum){receipts.push({id:e.id,status:stopped?"budget":"unmet",attendees:[],materials:[]});continue}
  v.hours-=e.hours;for(const id of attendees)ps.get(id).hours-=e.hours;
  const materials=e.materials.map(m=>({id:m.id,quantity:(m.fixed??0)+m.perAttendee*attendees.length}));
  for(const m of materials)stock.set(m.id,(stock.get(m.id)??0)-m.quantity);
  receipts.push({id:e.id,practice:e.practice,status:"held",attendees,materials});
 }
 return {people:[...ps.values()],venues:[...vs.values()],inventory:[...stock].map(([id,quantity])=>({id,quantity})),receipts,checks,status:stopped?"budget":"complete"};
}
