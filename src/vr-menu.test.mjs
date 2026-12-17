import test from 'node:test';
import assert from 'node:assert/strict';

test('Quest menu selects every floor and level and shows the active drill',async t=>{
  let game;
  globalThis.AFRAME={
    THREE:{TextureLoader:class{load(){return {};}},DataTexture:class{}},
    registerComponent(name,component){if(name==='rescue-game')game=component;}
  };
  t.after(()=>{delete globalThis.AFRAME;delete globalThis.document;});
  await import('./game.js');
  class Element extends EventTarget{
    classes=new Set();
    classList={
      toggle:(key,on)=>on?this.classes.add(key):this.classes.delete(key),
      contains:key=>this.classes.has(key)
    };
    setAttribute(key,value){this[key]=value;}
    appendChild(){}
    querySelector(){return new Element();}
    get selectedOptions(){return this.options.filter(o=>o.value===this.value);}
  }
  const elements=new Map();
  const get=id=>{
    if(!elements.has(id))elements.set(id,new Element());
    return elements.get(id);
  };
  globalThis.document={getElementById:get,createElement:()=>new Element()};
  Object.assign(game,{el:{is:()=>true},state:{phase:'ready'},placePlayer(){},rig:{object3D:{rotation:{}}}});
  for(const id of ['start-floor','difficulty']){
    const select=get(id);
    select.options=[1,2,3].map(n=>({value:(id==='difficulty'?'':'evac-')+n,textContent:String(n)}));
    select.value=select.options[0].value;
    select.addEventListener('change',()=>{game.resetStart();game.updateVR();});
  }
  game.buildVRButtons();
  game.resetStart();
  game.updateVR();
  const button=name=>game.vrButtons.find(i=>(i.label.value===name||i.action===name)).button;
  assert.equal(button('start').classList.contains('interactive'),false);
  game.loaded=true;
  game.updateVR();
  assert.ok(button('start').classList.contains('interactive'));
  for(const floor of [1,2,3])for(const level of [1,2,3]){
    button('LANTAI '+floor).dispatchEvent(new Event('click'));
    button('LEVEL '+level).dispatchEvent(new Event('click'));
    assert.equal(game.scenario.floor,floor);
    assert.equal(game.scenario.level,level);
    assert.ok(get('vr-caption').value.includes('Level '+level));
  }
  game.state.phase='playing';
  get('clock').textContent='01:05';
  get('health-value').textContent='87%';
  get('apar-status').textContent='APAR 65% \u00b7 arahkan ke dasar api';
  game.updateVR();
  assert.ok(get('vr-caption').value.startsWith(game.controlLegend(true)));
  assert.match(get('vr-caption').value,/tanda APAR/);
  assert.equal(game.objective(),game.controlLegend());
  game.say('Ikuti Nara menuju pintu keluar.');
  assert.equal(get('caption').hidden,true);
  assert.equal(game.guideGoal(),null);
  assert.match(get('vr-status').value,/01:05.*87%.*APAR 65%$/);
  assert.ok(!button('LEVEL 2').classList.contains('interactive'));
  assert.ok(button('pause').classList.contains('interactive'));
  const {APAR_MOUNTS}=await import('./scenario-core.mjs');
  game.aparWorld=get('apar-model');game.aparHitbox=get('apar-hitbox');
  game.aparStations=APAR_MOUNTS.map(({point})=>({point,prop:{},sign:new Element(),hitbox:new Element()}));
  game.updateUI=()=>{game.updateAparUI();game.updateVR();};
  game.updateUI();
  for(const {point,sign,prop} of game.aparStations){
    game.position=()=>point;
    assert.ok(prop.visible&&sign.visible);
    assert.equal(game.nearbyApar(),point);
  }
  game.canPickUpApar=true;
  game.updateVR();
  assert.match(get('vr-caption').value,/Grip untuk mengambil APAR/);
  game.pickupApar();
  game.canPickUpApar=Boolean(game.nearbyApar());
  game.updateVR();
  assert.ok(get('apar-held-vr').visible);
  assert.equal(get('apar-held-desktop').visible,false);
  assert.match(get('vr-caption').value,/Bidik dasar api/);
  assert.match(get('vr-status').value,/APAR 100%/);
  game.state.aparCharge=0;
  game.updateUI();
  assert.ok(game.nearbyApar()&&game.aparStations.every(s=>s.sign.visible));
});
