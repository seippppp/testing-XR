import {isWalkable, distance, teleportPoints} from './apar-drill.mjs';

// World-space routes follow the two flights of the original west staircase.
// The middle landing reverses the direction of travel.
import {levels} from './floor-navigation.mjs';
export const upperStart = {x:-8,y:levels[2],z:27};
const segments = [];
const markers = new Map();
function route(nodes) {
  for (let i=1;i<nodes.length;i++) {
    const a=nodes[i-1], b=nodes[i], dx=b.x-a.x, dz=b.z-a.z;
    const length=Math.hypot(dx,dz);
    segments.push({a,b,dx,dz,length});
    const count=Math.ceil(length/3.4);
    for(let j=0;j<=count;j++) {
      const t=j/count;
      const p={x:a.x+t*dx,y:a.y+t*(b.y-a.y),z:a.z+t*dz};
      markers.set([p.x,p.y,p.z].map(n=>n.toFixed(2)).join(','),p);
    }
  }
}
for (const [i,y] of levels.entries()) {
  const p=(x,z,h=y)=>({x,y:h,z});
  if(i>0) route([p(27,27),p(-8,27),p(-20.5,27),p(-20.5,19.5),p(-20.5,16.8),p(-20.5,-27.5),p(27,-27.5)]);
  if(i<2) {
    const top=levels[i+1], mid=(y+top)/2;
    route([p(-20.5,16.8),p(-24,16.8),p(-25.3,16.8),p(-30.8,16.8,mid),
      p(-31.45,16.8,mid),p(-31.45,19.5,mid),p(-30.8,19.5,mid),
      p(-25.3,19.5,top),p(-24,19.5,top),p(-20.5,19.5,top)]);
  }
  if(i===1)route([p(-24,16.8),p(-24,19.5)]);
}
export const navigationPoints = () => [...teleportPoints().map(p=>({...p,y:levels[0]})),...markers.values()];
function surfaceHeight(x,z,previous,doorOpen) {
  if(Math.abs(previous-levels[0])<.12 && isWalkable({x,z},doorOpen))return levels[0];
  let height=null, nearest=Infinity;
  for(const {a,b,dx,dz,length} of segments){
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(length*length)));
    const d=Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
    const y=a.y+t*(b.y-a.y);
    if(d<.63 && d<nearest && Math.abs(y-previous)<.15){height=y;nearest=d;}
  }
  return height;
}
export function traceRoute(a,b,doorOpen) {
  const steps=Math.max(1,Math.ceil(distance(a,b)/.08));
  let y=a.y;
  for(let i=1;i<=steps;i++){
    y=surfaceHeight(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps,y,doorOpen);
    if(y===null)return null;
  }
  if(b.y!==undefined && Math.abs(y-b.y)>.12)return null;
  return {x:b.x,y,z:b.z};
}
export function walkRoute(p,dx,dz,doorOpen){
  const side=traceRoute(p,{x:p.x+dx,z:p.z},doorOpen)||p;
  return traceRoute(side,{x:side.x,z:side.z+dz},doorOpen)||side;
}
