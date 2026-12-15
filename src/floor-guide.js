import {guideRoute} from './guide-route.mjs';
const T=AFRAME.THREE;
const SPACING=.9,CAPACITY=600,STEP_RADIUS=.75,GUIDE_HEIGHT=1.1;

// Each chevron floats horizontally above its route sample, including on stairs.
export class FloorGuide{
  constructor(parent,walkWorld){
    this.walkWorld=walkWorld;
    const shape=new T.Shape([[0,.2],[.3,-.06],[.3,-.2],[0,.06],[-.3,-.2],[-.3,-.06]].map(([x,y])=>new T.Vector2(x,y)));
    // The shallow edge keeps the horizontal arrow visible when viewed head-on.
    const geometry=new T.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:false});
    geometry.translate(0,0,-.035).rotateX(-Math.PI/2);
    const material=new T.MeshBasicMaterial({color:'#ffffff',side:T.DoubleSide,toneMapped:false});
    this.mesh=new T.InstancedMesh(geometry,material,CAPACITY);
    this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.mesh.count=0;
    this.color=new T.Color();this.matrix=new T.Matrix4();this.quaternion=new T.Quaternion();this.up=new T.Vector3(0,1,0);
    for(let i=0;i<CAPACITY;i++)this.mesh.setColorAt(i,this.color.set('#59f2a0'));
    parent.add(this.mesh);
    this.samples=[];this.consumed=-1;this.goal=null;
  }
  // Rebuild the arrows from the player's position towards the goal ('apar', 'fire', 'assembly').
  show(player,goal,points=goal?guideRoute(player,goal):[]){
    this.goal=goal;this.samples=[];this.consumed=-1;
    // Leave room for the first chevron to sit in the player's forward view.
    let travelled=0,nextAt=1.4;
    for(let i=1;i<points.length&&this.samples.length<CAPACITY;i++){
      const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.z-a.z);
      if(length<.01)continue;
      const yaw=Math.atan2(-(b.x-a.x),-(b.z-a.z));
      for(;nextAt<travelled+length&&this.samples.length<CAPACITY;nextAt+=SPACING){
        const t=(nextAt-travelled)/length,x=a.x+t*(b.x-a.x),z=a.z+t*(b.z-a.z),guess=a.y+t*(b.y-a.y);
        this.samples.push({x,z,y:this.walkWorld.floorAt(x,z,guess),yaw});
      }
      travelled+=length;
    }
    this.mesh.count=this.samples.length;
    this.samples.forEach((s,i)=>this.place(i,1));
    this.mesh.instanceMatrix.needsUpdate=true;
  }
  hide(){this.goal=null;this.samples=[];this.mesh.count=0;}
  place(i,scale){
    const s=this.samples[i];
    this.quaternion.setFromAxisAngle(this.up,s.yaw);
    this.matrix.compose(new T.Vector3(s.x,s.y+GUIDE_HEIGHT,s.z),this.quaternion,new T.Vector3(scale,scale,scale));
    this.mesh.setMatrixAt(i,this.matrix);
  }
  // Returns the distance to the nearest remaining arrow (Infinity when none remain).
  update(player,time,gentle){
    let stepped=this.consumed,nearest=Infinity;
    for(let i=this.consumed+1;i<this.samples.length;i++){
      const s=this.samples[i],flat=Math.hypot(s.x-player.x,s.z-player.z),dy=Math.abs(s.y-player.y);
      if(dy<.7&&flat<STEP_RADIUS)stepped=i;
      nearest=Math.min(nearest,Math.hypot(flat,dy*3));
    }
    if(stepped>this.consumed){
      for(let i=this.consumed+1;i<=stepped;i++)this.place(i,0);
      this.consumed=stepped;this.mesh.instanceMatrix.needsUpdate=true;
    }
    // A soft wave runs along the arrows in the walking direction.
    for(let i=this.consumed+1;i<this.samples.length;i++){
      const wave=gentle?1:.75+.25*Math.max(0,Math.sin((i-this.consumed)*.55-time*4.5));
      this.mesh.setColorAt(i,this.color.setRGB(.17*wave+.1,.95*wave+.05,.43*wave+.1));
    }
    if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;
    return this.consumed>=this.samples.length-1?Infinity:nearest;
  }
}
