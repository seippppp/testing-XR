import {COURTYARD} from './building-map.mjs';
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
        if(!mesh.isMesh || mesh.parent===door || mesh.material.name==='Leaf sprays' || mesh.material.name?.startsWith('Scorched foliage'))return;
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
    if(this.door && Math.abs(origin.x-3.9)<range+2 && Math.abs(origin.z-29.5)<range+2){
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
    const ahead=this.cells.get(key(p.x+this.ray.direction.x*reach,p.z+this.ray.direction.z*reach))||[];
    for(const h of [.46,1.34]){
      this.ray.origin.set(p.x,p.y+h,p.z);
      for(const t of ahead){
        if(t.floor||t.min>p.y+h||t.max<p.y+h)continue;
        if(this.ray.intersectTriangle(t.a,t.b,t.c,false,this.hit)&&this.hit.distanceTo(this.ray.origin)<=reach)return p;
      }
      if(Math.abs(x-3.9)<2.5&&Math.abs(z-29.5)<2.5){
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
    // The source has an open seam between the last stair tread and its landing.
    // Bridge this small area at the current storey without constraining travel.
    if(x>=-25.4 && x<-20 && z>15.4 && z<20.85){
      for(const landing of [.21,4.33,8.46]){
        if(Math.abs(p.y-landing)<.34 && y<landing-.25)y=landing;
      }
    }
    // No stepping off ledges outside the stairwells (their treads have seams).
    const stairwell=x>-32.6&&x<-20&&Math.abs(z)>15.3&&Math.abs(z)<21;
    if(!stairwell&&(!Number.isFinite(y)||y<p.y-.45))return p;
    // The courtyard basin is closed in the drill; the raised platform stays reachable.
    if(p.y<2&&x>COURTYARD.x0&&x<COURTYARD.x1&&z>COURTYARD.z0&&z<COURTYARD.z1&&!(y>-.3))return p;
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
