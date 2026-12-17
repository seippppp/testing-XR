import {PowderJet} from './powder-jet.js';
import {WorldWalk} from './world-walk.js';
import {eastCourtyard,extendMotorcyclePark} from './east-courtyard.js';
import {openDoorways,closeIF107Windows,openParkingPassage} from './doorways.js';
import {EXITS,IF104_DOOR,ROOMS,STAIRS,edgeBlocked,evacuationRoute,reachedExit,exitsByDistance} from './building-map.mjs';
import {APAR_MOUNTS,LEVELS,createState as createEvacuationState,planScenario,activeFires,knownFires,applyFireDamage,extinguishFire,updateProgress as advanceEvacuation} from './scenario-core.mjs';
import {FloorGuide} from './floor-guide.js';
import {DamageBorder} from './damage-border.js';
import {NaraGuide} from './nara-guide.js';
import {Incident,buildingFireSites,plumes,setPlumeStrength,markFireSites,weatherBuilding} from './fire-incident.js';
import {IncidentAudio} from './incident-audio.js';
import {APAR_HINTS,nextNaraReply} from './nara-lines.js';
import {controllerStep,controllerTurn,rightTriggerPressed,thumbstick} from './controller-walk.mjs';
import {levels,floorNumber} from './floor-navigation.mjs';
import {scannedSurface, mapSurface, matteBuildingSurfaces, setDaylight} from './scene-surfaces.js';
import {labFurniture} from './lab-furniture.js';
import {officeFurniture} from './office-furniture.js';
import {classroomFurniture,classroomColliders} from './classroom-furniture.js';
import {SPAWN,APAR,FIRE,APAR_CAPACITY,distance,createState,updateProgress,sprayExtinguisher} from './apar-drill.mjs';
import {upperStart} from './apar-navigation.mjs';
const T=AFRAME.THREE;
const $=id=>document.getElementById(id);
const timeLabel=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
// Only the courtyard parapets have a top edge 2 m above these two slabs.
function lowerBalconyWalls(building){
  const height=1.2,point=new T.Vector3();
  building.updateWorldMatrix(true,true);
  for(const floor of [2,3]){
    const base=levels[floor-1];
    building.getObjectByName('Lantai_'+floor)?.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const pos=mesh.geometry.attributes.position,inverse=mesh.matrixWorld.clone().invert();
      let changed=false;
      for(let i=0;i<pos.count;i++){
        point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
        if(Math.abs(point.y-base-2)>.01||point.x< -19.6||Math.abs(point.z)>27)continue;
        point.y=base+height;
        pos.setY(i,point.applyMatrix4(inverse).y);
        changed=true;
      }
      if(changed){
        pos.needsUpdate=true;
        mesh.geometry.computeBoundingBox();
        mesh.geometry.computeBoundingSphere();
      }
    });
  }
}
AFRAME.registerComponent('rescue-game',{
  init(){
    this.state=createState();this.keys=new Set();this.loaded=false;this.doorAngle=0;this.effectTime=0;this.sprayHeld=false;this.sprayTime=0;this.gentle=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.rig=$('rig');this.eyes=$('eyes');this.environment=$('environment');
    this.damageBorder=new DamageBorder(this.el.object3D);
    this.aparWorld=$('apar-model');this.aparHitbox=$('apar-hitbox');this.heldDesktop=$('apar-held-desktop');this.aparStations=[];
    this.heldDesktop.addEventListener('model-loaded',()=>this.prepareHeldApar());
    if(this.heldDesktop.getObject3D('mesh'))this.prepareHeldApar();
    this.currentHint='Saya Nara, pemandu virtual untuk latihan ini. Tekan Mulai untuk berlatih.';
    this.heading=new T.Vector3();
    this.exterior=$('campus-exterior');
    for(const entity of [this.environment,this.exterior]){
      entity.addEventListener('model-loaded',()=>this.onModel());
      entity.addEventListener('model-error',()=>{$('load-error').textContent='Gagal memuat '+entity.getAttribute('gltf-model')+'. Muat ulang halaman.';});
    }

    this.audioEnabled=$('audio-enabled').checked;
    this.buildRoom();weatherBuilding($('authored').getObject3D('training-room'));this.buildEffects();this.buildSpray();this.buildMarkers();this.buildVRButtons();
    this.el.addEventListener('renderstart',()=>this.onModel(),{once:true});
    this.onModel();this.resetStart();this.updateUI();
    $('start-floor').addEventListener('change',()=>{if(this.state.phase==='ready'){this.resetStart();this.updateUI();}});
    $('difficulty').addEventListener('change',()=>{if(this.state.phase==='ready'){this.resetStart();this.updateUI();}});
    document.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>this.action(button.dataset.action)));
    this.keyDown=e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space'].includes(e.code))e.preventDefault();this.keys.add(e.code);if(e.code==='Space')this.setSpraying(true);if(e.repeat)return;const action={KeyE:'interact',KeyQ:'pickup-apar',KeyH:'help',KeyP:'pause',Escape:'pause'}[e.code];if(action)this.action(action);};
    this.keyUp=e=>{this.keys.delete(e.code);if(e.code==='Space')this.setSpraying(false);};
    window.addEventListener('keydown',this.keyDown);window.addEventListener('keyup',this.keyUp);
    window.addEventListener('blur',()=>{this.keys.clear();this.setSpraying(false);if(this.state.phase==='playing')this.action('pause');});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.state.phase==='playing'){this.setSpraying(false);this.action('pause');}});
    this.aparWorld.addEventListener('click',()=>this.pickupApar());this.aparHitbox.addEventListener('click',()=>this.pickupApar());
    const sprayButton=$('spray-button');
    sprayButton.addEventListener('pointerdown',e=>{e.preventDefault();sprayButton.setPointerCapture(e.pointerId);this.setSpraying(true);});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])sprayButton.addEventListener(event,()=>this.setSpraying(false));
    this.canvasDown=e=>{if(e.button===0&&e.pointerType==='mouse')this.setSpraying(true);};
    this.pointerUp=()=>{if(!this.el.is('vr-mode'))this.setSpraying(false);};
    window.addEventListener('pointerup',this.pointerUp);
    this.el.addEventListener('render-target-loaded',()=>this.bindSprayCanvas());
    if(this.el.canvas)this.bindSprayCanvas();
    for(const button of document.querySelectorAll('[data-move]')){
      const key={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD'}[button.dataset.move];
      button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);this.keys.add(key);});
      for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>this.keys.delete(key));
    }
    $('audio-enabled').addEventListener('change',()=>{this.audioEnabled=$('audio-enabled').checked;this.updateAudio();this.updateVR();});
    $('gentle').checked=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('gentle').addEventListener('change',()=>{this.gentle=$('gentle').checked;this.updateVR();});
    this.el.addEventListener('enter-vr',()=>{document.body.classList.add('vr');$('vr-hud').setAttribute('visible',true);$('right-hand').object3D.add(this.sprayGroup);this.sprayGroup.position.set(0,-.15,-.25);this.updateUI();});
    this.el.addEventListener('exit-vr',()=>{document.body.classList.remove('vr');$('vr-hud').setAttribute('visible',false);this.setSpraying(false);this.eyes.object3D.add(this.sprayGroup);this.sprayGroup.position.set(.3,-.35,-.8);if(this.state.phase==='playing')this.action('pause');this.updateUI();});
    for(const id of ['left-hand','right-hand']){
      $(id).addEventListener('bbuttondown',()=>this.action('pause'));$(id).addEventListener('ybuttondown',()=>this.action('pause'));
      $(id).addEventListener('gripdown',()=>{if(this.nearbyApar())this.action('pickup-apar');});
      const requestHelp=()=>this.action(this.interactionTarget()?'interact':'help');
      $(id).addEventListener('abuttondown',requestHelp);$(id).addEventListener('xbuttondown',requestHelp);
    }
  },
  onModel(){
    const building=this.environment.getObject3D('mesh'),campus=this.exterior.getObject3D('mesh');
    if(this.loaded||!this.el.renderStarted||!this.doorPivot||!building||!campus)return;
    // TC includes the roof slab, both SPMB rooms and their stairs. The campus
    // asset's optional pitched roofs would cut through them and our colliders.
    const oldRoof=campus.getObjectByName('Architecture');
    if(oldRoof)oldRoof.visible=false;
    lowerBalconyWalls(building);
    closeIF107Windows(building);
    openDoorways(building);
    openParkingPassage(building);
    extendMotorcyclePark(campus);
    matteBuildingSurfaces(building);
    weatherBuilding(building);
    const treeAnchors=[];
    campus.traverse(o=>{if(o.name.startsWith('TreeFire_'))treeAnchors.push(o);});
    // Replant the trees formerly hidden on the east bank behind the stage
    // and beside the new path. Keep them outside the existing fire scenarios.
    const garden=[[43.7,18],[34.96,10.76],[43.02,5.66],[43.52,-2.5],
      [37.3,-9.69],[43.36,26.5],[44.18,34.45],[43.27,-10.69],[42,42],[41.74,10.2]];
    const retainedTrees=treeAnchors.map(tree=>tree.userData.base[0]<25);
    treeAnchors.forEach((tree,i)=>tree.visible=retainedTrees[i]);
    campus.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.geometry.index||!['Burnt bark','Exposed wood','Leaf sprays'].includes(mesh.material.name))return;
      // Each primitive packs an equal number of triangles per tree in anchor order.
      const indices=mesh.geometry.index.array;
      const stride=indices.length/treeAnchors.length;
      if(!Number.isInteger(stride/3))return;
      const pos=mesh.geometry.attributes.position;
      let next=0;
      retainedTrees.forEach((keep,i)=>{
        if(keep||next>=garden.length)return;
        const [x,y,z]=treeAnchors[i].userData.base;
        const [tx,tz]=garden[next++];
        const vertices=new Set(indices.subarray(i*stride,(i+1)*stride));
        for(const v of vertices)pos.setXYZ(v,pos.getX(v)+tx-x,pos.getY(v)-.045-y,pos.getZ(v)+tz-z);
      });
      pos.needsUpdate=true;
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
    });
    this.courtyardFires=[];
    let treeIndex=0;
    campus.traverse(o=>{
      if(o.isMesh&&o.material.name==='Court soil')o.visible=false;
      if(o.name.startsWith('PicnicSet_')&&o.position.x>30.8)o.visible=false;
      if(o.visible&&o.name.startsWith('TreeFire_')&&treeIndex++%2===0)this.courtyardFires.push(o.getWorldPosition(new T.Vector3()));
    });
    // Cache one sun shadow for the fixed building and grounds. The swinging
    // door, Nara, handheld props and fire effects stay out of the static map.
    for(const model of [building,campus])model.traverseVisible(o=>{
      if(o.isMesh){
        o.castShadow=!o.material.transparent;
        o.receiveShadow=true;
      }
    });
    $('sun').getObject3D('light').shadow.normalBias=.035;
    this.el.systems.shadow.setShadowMapEnabled(true);
    this.el.renderer.shadowMap.needsUpdate=true;
    $('authored').setObject3D('classroom-furniture',classroomFurniture());
    $('authored').setObject3D('office-furniture',officeFurniture());
    $('authored').setObject3D('lab-furniture',labFurniture());
    const courtyard=eastCourtyard();
    $('authored').setObject3D('east-courtyard',courtyard);
    this.walkWorld=new WorldWalk([campus,building,courtyard,$('authored').getObject3D('training-room'),classroomColliders()],this.doorPivot);
    this.buildingFires=buildingFireSites(this.walkWorld);
    this.roomSmokeSites=ROOMS.map(({spawn})=>({...spawn,indoor:true,r:1.55,h:2.6}));
    this.clearFog=this.el.object3D.fog.color.clone();
    this.clearDensity=this.el.object3D.fog.density;
    this.smokeFog=new T.Color('#29262a');
    this.guide=new FloorGuide(this.el.object3D,this.walkWorld);this.guideRebuilt=0;
    this.nara=new NaraGuide($('nara-model').object3D);
    this.naraEyePosition=new T.Vector3();
    this.naraViewDirection=new T.Vector3();
    this.move=(p,dx,dz)=>{
      const next=this.walkWorld.move(p,dx,dz);
      if(this.scenario?.level===2){
        const fires=this.scenario.fires;
        if(!edgeBlocked(p,p,fires)&&edgeBlocked(p,next,fires))return p;
      }
      return next;
    };
    this.loaded=true;$('start').disabled=false;$('start').textContent='Main di layar';this.updateVR();
  },
  prepareAparIncident(){
    if(this.incident)return;
    const trees=[],bases=[],crowns=[];
    this.exterior.getObject3D('mesh').traverse(o=>{
      if(o.visible&&o.name.startsWith('TreeFire_')){
        trees.push(o.getWorldPosition(new T.Vector3()));
        bases.push(new T.Vector3().fromArray(o.userData.base));
        crowns.push(new T.Vector3().fromArray(o.userData.crown));
      }
    });
    this.incident=new Incident(this.el.object3D,this.walkWorld);
    this.incident.addBurningTrees(trees,bases,crowns);
  },
  bindSprayCanvas(){
    if(this.sprayCanvasBound||!this.el.canvas)return;
    this.sprayCanvasBound=true;
    this.el.canvas.addEventListener('pointerdown',this.canvasDown);
    this.el.canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      $('start').disabled=true;
      $('load-error').textContent='Tampilan 3D terputus. Muat ulang halaman untuk mencoba lagi.';
      if(this.state.phase==='playing')this.action('pause');
    });
    this.el.canvas.addEventListener('webglcontextrestored',()=>{
      $('start').disabled=!this.loaded;
      $('load-error').textContent='';
    });
  },
  prepareHeldApar(){
    this.heldDesktop.getObject3D('mesh')?.traverse(object=>{
      if(!object.isMesh)return;
      object.renderOrder=20;
      object.material=(Array.isArray(object.material)?object.material:[object.material]).map(material=>{
        const copy=material.clone();copy.depthTest=false;copy.depthWrite=false;return copy;
      });
      if(object.material.length===1)object.material=object.material[0];
    });
  },
  setSpraying(active,fromXR=false){
    if(active&&this.el.is('vr-mode')&&!fromXR)return;
    this.sprayHeld=Boolean(active&&this.state.phase==='playing'&&this.state.aparHeld&&this.state.aparCharge>0);

  },
  loadAparStations(){
    if(this.aparStations.length)return;
    this.aparStations=APAR_MOUNTS.map(({point,angle})=>{
      const hitbox=document.createElement('a-box');
      hitbox.setAttribute('position',`${point.x} ${point.y+.9} ${point.z}`);
      hitbox.setAttribute('width','.55');hitbox.setAttribute('height','.85');hitbox.setAttribute('depth','.55');
      hitbox.setAttribute('material','opacity: 0; transparent: true; depthWrite: false');
      hitbox.addEventListener('click',()=>{if(this.nearbyApar()===point)this.pickupApar();});
      $('authored').appendChild(hitbox);
      const sign=document.createElement('a-plane');
      sign.setAttribute('position',point.x+' '+(point.y+1.65)+' '+point.z);
      sign.setAttribute('rotation','0 '+angle*180/Math.PI+' 0');
      sign.setAttribute('width',.52);sign.setAttribute('height',.2);
      sign.setAttribute('material','shader: flat; color: #bc1522');
      sign.setAttribute('visible',false);
      $('authored').appendChild(sign);
      this.text(sign,'APAR',0,0,.005,2.6,'#ffffff');
      return {point,angle,hitbox,sign};
    });
    this.aparWorld.setAttribute('position',`${APAR.x} .75 ${APAR.z}`);
    this.aparHitbox.setAttribute('position',`${APAR.x} 1.03 ${APAR.z}`);
    const bracketGeometry=new T.BoxGeometry(.16,.28,.04);
    const bracketMaterial=new T.MeshStandardMaterial({color:0x373b3d,roughness:.85});
    const mountBracket=parent=>{
      const bracket=new T.Mesh(bracketGeometry,bracketMaterial);
      bracket.position.set(0,.24,-.10);
      parent.add(bracket);
    };
    const installApar=model=>{
      mountBracket(this.aparWorld.object3D);
      for(const station of this.aparStations){
        const {point,angle}=station;
        const prop=new T.Group();
        prop.position.set(point.x,point.y+.75,point.z);
        prop.rotation.y=angle;
        prop.add(model.clone());
        mountBracket(prop);
        $('authored').object3D.add(prop);
        station.prop=prop;
      }
      $('apar-held-vr').setObject3D('mesh',model.clone());
      this.heldDesktop.setObject3D('mesh',model.clone());
      this.prepareHeldApar();
      this.updateAparUI();
    };
    this.aparWorld.addEventListener('model-loaded',e=>installApar(e.detail.model),{once:true});
    this.aparWorld.addEventListener('model-error',()=>{
      const model=new T.Group();
      const red=new T.MeshBasicMaterial({color:0xd62020});
      const black=new T.MeshBasicMaterial({color:0x252525});
      const tank=new T.Mesh(new T.CylinderGeometry(.095,.095,.46,16),red);
      tank.position.y=.23;
      const valve=new T.Mesh(new T.CylinderGeometry(.035,.035,.08,12),black);
      valve.position.y=.5;
      const handle=new T.Mesh(new T.BoxGeometry(.22,.04,.05),black);
      handle.position.y=.55;
      model.add(tank,valve,handle);
      this.aparWorld.setObject3D('mesh',model);
      installApar(model);
    },{once:true});
    this.aparWorld.setAttribute('gltf-model','url(assets/models/apar.glb)');
  },
  nearbyApar(){
    if(this.state.phase!=='playing'||(this.state.aparHeld&&this.state.aparCharge>0))return null;
    const p=this.position();
    const points=this.scenario?.level===3?this.aparStations.map(station=>station.point):this.scenario?[]:[{...APAR,y:levels[0]}];
    return points.find(point=>Math.abs(p.y-point.y)<.75&&distance(p,point)<=2.1);
  },
  pickupApar(){
    if(!this.nearbyApar())return;
    this.state.aparHeld=true;this.state.aparCharge=APAR_CAPACITY;
    this.say('APAR sudah di tangan. Dekati api dari jalur aman, arahkan ke dasar api, lalu tahan Spasi atau tombol Semprot.');
    this.updateUI();
  },
  sprayTarget(){
    const vr=this.el.is('vr-mode'),source=vr?$('right-hand').object3D:this.eyes.object3D;
    source.getWorldDirection(this.jetDirection).negate();
    this.sprayGroup.getWorldPosition(this.jetOrigin);
    const aim=source.getWorldPosition(new T.Vector3()).addScaledVector(this.jetDirection,6.5);
    this.jetDirection.subVectors(aim,this.jetOrigin).normalize();
    this.jetRange=this.walkWorld.cast(this.jetOrigin,this.jetDirection,6.5);
    let closest=null,best=Infinity;
    const delta=new T.Vector3(),ray=new T.Vector3();
    const consider=(target,p,radius)=>{
      delta.subVectors(p,this.jetOrigin);
      const along=delta.dot(this.jetDirection);
      if(along<0||along-radius>this.jetRange||along>=best)return;
      if(delta.lengthSq()-along*along>(radius+.08*along)**2)return;
      const dist=delta.length();ray.copy(delta).normalize();
      if(this.walkWorld.cast(this.jetOrigin,ray,dist)<dist-radius)return;
      closest=target;best=along;
    };
    if(this.scenario){
      for(const fire of this.scenarioFireTargets){
        for(const part of fire.parts){
          const base=new T.Vector3(part.x,(part.y??fire.y)+.75,part.z);
          consider(fire,base,Math.max(.72,part.r*.65));
        }
      }
    }else{
      if(!this.state.fireExtinguished)consider('mission',FIRE,.64);
      for(const target of this.incident.targets){
        if(target.health>0)for(const p of target.aim)consider(target,p,.55);
      }
    }
    return closest;
  },
  aimAtFire(){return Boolean(this.sprayTarget());},
  updateAparUI(){
    const held=this.state.aparHeld,active=this.state.phase==='playing';
    const canPickUp=!held||this.state.aparCharge<=0;
    const stocked=!this.scenario&&canPickUp;this.aparWorld.setAttribute('visible',stocked);this.aparHitbox.setAttribute('visible',stocked);
    this.aparWorld.classList.toggle('interactive',stocked);this.aparHitbox.classList.toggle('interactive',stocked);
    for(const {prop,hitbox,sign} of this.aparStations){
      sign.setAttribute('visible',this.el.is('vr-mode')&&this.scenario?.level===3&&active&&canPickUp);
      if(prop)prop.visible=this.scenario?.level>=2&&this.state.phase!=='ready';
      hitbox.classList.toggle('interactive',this.scenario?.level===3&&active&&canPickUp);
    }
    $('apar-held-desktop').setAttribute('visible',held&&!this.el.is('vr-mode'));
    $('apar-held-vr').setAttribute('visible',held&&this.el.is('vr-mode'));
    $('apar-status').hidden=!held||!active;
    $('spray-button').hidden=!held||!active||this.state.aparCharge<=0;
    $('aim-reticle').hidden=!held||!active||this.state.aparCharge<=0;
    if(held){
      const percent=Math.ceil(this.state.aparCharge/APAR_CAPACITY*100);
      const label=this.state.aparCharge<=0?'APAR HABIS':this.scenario?.level===3?`APAR ${percent}%`:`APAR ${percent}% · arahkan ke dasar api`;
      if($('apar-status').textContent!==label){$('apar-status').textContent=label;this.updateVRStatus();}
    }
  },
  material(color,roughness=.85){return new T.MeshStandardMaterial({color,roughness});},
  box(parent,x,y,z,w,h,d,material){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mapSurface(mesh.geometry,material.userData.metres);mesh.position.set(x,y,z);parent.add(mesh);return mesh;},
  text(parent,value,x,y,z,width=2,color='#efffed',rotation=0){
    const entity=document.createElement('a-text');entity.setAttribute('font','assets/vendor/Roboto-msdf.json');entity.setAttribute('value',value);entity.setAttribute('position',`${x} ${y} ${z}`);entity.setAttribute('rotation',`0 ${rotation} 0`);entity.setAttribute('align','center');entity.setAttribute('width',width);entity.setAttribute('color',color);entity.setAttribute('wrap-count',30);parent.appendChild(entity);return entity;
  },
  buildRoom(){
    const root=new T.Group();$('authored').setObject3D('training-room',root);
    setDaylight(this.el.object3D);
    const wall=scannedSurface('painted_plaster_wall',2.8,1,.18,true);
    const floor=scannedSurface('terrazzo_tiles',2.2,1,.28,true);
    // Both floor-2 stair bays have a narrow gap between the treads and the slab.
    // Build the landing at slab height so the visible surface also supports walking.
    for(const side of [1,-1]){
      this.box(root,-24.91,levels[1]-.06,side*18.15,.69,.12,5.3,floor).receiveShadow=true;
    }
    const trim=this.material('#3d5651'),metal=this.material('#404745',.45);
    // Add the grounds around TC, leaving the sports courts recessed.
    const soil=scannedSurface('aerial_grass_rock',7,1,.3);soil.userData.exteriorSoil=true;
    const paving=scannedSurface('courtyard_pavers',1.6,1,.52,true);
    paving.userData.exteriorSoil=true;
    const ground=(x0,z0,x1,z1,material)=>{
      if(x1>x0&&z1>z0)this.box(root,(x0+x1)/2,-.12,(z0+z1)/2,x1-x0,.15,z1-z0,material);
    };
    for(const [x0,z0,x1,z1] of [[-60,-60,34.85,-23.5],[-60,23.35,34.85,60],[-60,-23.5,-15.75,23.35],[30.8,-23.5,34.85,23.35]]){
      const left=Math.max(x0,-23),right=Math.min(x1,30.8),near=Math.max(z0,-27),far=Math.min(z1,27);
      ground(left,near,right,far,paving);
      ground(x0,z0,left,z1,soil);ground(right,z0,x1,z1,soil);
      ground(left,z0,right,near,soil);ground(left,far,right,z1,soil);
    }
    this.buildCourtAccess(root,paving);
    this.buildEastHedge(root);
    // Keep the original classroom shell, red surround, transom and windows.
    // The only moving part replaces the central panes removed by openDoorways.
    // Follow the recess rather than projecting the ceiling into the corridor.
    for(const [cx,w,front] of [[4.13,3.62,29.87],[7.88,3.88,29.35]]){
      const back=39.29;
      this.box(root,cx,.15,(front+back)/2,w,.12,back-front,floor);
      this.box(root,cx,3.55,(front+back)/2,w,.14,back-front,wall);
    }
    const {x,z,width,height}=IF104_DOOR;
    this.doorPivot=new T.Group();
    this.doorPivot.position.set(x-width/2,levels[0],z);
    root.add(this.doorPivot);
    const glazing=new T.MeshStandardMaterial({color:'#b8d4df',transparent:true,opacity:.28,depthWrite:false,roughness:.2});
    this.box(this.doorPivot,width/2,height/2,0,width,height,.04,glazing);
    this.box(this.doorPivot,width-.11,1.08,0,.035,.38,.14,metal);
    this.box(this.doorPivot,width/2,.95,0,width,.045,.045,metal);
    const door=document.createElement('a-box');
    door.id='training-door';door.classList.add('interactive');
    door.setAttribute('position',{x,y:levels[0]+height/2,z});
    door.setAttribute('width',width);door.setAttribute('height',height);door.setAttribute('depth','.06');
    door.setAttribute('material','opacity: 0; transparent: true; depthWrite: false');
    door.addEventListener('click',()=>this.action('open-door'));$('authored').appendChild(door);
    this.box(root,7.55,1.55,29.42,3.1,1.24,.08,trim);
    this.text($('authored'),'INFORMATIKA ITS\nIF 104',7.55,1.55,29.47,2.8);
    this.box(root,x,2.9,29.92,1.65,.28,.08,trim);
    this.text($('authored'),'KELUAR',x,2.9,29.97,1.4);
    const bulb=new T.MeshBasicMaterial({color:'#fff2cc'});
    for(const z of [32,36.5]){this.box(root,5.4,3.44,z,1.5,.04,.28,bulb);const light=new T.PointLight('#ffefd5',9,12,2);light.position.set(5.4,3.15,z);root.add(light);}
    root.traverse(obj=>{if(obj.isMesh){obj.receiveShadow=true;obj.castShadow=obj.parent!==this.doorPivot&&!obj.material.transparent&&obj.geometry.parameters?.width<20;}});
    const detail=$('if104-details');
    const castDetails=()=>{
      const mesh=detail.getObject3D('mesh');
      if(!mesh)return;
      matteBuildingSurfaces(mesh);
      mesh.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
    };
    detail.addEventListener('model-loaded',castDetails);castDetails();
    this.box(root,9.63,.71,31.5,.31,.08,.36,metal);
    this.box(root,28,-.60,-21,5,1.50,5,this.material('#728e76'));
    for(const {point,label} of EXITS)this.sign(point.x,2.1,point.z,'KELUAR\n'+label.toUpperCase(),point.z>0?180:0);
  },
  sign(x,y,z,text,rotation,color='#23624b'){
    const entity=document.createElement('a-entity');entity.setAttribute('position',`${x} ${y} ${z}`);entity.setAttribute('rotation',`0 ${rotation} 0`);
    const post=new T.Mesh(new T.CylinderGeometry(.042,.052,y+1.08,8),this.material('#586464'));
    post.position.set(-1.17,-(y+1.08)/2,-.05);entity.object3D.add(post);
    const plane=document.createElement('a-plane');plane.setAttribute('width','2.7');plane.setAttribute('height','.65');plane.setAttribute('material',`shader: flat; color: ${color}; side: double`);entity.appendChild(plane);this.text(entity,text,0,0,.02,2.4);$('authored').appendChild(entity);
  },
  buildEastHedge(root){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#25341d';ctx.fillRect(0,0,256,256);
    const colors=['#354928','#435a2b','#506436','#627940','#71854a','#839853'];
    let state=37;
    const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<2500;i++){
      const x=random()*256,y=random()*256,angle=random()*Math.PI;
      const length=2+random()*5,width=1+random()*2.3;
      const color=colors[Math.floor(random()*colors.length)];
      // Wrap leaves that cross the tile edges.
      for(const dx of [-256,0,256])for(const dy of [-256,0,256]){
        if(x+dx< -8||x+dx>264||y+dy< -8||y+dy>264)continue;
        ctx.fillStyle=color;ctx.beginPath();
        ctx.ellipse(x+dx,y+dy,length,width,angle,0,Math.PI*2);ctx.fill();
      }
    }
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    const leaves=new T.MeshStandardMaterial({map,roughness:1,envMapIntensity:.15});
    leaves.userData.metres=1.45;leaves.userData.exteriorSoil=true;
    // Follow the new boundary instead of walling off the court-facing steps.
    const centres=[];
    for(const [x,z,w,d] of [[34.1,-20.73,1.5,15.24],[39.95,-13.75,10.2,1.5],[45.05,21.25,1.5,71.5]]){
      const hedge=this.box(root,x,1.275,z,w,2.64,d,leaves);
      hedge.name='East hedge';
      const length=Math.max(w,d);
      for(let i=.35;i<length;i+=.756)centres.push([x+(w>d?i-w/2:0),z+(w>d?0:i-d/2)]);
    }
    const geometry=new T.IcosahedronGeometry(1,1);
    const crowns=new T.InstancedMesh(geometry,leaves,centres.length);
    const pose=new T.Object3D();
    centres.forEach(([x,z],i)=>{
      pose.position.set(x+(random()-.5)*.22,2.5,z);
      pose.scale.set(.72+random()*.13,.22+random()*.26,.63+random()*.12);
      pose.updateMatrix();crowns.setMatrixAt(i,pose.matrix);
    });
    $('authored').setObject3D('east-hedge-crowns',crowns);
  },
  buildCourtAccess(root,paving){
    const grass=scannedSurface('aerial_grass_rock',3.2,1,.38,true);
    grass.userData.exteriorSoil=true;
    const upper=-.045,lower=-1.15,run=3.15;
    // TC's Plaza Supeno stands on its original slab (Y .013 to .085).
    // Bring the support up to the plaza instead of sinking the whole hall
    // through the grass banks of the recessed sports courts.
    const west=3.25,east=30.8,south=-23.5,north=23.35;
    const base=.01;
    this.box(root,(-15.75+west)/2,(base+lower)/2,(north+south)/2,
      west+15.75,base-lower,north-south,paving);
    const bank=(a,b,c,d)=>{
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));
      geometry.setIndex([0,1,2,0,2,3]);
      geometry.computeVertexNormals();
      geometry.setAttribute('uv',new T.Float32BufferAttribute([a,b,c,d].flatMap(([x,,z])=>[x/3.2,z/3.2]),2));
      const slope=new T.Mesh(geometry,grass);
      slope.receiveShadow=true;
      root.add(slope);
    };
    grass.side=T.DoubleSide;
    for(const [z,direction] of [[north,-1],[south,1]]){
      const bottom=z+direction*run;
      bank([west,upper,z],[east,upper,z],[east-run,lower,bottom],[west,lower,bottom]);
    }
    bank([east,upper,south],[east,upper,north],[east-run,lower,north-run],[east-run,lower,south+run]);

    // Two flights along the plaza's east edge, clear of both playing areas.
    const risers=7,depth=.36;
    for(const z of [-15,15]){
      for(let i=0;i<risers-1;i++){
        const top=base-(i+1)*(base-lower)/risers;
        this.box(root,west+(i+.5)*depth,(top+lower)/2,z,depth+.01,top-lower,3.6,paving);
      }
    }
  },
  buildEffects(){
    this.effectGroup=new T.Group();$('effects').setObject3D('hazard',this.effectGroup);
    this.effectGroup.visible=false;
    const sites=[{x:FIRE.x,y:levels[0],z:FIRE.z,r:1.6}];
    this.missionPlumes=[plumes(sites,false),plumes(sites,true)];
    this.effectGroup.add(...this.missionPlumes);
    this.fireLight=new T.PointLight('#ff973e',0,9,2);
    this.el.object3D.add(this.fireLight);
  },
  buildSpray(){
    this.sprayGroup=new T.Group();this.sprayGroup.position.set(.3,-.35,-.8);this.sprayGroup.visible=false;this.eyes.object3D.add(this.sprayGroup);
    this.powder=new PowderJet(this.el.object3D);this.jetOrigin=new T.Vector3();this.jetDirection=new T.Vector3();this.jetRange=0;
  },
  buildMarkers(){
    for(const {point} of EXITS){
      const assembly=document.createElement('a-ring');assembly.setAttribute('position',`${point.x} ${point.y+.025} ${point.z}`);assembly.setAttribute('rotation','-90 0 0');assembly.setAttribute('radius-inner','1.2');assembly.setAttribute('radius-outer','1.5');assembly.setAttribute('material','shader: flat; color: #a9e7a1; side: double');$('authored').appendChild(assembly);
    }
  },
  buildVRButtons(){
    this.vrButtons=[];
    const choices=['start-floor','difficulty'].flatMap((id,row)=>
      Array.from($(id).options,(option,index)=>({
        id,value:option.value,title:(row?'LEVEL ':'LANTAI ')+option.value.replace('evac-',''),
        position:`${(index-1)*.46} ${row?0:.21} 0`
      }))
    );
    for(const item of [...choices,...['start','pause','help','restart','audio','gentle'].map(action=>({action}))]){
      const button=document.createElement('a-plane');
      const width=(item.id||['start','audio','gentle'].includes(item.action)) ? .41 : .28;
      button.setAttribute('width',width);
      button.setAttribute('height',.16);
      button.setAttribute('material','shader: flat; color: #386054');
      button.addEventListener('click',()=>{
        if(!button.classList.contains('interactive'))return;
        if(!item.id)return this.action(item.action);
        const select=$(item.id);
        if(this.state.phase!=='ready'||select.value===item.value)return;
        select.value=item.value;
        select.dispatchEvent(new Event('change'));
      });
      const label=this.text(button,item.title||item.action,0,0,.005,width);
      label.setAttribute('wrap-count',item.id?10:item.action==='gentle'?13:9);
      $('vr-buttons').appendChild(button);
      this.vrButtons.push({...item,button,label});
    }
  },
  position(){const p=new T.Vector3();this.eyes.object3D.getWorldPosition(p);return{x:p.x,y:this.rig.object3D.position.y,z:p.z};},
  placePlayer(p){
    this.rig.object3D.position.y=p.y??levels[0];
    if(this.el.is('vr-mode')){const head=this.position();this.rig.object3D.position.x+=p.x-head.x;this.rig.object3D.position.z+=p.z-head.z;}
    else this.rig.object3D.position.set(p.x,p.y??levels[0],p.z);
  },
  resetStart(){
    const mode=$('start-floor').value;
    this.scenario=mode.startsWith('evac-')?planScenario({floor:Number(mode.slice(5)),level:Number($('difficulty').value)}):null;
    $('level-select').hidden=!this.scenario;
    this.upperDrill=mode==='3';
    if(this.scenario){
      const {spawn,roomLabel,level}=this.scenario;
      this.rig.object3D.rotation.y=spawn.yaw;
      this.placePlayer(spawn);
      this.floor=floorNumber(spawn.y);
      $('intro-route').textContent=roomLabel+' - '+(level===3?this.controlLegend():LEVELS[level].summary);
      return;
    }
    this.rig.object3D.rotation.y=this.upperDrill?Math.PI/2:-.31;
    this.placePlayer(this.upperDrill?upperStart:SPAWN);
    this.floor=floorNumber(this.position().y);
    $('intro-route').textContent=this.upperDrill?'Turun ke IF 104, ambil APAR, lalu padamkan api yang menutup koridor timur.':'Ambil APAR di kelas, padamkan api di koridor timur, lalu menuju titik kumpul.';
    $('finished-route').textContent=this.upperDrill?'Kamu turun dari lantai 3 dan keluar menuju parkiran.':'Kamu meninggalkan kelas dan keluar menuju parkiran.';
  },
  controlLegend(vr=false){
    return vr?'Stik kiri: jalan | Stik kanan: putar | A/X: aksi\nGrip: APAR | Trigger kanan: semprot | B/Y: jeda'
      :'WASD: jalan | E: aksi | Q: APAR | Spasi: semprot | P: jeda';
  },
  objective(){
    if(this.scenario){
      if(this.state.phase==='complete')return 'Pintu keluar tercapai';
      if(this.scenario.level===2)return 'Ikuti Nara lewat jalur memutar';
      if(this.scenario.level===3)return this.controlLegend();
      return 'Keluar menuju parkiran motor atau mobil';
    }
    if(this.state.phase==='complete')return 'Pintu keluar tercapai';
    if(this.position().y>levels[0]+.75)return 'Turuni tangga barat menuju lantai 1';
    if(!this.state.aparHeld)return 'Ambil APAR di kelas IF 104';
    return this.state.fireExtinguished?'Menuju parkiran':'Padamkan api di koridor timur';
  },
  missionHint(){
    if(this.scenario){
      if(this.state.phase==='complete')return 'Kamu tiba di pintu keluar latihan.';
      if(this.scenario.level===1)return 'Ikuti panah ke pintu keluar terdekat.';
      if(this.scenario.level===3&&this.scenario.fires.some(fire=>this.state.fireStrengths?.[fire.id]!==0)){
        if(!this.state.aparHeld)return APAR_HINTS.pickup;
        if(this.state.aparCharge<=0)return APAR_HINTS.refill;
        if(this.nara.route?.blockingFire)return APAR_HINTS.clear;
      }
      const exit=EXITS.find(exit=>exit.id===this.nara.route?.exit);
      if(!exit)return 'Jauhi api dan kembali ke koridor yang masih bisa dilalui.';
      const stair=STAIRS[this.nara.route.stairs[0]];
      if(stair&&this.floor>1)return 'Ikuti saya lewat '+stair.label+' menuju '+exit.label+'. Jaga jarak dari api.';
      return 'Ikuti saya menuju '+exit.label+'. Jaga jarak dari api.';
    }
    if(this.position().y>.96)return 'Turun lewat tangga barat. Ikuti bordes dan putaran tangga sampai lantai satu.';
    if(!this.state.aparHeld)return 'Ambil APAR di dinding kanan kelas IF 104.';
    if(this.state.fireExtinguished)return this.state.phase==='complete'?'Kamu sudah tiba di area parkir.':'Api padam. Ikuti panah menuju parkiran.';
    return 'Padamkan api di koridor timur. Arahkan semprotan ke dasar api.';
  },
  // Nara's guide leads to the APAR, the fire, then the assembly point.
  guideGoal(){
    const s=this.state;
    if(!['playing','paused'].includes(s.phase))return null;
    if(this.scenario)return LEVELS[this.scenario.level].arrows?'evacuate':null;
    if(!s.fireExtinguished&&(!s.aparHeld||s.aparCharge<=0))return 'apar';
    return s.fireExtinguished?'assembly':'fire';
  },
  showGuide(goal){
    const p=this.position();
    let points;
    if(this.scenario||goal==='assembly'){
      const hazards=this.scenario?knownFires(this.scenario,this.state):[];
      const exits=exitsByDistance(p);
      const route=exits.map(exit=>evacuationRoute(p,hazards,[exit.id])).find(Boolean)
        ??evacuationRoute(p,[],[exits[0].id]);
      this.guideExit=route?.exit;
      points=route?.points??[];
    }
    this.guide.show(p,goal,points);
  },
  clearScenarioFires(){
    for(const mesh of this.scenarioPlumes||[]){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
    }
    this.scenarioPlumes=[];
    this.scenarioFireTargets=[];
    this.fireSpans=new Map();
    this.fireLight.intensity=0;
    markFireSites([]);
  },
  refreshFires(){
    this.clearScenarioFires();
    if(!this.scenario){markFireSites([...this.incident.sites,FIRE]);return;}
    const sites=[];
    // Stable IDs let a suppressed flame stay out when a scripted fire erupts.
    const ambient=[...this.courtyardFires,...this.buildingFires].flatMap((site,index)=>{
      const id='ambient-'+index,r=site.r??1.25;
      const reserved=this.scenario.fires.some(incident=>Math.abs(site.y-incident.y)<1.6&&
        incident.parts.some(part=>Math.hypot(site.x-part.x,site.z-part.z)<part.r+r+.7));
      if(reserved||this.state.fireStrengths[id]===0)return [];
      return [{id,y:site.y,heatStrength:.4,heatReach:1.35,
        parts:[{x:site.x,y:site.y,z:site.z,r,h:site.h,wall:site.wall}]}];
    });
    const scripted=activeFires(this.scenario,this.state).map(fire=>({
      ...fire,parts:fire.parts.map(part=>({...part,y:this.walkWorld.floorAt(part.x,part.z,fire.y),h:3.5}))
    }));
    this.scenarioFireTargets=[...ambient,...scripted];
    for(const fire of this.scenarioFireTargets){
      this.fireSpans.set(fire.id,sites.length);
      sites.push(...fire.parts);
    }
    markFireSites(sites);
    this.scenarioPlumes=[plumes(sites,false),plumes(sites,true),plumes(this.roomSmokeSites,true)];
    this.el.object3D.add(...this.scenarioPlumes);
    for(const fire of this.scenarioFireTargets)this.updateFirePlumes(fire);
  },
  updateFirePlumes(fire){
    const start=this.fireSpans.get(fire.id),strength=this.state.fireStrengths[fire.id]??1;
    this.scenarioPlumes.slice(0,2).forEach((mesh,i)=>{
      const perSite=i===0?6:3;
      setPlumeStrength(mesh,start*perSite,fire.parts.length*perSite,strength);
    });
  },
  updateScenarioFireLight(player){
    let nearest=null,best=9,strength=0;
    for(const fire of this.scenarioFireTargets){
      if(Math.abs(fire.y-player.y)>1.6)continue;
      for(const part of fire.parts){
        const distance=Math.hypot(part.x-player.x,part.z-player.z);
        if(distance>=best)continue;
        best=distance;nearest={x:part.x,y:fire.y,z:part.z};
        strength=this.state.fireStrengths[fire.id]??1;
      }
    }
    this.fireLight.intensity=strength*(this.gentle?17:19+2.5*Math.sin(this.effectTime*5));
    if(nearest)this.fireLight.position.set(nearest.x,nearest.y+1.2,nearest.z);
    return nearest&&{...nearest,strength};
  },
  updateSmokeFog(player,site,dt){
    const fog=this.el.object3D.fog;
    const distance=site?Math.hypot(site.x-player.x,(site.y-player.y)*2,site.z-player.z):Infinity;
    const exposure=Math.max(0,1-distance/10)*(site?.strength??1);
    const limit=this.gentle?.105:.215;
    let indoor=0;
    if(this.scenario&&this.state.phase==='playing'){
      for(const room of this.roomSmokeSites){
        const gap=Math.hypot(room.x-player.x,(room.y-player.y)*4,room.z-player.z);
        indoor=Math.max(indoor,1-gap/3.3);
      }
    }
    const indoorLimit=this.gentle?.18:.37;
    fog.density=T.MathUtils.damp(fog.density,this.clearDensity+Math.max(exposure*(limit-this.clearDensity),indoor*(indoorLimit-this.clearDensity)),2.2,dt);
    fog.color.copy(this.clearFog).lerp(this.smokeFog,Math.min(1,(fog.density-this.clearDensity)*7));
  },
  updateGuide(time,active){
    const goal=this.guideGoal();
    if(goal!==this.guide.goal){if(goal){this.showGuide(goal);this.guideRebuilt=time;}else this.guide.hide();}
    if(!active||!goal)return;
    const position=this.position();
    if(this.scenario?.level===1&&exitsByDistance(position)[0].id!==this.guideExit){
      this.showGuide(goal);this.guideRebuilt=time;
    }
    const gap=this.guide.update(position,time/1000,this.gentle);
    // Wandered off the arrows: redraw them from the current position.
    if(gap>4.5&&time-this.guideRebuilt>1500){this.showGuide(goal);this.guideRebuilt=time;}
  },
  updateNara(time,dt){
    if(this.scenario?.level>=2&&this.state.phase==='playing'){
      this.el.camera.getWorldPosition(this.naraEyePosition);
      this.el.camera.getWorldDirection(this.naraViewDirection);
      const clearFire=this.scenario.level===3;
      const exit=clearFire?this.scenario.nearest.exit:this.scenario.solution.exit;
      const needsApar=clearFire&&(!this.state.aparHeld||this.state.aparCharge<=0)
        &&this.scenario.fires.some(fire=>this.state.fireStrengths[fire.id]!==0);
      const stations=needsApar?this.aparStations.map(station=>station.point):null;
      this.nara.update(this.position(),activeFires(this.scenario,this.state),time,dt,this.naraEyePosition,this.naraViewDirection,{exit,clearFire,stations});
    }else if(this.state.phase!=='paused'){
      this.nara.reset();
    }
  },
  interactionTarget(){
    if(this.state.phase!=='playing')return null;
    const robot=this.nara?.model;
    if(this.scenario?.level>=2&&robot?.visible){
      const eye=this.el.camera.getWorldPosition(this.naraEyePosition);
      if(eye.distanceTo(robot.position)<=3.2)return 'nara';
    }
    const player=this.position();
    if(!this.state.doorOpen&&player.y<.95&&distance(player,IF104_DOOR)<=3)return 'door';
    return null;
  },
  askNara(requestVoice=false){
    this.state.hints++;
    const hint=this.missionHint();
    const detourExit=this.scenario?.level===2?this.nara.route?.exit:null;
    const reply=requestVoice?nextNaraReply(hint,this.lastNaraReply,detourExit):hint;
    if(requestVoice)this.lastNaraReply=reply;
    this.say(reply,requestVoice);
    const goal=this.guideGoal();
    if(goal)this.showGuide(goal);
  },
  turnAroundHead(angle){const before=this.position();this.rig.object3D.rotation.y+=angle;const after=this.position();this.rig.object3D.position.x+=before.x-after.x;this.rig.object3D.position.z+=before.z-after.z;},
  async action(action){
    if(action==='vr'){
      if(!navigator.xr){$('load-error').textContent='WebXR tidak tersedia di browser ini. Kamu tetap bisa bermain dengan keyboard atau layar sentuh.';return;}
      try{if(!await navigator.xr.isSessionSupported('immersive-vr'))throw new Error('unsupported');await this.el.enterVR();}catch{$('load-error').textContent='Mode VR belum tersedia. Gunakan browser headset melalui HTTPS, atau lanjutkan di layar.';}
      return;
    }
    if(action==='start'){
      if(!this.loaded||this.state.phase!=='ready')return;
      if(this.scenario&&($('start-floor').value!=='evac-'+this.scenario.floor||Number($('difficulty').value)!==this.scenario.level)){
        this.resetStart();
      }
      if(this.scenario)this.state=createEvacuationState();
      else this.prepareAparIncident();
      if(!this.scenario||this.scenario.level>=2)this.loadAparStations();
      this.state.phase='playing';this.lastNaraReply=null;this.refreshFires();this.gentle=$('gentle').checked;this.audioEnabled=$('audio-enabled').checked;this.setupAudio();
      if(this.scenario?.level>=2){
        this.captionUntil=0;
        $('caption').hidden=true;
        this.updateNara(performance.now(),0);
      }
      else this.say(this.scenario?this.missionHint():this.upperDrill?'Ikuti koridor ke barat. Di simpang belok kanan, lalu masuk tangga di kiri untuk turun.':'Alarm latihan berbunyi. Buka pintu kelas, tinggalkan barang, dan perhatikan jalur yang tersedia.');
    }else if(action==='restart'){
      this.damageBorder.reset();
      this.setSpraying(false);this.state=createState();this.incident?.reset();this.powder.clear();this.warnedCollapse=false;this.resetStart();this.clearScenarioFires();this.guide.hide();this.doorAngle=0;this.effectTime=0;this.sprayTime=0;this.keys.clear();this.say('Saya Nara, karakter virtual untuk latihan ini. Tekan Mulai untuk memulai sesi baru.');
      const look=this.eyes.components['look-controls'];if(look){look.yawObject.rotation.y=0;look.pitchObject.rotation.x=0;}this.eyes.object3D.rotation.set(0,0,0);
    }else if(action==='pause'){
      if(this.state.phase==='playing')this.state.phase='paused';else if(this.state.phase==='paused')this.state.phase='playing';else return;this.keys.clear();this.setSpraying(false);
    }else if(action==='help'){
      if(this.state.phase==='ready')this.say('Saya Nara, karakter virtual untuk latihan ini, bukan petugas darurat. Tekan Mulai saat kamu siap.');
      else this.askNara();
    }else if(action==='pickup-apar'){
      this.pickupApar();return;
    }else if(action==='interact'||action==='open-door'){
      if(action==='interact'&&this.interactionTarget()==='nara'){this.askNara(true);return;}
      if(this.state.phase!=='playing'||this.position().y>levels[0]+.75)return;
      if(this.state.doorOpen)return;
      if(distance(this.position(),IF104_DOOR)>3){this.say('Dekati pintu bertanda KELUAR untuk membukanya.');return;}
      this.state.doorOpen=true;this.say('Pintu terbuka. Perhatikan area yang ditutup, lalu tentukan jalur alternatif.');
    }else if(action==='gentle'){
      $('gentle').checked=!$('gentle').checked;
      $('gentle').dispatchEvent(new Event('change'));
      return;
    }else if(action==='audio'){
      this.audioEnabled=!this.audioEnabled;$('audio-enabled').checked=this.audioEnabled;if(this.audioEnabled)this.setupAudio();
    }
    this.updateAudio();this.updateUI();
  },
  setupAudio(){
    if(!this.audioEnabled)return;
    try{
      if(!this.audio){const Ctx=window.AudioContext||window.webkitAudioContext;this.audio=new Ctx();this.oscillator=this.audio.createOscillator();this.gain=this.audio.createGain();this.gain.gain.value=0;this.oscillator.type='sine';this.oscillator.connect(this.gain);this.gain.connect(this.audio.destination);this.oscillator.start();}
      this.mixer??=new IncidentAudio(this.audio);this.mixer.enable(this.state.phase==='playing');this.audio.resume().catch(()=>{});
    }catch{this.audioEnabled=false;}
  },
  updateAudio(){
    this.mixer?.enable(this.audioEnabled && ['playing','complete'].includes(this.state.phase));
    if(this.gain){const now=this.audio.currentTime;this.gain.gain.cancelScheduledValues(now);this.gain.gain.setTargetAtTime(this.audioEnabled&&this.state.phase==='playing'?.025:0,now,.08);}
    $('audio-toggle').textContent=this.audioEnabled?'Audio aktif':'Audio mati';
  },
  say(line,requested=false){
    if(requested||!(this.scenario?.level>=2))this.mixer?.speak(line);
    if(this.scenario?.level===3){
      this.captionUntil=0;
      $('caption').hidden=true;
      return;
    }
    this.currentHint=line;this.captionUntil=performance.now()+9000;$('caption').hidden=false;$('nara-line').textContent=line;this.updateVR();
  },
  updateHealth(){
    const health=Math.ceil(this.state.health);
    $('health-hud').hidden=this.state.phase!=='playing';
    if($('health').value!==health){
      $('health').value=health;
      $('health-value').textContent=health+'%';
      this.updateVRStatus();
    }
    const bar=$('vr-health');
    bar.object3D.visible=!$('health-hud').hidden;
    $('vr-health-fill').object3D.scale.x=Math.max(.001,health/100);
  },
  advance(dt){
    const p=this.position();
    const fires=this.scenario?this.scenarioFireTargets:this.incident.targets
      .filter(target=>target.health>0&&Math.abs(target.p.y-p.y)<1.6)
      .map(({p,health})=>({y:p.y,strength:health,parts:[{x:p.x,z:p.z,r:.45}]}));
    if(!this.scenario&&!this.state.fireExtinguished)fires.push({y:levels[0],strength:this.state.fireStrength,parts:[{x:FIRE.x,z:FIRE.z,r:1.25}]});
    const previousHealth=this.state.health;
    applyFireDamage(this.state,p,fires,dt);
    if(this.state.health<previousHealth)this.damageBorder.hit();
    this.updateHealth();
    if(this.state.phase==='failed'){
      this.keys.clear();this.setSpraying(false);
      $('finished-route').textContent='Nyawa habis karena paparan api.';
      this.say('Nyawa habis. Mulai ulang dan jaga jarak dari api.');
      this.updateUI();this.updateAudio();
      return;
    }
    const y=this.position().y, floor=floorNumber(y);
    if(floor!==this.floor){this.floor=floor;this.updateUI();}
    if(this.scenario){
      const events=advanceEvacuation(this.scenario,this.state,this.position());
      if(events.some(event=>event.type==='erupt'))this.refreshFires();
      const complete=events.find(event=>event.type==='complete');
      if(complete){
        $('finished-route').textContent='Kamu tiba di '+complete.exit.label+'.';
        this.say(this.missionHint());this.updateUI();this.updateAudio();
      }
      return;
    }
    if(this.upperDrill && this.state.checkpoint===0 && Math.abs(y-levels[1])<.06){
      this.state.checkpoint=1;this.say('Lantai 2. Lanjutkan lewat putaran tangga berikutnya menuju lantai 1.');
    }
    if(this.currentObjective!==this.objective())this.updateUI();
    if(y>levels[0]+.75)return;
    const before=this.state.checkpoint;

    updateProgress(this.state,this.position());
    if(this.state.phase==='complete')$('finished-route').textContent='Kamu keluar menuju '+reachedExit(p).label+'.';
    if(before!==this.state.checkpoint){this.say(this.missionHint());this.updateUI();this.updateAudio();}
  },
  updateUI(){
    const phase=this.state.phase;document.body.dataset.phase=phase;$('overlay').hidden=phase==='playing';$('intro').hidden=phase!=='ready';$('pause-dialog').hidden=phase!=='paused';$('complete-dialog').hidden=!['complete','failed'].includes(phase);$('result-title').textContent=phase==='failed'?'Evakuasi terhenti.':'Latihan selesai.';this.currentObjective=this.objective();$('objective').textContent=this.currentObjective;$('floor-label').textContent='LATIHAN EVAKUASI / LANTAI '+this.floor;$('clock').textContent=timeLabel(this.state.elapsed);
    $('training-door')?.classList.toggle('interactive',!this.state.doorOpen);
    if(phase==='complete'&&this.scenario)$('summary').textContent='Durasi '+timeLabel(this.state.elapsed)+' | Bantuan Nara '+this.state.hints;
    if(phase==='complete'&&!this.scenario)$('summary').innerHTML=`<div><dt>Durasi latihan</dt><dd>${timeLabel(this.state.elapsed)}</dd></div><div><dt>Checkpoint</dt><dd>4 / 4</dd></div><div><dt>Bantuan Nara</dt><dd>${this.state.hints}</dd></div><div><dt>Api latihan</dt><dd>${this.state.fireExtinguished?'Padam':'Dihindari'}</dd></div>`;
    if(phase==='failed')$('summary').textContent='Durasi '+timeLabel(this.state.elapsed);
    this.updateHealth();this.updateAparUI();this.updateVR();
  },
  updateVRStatus(){
    if(!this.el.is('vr-mode')||this.state.phase!=='playing')return;
    const status=['Lantai '+this.floor,$('clock').textContent,'Nyawa '+$('health-value').textContent];
    if(!$('apar-status').hidden)status.push($('apar-status').textContent.split(' \u00b7 ')[0]);
    const line=status.join('   |   ');
    if(line!==this.vrStatus){
      this.vrStatus=line;
      $('vr-status').setAttribute('value',line);
    }
  },
  updateVR(){
    if(!$('vr-caption'))return;
    const phase=this.state.phase,ready=phase==='ready',playing=phase==='playing';
    const legendOnly=this.scenario?.level===3;
    const lines=[];
    if(ready){
      lines.push('NARA RESCUE  /  Evakuasi kebakaran',
        'Pilih lantai dan level dengan trigger.',
        'Level '+$('difficulty').value+' - '+$('difficulty').selectedOptions[0].textContent,
        ...(legendOnly?[this.scenario.roomLabel,this.controlLegend(true)]:[$('intro-route').textContent,'Stik kiri untuk berjalan, stik kanan untuk berputar.']));
    }else if(playing&&legendOnly){
      lines.push(this.controlLegend(true));
      if(this.canPickUpApar)lines.push('Tekan Grip untuk mengambil APAR di sini.');
      else if(this.state.aparHeld&&this.state.aparCharge>0)lines.push('Bidik dasar api dengan tangan kanan.');
      else lines.push('Cari tanda APAR merah di dinding koridor.');
    }else if(playing){
      lines.push(this.objective());
      if(performance.now()<=this.captionUntil)lines.push('Nara: '+this.currentHint);
      if(this.currentInteraction==='nara')lines.push('A / X untuk bicara dengan Nara');
      if(this.currentInteraction==='door')lines.push('A / X untuk membuka pintu');
      if(this.canPickUpApar)lines.push('Grip untuk mengambil APAR');
      if(this.state.aparHeld&&this.state.aparCharge>0)lines.push('Bidik dasar api dan tahan trigger kanan.');
    }else if(phase==='paused'){
      lines.push($('pause-dialog').querySelector('h2').textContent,
        $('pause-dialog').querySelector('p').textContent,legendOnly?this.controlLegend(true):this.objective(),$('clock').textContent);
    }else{
      lines.push($('result-title').textContent,$('finished-route').textContent,
        $('summary').textContent,$('complete-dialog').querySelector('p:last-of-type').textContent);
    }
    const caption=lines.join('\n')
      .replace(/Spasi(?: atau tombol Semprot| atau trigger kanan di VR|, tombol Semprot, atau trigger kanan di VR)?/g,'trigger kanan')
      .replace(/\bQ\b(?: atau laser di VR)?/g,'Grip').replace(/tekan E\b/g,'tekan A / X');
    $('vr-status').setAttribute('visible',playing);
    this.updateVRStatus();
    const compact=playing&&lines.length===1;
    const height=ready?1.32:compact?(legendOnly?.51:.42):.84;
    $('vr-hud').setAttribute('position',ready?'0 -.09 -1.8':playing?'0 -.96 -1.8':'0 -.24 -1.8');
    $('vr-hud').querySelector('a-plane').setAttribute('height',height);
    $('vr-caption').setAttribute('value',caption);
    $('vr-caption').setAttribute('position',`-.73 ${height/2-(playing?.145:.08)} .01`);
    $('vr-status').setAttribute('position',`0 ${height/2-.065} .01`);
    $('vr-health').setAttribute('position',`0 ${height/2+.04} .02`);
    $('vr-buttons').setAttribute('position',ready?'0 -.25 .02':`0 ${.12-height/2} .02`);
    const labels={start:this.loaded?'MULAI':'MEMUAT',pause:phase==='paused'?'LANJUT':'JEDA',help:'BANTU',
      restart:'ULANG',audio:this.audioEnabled?'AUDIO ON':'AUDIO OFF',gentle:this.gentle?'EFEK RINGAN':'EFEK NORMAL'};
    const actions={ready:['audio','start','gentle'],playing:['pause'],paused:['pause','help','audio','restart'],complete:['restart'],failed:['restart']}[phase];
    for(const item of this.vrButtons||[]){
      const {button,label,action,id}=item;
      const visible=id?ready:actions.includes(action);
      button.setAttribute('visible',visible);
      button.classList.toggle('interactive',this.el.is('vr-mode')&&visible&&(action!=='start'||this.loaded));
      if(!visible)continue;
      const selected=id&&$(id).value===item.value;
      button.setAttribute('material','color',selected?'#a9e7a1':'#386054');
      label.setAttribute('color',selected?'#122526':'#efffed');
      label.setAttribute('value',item.title||labels[action]);
      button.setAttribute('position',item.position||(ready?`${(actions.indexOf(action)-1)*.46} -.23 0`:`${(actions.indexOf(action)-(actions.length-1)/2)*.37} 0 0`));
    }
  },
  tick(time,delta){
    if(!this.loaded)return;if(performance.now()>this.captionUntil&&!$('caption').hidden){$('caption').hidden=true;this.updateVR();}const dt=Math.min((delta||0)/1000,.05);const active=this.state.phase==='playing';
    this.doorAngle=T.MathUtils.damp(this.doorAngle,this.state.doorOpen?-Math.PI/2:0,8,dt);this.doorPivot.rotation.y=this.doorAngle;
    this.effectGroup.visible=!this.scenario&&this.state.phase!=='ready';
    if(this.incident)this.incident.root.visible=this.effectGroup.visible;
    const inVR=this.el.is('vr-mode');
    const sources=inVR?this.el.renderer.xr.getSession()?.inputSources:null;
    // Read squeeze directly when the controller driver omits gripdown.
    const gripPressed=Array.from(sources||[]).some(({gamepad})=>
      gamepad?.mapping==='xr-standard'&&gamepad.buttons[1]?.pressed);
    if(active&&gripPressed&&!this.xrGripPressed)this.pickupApar();
    this.xrGripPressed=gripPressed;
    const triggerPressed=rightTriggerPressed(sources);
    if(inVR&&triggerPressed!==Boolean(this.xrTriggerPressed))this.setSpraying(triggerPressed,true);
    this.xrTriggerPressed=triggerPressed;
    if(active){
      this.state.elapsed+=dt;this.effectTime+=dt;
      const camera=this.el.camera;
      camera.getWorldDirection(this.heading);this.heading.y=0;this.heading.normalize();
      if(inVR){
        const turn=controllerTurn(thumbstick(sources,'right').x,dt);
        if(turn)this.turnAroundHead(turn);
        camera.getWorldDirection(this.heading);this.heading.y=0;this.heading.normalize();
        const pos=this.position(),next=controllerStep(pos,thumbstick(sources,'left'),this.heading,dt,this.move);
        if(next!==pos)this.placePlayer(next);
      }else{
        const forward=Number(this.keys.has('KeyW')||this.keys.has('ArrowUp'))-Number(this.keys.has('KeyS')||this.keys.has('ArrowDown'));
        const right=Number(this.keys.has('KeyD')||this.keys.has('ArrowRight'))-Number(this.keys.has('KeyA')||this.keys.has('ArrowLeft'));
        if(forward||right){const direction=new T.Vector3();this.eyes.object3D.getWorldDirection(direction);direction.y=0;direction.normalize();const side=new T.Vector3(direction.z,0,-direction.x);const length=Math.hypot(forward,right);const step=direction.multiplyScalar(-forward).add(side.multiplyScalar(right)).multiplyScalar(1.8*dt/length);this.placePlayer(this.move(this.position(),step.x,step.z));}
      }
      const p=this.position();
      for(const [i,mesh] of (this.scenarioPlumes||[]).entries())mesh.material.uniforms.time.value=this.effectTime*(i===0&&this.gentle?.38:1);
      const nearest=this.scenario?this.updateScenarioFireLight(p):this.incident.update(this.state.elapsed,dt,p,this.gentle,site=>{
        this.mixer?.collapse(site,p,this.heading);
        if(!this.warnedCollapse){this.warnedCollapse=true;this.say('Ada bagian plafon yang runtuh. Ikuti koridor menuju tangga barat.');}
      });
      const missionNear=!this.scenario&&!this.state.fireExtinguished && (!nearest || Math.hypot(FIRE.x-p.x,FIRE.y-p.y,FIRE.z-p.z)<Math.hypot(nearest.x-p.x,nearest.y-p.y,nearest.z-p.z));
      this.mixer?.update(missionNear?FIRE:nearest,p,this.heading);
      this.updateSmokeFog(p,missionNear?{...FIRE,y:levels[0],strength:this.state.fireStrength}:nearest,dt);
      this.advance(dt);
      const clock=timeLabel(this.state.elapsed);
      if($('clock').textContent!==clock){$('clock').textContent=clock;this.updateVRStatus();}
      if(this.oscillator)this.oscillator.frequency.setTargetAtTime(770+150*Math.sin(this.effectTime*2.2),this.audio.currentTime,.1);
    }else if(this.state.phase==='ready')this.updateSmokeFog(this.position(),null,dt);
    this.damageBorder.update(dt,this.gentle);
    this.updateNara(performance.now(),dt);
    this.updateGuide(time,this.state.phase==='playing');
    const interaction=this.interactionTarget();
    const canPickUpApar=Boolean(this.nearbyApar());
    if(interaction!==this.currentInteraction||canPickUpApar!==this.canPickUpApar){
      this.currentInteraction=interaction;
      this.canPickUpApar=canPickUpApar;
      const prompts=[];
      if(interaction==='nara')prompts.push('Tekan <kbd>E</kbd> untuk bicara dengan Nara');
      if(interaction==='door')prompts.push('Tekan <kbd>E</kbd> untuk membuka pintu');
      if(canPickUpApar)prompts.push('Tekan <kbd>Q</kbd> untuk mengambil APAR');
      $('interaction').hidden=this.scenario?.level===3||!prompts.length;
      $('interaction').innerHTML=prompts.join('<br>');
      this.updateVR();
    }
    const target=active&&this.state.aparHeld?this.sprayTarget():null;
    $('aim-reticle').classList.toggle('aimed',Boolean(target));
    const previousStrength=this.state.fireStrength,used=Math.min(dt,this.state.aparCharge);
    const emitting=this.sprayHeld&&sprayExtinguisher(this.state,dt,target==='mission');
    if(active)this.powder.update(dt,emitting,this.jetOrigin,this.jetDirection,this.jetRange);
    else this.powder.mesh.visible=false;
    if(emitting){
      if(target && target!=='mission'){
        if(this.scenario){
          const extinguished=extinguishFire(this.state,target,used);
          this.updateFirePlumes(target);
          if(extinguished){
            this.scenarioFireTargets=this.scenarioFireTargets.filter(fire=>fire!==target);
            this.say(target.heatStrength?'Api padam.':'Api padam. Lanjutkan evakuasi.');
          }
        }else this.incident.setHealth(target,Math.max(0,target.health-used/2.4));
      }
      const percent=Math.ceil(this.state.aparCharge/APAR_CAPACITY*100);
      if(percent!==this.lastAparPercent){this.lastAparPercent=percent;this.updateAparUI();}
    }
    if(previousStrength>0&&this.state.fireExtinguished){
      this.setSpraying(false);this.say(this.missionHint());this.updateUI();
    }else if(emitting&&this.state.aparCharge<=0){
      this.setSpraying(false);
      this.say(this.scenario?'APAR habis. Isi ulang di salah satu tempat APAR.':'APAR habis. Kembali ke tempat APAR di kelas untuk mengisi ulang.');
      this.updateUI();
    }
    if(this.effectGroup.visible){
      const strength=this.state.fireStrength;
      this.missionPlumes.forEach((mesh,i)=>{
        mesh.material.uniforms.time.value=this.effectTime*(i===0&&this.gentle?.38:1);
        if(mesh.geometry.attributes.strength.array[0]!==Math.fround(strength)){
          setPlumeStrength(mesh,0,mesh.geometry.instanceCount,strength);
        }
      });
      this.fireLight.position.set(FIRE.x,levels[0]+1.2,FIRE.z);
      this.fireLight.intensity=13*strength;
    }

  },
  remove(){window.removeEventListener('keydown',this.keyDown);window.removeEventListener('keyup',this.keyUp);window.removeEventListener('pointerup',this.pointerUp);this.el.canvas?.removeEventListener('pointerdown',this.canvasDown);this.damageBorder.dispose();if(this.audio)this.audio.close();}
});
