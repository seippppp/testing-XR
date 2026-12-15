import {IF104_DOOR} from './building-map.mjs';
const T=AFRAME.THREE;
const cellSize=3;
const key=(x,z)=>Math.floor(x/cellSize)+','+Math.floor(z/cellSize);

// Index visible architecture once. Floor support and wall contacts come from
// the same world-space triangles the player sees, including each stair tread.
export class WorldWalk {
  constructor(roots,door){
    this.cells=new Map();this.door=door;this.ray=new T.Ray();this.hit=new T.Vector3();
    const normal=new T.Vector3(),edge=new T.Vector3();
    for(const root of roots){
      root.updateWorldMatrix(true,true);
      root.traverseVisible(mesh=>{
        if(!mesh.isMesh || mesh.userData.decoration || mesh.parent===door || mesh.material.name==='Leaf sprays' || mesh.material.name?.startsWith('Scorched foliage'))return;
        const g=mesh.geometry,pos=g.attributes.position,ix=g.index;
        const vertex=i=>new T.Vector3().fromBufferAttribute(pos,ix?ix.getX(i):i).applyMatrix4(mesh.matrixWorld);
        for(let i=0;i<(ix?.count??pos.count);i+=3){
          const a=vertex(i),b=vertex(i+1),c=vertex(i+2);
          normal.subVectors(b,a).cross(edge.subVectors(c,a)).normalize();
          if(normal.lengthSq()<.1)continue;
          const tri={a,b,c,floor:Math.abs(normal.y)>.64,min:Math.min(a.y,b.y,c.y),max:Math.max(a.y,b.y,c.y)};
          for(let x=Math.floor(Math.min(a.x,b.x,c.x)/cellSize);x<=Math.floor(Math.max(a.x,b.x,c.x)/cellSize);x++){
            for(let z=Math.floor(Math.min(a.z,b.z,c.z)/cellSize);z<=Math.floor(Math.max(a.z,b.z,c.z)/cellSize);z++){
              const id=x+','+z;if(!this.cells.has(id))this.cells.set(id,[]);this.cells.get(id).push(tri);
            }
          }
        }
      });
    }
    this.doorRay=new T.Raycaster();
  }
  cast(origin,direction,range){
    const end=origin.clone().addScaledVector(direction,range);
    let nearest=range;
    this.ray.set(origin,direction);
    for(let x=Math.floor(Math.min(origin.x,end.x)/cellSize);x<=Math.floor(Math.max(origin.x,end.x)/cellSize);x++){
      for(let z=Math.floor(Math.min(origin.z,end.z)/cellSize);z<=Math.floor(Math.max(origin.z,end.z)/cellSize);z++){
        for(const t of this.cells.get(x+','+z)||[]){
          if(t.max<Math.min(origin.y,end.y)||t.min>Math.max(origin.y,end.y))continue;
          if(this.ray.intersectTriangle(t.a,t.b,t.c,false,this.hit))nearest=Math.min(nearest,this.hit.distanceTo(origin));
        }
      }
    }
    if(this.door && Math.abs(origin.x-IF104_DOOR.x)<range+2 && Math.abs(origin.z-IF104_DOOR.z)<range+2){
      this.door.updateWorldMatrix(true,true);this.doorRay.ray.copy(this.ray);this.doorRay.far=nearest;
      const hit=this.doorRay.intersectObject(this.door,true)[0];if(hit)nearest=hit.distance;
    }
    return nearest;
  }
  axis(p,dx,dz){
    const length=Math.hypot(dx,dz);if(!length)return p;
    const x=p.x+dx,z=p.z+dz;
    this.ray.direction.set(dx/length,0,dz/length);
    const reach=length+.14;
    // A chair side can be just before a grid boundary while the clearance
    // probe reaches into the next cell. Check the whole short axis step.
    const start=key(p.x,p.z),end=key(p.x+this.ray.direction.x*reach,p.z+this.ray.direction.z*reach);
    const ahead=this.cells.get(end)||[];
    const obstacles=start===end?ahead:ahead.concat(this.cells.get(start)||[]);
    for(const h of [.46,1.34]){
      this.ray.origin.set(p.x,p.y+h,p.z);
      for(const t of obstacles){
        if(t.floor||t.min>p.y+h||t.max<p.y+h)continue;
        if(this.ray.intersectTriangle(t.a,t.b,t.c,false,this.hit)&&this.hit.distanceTo(this.ray.origin)<=reach)return p;
      }
      if(this.door&&Math.abs(x-IF104_DOOR.x)<2.5&&Math.abs(z-IF104_DOOR.z)<2.5){
        this.door.updateWorldMatrix(true,true);this.doorRay.ray.copy(this.ray);this.doorRay.far=reach;
        if(this.doorRay.intersectObject(this.door,true).length)return p;
      }
    }
    this.ray.origin.set(x,p.y+.32,z);this.ray.direction.set(0,-1,0);
    let y=-Infinity;
    for(const t of this.cells.get(key(x,z))||[]){
      if(!t.floor||t.min>p.y+.32||t.max<y)continue;
      if(this.ray.intersectTriangle(t.a,t.b,t.c,false,this.hit))y=Math.max(y,this.hit.y);
    }
    // No stepping off ledges outside the stairwells (their treads have seams).
    const stairwell=x>-32.6&&x<-20&&Math.abs(z)>15.3&&Math.abs(z)<21;
    if(!stairwell&&(!Number.isFinite(y)||y<p.y-.45))return p;
    return {x,z,y:Number.isFinite(y)?Math.max(p.y-.22,y):Math.max(0,p.y-.22)};
  }
  // Highest walkable surface just below y, e.g. the stair tread under a guide arrow.
  floorAt(x,z,y){
    this.ray.origin.set(x,y+.6,z);this.ray.direction.set(0,-1,0);
    let best=-Infinity;
    for(const t of this.cells.get(key(x,z))||[]){
      if(!t.floor||t.min>y+.6||t.max<y-1.2||t.max<best)continue;
      if(this.ray.intersectTriangle(t.a,t.b,t.c,false,this.hit))best=Math.max(best,this.hit.y);
    }
    return best>y-1.2?best:y;
  }
  move(p,dx,dz){
    const side=this.axis(p,dx,0);
    return this.axis(side,0,dz);
  }
}
