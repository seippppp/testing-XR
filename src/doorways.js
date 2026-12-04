import {DOORWAYS,doorwayBox} from './building-map.mjs';
const T=AFRAME.THREE;

// The reference model has closed door leaves on every room. Remove the wall-facing
// triangles that lie completely inside each listed doorway so rooms can be left
// on foot. Floors stay; frames that reach outside the opening stay. The GLB files
// themselves are untouched.
export function openDoorways(roots){
  const boxes=Object.entries(DOORWAYS).flatMap(([floor,list])=>list.map(d=>doorwayBox(Number(floor),d)));
  const inside=(v,b)=>v.x>=b.x0&&v.x<=b.x1&&v.y>=b.y0&&v.y<=b.y1&&v.z>=b.z0&&v.z<=b.z1;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3();
  let removed=0;
  for(const root of roots){
    if(!root)continue;
    root.updateWorldMatrix(true,true);
    root.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const g=mesh.geometry,pos=g.attributes.position,index=g.index;
      const count=index?index.count:pos.count,kept=[];let changed=false;
      const at=(v,i)=>v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
      for(let i=0;i<count;i+=3){
        at(a,i);at(b,i+1);at(c,i+2);
        const n=e1.subVectors(b,a).cross(e2.subVectors(c,a));
        const floor=n.lengthSq()>1e-12&&Math.abs(n.normalize().y)>.64;
        if(!floor&&boxes.some(box=>inside(a,box)&&inside(b,box)&&inside(c,box))){changed=true;removed++;continue;}
        kept.push(index?index.getX(i):i,index?index.getX(i+1):i+1,index?index.getX(i+2):i+2);
      }
      if(changed){mesh.geometry=g.clone();mesh.geometry.setIndex(kept);}
    });
  }
  return removed;
}
