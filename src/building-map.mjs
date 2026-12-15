import {levels} from './floor-navigation.mjs';

// Evacuation routes on levels 1–3 of the centered IF-Kiosk TC model.
// Coordinates come from probing the reference geometry (door leaves, corridors,
// both west staircases). These are training routes, not approved evacuation routes.

// Door leaves that are removed at runtime so every listed room can be left on
// foot: [x, z, wall normal axis, width] per floor. IF 104 has an interactive glass door.
export const IF104_DOOR={x:4.336,z:29.82,width:1.29,height:2.265};
export const DOORWAYS={
  1:[[30.91,29.83,'z',1.87],[19.73,29.83,'z',1.87],[15.51,29.83,'z',1.88],[0.12,29.83,'z',1.87],[-11.05,29.83,'z',1.87],[-22.95,13.24,'x',1.88],[-22.96,1.92,'x',1.88],[-22.96,-2.12,'x',2.61],[-22.96,-13.29,'x',1.87],[0.05,-29.99,'z',1.88],[15.36,-29.84,'z',1.87],[19.58,-29.84,'z',1.88],[30.75,-29.84,'z',1.88]],
  2:[[-22.92,2.01,'x',2.72],[-22.92,-13.31,'x',2.72],[29.79,35.45,'z',1.1],[25.98,33.21,'z',1.09],[28.58,35.45,'z',1.1],[24.65,33.21,'z',1.1],[22.1,35.44,'z',1.1],[18.27,33.21,'z',1.09],[20.89,35.44,'z',1.1],[16.95,33.21,'z',1.09],[14.4,35.44,'z',1.09],[10.55,33.21,'z',1.09],[13.19,35.44,'z',1.1],[9.24,33.21,'z',1.1],[6.71,35.44,'z',1.1],[2.87,33.21,'z',1.1],[2.9,35.44,'z',1.1],[1.54,33.21,'z',1.09],[1.25,35.44,'z',1.09],[-6.53,35.44,'z',1.1],[-5.95,30.39,'x',0.85],[1.5,-33.23,'z',1.09],[-0.57,-35.47,'z',1.04],[8.93,-33.23,'z',1.1],[2.785,-35.49,'z',1.1],[6.55,-35.48,'z',1.09],[10.49,-33.23,'z',1.09],[13.03,-35.47,'z',1.1],[16.9,-33.23,'z',1.1],[14.26,-35.47,'z',1.09],[18.17,-33.23,'z',1.1],[20.72,-35.47,'z',1.1],[24.58,-33.23,'z',1.1],[21.95,-35.47,'z',1.1],[28.45,-33.23,'z',1.09],[28.39,-35.47,'z',1.1],[29.62,-35.47,'z',1.1],[-3.64,-29.78,'z',3.74],[30.945,-29.78,'z',3.34],[-10.78,29.84,'z',3.75],[30.83,29.84,'z',2.91],[-22.92,13.22,'x',2.72]],
  3:[[15.35,-29.84,'z',1.87],[-22.96,-13.3,'x',1.88],[19.66,29.81,'z',1.88],[15.45,29.81,'z',1.87],[-22.93,13.23,'x',1.87],[4.13,29.81,'z',1.87],[-11.08,29.81,'z',1.88],[3.99,-29.84,'z',1.88],[-11.23,-29.84,'z',1.88],[-22.95,1.92,'x',2.61],[30.73,-29.88,'z',1.88],[30.8,29.81,'z',1.87]]
};

// Rooms the player can start in. Each door: [x, z, axis, side], where side is the
// direction (along axis) from the room towards its corridor.
export const ROOMS=[
  // Lantai 1
  {floor:1,id:'IF_101',doors:[[30.91,29.83,'z',-1]]},
  {floor:1,id:'IF_102',doors:[[19.73,29.83,'z',-1]]},
  {floor:1,id:'IF_103',doors:[[15.51,29.83,'z',-1]]},
  {floor:1,id:'IF_104',doors:[[IF104_DOOR.x,IF104_DOOR.z,'z',-1]],authored:true},
  {floor:1,id:'IF_105',doors:[[0.12,29.83,'z',-1],[-11.05,29.83,'z',-1]]},
  {floor:1,id:'IF_106',doors:[[-22.95,13.24,'x',1]]},
  {floor:1,id:'IF_107',doors:[[-22.96,1.92,'x',1],[-22.96,-2.12,'x',1]]},
  {floor:1,id:'IF_108',doors:[[-22.96,-13.29,'x',1]]},
  {floor:1,id:'IF_110',doors:[[0.05,-29.99,'z',1]]},
  {floor:1,id:'IF_111',doors:[[15.36,-29.84,'z',1]]},
  {floor:1,id:'IF_112',doors:[[19.58,-29.84,'z',1]]},
  {floor:1,id:'IF_113',doors:[[30.75,-29.84,'z',1]]},
  // Lantai 2
  {floor:2,id:'IF_201',doors:[[29.79,35.45,'z',-1]]},
  {floor:2,id:'IF_202',doors:[[25.98,33.21,'z',1]]},
  {floor:2,id:'IF_203',doors:[[28.58,35.45,'z',-1]]},
  {floor:2,id:'IF_204',doors:[[24.65,33.21,'z',1]]},
  {floor:2,id:'IF_205',doors:[[22.1,35.44,'z',-1]]},
  {floor:2,id:'IF_206',doors:[[18.27,33.21,'z',1]]},
  {floor:2,id:'IF_207',doors:[[20.89,35.44,'z',-1]]},
  {floor:2,id:'IF_208',doors:[[16.95,33.21,'z',1]]},
  {floor:2,id:'IF_209',doors:[[14.4,35.44,'z',-1]]},
  {floor:2,id:'IF_210',doors:[[10.55,33.21,'z',1]]},
  {floor:2,id:'IF_211',doors:[[13.19,35.44,'z',-1]]},
  {floor:2,id:'IF_212',doors:[[9.24,33.21,'z',1]]},
  {floor:2,id:'IF_213',doors:[[6.71,35.44,'z',-1]]},
  {floor:2,id:'IF_214',doors:[[2.87,33.21,'z',1]]},
  {floor:2,id:'IF_215',doors:[[2.9,35.44,'z',-1]]},
  {floor:2,id:'IF_216',doors:[[1.54,33.21,'z',1]]},
  {floor:2,id:'IF_217A',doors:[[1.25,35.44,'z',-1]]},
  {floor:2,id:'IF_222',doors:[[1.5,-33.23,'z',-1]]},
  {floor:2,id:'IF_223',doors:[[-0.57,-35.47,'z',1]]},
  {floor:2,id:'IF_224',doors:[[8.93,-33.23,'z',-1]]},
  {floor:2,id:'IF_225',doors:[[6.55,-35.48,'z',1]]},
  {floor:2,id:'IF_226',doors:[[10.49,-33.23,'z',-1]]},
  {floor:2,id:'IF_227',doors:[[13.03,-35.47,'z',1]]},
  {floor:2,id:'IF_228',doors:[[16.9,-33.23,'z',-1]]},
  {floor:2,id:'IF_229',doors:[[14.26,-35.47,'z',1]]},
  {floor:2,id:'IF_230',doors:[[18.17,-33.23,'z',-1]]},
  {floor:2,id:'IF_231',doors:[[20.72,-35.47,'z',1]]},
  {floor:2,id:'IF_232',doors:[[24.58,-33.23,'z',-1]]},
  {floor:2,id:'IF_233',doors:[[21.95,-35.47,'z',1]]},
  {floor:2,id:'IF_234',doors:[[28.45,-33.23,'z',-1]]},
  {floor:2,id:'IF_235',doors:[[28.39,-35.47,'z',1]]},
  {floor:2,id:'IF_237',doors:[[29.62,-35.47,'z',1]]},
  // Lantai 3
  {floor:3,id:'ALPRO',doors:[[15.35,-29.84,'z',1]]},
  {floor:3,id:'GIGA',doors:[[-22.96,-13.3,'x',1]]},
  {floor:3,id:'KBJ',doors:[[19.66,29.81,'z',-1]]},
  {floor:3,id:'KCV',doors:[[15.45,29.81,'z',-1]]},
  {floor:3,id:'Lab_Pascasarjana',doors:[[-22.93,13.23,'x',1]]},
  {floor:3,id:'LP_1',doors:[[4.13,29.81,'z',-1],[-11.08,29.81,'z',-1]]},
  {floor:3,id:'LP_2',doors:[[3.99,-29.84,'z',1],[-11.23,-29.84,'z',1]]},
  {floor:3,id:'NETICS',doors:[[-22.95,1.92,'x',1]]},
  {floor:3,id:'PKT',doors:[[30.73,-29.88,'z',1]]},
  {floor:3,id:'RPL',doors:[[30.8,29.81,'z',-1]]},
];

export const roomLabel=id=>id.replace(/_/g,' ');
export const floorY=floor=>levels[floor-1];
// Where the player stands at the start: inside the room, facing its first door.
export function roomSpawn(room){
  if(room.authored)return {x:IF104_DOOR.x,y:levels[0],z:37.4,yaw:0};
  const [x,z,axis,side]=room.doors[0],depth=room.floor===2?2.2:3.4;
  const p=axis==='z'?{x,z:z-side*depth}:{x:x-side*depth,z};
  // A-Frame yaw 0 looks towards -z.
  const yaw=axis==='z'?(side<0?0:Math.PI):(side<0?Math.PI/2:-Math.PI/2);
  return {...p,y:floorY(room.floor),yaw};
}
export function doorwayBox(floor,[x,z,axis,width]){
  // The frame widths include the jambs. Leave clearance for the slight
  // offsets between the complete TC mesh and the standalone floor models.
  const y=floorY(floor),office=width<1.2,passage=floor===2&&axis==='z'&&width>2.9;
  const half=office ? width/2-.035 : passage ? .86 : .78;
  const deep=.16;
  const top=y+(office ? 2.81 : passage ? 2.7 : 2.45);
  return axis==='z'?{x0:x-half,x1:x+half,z0:z-deep,z1:z+deep,y0:y-.15,y1:top}:{x0:x-deep,x1:x+deep,z0:z-half,z1:z+half,y0:y-.15,y1:top};
}

// Corridor centre lines. Floor 1 opens to the courtyard; floors 2 and 3 have a
// parapet on the courtyard side. Floor 2 wings also have an inner corridor
// between two rows of rooms, reached through the glass doors Pintu 1-4.
const CORRIDOR={1:{n:27,s:-27,w:-20.5,east:31.5},2:{n:27.8,s:-27.8,w:-20.6,east:31.2},3:{n:27.8,s:-27.8,w:-20.6,east:31.2}};
const INNER={n:34.35,s:-34.35};
export const STAIRS={
  north:{id:'north',label:'tangga utara',sign:1},
  south:{id:'south',label:'tangga selatan',sign:-1}
};
// Both staircases sit in the west wing. Flights start at |z| 16.8 on the lower
// floor and arrive at |z| 19.5 on the upper floor, turning at a mid landing.
export function stairLobby(stair,floor){return {x:-23.4,y:floorY(floor),z:18.15*STAIRS[stair].sign};}
// The west motor exit goes around the TV partition. The IF 101 exit follows
// the two diagonals of the selasar and ends beyond the parking-side steps.
export const EXITS=[
  {id:'motor',label:'Parkiran Motor',point:{x:-24,y:-.045,z:36.4},via:[[-20.5,27],[-27.5,27],[-27.5,33],[-24,33]]},
  {id:'mobil',label:'Parkiran Mobil',point:{x:-25,y:-.045,z:-36.4},via:[[-20.5,-27],[-25,-27],[-25,-35]]},
  {id:'motor-if101',label:'Parkiran Motor lewat Selasar IF 101',point:{x:34.77,y:.02,z:42.48},
    via:[[30.91,27],[30.91,27.76],[34.02,27.76],[38.51,32.25],[38.51,35.74],[34.77,39.48],[34.77,41.22,.09]]}
];
export function exitsByDistance(p){
  const distance=({point})=>Math.hypot(p.x-point.x,p.y-point.y,p.z-point.z);
  return [...EXITS].sort((a,b)=>distance(a)-distance(b));
}
export function reachedExit(p){
  return EXITS.find(({point})=>Math.abs(p.x-point.x)<1&&Math.abs(p.z-point.z)<.85&&
    Math.abs(p.z)>=Math.abs(point.z)-.6&&Math.abs((p.y??point.y)-point.y)<.8);
}

// ---------------------------------------------------------------- graph
const nodes=new Map(),edges=new Map();
const key=p=>[p.x,p.y,p.z].map(n=>n.toFixed(2)).join(',');
function node(p,tag){
  const k=key(p);
  if(!nodes.has(k)){nodes.set(k,{x:p.x,y:p.y,z:p.z,key:k});edges.set(k,[]);}
  const n=nodes.get(k);if(tag)Object.assign(n,tag);return n;
}
function link(a,b,info){
  const na=node(a),nb=node(b);if(na===nb)return;
  const length=Math.hypot(nb.x-na.x,nb.y-na.y,nb.z-na.z);
  edges.get(na.key).push({to:nb.key,length,...info});edges.get(nb.key).push({to:na.key,length,...info});
}
function path(points,info){for(let i=1;i<points.length;i++)link(points[i-1],points[i],info);}
const at=(floor,x,z,y=floorY(floor))=>({x,y,z});
// Straight corridor lines are split at every point that joins them.
const lines=[];
function line(floor,a,b,name){lines.push({floor,a:at(floor,...a),b:at(floor,...b),name,stops:[]});}
function stop(floor,x,z){
  const p=at(floor,x,z);
  const host=lines.filter(l=>l.floor===floor).map(l=>({l,d:segment(p,l.a,l.b).d})).sort((u,v)=>u.d-v.d)[0];
  if(!host||host.d>.02)throw new Error('Point is not on a corridor: '+key(p));
  host.l.stops.push(p);return p;
}
export function segment(p,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
  const q={x:a.x+t*dx,y:a.y+t*(b.y-a.y),z:a.z+t*dz};
  return {t,q,d:Math.hypot(p.x-q.x,p.z-q.z)};
}
for(const floor of [1,2,3]){
  const c=CORRIDOR[floor];
  line(floor,[c.w,c.n],[c.east,c.n],'utara');line(floor,[c.w,c.s],[c.w,c.n],'barat');line(floor,[c.w,c.s],[c.east,c.s],'selatan');
  if(floor===2){line(2,[-10.78,INNER.n],[30.83,INNER.n],'dalam utara');line(2,[-3.64,INNER.s],[30.945,INNER.s],'dalam selatan');}
}
// Staircases: flight i joins floor i and floor i+1.
for(const stair of Object.values(STAIRS)){
  const s=stair.sign;
  for(const floor of [1,2]){
    const low=floorY(floor),high=floorY(floor+1),mid=(low+high)/2,cl=CORRIDOR[floor].w,ch=CORRIDOR[floor+1].w;
    const start=stop(floor,cl,16.8*s),end=stop(floor+1,ch,19.5*s);
    path([start,{x:-24,y:low,z:16.8*s},{x:-25.3,y:low,z:16.8*s},{x:-30.8,y:mid,z:16.8*s},{x:-31.45,y:mid,z:16.8*s},
      {x:-31.45,y:mid,z:19.5*s},{x:-30.8,y:mid,z:19.5*s},{x:-25.3,y:high,z:19.5*s},{x:-24,y:high,z:19.5*s},end],{stair:stair.id});
  }
  path([{x:-24,y:floorY(2),z:16.8*s},{x:-24,y:floorY(2),z:19.5*s}],{stair:stair.id});
}
// Floor 2 glass doors between the outer and inner corridors.
for(const [x,inner,glass,outer] of [[-10.78,INNER.n,29.84,CORRIDOR[2].n],[30.83,INNER.n,29.84,CORRIDOR[2].n],[-3.64,INNER.s,-29.78,CORRIDOR[2].s],[30.945,INNER.s,-29.78,CORRIDOR[2].s]])
  path([stop(2,x,inner),at(2,x,glass),stop(2,x,outer)]);
// Exits on floor 1.
for(const exit of EXITS){
  const [first,...rest]=exit.via;
  path([stop(1,...first),...rest.map(waypoint=>at(1,...waypoint)),exit.point]);
  node(exit.point,{exit:exit.id});
}
// Rooms: spawn -> inside the door -> door -> corridor.
for(const room of ROOMS){
  const spawn=roomSpawn(room);room.spawn=spawn;
  // In both LPs, follow the clear side aisle between the two doors.
  // A straight line to the far door would pass through the computer rows.
  const aisle=room.id.startsWith('LP_')?at(room.floor,spawn.x,Math.sign(spawn.z)*30.82):null;
  if(aisle)link(spawn,aisle,{room:room.id});
  for(const [x,z,axis,side] of room.doors){
    const along=(d)=>axis==='z'?at(room.floor,x,z+side*d):at(room.floor,x+side*d,z);
    const inner=room.floor===2&&axis==='z'&&Math.abs(z)>32;
    const corridorZ=inner?(z>0?INNER.n:INNER.s):(z>0?CORRIDOR[room.floor].n:CORRIDOR[room.floor].s);
    const join=axis==='z'?stop(room.floor,x,corridorZ):stop(room.floor,CORRIDOR[room.floor].w,z);
    const out=room.authored?[]:[along(.9)];
    const approach=aisle?[aisle,at(room.floor,x,aisle.z)]:[spawn,along(-.9)];
    path([...approach,at(room.floor,x,z),...out,join],{room:room.id});
  }
}
for(const l of lines){
  const pts=[l.a,...l.stops,l.b].sort((u,v)=>Math.hypot(u.x-l.a.x,u.z-l.a.z)-Math.hypot(v.x-l.a.x,v.z-l.a.z));
  path(pts,{corridor:l.name,floor:l.floor});
}

// ---------------------------------------------------------------- routing
// A fire blocks every edge that passes through one of its circles on the same storey.
export function edgeBlocked(a,b,fires){
  for(const fire of fires)for(const c of fire.parts){
    const {t,d}=segment(c,a,b),y=a.y+t*(b.y-a.y);
    if(Math.abs(y-fire.y)<1.6&&d<c.r+.25)return fire;
  }
  return null;
}
// Nearest point on the graph. Height weighs more so storeys never mix.
export function project(p){
  let best=null;
  for(const [k,list] of edges)for(const {to} of list){
    if(k>to)continue;
    const a=nodes.get(k),b=nodes.get(to),{q}=segment(p,a,b);
    const d=Math.hypot(p.x-q.x,(p.y-q.y)*3,p.z-q.z);
    if(!best||d<best.d)best={d,q,a,b};
  }
  return best;
}
// Shortest route from p to any exit avoiding the given fires (null when trapped).
export function evacuationRoute(p,fires=[],exits=EXITS.map(e=>e.id)){
  const goals=[...nodes.values()].filter(n=>n.exit&&exits.includes(n.exit));
  return findRoute(p,fires,goals.map(n=>[n,0]));
}

// Route to a wall-mounted APAR, using the corridor graph up to its approach.
export function aparRoute(p,station,fires){
  const end=project(station);
  if(!end||Math.abs(station.y-end.q.y)>.75)return null;
  const offset=Math.hypot(station.x-end.q.x,station.z-end.q.z);
  const t=offset>1.4?1-1.4/offset:0;
  const approach={x:end.q.x+t*(station.x-end.q.x),y:end.q.y,z:end.q.z+t*(station.z-end.q.z)};
  if(edgeBlocked(end.q,approach,fires))return null;
  const goals=[end.a,end.b].filter(n=>!edgeBlocked(n,end.q,fires))
    .map(n=>[n,Math.hypot(n.x-end.q.x,n.y-end.q.y,n.z-end.q.z)]);
  const start=project(p);
  const sameEdge=start&&start.a===end.a&&start.b===end.b;
  const route=sameEdge&&!edgeBlocked(start.q,end.q,fires)?{points:[start.q],stairs:[]}:findRoute(p,fires,goals);
  if(!route)return null;
  for(const point of [end.q,approach]){
    const last=route.points.at(-1);
    const length=Math.hypot(point.x-last.x,point.y-last.y,point.z-last.z);
    if(length>.01)route.points.push(point);
  }
  route.length=routeLength(route.points);
  return route;
}

function findRoute(p,fires,goals){
  const start=project(p);if(!start)return null;
  const dist=new Map(),next=new Map(),open=new Set();
  for(const [n,length] of goals){dist.set(n.key,length);open.add(n.key);}
  while(open.size){
    let current=null;for(const k of open)if(current===null||dist.get(k)<dist.get(current))current=k;
    open.delete(current);
    const a=nodes.get(current);
    for(const e of edges.get(current)){
      const b=nodes.get(e.to);if(edgeBlocked(a,b,fires))continue;
      const d=dist.get(current)+e.length;
      if(d<(dist.get(e.to)??Infinity)){dist.set(e.to,d);next.set(e.to,current);open.add(e.to);}
    }
  }
  const options=[start.a,start.b].filter(n=>dist.has(n.key)&&!edgeBlocked(start.q,n,fires))
    .map(n=>({n,d:Math.hypot(n.x-start.q.x,n.y-start.q.y,n.z-start.q.z)+dist.get(n.key)})).sort((u,v)=>u.d-v.d);
  if(!options.length)return null;
  const points=[start.q],stairs=[];
  for(let k=options[0].n.key;k;k=next.get(k)){
    const n=nodes.get(k),last=points[points.length-1];
    if(Math.hypot(n.x-last.x,n.y-last.y,n.z-last.z)>.01)points.push({x:n.x,y:n.y,z:n.z});
    const via=next.get(k)&&edges.get(k).find(e=>e.to===next.get(k));
    if(via?.stair&&stairs[stairs.length-1]!==via.stair)stairs.push(via.stair);
    if(!next.has(k))return {points,exit:n.exit,stairs,length:options[0].d};
  }
  return null;
}
export const routeLength=points=>points.reduce((sum,p,i)=>i?sum+Math.hypot(p.x-points[i-1].x,p.y-points[i-1].y,p.z-points[i-1].z):0,0);
// Point at a given distance along a polyline.
export function alongRoute(points,distance){
  let left=distance;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],l=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    if(left<=l){const t=l?left/l:0;return {x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),z:a.z+t*(b.z-a.z),index:i};}
    left-=l;
  }
  const last=points[points.length-1];return {...last,index:points.length-1};
}
export const graph={nodes,edges};
