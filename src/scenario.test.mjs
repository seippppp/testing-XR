import test from 'node:test';
import assert from 'node:assert/strict';
import {controllerTurn,rightTriggerPressed,thumbstick} from './controller-walk.mjs';

test('only the right XR trigger sprays, independently of right stick turn and click',()=>{
  const buttons=Array.from({length:4},()=>({pressed:false}));
  const right={handedness:'right',gamepad:{mapping:'xr-standard',axes:[0,0,.9,0],buttons}};
  buttons[3].pressed=true;
  assert.equal(thumbstick([right],'right').x,.9);
  assert.equal(rightTriggerPressed([right]),false);
  buttons[0].pressed=true;
  assert.equal(rightTriggerPressed([right]),true);
  assert.equal(rightTriggerPressed([{...right,handedness:'left'}]),false);
  assert.equal(rightTriggerPressed([]),false);
});
import {SPAWN,PATH,ASSEMBLY,FIRE,APAR,APAR_CAPACITY,isWalkable,canTravel,movePlayer,createState,updateProgress,isAimedAtFire,sprayExtinguisher} from './apar-drill.mjs';
test('closed door contains player; open doorway connects room to corridor',()=>{
  assert.equal(canTravel(SPAWN,{x:3.9,z:27},false),false);
  assert.equal(canTravel(SPAWN,{x:3.9,z:27},true),true);
  assert.equal(canTravel({x:8,z:32},{x:8,z:27},true),false);
});
test('entire alternate path is connected; blocked branch and courtyard shortcuts are excluded',()=>{
  for(let i=0;i<PATH.length-1;i++)assert.equal(canTravel(PATH[i],PATH[i+1],true),true);
  assert.equal(isWalkable({x:14,z:27},true),false);
  assert.equal(canTravel({x:3.9,z:27},ASSEMBLY,true),false);
  assert.deepEqual(movePlayer({x:12,z:27},4,0,true),{x:12,z:27});
});
test('classroom desks block movement and teleport, while the aisle stays open',()=>{
  assert.equal(isWalkable({x:6.5,z:33},true),false);
  assert.equal(canTravel({x:6.5,z:31},{x:6.5,z:34},true),false);
  assert.equal(canTravel(SPAWN,{x:3.9,z:30.3},true),true);
});
test('an active fire prevents completion even after reaching the assembly point',()=>{
  const state=createState();state.phase='playing';
  updateProgress(state,ASSEMBLY);assert.equal(state.phase,'playing');
  state.aparHeld=true;updateProgress(state,ASSEMBLY);assert.equal(state.checkpoint,2);
  sprayExtinguisher(state,2.4,true);
  state.phase='paused';updateProgress(state,ASSEMBLY);assert.equal(state.phase,'paused');
  state.phase='playing';updateProgress(state,ASSEMBLY);assert.equal(state.phase,'complete');
  assert.equal(state.checkpoint,4);assert.equal(createState().fireExtinguished,false);
});
test('APAR sprays only while carried and aimed at the nearby fire',()=>{
  const state=createState(),origin={x:11.5,y:1.8,z:27};
  const toward={x:FIRE.x-origin.x,y:FIRE.y-origin.y,z:FIRE.z-origin.z};
  assert.equal(isAimedAtFire(origin,toward),true);
  assert.equal(isAimedAtFire(origin,{x:-1,y:0,z:0}),false);
  assert.equal(isAimedAtFire({x:3,y:1.8,z:27},toward),false);
  const inside={x:9,y:1.8,z:30.5};
  assert.equal(isAimedAtFire(inside,{x:FIRE.x-inside.x,y:FIRE.y-inside.y,z:FIRE.z-inside.z}),false);
  state.phase='playing';
  assert.equal(sprayExtinguisher(state,1,true),false);
  state.aparHeld=true;
  assert.equal(sprayExtinguisher(state,1,false),true);
  assert.equal(state.fireStrength,1);
  assert.equal(sprayExtinguisher(state,2.4,true),true);
  assert.equal(state.fireExtinguished,true);
  assert.equal(state.fireStrength,0);
  assert.equal(sprayExtinguisher(state,1,false),true);
  assert.equal(createState().aparCharge,APAR_CAPACITY);
});
import {levels} from './floor-navigation.mjs';
import {traceRoute,walkRoute} from './apar-navigation.mjs';
import {APAR_MOUNTS,activeFires,applyFireDamage,createState as createEvacuationState,extinguishFire,fireDistance,planScenario,updateProgress as advanceEvacuation} from './scenario-core.mjs';
import {DOORWAYS,EXITS,IF104_DOOR,ROOMS,doorwayBox,edgeBlocked,evacuationRoute} from './building-map.mjs';
import {seats,screens} from './classroom-layout.mjs';
import {guideRoute,GOALS} from './guide-route.mjs';
import {NaraGuide} from './nara-guide.js';

const classrooms=ROOMS.filter(room=>room.floor===1);
test('floor 1 furniture matches each room and fits between TC walls without overlap',()=>{
  // Interior limits [minX,maxX,minZ,maxZ] from TC, excluding pillars and IF 110 partitions.
  const bounds={
    IF_101:[25.42,32.90,30.1,38.65], IF_102:[17.72,25.20,30.1,38.65],
    IF_103:[10.03,17.51,30.1,38.65], IF_104:[2.33,9.81,30.1,38.65],
    IF_105:[-13.06,2.11,30.1,38.65], IF_106:[-31.34,-23.22,7.78,15.19],
    IF_107:[-31.79,-23.22,-7.61,7.57], IF_108:[-31.79,-23.22,-15.30,-7.82],
    IF_110:[-3.16,2.05,-38.67,-31.74], IF_111:[9.87,17.35,-38.67,-30.11],
    IF_112:[17.57,25.05,-38.67,-30.11], IF_113:[25.26,32.74,-38.67,-30.11]
  };
  assert.deepEqual(new Set(seats.map(s=>s.room)),new Set(classrooms.map(r=>r.id)));
  for(const {id} of classrooms){
    const desks=seats.filter(s=>s.room===id);
    assert.deepEqual(new Set(desks.map(s=>s.style)),new Set(id==='IF_107'?['maple','walnut']:['wood']),id);
    const [left,right,near,far]=bounds[id];
    desks.forEach(({x,z,halfX,halfZ},i)=>{
      assert.ok(halfX>0&&halfZ>0&&x-halfX>=left&&x+halfX<=right&&z-halfZ>=near&&z+halfZ<=far,id);
      for(const other of desks.slice(0,i)){
        assert.ok(Math.abs(x-other.x)>=halfX+other.halfX||Math.abs(z-other.z)>=halfZ+other.halfZ,id);
      }
    });
  }
});

test('chairs face the side wall near the entrance, except IF 104 and IF 107',()=>{
  // World-space front vectors, derived from the side of the first doorway.
  const front={
    IF_101:[1,0], IF_102:[-1,0], IF_103:[1,0], IF_104:[0,-1],
    IF_105:[1,0], IF_106:[0,1], IF_107:[-1,0], IF_108:[0,-1],
    IF_110:[1,0], IF_111:[1,0], IF_112:[-1,0], IF_113:[1,0]
  };
  for(const {room,yaw,halfX,halfZ} of seats){
    const [dx,dz]=front[room];
    assert.ok(Math.abs(-Math.sin(yaw)-dx)<1e-6&&Math.abs(-Math.cos(yaw)-dz)<1e-6,room);
    assert.equal(halfX>halfZ,dx!==0,room);
  }
  const desks=seats.filter(s=>s.room==='IF_107');
  assert.equal(screens.length,2);
  assert.ok(screens[0].z<0&&screens[1].z>0);
  for(const tv of screens){
    assert.ok(tv.x-tv.halfX> -32.41 && Math.abs(tv.z)+tv.halfZ<7.57);
    assert.ok(desks.every(s=>s.x-s.halfX-(tv.x+tv.halfX)>=1));
  }
});

test('desks leave a clear aisle to every ground-floor door and the IF 104 extinguisher',()=>{
  for(const {id,doors,spawn} of classrooms){
    const desks=seats.filter(s=>s.room===id);
    function checkPath(points){
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.05));
        for(let j=0;j<=steps;j++){
          const x=a.x+(b.x-a.x)*j/steps,z=a.z+(b.z-a.z)*j/steps;
          assert.ok(!desks.some(s=>Math.abs(x-s.x)<s.halfX+.25&&Math.abs(z-s.z)<s.halfZ+.25),id);
        }
      }
    }
    for(const [x,z,axis,side] of doors){
      const inside={x,z};
      inside[axis]-=side*.9;
      checkPath([spawn,inside,{x,z}]);
    }
    if(id==='IF_104')checkPath([spawn,...guideRoute(spawn,'apar'),APAR]);
  }
});

test('Nara appears in front of the camera and moves and turns smoothly when rerouted',()=>{
  const model={rotation:{},position:{set(x,y,z){Object.assign(this,{x,y,z});}}};
  const nara=new NaraGuide(model);
  const blocked=planScenario({floor:3,level:2,random:()=>0});
  const state=createEvacuationState();
  const eyeY=blocked.spawn.y+1.6;
  const eye={...blocked.spawn,y:eyeY};
  const view={x:1,z:0};
  nara.update(blocked.spawn,activeFires(blocked,state),0,0,eye,view);
  assert.equal(model.visible,true);
  assert.equal(nara.route.stairs[0],blocked.solution.stairs[0]);
  const start={...model.position};
  const facingPlayer=player=>Math.atan2(player.x-model.position.x,player.z-model.position.z);
  assert.equal(start.x,eye.x+2.6);
  assert.equal(start.z,eye.z);
  assert.equal(model.rotation.y,facingPlayer(blocked.spawn));
  assert.ok(Math.abs(model.position.y+.426-(eyeY-.15))<1e-6);
  const movingPlayer={...blocked.spawn,x:blocked.spawn.x+.08};
  const movingEye={...movingPlayer,y:eyeY};
  const initialYaw=model.rotation.y;
  nara.update(movingPlayer,activeFires(blocked,state),50,.05,movingEye,view);
  const step=Math.hypot(model.position.x-start.x,model.position.z-start.z);
  assert.ok(step>0&&step<=.15+1e-6);
  assert.ok(Math.abs(model.rotation.y-initialYaw)<=.2+1e-6);
  movingEye.y-=.25;
  for(let time=100;time<=3100;time+=50){
    nara.update(movingPlayer,activeFires(blocked,state),time,.05,movingEye,view);
  }
  assert.ok(Math.cos(model.rotation.y-facingPlayer(movingPlayer))>1-1e-6);
  assert.ok(Math.abs(model.position.y+.426-(eyeY-.25-.15))<1e-6);

  nara.reset();
  const spreading=planScenario({floor:3,level:3,random:()=>0});
  nara.update(spreading.spawn,activeFires(spreading,state),0,0,eye,view);
  const initialStair=nara.route.stairs[0];
  const beforeReroute={...model.position};
  state.erupted.push(spreading.fires[0].id);
  nara.update(spreading.spawn,activeFires(spreading,state),50,.05,eye,view);
  assert.notEqual(nara.route.stairs[0],initialStair);
  assert.deepEqual(model.position,beforeReroute);
  nara.reset();
  assert.equal(model.visible,false);
});

test('TC door openings line up with the classroom routes and preserve the frames',()=>{
  const classroom=ROOMS.find(r=>r.id==='IF_104');
  assert.equal(classroom.spawn.x,IF104_DOOR.x);
  assert.equal(SPAWN.x,IF104_DOOR.x);
  for(const room of ROOMS.filter(r=>!r.authored)){
    for(const [x,z,axis] of room.doors){
      assert.ok(DOORWAYS[room.floor].some(([dx,dz,a])=>dx===x&&dz===z&&a===axis),room.id);
    }
  }
  // Bounds of the three offset glass panels in TC. A ray on the centre
  // line alone would miss the narrow seam between the two halves of RPL.
  for(const [room,floor,xMin,xMax,zMin,zMax,top] of [
    ['IF 223',2,-1.020,-.109,-35.506,-35.466,7.077],
    ['Pintu 124',2,30.215,31.671,-29.808,-29.769,6.962],
    ['RPL',3,30.157,31.449,29.781,29.820,10.871]
  ]){
    const boxes=DOORWAYS[floor].map(d=>doorwayBox(floor,d));
    assert.ok(boxes.some(b=>b.x0<=xMin&&b.x1>=xMax&&b.z0<=zMin&&b.z1>=zMax&&b.y1>=top),room);
  }
});

test('level 2 closes the closest exit and keeps the farther route open from every classroom',()=>{
  for(const room of ROOMS){
    const scenario=planScenario({floor:room.floor,level:2,roomId:room.id});
    const state=createEvacuationState();
    state.phase='playing';
    const fires=activeFires(scenario,state);
    assert.equal(evacuationRoute(scenario.spawn,fires,[scenario.nearest.exit]),null,room.id);
    assert.ok(scenario.solution.length>scenario.nearest.length,room.id);
    const {points,exit}=scenario.solution;
    assert.notEqual(exit,scenario.nearest.exit,room.id);
    assert.ok(points.slice(1).every((point,i)=>!edgeBlocked(points[i],point,fires)),room.id);
    advanceEvacuation(scenario,state,EXITS.find(exit=>exit.id===scenario.nearest.exit).point);
    assert.equal(state.phase,'playing',room.id);
    advanceEvacuation(scenario,state,points.at(-1));
    assert.equal(state.exit,exit,room.id);
  }
});

test('level 3 Nara leads to an APAR, stops before the fire, then leads to the assembly point',()=>{
  const scenario=planScenario({floor:3,level:3,random:()=>0});
  const state=createEvacuationState();
  const [fire]=scenario.fires;
  const model={rotation:{},position:{set(x,y,z){Object.assign(this,{x,y,z});}}};
  const nara=new NaraGuide(model);
  const eye={...scenario.spawn,y:scenario.spawn.y+1.6};
  state.erupted.push(fire.id);
  const guidance={exit:scenario.nearest.exit,clearFire:true};
  const stations=APAR_MOUNTS.map(mount=>mount.point);
  const view={x:0,z:-1};
  nara.update(scenario.spawn,activeFires(scenario,state),0,0,eye,view,{...guidance,stations});
  const pickup=nara.route.points.at(-1);
  assert.ok(stations.some(station=>Math.abs(station.y-pickup.y)<.75&&Math.hypot(station.x-pickup.x,station.z-pickup.z)<=2.1));
  const pickupEye={...pickup,y:pickup.y+1.6};
  nara.update(pickup,activeFires(scenario,state),50,.05,pickupEye,view,guidance);
  assert.equal(nara.route.blockingFire,fire);
  assert.ok(fireDistance(fire,nara.route.points.at(-1))>=3);
  assert.equal(extinguishFire(state,fire,2.4),true);
  nara.update(pickup,activeFires(scenario,state),100,.05,pickupEye,view,guidance);
  assert.equal(nara.route.blockingFire,undefined);
  assert.deepEqual(nara.route.points.at(-1),scenario.nearest.points.at(-1));
});

test('evacuation fire loses heat as APAR spray suppresses its flames',()=>{
  const state=createEvacuationState();
  state.phase='playing';
  const point={x:0,y:levels[0],z:0};
  const fire={id:'corridor',y:point.y,parts:[{...point,r:1.5}]};
  applyFireDamage(state,point,[fire],1);
  assert.equal(state.health,76);
  assert.equal(extinguishFire(state,fire,1.2),false);
  applyFireDamage(state,point,[fire],1);
  assert.equal(state.health,64);
  assert.equal(extinguishFire(state,fire,1.2),true);
  applyFireDamage(state,point,[fire],1);
  assert.equal(state.health,64);
});

test('background flames weaken under APAR and stop damaging HP when extinguished',()=>{
  const state=createEvacuationState();
  state.phase='playing';
  const fire={id:'ambient-0',y:levels[1],heatStrength:.4,heatReach:1.35,parts:[{x:0,z:0,r:1.25}]};
  const near={x:1.5,y:levels[1],z:0};
  applyFireDamage(state,{x:3,y:levels[1],z:0},[fire],1);
  applyFireDamage(state,{x:1.5,y:levels[0],z:0},[fire],1);
  assert.equal(state.health,100);
  applyFireDamage(state,near,[fire],1);
  const damage=100-state.health;
  assert.ok(damage>0);
  assert.equal(extinguishFire(state,fire,1.2),false);
  const before=state.health;
  applyFireDamage(state,near,[fire],1);
  assert.ok(before-state.health<damage);
  assert.equal(extinguishFire(state,fire,1.2),true);
  const after=state.health;
  applyFireDamage(state,near,[fire],1);
  assert.equal(state.health,after);
});

test('stacked corridors cannot teleport vertically; both staircases connect in both directions',()=>{
  for(let i=0;i<2;i++){
    const low=levels[i],high=levels[i+1],mid=(low+high)/2;
    assert.equal(traceRoute({x:-20.5,y:low,z:27},{x:-20.5,y:high,z:27},true),null);
    const steps=[[-20.5,16.8,low],[-25.3,16.8,low],[-30.8,16.8,mid],[-31.45,16.8,mid],
      [-31.45,19.5,mid],[-30.8,19.5,mid],[-25.3,19.5,high],[-20.5,19.5,high]].map(([x,z,y])=>({x,y,z}));
    for(const points of [steps,[...steps].reverse()]){
      let p=points[0];
      for(const dest of points.slice(1)){
        assert.ok(traceRoute(p,dest,true));
        const dx=(dest.x-p.x)/120,dz=(dest.z-p.z)/120;
        for(let j=0;j<120;j++)p=walkRoute(p,dx,dz,true);
        assert.ok(Math.hypot(p.x-dest.x,p.y-dest.y,p.z-dest.z)<.01);
      }
    }
  }
});
test('floor guide follows Nara: APAR in class, fire in east corridor, assembly via west corridor and stairs',()=>{
  const end=r=>r[r.length-1];
  const fromClass=guideRoute({x:3.9,y:.21,z:37.4},'apar');
  assert.deepEqual(end(fromClass),GOALS.apar);
  assert.ok(fromClass.every(p=>p.z>30),'stays inside IF 104');
  const toFire=guideRoute({x:8.6,y:.21,z:31.4},'fire');
  assert.ok(toFire.some(p=>p.x===IF104_DOOR.x&&p.z===IF104_DOOR.z),'leaves through the door');
  assert.deepEqual(end(toFire),GOALS.fire);
  const toAssembly=guideRoute({x:11.7,y:.21,z:27},'assembly');
  assert.ok(toAssembly.some(p=>p.x===-20.5&&p.z===-26.5),'uses the west corridor, not the courtyard');
  assert.deepEqual(end(toAssembly),GOALS.assembly);
  const fromTop=guideRoute({x:-8,y:8.46,z:27},'apar');
  for(let i=1;i<fromTop.length;i++)assert.ok(fromTop[i].y<=fromTop[i-1].y+1e-9,'only descends');
  assert.deepEqual(end(fromTop),GOALS.apar);
});

import {stations,displays} from './lab-layout.mjs';
const labs=ROOMS.filter(r=>r.floor===3);
test('floor 3 workstations cover all labs without overlapping and LP desks face their TVs',()=>{
  assert.deepEqual(new Set(stations.map(s=>s.room)),new Set([...labs.map(r=>r.id),'MCI']));
  stations.forEach(({room,x,z,yaw,style,halfX,halfZ},i)=>{
    const lp=room.startsWith('LP_');
    assert.equal(style,lp?'lp':'lab',room);
    assert.deepEqual([halfX,halfZ],Math.abs(Math.sin(yaw))>.5?[.62,.56]:[.56,.62],room);
    for(const other of stations.slice(0,i)){
      assert.ok(Math.abs(x-other.x)>=halfX+other.halfX-1e-6||
        Math.abs(z-other.z)>=halfZ+other.halfZ-1e-6,`${room} overlaps ${other.room} at ${x}, ${z}`);
    }
    if(lp){
      assert.ok(Math.sin(yaw)>.999,room);
      assert.ok(displays.some(tv=>tv.room===room&&tv.x<x-halfX&&Math.sin(tv.yaw)>.999),room);
    }
  });
});

test('floor 3 desks leave door openings, spawns and evacuation routes clear',()=>{
  // Besides the playable entrances, keep the passages into the partitioned
  // rooms clear. Endpoints below come from the TC walls and glass frames.
  const partitions={
    KCV:[[16.58,35.94,'z',.87]], ALPRO:[[13.47,-35.75,'z',.86]],
    PKT:[[29.15,-38.02,'x',.48]], KBJ:[[21.25,30.27,'x',.4]],
    NETICS:[[-30.33,3.68,'z',.64],[-24.16,3.68,'z',.88]],
    GIGA:[[-29.85,-12.07,'x',.46],[-29.09,-11.58,'z',.57]],
    LP_1:[[5.92,30.45,'x',.55],[5.92,31.48,'x',.55],[5.92,37.35,'x',.55]],
    LP_2:[[5.76,-33.79,'x',.5],[5.76,-34.84,'x',.5]],
    MCI:[[20.85,-29.38,'z',.4],[26.12,-29.38,'z',.4],[20.91,-33.35,'z',.4],[24.75,-33.35,'z',.4]]
  };
  for(const {id,doors,spawn} of [...labs,{id:'MCI',doors:[]}]){
    const desks=stations.filter(s=>s.room===id);
    const entrances=doors.map(([x,z,axis])=>[x,z,axis,id==='NETICS'?1.305:.94]);
    for(const [x,z,axis,halfWidth] of [...entrances,...(partitions[id]||[])]){
      for(const s of desks){
        const dx=Math.max(0,Math.abs(s.x-x)-s.halfX-(axis==='z'?halfWidth:0));
        const dz=Math.max(0,Math.abs(s.z-z)-s.halfZ-(axis==='x'?halfWidth:0));
        assert.ok(Math.hypot(dx,dz)>=1.5,`${id} doorway at ${x}, ${z}`);
      }
    }
    if(!spawn)continue;
    for(const exit of EXITS){
      const route=evacuationRoute(spawn,[],[exit.id]);
      assert.ok(route,id);
      let a=spawn;
      for(const b of route.points){
        if(b.y<levels[2]-.1)break;
        const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.05));
        for(let i=0;i<=n;i++){
          const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
          assert.ok(!desks.some(s=>Math.abs(x-s.x)<s.halfX+.25&&Math.abs(z-s.z)<s.halfZ+.25),
            `${id} to ${exit.id} at ${x}, ${z}`);
        }
        a=b;
      }
    }
  }
});

import {offices, officeColliders, guestX, guestZ, lecturerZ} from './office-layout.mjs';

const officeEntrances = new Map(ROOMS.filter(r=>r.floor===2).map(r=>[r.id,r.doors[0]]));
// Additional cubicles in the TC mesh which aren't scenario starting points.
officeEntrances.set('IF_217B',[-6.53,35.44,'z',-1]);
officeEntrances.set('IF_218',[-5.95,30.39,'x',-1]);
officeEntrances.set('Ruang_Sebelah_225',[2.785,-35.49,'z',1]);

test('lecturers face the entrance wall with two visitor chairs across each desk',()=>{
  const wide=new Set(['IF_217A','IF_217B','IF_223','IF_224']);
  assert.deepEqual(new Set(offices.map(o=>o.room)),new Set(officeEntrances.keys()));
  assert.equal(guestX.length,2);
  assert.ok(guestX[1]-guestX[0]>.49&&guestZ>.68&&lecturerZ<-.68);
  for(const [room,[x,z,axis,side]] of officeEntrances){
    const desks=offices.filter(o=>o.room===room);
    assert.equal(desks.length,wide.has(room)?2:1,room);
    assert.ok(DOORWAYS[2].some(([a,b,d])=>a===x&&b===z&&d===axis),room);
    for(const desk of desks){
      const direction=axis==='z'?Math.cos(desk.yaw):Math.sin(desk.yaw);
      assert.ok(direction*side>.999,room);
      const depth=axis==='z'?z-desk.z:x-desk.x;
      assert.ok(depth*side>2,room);
      for(const other of offices){
        if(other===desk)continue;
        assert.ok(Math.abs(other.x-desk.x)>2.2||Math.abs(other.z-desk.z)>2.2,room);
      }
    }
  }
});

test('office desks and chairs leave the door openings and walk to the hall clear',()=>{
  assert.equal(officeColliders.length,offices.length*4);
  for(const item of officeColliders){
    const {x,z,halfX,halfZ,room}=item;
    for(const [a,b,axis,width] of DOORWAYS[2]){
      const dx=Math.max(0,Math.abs(x-a)-halfX-(axis==='z'?width/2:0));
      const dz=Math.max(0,Math.abs(z-b)-halfZ-(axis==='x'?width/2:0));
      assert.ok(Math.hypot(dx,dz)>1.1,room);
    }
    const [a,b,axis,side]=officeEntrances.get(room);
    for(let i=0;i<=22;i++){
      const p={x:a,z:b};
      p[axis]-=side*i/10;
      assert.ok(Math.abs(p.x-x)>halfX+.45||Math.abs(p.z-z)>halfZ+.45,room);
    }
  }
});

test('the IF 101 passage completes drills beyond the parking steps when its exit is available',()=>{
  const exit=EXITS.find(e=>e.id==='motor-if101');
  assert.equal(EXITS.length,3);
  for (const level of [1,2,3]) {
    const scenario=planScenario({floor:1,roomId:'IF_101',level,random:()=>.5});
    const state=createEvacuationState();
    state.phase='playing';
    // Follow both diagonals and the short straight section around IF 101.
    for (const [x,z,y] of [[30.91,27.76,.21],[33.5,27.76,.21],[34.02,27.76,.21],
      [38.51,32.25,.21],[38.51,35.74,.21],[34.77,39.48,.21],
      [34.77,41.22,.09],[34.77,42.48,4.33],[32,42.48,.02]]) {
      advanceEvacuation(scenario,state,{x,y,z});
      assert.equal(state.phase,'playing',`level ${level} at ${x},${z}`);
    }
    assert.equal(scenario.nearest.exit,exit.id);
    advanceEvacuation(scenario,state,exit.point);
    if(level===2){
      assert.equal(state.phase,'playing');
      advanceEvacuation(scenario,state,EXITS.find(e=>e.id===scenario.solution.exit).point);
    }
    assert.equal(state.phase,'complete');
    assert.equal(state.exit,level===2?scenario.solution.exit:exit.id);
  }
});

test('Nara keeps two metres of clearance while approached on both guided levels',()=>{
  for(const level of [2,3]){
    const model={rotation:{},position:{set(x,y,z){Object.assign(this,{x,y,z});}}};
    const nara=new NaraGuide(model);
    const scenario=planScenario({floor:3,level,random:()=>0});
    const fires=activeFires(scenario,createEvacuationState());
    let player={...scenario.spawn};
    for(let i=0;i<90;i++){
      const eye={...player,y:player.y+1.6};
      nara.update(player,fires,i*50,.05,eye,{x:1,z:0},{clearFire:level===3,exit:scenario.solution.exit});
      const dx=model.position.x-eye.x,dz=model.position.z-eye.z;
      const gap=Math.hypot(dx,dz);
      assert.ok(gap>=2-1e-6);
      player={...player,x:player.x+.09*dx/gap,z:player.z+.09*dz/gap};
    }
  }
});

test('right stick yaw is linear outside the dead zone and independent of refresh rate',()=>{
  for(const x of [-.15,0,.15])assert.equal(controllerTurn(x,1/90),0);
  for(const hz of [72,90,120]){
    for(const [x,yaw] of [[1,-Math.PI/2],[-1,Math.PI/2],[.575,-Math.PI/4]]){
      let angle=0;
      for(let i=0;i<hz;i++)angle+=controllerTurn(x,1/hz);
      assert.ok(Math.abs(angle-yaw)<1e-10);
    }
  }
});
