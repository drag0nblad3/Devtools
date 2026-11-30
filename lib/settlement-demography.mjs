// Abstract deterministic demographic cohort step. Fractional birth/death
// receipts carry across ticks. Housing restricts births, not existing people.
export function evolveSettlement({state,conditions,rates,dt=1}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!state||!qty(state.population)||state.population>1e12||!qty(state.housing)||state.housing>1e12||!unit(state.birthCarry??0)||!unit(state.deathCarry??0)||(state.birthCarry??0)===1||(state.deathCarry??0)===1||!conditions||!["essentials","health","safety","employment"].every(k=>unit(conditions[k]))||!rates||!["birth","death","shortageDeath","unsafeDeath"].every(k=>unit(rates[k]))||!Number.isFinite(dt)||dt<0||dt>1)throw Error("invalid demography");
 const p=state.population,wellbeing=Math.min(conditions.essentials,conditions.health,conditions.safety),crowding=p?Math.min(1,state.housing/p):1;
 const deathRate=Math.min(1,rates.death+rates.shortageDeath*(1-Math.min(conditions.essentials,conditions.health))+rates.unsafeDeath*(1-conditions.safety));
 const rawDeath=p*deathRate*dt+(state.deathCarry??0),deaths=Math.min(p,Math.floor(rawDeath));
 const rawBirth=p*rates.birth*wellbeing*crowding*dt+(state.birthCarry??0),requested=Math.floor(rawBirth),births=Math.min(requested,Math.max(0,state.housing-(p-deaths)));
 const population=p-deaths+births;
 if(!qty(population)||population>1e12)throw Error("population overflow");
 const attractiveness=(wellbeing+conditions.employment+crowding)/3;
 return {state:{...state,population,birthCarry:rawBirth-requested,deathCarry:rawDeath-Math.floor(rawDeath)},births,deaths,rejectedBirths:requested-births,wellbeing,crowding,attractiveness,change:births-deaths};
}
