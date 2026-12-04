import test from 'node:test';
import assert from 'node:assert/strict';
import {SPAWN,PATH,ASSEMBLY,FIRE,APAR_CAPACITY,isWalkable,canTravel,movePlayer,createState,updateProgress,isAimedAtFire,sprayExtinguisher} from './apar-drill.mjs';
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
test('floor guide follows Nara: APAR in class, fire in east corridor, assembly via west corridor and stairs',async()=>{
  const {guideRoute,GOALS}=await import('./guide-route.mjs');
  const end=r=>r[r.length-1];
  const fromClass=guideRoute({x:3.9,y:.21,z:37.4},'apar');
  assert.deepEqual(end(fromClass),GOALS.apar);
  assert.ok(fromClass.every(p=>p.z>30),'stays inside IF 104');
  const toFire=guideRoute({x:8.6,y:.21,z:31.4},'fire');
  assert.ok(toFire.some(p=>p.x===3.9&&p.z===29.5),'leaves through the door');
  assert.deepEqual(end(toFire),GOALS.fire);
  const toAssembly=guideRoute({x:11.7,y:.21,z:27},'assembly');
  assert.ok(toAssembly.some(p=>p.x===-20.5&&p.z===-26.5),'uses the west corridor, not the courtyard');
  assert.deepEqual(end(toAssembly),GOALS.assembly);
  const fromTop=guideRoute({x:-8,y:8.46,z:27},'apar');
  for(let i=1;i<fromTop.length;i++)assert.ok(fromTop[i].y<=fromTop[i-1].y+1e-9,'only descends');
  assert.deepEqual(end(fromTop),GOALS.apar);
});
