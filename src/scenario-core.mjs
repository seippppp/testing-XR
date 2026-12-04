import {ROOMS,EXITS,STAIRS,floorY,evacuationRoute,routeLength,segment,roomLabel,reachedExit,exitsByDistance} from './building-map.mjs';

// IF 104 keeps the authored training interior and its APAR.
export const APAR = {x:9.55,z:31.5};
export const APAR_CAPACITY = 12;
export const FURNITURE = [33,35.4,37.6].flatMap(z=>[6.5,8.4].map(x=>({x,z,halfX:.85,halfZ:.65})));
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);

export const LEVELS = {
  1:{name:'Jalur langsung',arrows:'always',summary:'Ikuti panah ke pintu keluar terdekat.'},
  2:{name:'Jalur terdekat terbakar',arrows:'never',summary:'Jalur terdekat terkena api. Pilih jalurmu sendiri dan hindari api.'},
  3:{name:'Api menyebar',arrows:'help',summary:'Tanpa panah. Api bisa muncul di jalur terdekat dan di lantai 1.'}
};
// Distance at which the player notices a fire, and at which a hidden fire erupts.
export const SEE_FIRE = 9;
export const ERUPT_AT = 9;

// Three circles fill the stair lobby beside the west corridor; the fourth covers
// the top of the descending flight, which is also open from the corridor corner.
const stairParts = stair=>{
  const s=STAIRS[stair].sign;
  return [{x:-23.3,z:16*s,r:1.25},{x:-23.3,z:18.15*s,r:1.25},{x:-23.3,z:20.3*s,r:1.25},{x:-25.9,z:19.5*s,r:1.45}];
};
// A fire filling the stair lobby of one storey: the flights to both other floors are cut.
export function stairFire(stair,floor){
  const parts=stairParts(stair);
  return {id:`stair-${stair}-${floor}`,kind:'stair',stair,floor,x:-23.3,y:floorY(floor),z:18.15*STAIRS[stair].sign,parts};
}
// Floor-1 corridors have a soil strip on the courtyard side; the fire covers both.
export function corridorFire(p,floor=1){
  const s=Math.sign(p.z);
  const parts=Math.abs(p.x+20.5)<.01?[{x:-21,z:p.z,r:1.7},{x:-17.6,z:p.z,r:1.9}]:[{x:p.x,z:27.7*s,r:1.9},{x:p.x,z:24.6*s,r:1.6}];
  return {id:`corridor-${floor}-${p.x.toFixed(1)}-${p.z.toFixed(1)}`,kind:'corridor',floor,x:p.x,y:floorY(floor),z:p.z,parts};
}

// Random number helper that tests can make deterministic.
const pick=(list,random)=>list[Math.min(list.length-1,Math.floor(random()*list.length))];

// Fire across the last metres before a titik kumpul; the corridor beside it stays open.
export function exitFire(exitId){
  const {via:[entry]}=EXITS.find(exit=>exit.id===exitId);
  const z=entry[1];
  const parts=[{x:entry[0]-2,z,r:1.5},{x:entry[0]-2,z:z+Math.sign(z)*1.6,r:1.5}];
  const c=parts[Math.floor(parts.length/2)];
  return {id:'exit-'+exitId,kind:'exit',exit:exitId,floor:1,x:c.x,y:floorY(1),z:c.z,parts};
}
// Points on the floor-1 corridor lines (z = ±27, x = -20.5) along a route,
// keeping doors, stair bases and exits clear.
function corridorCandidates(points,keepClear){
  const out=[];let travelled=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    const flat=Math.abs(a.y-floorY(1))<.05&&Math.abs(b.y-floorY(1))<.05;
    for(let s=0;flat&&s<length;s+=.5){
      const t=s/length,p={x:a.x+t*(b.x-a.x),y:a.y,z:a.z+t*(b.z-a.z)};
      if(onCorridor(p)&&keepClear.every(k=>distance(p,k.p)>=k.r))out.push({p,at:travelled+s});
    }
    travelled+=length;
  }
  return out;
}
// The wide north-west and south-west corners are left out: a fire there can be walked around.
const onCorridor=p=>(Math.abs(Math.abs(p.z)-27)<.01&&p.x>-16&&p.x<29.5)||(Math.abs(p.x+20.5)<.01&&Math.abs(p.z)<22);

// Blocks a route on floor 1 after `start` metres, at about `share` of what is
// left (clamped to [min, max] metres). Falls back to the fire at its exit.
function blockFloorOne(route,start,existing,keepClear,{share=.45,min=4,max=18}={}){
  const candidates=corridorCandidates(route.points,keepClear).filter(c=>c.at>=start);
  const tries=[];
  if(candidates.length){
    const span=candidates[candidates.length-1].at-start,goal=start+Math.min(max,Math.max(min,span*share));
    candidates.sort((u,v)=>Math.abs(u.at-goal)-Math.abs(v.at-goal));
    tries.push(...candidates.map(c=>corridorFire(c.p,1)));
  }
  tries.push(exitFire(route.exit));
  for(const fire of tries){
    const alternative=evacuationRoute(route.points[0],[...existing,fire]);
    if(alternative&&alternative.exit!==route.exit||alternative&&routeLength(alternative.points)>routeLength(route.points)+1)return {fire,alternative};
  }
  return null;
}

// Plans one drill: random classroom on the chosen floor, the nearest route,
// and the fires that make up the level.
export function planScenario({floor=1,level=1,random=Math.random,roomId=null}={}){
  const rooms=ROOMS.filter(r=>r.floor===floor);
  const room=(roomId&&rooms.find(r=>r.id===roomId))||pick(rooms,random);
  const spawn=room.spawn;
  const [closest]=exitsByDistance(spawn);
  const nearest=evacuationRoute(spawn,[],[closest.id]);
  const exitPoint=id=>EXITS.find(e=>e.id===id).point;
  // Doors of the start room and the exit itself never burn.
  const keepClear=[...room.doors.map(([x,z])=>({p:{x,z},r:4.4})),...EXITS.map(e=>({p:e.point,r:3.2})),
    ...Object.values(STAIRS).map(s=>({p:{x:-20.5,z:16.8*s.sign},r:5.5}))];
  const fires=[];let solution=nearest;
  if(level>1){
    let first=null;
    if(floor>1){
      const fire=stairFire(nearest.stairs[0],floor);
      const alternative=evacuationRoute(spawn,[fire]);
      if(alternative)first={fire,alternative};
    }else first=blockFloorOne(nearest,0,[],keepClear);
    if(first){
      first.fire.hidden=level===3;fires.push(first.fire);solution=first.alternative;
      if(level===3&&floor>1){
        // The way out on floor 1 that the alternative stair leads to is also burning.
        const points=solution.points,base=points.findIndex(p=>Math.abs(p.y-floorY(1))<.05);
        const travelled=routeLength(points.slice(0,base+1));
        const second=blockFloorOne(solution,travelled,fires,keepClear,{share:.35,min:6,max:30});
        if(second){second.fire.hidden=true;fires.push(second.fire);solution=second.alternative;}
      }
    }
  }
  return {floor,level,room,roomLabel:roomLabel(room.id),spawn,nearest,fires,solution,exitPoint};
}

export function createState(){
  return {phase:'ready',health:100,elapsed:0,doorOpen:false,hints:0,aparHeld:false,aparCharge:APAR_CAPACITY,
    known:[],erupted:[],fireStrengths:{},exit:null,rerouted:0};
}
// Fires that currently burn: hidden ones only after they erupted.
export const activeFires=(scenario,state)=>scenario.fires.filter(f=>state.fireStrengths[f.id]!==0&&(!f.hidden||state.erupted.includes(f.id)));

export function extinguishFire(state,fire,seconds){
  const strength=Math.max(0,(state.fireStrengths[fire.id]??1)-seconds/2.4);
  state.fireStrengths[fire.id]=strength<1e-6?0:strength;
  return state.fireStrengths[fire.id]===0;
}
export function fireDistance(fire,p){
  return Math.min(...fire.parts.map(c=>Math.max(0,Math.hypot(p.x-c.x,p.z-c.z)-c.r)));
}
const sameFloor=(fire,p)=>Math.abs((p.y??fire.y)-fire.y)<1.6;
// Advances eruption/discovery and completion. Returns the events of this step.
export function updateProgress(scenario,state,p){
  const events=[];
  if(state.phase!=='playing')return events;
  for(const fire of scenario.fires){
    if(fire.hidden&&!state.erupted.includes(fire.id)&&sameFloor(fire,p)&&fireDistance(fire,p)<ERUPT_AT){
      state.erupted.push(fire.id);events.push({type:'erupt',fire});
    }
  }
  for(const fire of activeFires(scenario,state)){
    if(!state.known.includes(fire.id)&&sameFloor(fire,p)&&fireDistance(fire,p)<SEE_FIRE){
      state.known.push(fire.id);events.push({type:'discover',fire});
    }
  }
  const exit=reachedExit(p);
  if(exit){state.exit=exit.id;state.phase='complete';events.push({type:'complete',exit});}
  return events;
}
export const knownFires=(scenario,state)=>activeFires(scenario,state).filter(f=>state.known.includes(f.id));
// APAR use: drains charge while the trigger is held.
export function sprayExtinguisher(state,seconds){
  if(state.phase!=='playing'||!state.aparHeld||state.aparCharge<=0||seconds<=0)return false;
  state.aparCharge-=Math.min(seconds,state.aparCharge);
  return true;
}
export {segment};

// Damage is strongest inside the flame and falls to zero 3 m from its edge.
export function applyFireDamage(state,p,fires,seconds){
  if(state.phase!=='playing'||seconds<=0)return;
  const rate=fires.reduce((max,fire)=>sameFloor(fire,p)
    ?Math.max(max,24*(1-fireDistance(fire,p)/3)):max,0);
  state.health=Math.max(0,state.health-rate*seconds);
  if(state.health===0)state.phase='failed';
}
