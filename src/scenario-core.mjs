export {if104Seats as FURNITURE} from './classroom-layout.mjs';
import {ROOMS,EXITS,STAIRS,floorY,evacuationRoute,edgeBlocked,alongRoute,routeLength,segment,roomLabel,reachedExit,exitsByDistance} from './building-map.mjs';

// IF 104 keeps the authored training interior and its APAR.
export const APAR = {x:9.55,z:31.5};
export const APAR_CAPACITY = 12;
// Wall faces measured in world coordinates, with a small offset from the wall.
export const APAR_MOUNTS=[
  [[-22.389,11.65,90],[-22.908,-14.8,90],[28.5,29.273,180],[28.5,-29.28,0]],
  [[-22.875,14.8,90],[-22.872,-14.65,90],[28.5,29.273,180],[28.5,-29.284,0]],
  [[-16,29.805,180],[-22.908,-14.8,90],[28.5,29.255,180],[28.5,-29.315,0]]
].flatMap((mounts,index)=>mounts.map(([x,z,yaw])=>{
  const angle=yaw*Math.PI/180;
  return {point:{x:x+.12*Math.sin(angle),y:floorY(index+1),z:z+.12*Math.cos(angle)},angle};
}));
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);

export const LEVELS = {
  1:{name:'Jalur langsung',arrows:true,summary:'Ikuti panah ke pintu keluar terdekat.'},
  2:{name:'Jalur terdekat terbakar',arrows:false,summary:'Jalur terdekat terbakar. Ikuti Nara memutar lewat jalur alternatif.'},
  3:{name:'Api menyebar',arrows:false,summary:'Ambil APAR dengan Q dan ikuti Nara. Padamkan api yang menutup jalur untuk melanjutkan evakuasi.'}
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

function exitBlockade(exit){
  const z=exit.point.z-Math.sign(exit.point.z)*1.6;
  const parts=[-1.65,0,1.65].map(dx=>({x:exit.point.x+dx,z,r:1.5}));
  return {id:'blockade-'+exit.id,kind:'exit',exit:exit.id,floor:1,x:exit.point.x,y:floorY(1),z,parts};
}

// Plans one drill: random classroom on the chosen floor, the nearest route,
// and the fires that make up the level.
export function planScenario({floor=1,level=1,random=Math.random,roomId=null}={}){
  const rooms=ROOMS.filter(r=>r.floor===floor);
  const room=(roomId&&rooms.find(r=>r.id===roomId))||pick(rooms,random);
  const spawn=room.spawn;
  const [closest]=exitsByDistance(spawn);
  const routes=EXITS.map(exit=>evacuationRoute(spawn,[],[exit.id])).sort((a,b)=>a.length-b.length);
  const nearest=level===2?routes[0]:routes.find(route=>route.exit===closest.id);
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
        // The route opened by extinguishing the stair fire can also burn on floor 1.
        const points=nearest.points,base=points.findIndex(p=>Math.abs(p.y-floorY(1))<.05);
        const travelled=routeLength(points.slice(0,base+1));
        const second=blockFloorOne(nearest,travelled,[],keepClear,{share:.35,min:6,max:30});
        if(second){second.fire.hidden=true;fires.push(second.fire);solution=evacuationRoute(spawn,fires)??solution;}
      }
    }
  }
  if(level===2){
    const farExit=routes.at(-1).exit;
    const blockade=exitBlockade(EXITS.find(exit=>exit.id===nearest.exit));
    const farRoute=evacuationRoute(spawn,[...fires,blockade],[farExit]);
    if(!farRoute)fires.length=0;
    fires.push(blockade);
    solution=farRoute??evacuationRoute(spawn,fires,[farExit]);
  }
  return {floor,level,room,roomLabel:roomLabel(room.id),spawn,nearest,fires,solution,exitPoint};
}

// Lead up to the fire while keeping the stop within APAR range and outside the heat zone.
export function fireClearingRoute(player,fires,exit){
  const route=evacuationRoute(player,[],[exit]);
  if(!route||!fires.length)return route;
  const {points}=route;
  let travelled=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    const fire=edgeBlocked(a,b,fires);
    if(fire){
      // Find the first blocked portion of the edge before backing up.
      let clear=0,blocked=1;
      for(let j=0;j<8;j++){
        const t=(clear+blocked)/2;
        const point={x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),z:a.z+t*(b.z-a.z)};
        if(edgeBlocked(a,point,fires))blocked=t;
        else clear=t;
      }
      let stopDistance=Math.max(0,travelled+clear*length-3.2);
      let stop=alongRoute(points,stopDistance);
      while(stopDistance>0&&sameFloor(fire,stop)&&fireDistance(fire,stop)<3.2){
        stopDistance=Math.max(0,stopDistance-.25);
        stop=alongRoute(points,stopDistance);
      }
      return {...route,points:stopDistance>0?[...points.slice(0,stop.index),stop]:[points[0]],blockingFire:fire};
    }
    travelled+=length;
  }
  return route;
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
  if(exit&&(scenario.level!==2||exit.id===scenario.solution.exit)){
    state.exit=exit.id;state.phase='complete';events.push({type:'complete',exit});
  }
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

// Heat falls away from the flame's edge and weakens as the fire is suppressed.
export function applyFireDamage(state,p,fires,seconds){
  if(state.phase!=='playing'||seconds<=0)return;
  const rate=fires.reduce((max,fire)=>sameFloor(fire,p)
    ?Math.max(max,24*(fire.heatStrength??1)*(fire.strength??state.fireStrengths?.[fire.id]??1)*(1-fireDistance(fire,p)/(fire.heatReach??3))):max,0);
  state.health=Math.max(0,state.health-rate*seconds);
  if(state.health===0)state.phase='failed';
}
