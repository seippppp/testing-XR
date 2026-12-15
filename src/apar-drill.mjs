import {if104Seats as FURNITURE} from './classroom-layout.mjs';
import {EXITS,IF104_DOOR,reachedExit} from './building-map.mjs';
export {FURNITURE};

// Authored prototype coordinates in the centered TC frame. Not approved routes.
export const SPAWN = {x: IF104_DOOR.x, z: 37.4};
export const ASSEMBLY = EXITS[1].point;
export const PATH = [
  {x:IF104_DOOR.x,z:30.3},{x:IF104_DOOR.x,z:27},{x:-20.5,z:27},
  ...EXITS[1].via.map(([x,z])=>({x,z})),ASSEMBLY
];
export const BLOCK = {x:13,z:27};
export const APAR = {x:9.59,z:31.5};
export const FIRE = {x:14.4,y:.85,z:27};
export const APAR_CAPACITY = 12;
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export function segmentDistance(p,a,b) {
  const dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return distance(p,{x:a.x+t*dx,z:a.z+t*dz});
}
export function isWalkable(p,doorOpen) {
  const room=p.x>=2.65&&p.x<=9.5&&p.z>=30&&p.z<=38.9;
  if(room) return !FURNITURE.some(o=>Math.abs(p.x-o.x)<o.halfX&&Math.abs(p.z-o.z)<o.halfZ);
  if(doorOpen&&Math.abs(p.x-IF104_DOOR.x)<=IF104_DOOR.width/2-.14&&p.z>=26.2&&p.z<=30.5) return true;
  if(p.x>=-21.3&&p.x<=12.1&&p.z>=26.18&&p.z<=27.82) return true;
  return PATH.slice(2).some((a,i,points)=>points[i+1]&&segmentDistance(p,a,points[i+1])<=.82);
}
export function canTravel(a,b,doorOpen) {
  const steps=Math.max(1,Math.ceil(distance(a,b)/.08));
  for(let i=1;i<=steps;i++)if(!isWalkable({x:a.x+(b.x-a.x)*i/steps,z:a.z+(b.z-a.z)*i/steps},doorOpen))return false;
  return true;
}
export function movePlayer(p,dx,dz,doorOpen) {
  const next={...p};
  if(canTravel(next,{x:next.x+dx,z:next.z},doorOpen))next.x+=dx;
  if(canTravel(next,{x:next.x,z:next.z+dz},doorOpen))next.z+=dz;
  return next;
}
export function createState(){return {phase:'ready',health:100,elapsed:0,doorOpen:false,checkpoint:0,blockedAttempts:0,hints:0,visitedWest:false,aparHeld:false,aparCharge:APAR_CAPACITY,fireStrength:1,fireExtinguished:false};}
export function isAimedAtFire(origin,forward){
  const dx=FIRE.x-origin.x,dy=FIRE.y-origin.y,dz=FIRE.z-origin.z;
  const length=Math.hypot(dx,dy,dz),directionLength=Math.hypot(forward.x,forward.y,forward.z);
  return origin.z<29.4&&length<=6.5&&length>0&&directionLength>0&&
    (dx*forward.x+dy*forward.y+dz*forward.z)/(length*directionLength)>=Math.cos(Math.PI/9);
}
export function sprayExtinguisher(state,seconds,aimed){
  if(state.phase!=='playing'||!state.aparHeld||state.aparCharge<=0||seconds<=0)return false;
  const used=Math.min(seconds,state.aparCharge);
  state.aparCharge-=used;
  if(aimed)state.fireStrength=Math.max(0,state.fireStrength-used/2.4);
  if(state.fireStrength===0)state.fireExtinguished=true;
  return true;
}
export function updateProgress(state,p){
  if(state.phase!=='playing')return;
  state.checkpoint=state.fireExtinguished?3:state.aparHeld?2:1;
  if(state.fireExtinguished&&reachedExit(p)){state.checkpoint=4;state.phase='complete';}
}
export function teleportPoints(){
  const points=[{...SPAWN},{x:IF104_DOOR.x,z:34.5},{x:6.3,z:31.3},{x:8.65,z:31.3},{x:8,z:27},{x:11.7,z:27}];
  for(let i=0;i<PATH.length-1;i++){
    const a=PATH[i],b=PATH[i+1],steps=Math.ceil(distance(a,b)/4);
    for(let j=0;j<steps;j++)points.push({x:a.x+(b.x-a.x)*j/steps,z:a.z+(b.z-a.z)*j/steps});
  }
  points.push({...ASSEMBLY});
  return points;
}
