import {levels} from './floor-navigation.mjs';
import {ROOMS,project} from './building-map.mjs';

const T=AFRAME.THREE;
const damageMap=new T.TextureLoader().load('assets/surfaces/fire-damage.jpg');
damageMap.wrapS=damageMap.wrapT=T.RepeatWrapping;
const treated=new WeakSet();

// One overhead mask per playable storey, packed into RGB. Leave the kiosk
// finishes intact outside the burn radius and during the start menu.
const size=256,span=96;
const marks=new Uint8Array(size*size*4);
const burnMap=new T.DataTexture(marks,size,size);
burnMap.minFilter=burnMap.magFilter=T.LinearFilter;
burnMap.needsUpdate=true;

export function markFireSites(sites){
  marks.fill(0);
  const scale=size/span;
  for(const {x,y,z,r=1.4} of sites){
    const floor=levels.findIndex(level=>Math.abs(level-y)<1.6);
    if(floor<0)continue;
    const cx=x*scale+size/2,cz=z*scale+size/2,radius=(r+1.3)*scale;
    for(let j=Math.max(0,Math.floor(cz-radius));j<Math.min(size,cz+radius);j++){
      for(let i=Math.max(0,Math.floor(cx-radius));i<Math.min(size,cx+radius);i++){
        const k=(j*size+i)*4+floor;
        const weight=Math.max(0,1-Math.hypot(i+.5-cx,j+.5-cz)/radius);
        marks[k]=Math.max(marks[k],Math.min(255,weight*420));
      }
    }
  }
  burnMap.needsUpdate=true;
}

export function weatherBuilding(root){
  root?.traverse(object=>{
    if(!object.isMesh)return;
    for(const material of [].concat(object.material)){
      if(!material.isMeshStandardMaterial || material.transparent || material.userData.exteriorSoil || treated.has(material))continue;
      treated.add(material);
      material.onBeforeCompile=shader=>{
        shader.uniforms.damageMap={value:damageMap};
        shader.uniforms.burnMap={value:burnMap};
        shader.vertexShader='varying vec3 damagePos; varying vec3 damageNormal;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
          '#include <worldpos_vertex>\ndamagePos=(modelMatrix*vec4(transformed,1.)).xyz; damageNormal=mat3(modelMatrix)*normal;');
        shader.fragmentShader='uniform sampler2D damageMap, burnMap; varying vec3 damagePos; varying vec3 damageNormal;\n'+shader.fragmentShader.replace('#include <color_fragment>',
          `#include <color_fragment>
          vec3 marks=texture2D(burnMap,damagePos.xz/${span.toFixed(1)}+.5).rgb;
          float coverage=damagePos.y<4.2?marks.r:damagePos.y<8.3?marks.g:damagePos.y<12.5?marks.b:0.;
          vec3 n=abs(normalize(damageNormal));
          vec2 uvBurn=n.y>max(n.x,n.z)?damagePos.xz:(n.x>n.z?damagePos.zy:damagePos.xy);
          vec3 scar=texture2D(damageMap,uvBurn*.19).rgb;
          float plume=texture2D(damageMap,uvBurn*vec2(.135,.052)+.37).r;
          float soot=smoothstep(.35,.7,scar.r*.53+plume*.47);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.039,.031,.027)*( .65+scar.b),.82*soot*coverage);
          diffuseColor.rgb*=1.-scar.g*.78*coverage;
          `);
      };
      material.needsUpdate=true;
    }
  });
}

const noise=`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`;
const atlas=new T.TextureLoader().load('assets/surfaces/flame-atlas.png');
atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter;
export function setPlumeStrength(mesh,start,count,strength){
  const attribute=mesh.geometry.attributes.strength;
  attribute.array.fill(strength,start,start+count);
  attribute.needsUpdate=true;
}

export function buildingFireSites(world){
  const sites=[];
  const down=new T.Vector3(0,-1,0);
  function place(x,y,z,r,h,normals){
    const origin=new T.Vector3(x,y+.35,z);
    const drop=world.cast(origin,down,.82);
    if(drop>=.82)return false;
    const site={x,y:origin.y-drop,z,r,h};
    let wallDistance=1.15;
    for(const [nx,nz] of normals){
      const direction=new T.Vector3(nx,0,nz);
      const low=world.cast(new T.Vector3(x,site.y+.65,z),direction,wallDistance);
      if(low>=wallDistance)continue;
      const high=world.cast(new T.Vector3(x,site.y+1.5,z),direction,wallDistance);
      if(Math.abs(high-low)>.22 || high>=wallDistance)continue;
      wallDistance=low;site.wall=[nx,nz];
    }
    if(site.wall){
      site.x+=site.wall[0]*(wallDistance-.065);
      site.z+=site.wall[1]*(wallDistance-.065);
    }
    const route=project(site)?.q;
    // Leave the centerline and doorway approaches readable.
    if(route&&Math.hypot(site.x-route.x,(site.y-route.y)*3,site.z-route.z)<r+.2)return false;
    if(sites.some(p=>Math.hypot(p.x-site.x,p.y-site.y,p.z-site.z)<1.85))return false;
    sites.push(site);
    return true;
  }

  for(const [floor,y] of levels.entries()){
    const outerEdge=floor===0?29.25:29.57;
    for(const side of [-1,1]){
      for(let x=-17;x<=31;x+=2.35){
        if(!place(x,y,side*outerEdge,1.4,3.6,[[0,side]])){
          place(x,y,side*(outerEdge+.65),1.35,3.45,[[0,-side]]);
        }
      }
      for(let z=1.25;z<=25;z+=2.35)place(-22.4,y,side*z,1.35,3.5,[[-1,0]]);
    }
  }

  for(const [i,room] of ROOMS.entries()){
    const {x,y,z}=room.spawn;
    const [, ,axis,side]=room.doors[0];
    // Move sideways and deeper into the room so the fire stays off the exit path.
    for(const offset of [1.95,-1.95]){
      const lateral=i%2===0?offset:-offset;
      const dx=axis==='x'?-side*.75:lateral,dz=axis==='z'?-side*.75:lateral;
      const distance=Math.hypot(dx,dz);
      const direction=new T.Vector3(dx/distance,0,dz/distance);
      if(world.cast(new T.Vector3(x,y+1,z),direction,distance)<distance)continue;
      if(place(x+dx,y,z+dz,1.3,3.2,[[1,0],[-1,0],[0,1],[0,-1]]))break;
    }
  }
  return sites;
}

export function plumes(sites, smoke){
  const offsets=[],sizes=[],seeds=[],surfaces=[],layers=[];
  for(const [i,p] of sites.entries()){
    const count=smoke?3:6;
    const radius=p.r??1.25;
    const height=p.h??2.7;
    const [nx,nz]=p.wall??[0,0];
    for(let j=0;j<count;j++){
      const a=j*2.399+i;
      const onWall=!smoke&&p.wall&&j<4;
      const onFloor=!smoke&&p.h&&j===5;
      const spread=j===0?0:radius*.62;
      const along=Math.cos(a)*spread;
      const sideways=onWall||onFloor&&p.wall;
      offsets.push(p.x+(sideways?nz*along-nx*(onFloor?.42:0):Math.cos(a)*spread-nx*.35),
        p.y+(onFloor?.055:onWall&&j===3?.62:0),
        p.z+(sideways?-nx*along-nz*(onFloor?.42:0):Math.sin(a)*spread-nz*.35));
      const lowFlame=!smoke&&j>=4;
      sizes.push(radius*(smoke?(p.indoor?3.35:2.85):onFloor?2.55:1.55+.24*(j%3)),
        onFloor?radius*1.22:height*(smoke?.76:lowFlame?.42:onWall&&j>=2?1.29:.65+.16*(j%4)));
      surfaces.push(sideways?nx:0,sideways?nz:0);
      layers.push(onFloor||smoke&&j===0?1:0);
      seeds.push(i*.774+j*.431);
    }
  }
  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  geometry.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(offsets),3));
  geometry.setAttribute('extent',new T.InstancedBufferAttribute(new Float32Array(sizes),2));
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),1));
  geometry.setAttribute('surface',new T.InstancedBufferAttribute(new Float32Array(surfaces),2));
  geometry.setAttribute('lowLayer',new T.InstancedBufferAttribute(new Float32Array(layers),1));
  geometry.instanceCount=seeds.length;
  geometry.setAttribute('strength',new T.InstancedBufferAttribute(new Float32Array(seeds.length).fill(1),1));
  const material=new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),time:{value:0},atlas:{value:atlas}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,fog:true,
    vertexShader:`#include <fog_pars_vertex>
      attribute float strength;attribute vec3 anchor;attribute vec2 extent;attribute float seed;attribute vec2 surface;attribute float lowLayer;
      uniform float time;varying vec2 st;varying float phase;varying float fade;
      void main(){st=uv;phase=seed;float age=fract(time*(.19+fract(seed*.37)*.085)+seed);
      vec3 center=anchor;vec2 scale=extent;fade=1.;
      float size=sqrt(strength);
      ${smoke?`vec2 drift=vec2(cos(seed*4.7),sin(seed*4.7));
      center.xz+=drift*age*1.65*size;
      center.y+=mix(.85+age*3.1,.55+age*1.45,lowLayer)*size;
      scale*=.58+age*.76;fade=smoothstep(0.,.16,age)*(1.-smoothstep(.52,1.,age));`:
      'scale.y*=.88+.13*sin(time*(4.+fract(seed)*2.6)+seed*9.);'}
      scale*=size;fade*=size;
      vec4 mvPosition=modelViewMatrix*vec4(center,1.);
      vec3 upright=normalize(modelViewMatrix[1].xyz);
      vec3 right=normalize(cross(upright,vec3(0.,0.,1.))+vec3(.0001,0.,0.));
      if(dot(surface,surface)>.5)right=(modelViewMatrix*vec4(surface.y,0.,-surface.x,0.)).xyz;
      float centerY=position.y+${smoke?'0.':'.5'};
      ${smoke?'':`if(lowLayer>.5){
        vec2 normal=dot(surface,surface)>.5?surface:vec2(sin(seed),cos(seed));
        right=(modelViewMatrix*vec4(normal.y,0.,-normal.x,0.)).xyz;
        upright=-(modelViewMatrix*vec4(normal.x,0.,normal.y,0.)).xyz;
        centerY=position.y;
      }`}
      mvPosition.xyz+=right*position.x*scale.x+upright*centerY*scale.y;
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader:`#include <fog_pars_fragment>
      uniform sampler2D atlas;uniform float time;varying vec2 st;varying float phase;varying float fade;${noise}
      void main(){vec2 p=st;float t=time;
      ${smoke?`vec2 uv=(p-.5)*2.;
      float swirl=noise2(uv*2.4+vec2(phase*7.,-t*.37));
      float detail=noise2(uv*5.7+vec2(t*.18,phase*12.));
      float density=1.-smoothstep(.22,1.,length(uv*vec2(1.,.89))+(swirl-.46)*.62+(detail-.5)*.31);
      float a=density*mix(.42,.84,swirl)*fade;
      gl_FragColor=vec4(mix(vec3(.017,.015,.016),vec3(.155,.132,.12),swirl*.73+detail*.27),a);`:
      `float frame=mod(floor(t*(16.+fract(phase)*8.)+phase*13.),25.);
      vec2 cell=vec2(mod(frame,5.),4.-floor(frame/5.));
      float curl=noise2(vec2(st.y*5.+phase*8.,t*2.1-st.y*3.))-.5;
      float x=(st.x-.5)*(1.+st.y*.3)+.5+curl*st.y*.31;
      vec2 coord=vec2(fract(phase)>.5?1.-x:x,st.y);
      vec4 fire=texture2D(atlas,(cell+clamp(coord,.005,.995))/5.);
      float edge=smoothstep(0.,.1,coord.x)*(1.-smoothstep(.9,1.,coord.x));
      gl_FragColor=vec4(min(fire.rgb*vec3(1.16,.94+fract(phase)*.22,.91),1.),fire.a*fade*edge);`}
      if(gl_FragColor.a<.018)discard;
      #include <fog_fragment>
      }`});
  const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=smoke?4:3;
  return mesh;
}

function shard(){
  // A broken section of slab has a rough aggregate edge and two planar faces.
  const ring=[[-.5,-.32],[-.24,-.5],[.41,-.38],[.53,-.08],[.31,.45],[-.34,.38]];
  const shape=new T.Shape();ring.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:false});geo.rotateX(-Math.PI/2);return geo;
}
export class Incident {
  constructor(scene,world){
    this.root=new T.Group();scene.add(this.root);this.root.visible=false;
    this.sites=[];
    for(const [floor,y] of levels.entries()){
      for(const [x,z] of [[-17,28.6],[-22.1,9],[-18.8,-15],[8,-29],[22,28.5],[27.7,-12],[-23,24.5],[-8,29.4],[2,28.9],[-22.6,-3],[-22.8,-22],[18,-28.6],[1,-28.7],[-9,-29]]){
        this.sites.push(new T.Vector3(x,y,z));
      }
      if(floor===0)this.sites.push(new T.Vector3(8.9,y,38.35));
    }
    const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
    this.sites=this.sites.flatMap(p=>{
      for(const [dx,dz] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[-2,0],[2,0],[0,2],[0,-2]]){
        const origin=new T.Vector3(p.x+dx,p.y+.35,p.z+dz);
        const depth=world.cast(origin,down,.82);
        if(depth<.82)return [origin.addScaledVector(down,depth)];
      }
      return [];
    });
    this.flame=plumes(this.sites,false);this.smoke=plumes(this.sites,true);
    this.root.add(this.flame,this.smoke);
    const tile=new T.TextureLoader().load('assets/surfaces/painted_plaster_wall_diff.jpg');
    tile.colorSpace=T.SRGBColorSpace;
    const stone=new T.MeshStandardMaterial({color:0x867365,roughness:1,map:tile});
    const steel=new T.MeshStandardMaterial({color:0x443328,metalness:.64,roughness:.78});
    const shape=shard(),rod=new T.CylinderGeometry(.023,.028,1,6);
    const pieces=new T.InstancedMesh(shape,stone,this.sites.length*12);
    const rods=new T.InstancedMesh(rod,steel,this.sites.length*3);
    const pose=new T.Object3D();
    const vertex=new T.Vector3();
    function restOnFloor(instances,index,p){
      pose.updateMatrix();
      const positions=instances.geometry.attributes.position;
      let bottom=Infinity;
      for(let k=0;k<positions.count;k++)bottom=Math.min(bottom,vertex.fromBufferAttribute(positions,k).applyMatrix4(pose.matrix).y);
      const sample=new T.Vector3(pose.position.x,p.y+.35,pose.position.z);
      const gap=world.cast(sample,down,1.6);
      if(gap>=1.6)pose.scale.setScalar(0);
      else pose.position.y+=sample.y-gap-bottom;
      pose.updateMatrix();instances.setMatrixAt(index,pose.matrix);
    }
    this.sites.forEach((p,i)=>{
      for(let j=0;j<12;j++){
        const a=i+j*2.4,r=.16+.13*(j%5);
        pose.position.set(p.x+r*Math.cos(a),p.y+.035+(.04*(j%4)),p.z+r*Math.sin(a));
        pose.rotation.set(.26*Math.sin(a),a,.19*Math.cos(a));
        pose.scale.set(.35+.13*(j%5),.9+.14*(j%4),.48+.09*(j%4));pose.updateMatrix();
        restOnFloor(pieces,i*12+j,p);
        if(j<3){
          pose.rotation.set(.78+.18*j,a,.4);pose.position.y+=.36;
          pose.scale.set(1,1.1+.12*j,1);pose.updateMatrix();restOnFloor(rods,i*3+j,p);
        }
      }
    });
    // Buckled steel lintels and sheared slabs sit alongside the clear walking strip.
    const beams=new T.InstancedMesh(new T.BoxGeometry(1,.115,.13),steel,this.sites.length*3);
    const chunks=new T.InstancedMesh(shape,stone,this.sites.length*3);
    this.sites.forEach((p,i)=>{
      for(let j=0;j<3;j++){
        pose.position.set(p.x+.22*(j-1),p.y+.19+.29*j,p.z+.32*(j-1));
        pose.rotation.set(.12*j,Math.abs(p.x+20.5)<3?1.55:.13*i,-.19-.25*j);
        pose.scale.set(1.35+.55*j,1,1);pose.updateMatrix();restOnFloor(beams,i*3+j,p);
        pose.position.y=p.y+.18*j;pose.rotation.z=.17*j;
        pose.scale.set(1.2+.28*j,1+.22*j,.85);pose.updateMatrix();restOnFloor(chunks,i*3+j,p);
      }
    });
    this.root.add(beams,chunks);
    this.root.add(pieces,rods);
    this.panels=this.sites.map((p,i)=>{
      const assembly=new T.Group();assembly.position.copy(p);
      const lintel=i%3===1;
      const plate=new T.Mesh(lintel?new T.BoxGeometry(1.95,.12,.21):shape,lintel?steel:stone);
      if(!lintel)plate.scale.set(1.15+.19*(i%4),1.6,.96+.14*(i%3));
      assembly.add(plate);
      const bar=new T.Mesh(rod,steel);bar.rotation.z=1.3;bar.position.set(.23,.07,0);assembly.add(bar);
      this.root.add(assembly);
      const ceiling=world.cast(p.clone().addScaledVector(up,.5),up,4.2);
      const mounted=ceiling>1.4 && ceiling<4.2;
      const drop=ceiling+.5-.25;
      return {p,assembly,phase:i*.77,drop,mounted,start:null,hit:false};
    });
    this.light=new T.PointLight(0xff862e,13,9,2);this.root.add(this.light);
    this.dust=new T.Sprite(new T.SpriteMaterial({map:smokeTexture(),color:0x998b77,transparent:true,depthWrite:false}));
    this.root.add(this.dust);this.reset();
  }
  addBurningTrees(anchors,bases,crowns){
    this.targets=this.sites.map((p,i)=>({health:1,p,aim:[p.clone().add(new T.Vector3(0,.75,0))],layers:[[this.flame,i*6,6],[this.smoke,i*3,3]]}));

    this.treeAnchors=anchors;
    const pockets=anchors.flatMap((c,i)=>[
      c.clone(),
      crowns[i],
      bases[i].clone().lerp(c,.22)
    ]);
    this.treeFlames=plumes(pockets,false);this.treeSmoke=plumes(crowns,true);
    this.root.add(this.treeFlames,this.treeSmoke);
    anchors.forEach((p,i)=>this.targets.push({health:1,p,aim:pockets.slice(i*3,i*3+3).map(a=>a.clone().add(new T.Vector3(0,.7,0))),layers:[[this.treeFlames,i*18,18],[this.treeSmoke,i*3,3]]}));
  }
  setHealth(target,health){
    target.health=health;
    for(const [mesh,start,count] of target.layers)setPlumeStrength(mesh,start,count,health);
  }
  reset(){
    for(const t of this.targets||[])this.setHealth(t,1);
    this.nextFall=7;this.dustAge=5;
    for(const panel of this.panels){panel.start=null;panel.hit=false;panel.assembly.visible=panel.mounted;panel.assembly.rotation.set(.12,panel.phase,.13);panel.assembly.position.copy(panel.p);panel.assembly.position.y+=panel.drop+.15;}
  }
  update(time,dt,player,gentle,onImpact){
    this.flame.material.uniforms.time.value=time*(gentle?.38:1);
    this.smoke.material.uniforms.time.value=time;
    if(this.treeFlames){
      this.treeFlames.material.uniforms.time.value=this.flame.material.uniforms.time.value;
      this.treeSmoke.material.uniforms.time.value=time;
    }
    let unused=null,freeDist=Infinity;
    for(const panel of this.panels){
      const d=Math.hypot(panel.p.x-player.x,2.5*(panel.p.y-player.y),panel.p.z-player.z);
      if(panel.mounted && panel.start===null && d<freeDist){unused=panel;freeDist=d;}
    }
    if(time>=this.nextFall && unused && freeDist<27){
      unused.start=time;
      const neighbor=this.panels.find(p=>p.mounted && p.start===null && Math.abs(p.p.y-unused.p.y)<.3 && p.p.distanceTo(unused.p)<10);
      if(neighbor && !gentle)neighbor.start=time+1.1+Math.abs(Math.sin(unused.phase));
      this.nextFall=time+(gentle?14:8)+3*Math.abs(Math.sin(unused.phase));
    }
    for(const panel of this.panels){
      if(panel.start===null||panel.hit||panel.start>time)continue;
      const age=time-panel.start,drop=Math.min(panel.drop,4.9*age*age);
      panel.assembly.position.y=panel.p.y+panel.drop+.15-drop;panel.assembly.rotation.z=.13+drop*(.20+.14*Math.sin(panel.phase));
      if(drop>=panel.drop){panel.hit=true;const bounds=new T.Box3().setFromObject(panel.assembly,true);panel.assembly.position.y+=panel.p.y-bounds.min.y;this.dustAge=0;this.dust.position.copy(panel.p);onImpact(panel.p);}
    }
    this.dustAge+=dt;this.dust.visible=this.dustAge<2.5;
    if(this.dust.visible){this.dust.scale.setScalar((gentle?.6:1)*(1+this.dustAge*1.35));this.dust.position.y+=dt*.47;this.dust.material.opacity=.48*(1-this.dustAge/2.5);}
    let sound=null,best=Infinity;
    for(const target of this.targets||[]){
      if(target.health<=0)continue;
      const d=Math.hypot(target.p.x-player.x,target.p.y-player.y,target.p.z-player.z);
      if(d<best){sound=target;best=d;}
    }
    this.light.visible=Boolean(sound);
    if(!sound)return null;
    this.light.position.copy(sound.p);this.light.position.y+=1;this.light.intensity=gentle?11:13+2*Math.sin(time*6.3);
    this.light.intensity*=sound.health;
    return sound.p;
  }
}
function smokeTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,2,32,32,32);
  g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  return new T.CanvasTexture(canvas);
}
