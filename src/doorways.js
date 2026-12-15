import {DOORWAYS,IF104_DOOR,doorwayBox} from './building-map.mjs';
import {Parts} from './furniture-geometry.js';
const T=AFRAME.THREE;

// The kiosk stores the glass, doors and window frames in shared primitives.
// Cut only panels inside known openings, keeping sills, jambs and transoms.
// IF 104 gets a moving panel in the same frame. The viewer keeps the intact GLB.
export function openDoorways(root){
  const boxes=Object.entries(DOORWAYS).flatMap(([floor,list])=>list.map(d=>doorwayBox(Number(floor),d)));
  boxes.push(doorwayBox(1,[IF104_DOOR.x,IF104_DOOR.z,'z',IF104_DOOR.width]));
  const inside=(v,b)=>v.x>=b.x0&&v.x<=b.x1&&v.y>=b.y0&&v.y<=b.y1&&v.z>=b.z0&&v.z<=b.z1;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  root.updateWorldMatrix(true,true);
  root.traverse(mesh=>{
    if(!mesh.isMesh||!['Kaca','Jendela','Frame_Pintu','Border_Pintu','FramePintu'].includes(mesh.material.name))return;
    const g=mesh.geometry,pos=g.attributes.position,index=g.index;
    const count=index?index.count:pos.count,kept=[];
    const at=(v,i)=>v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
    for(let i=0;i<count;i+=3){
      at(a,i);at(b,i+1);at(c,i+2);
      if(boxes.some(box=>inside(a,box)&&inside(b,box)&&inside(c,box)))continue;
      kept.push(index?index.getX(i):i,index?index.getX(i+1):i+1,index?index.getX(i+2):i+2);
    }
    if(kept.length!==count){mesh.geometry=g.clone();mesh.geometry.setIndex(kept);}
  });
}

// IF 107 has solid walls behind the TVs and on either side of the doors.
// Keep the glass door assemblies intact. Use the OBJ tag because GLTFLoader
// sanitizes the numbered node names in the standalone ground-floor export.
export function closeIF107Windows(building){
  let room;
  building.traverse(node=>{
    if(node.userData.source_object==='IF_107')room=node;
  });
  const wall=room?.children.find(mesh=>mesh.material?.userData.source_material==='Tembok');
  if(!wall||wall.getObjectByName('IF_107-wall'))return;
  // Extend the wall from pillar to pillar, matching its colour and heights.
  // The two exports have different origins but share the same room dimensions.
  const {min,max}=wall.geometry.boundingBox;
  const fill=(x,depth,start,end)=>{
    const panel=new T.Mesh(new T.BoxGeometry(depth,max.y-min.y,end-start),wall.material);
    panel.name='IF_107-wall';
    panel.position.set(x,(min.y+max.y)/2,min.z+(start+end)/2);
    wall.add(panel);
  };
  fill(min.x+.05,.13,.45,7.24);
  fill(min.x+.05,.13,7.91,14.94);
  fill(max.x-.055,.14,.43,4.06);
  fill(max.x-.055,.14,11.33,14.96);
}

// Only IF 101 uses this orange finish. Its Jendela primitive bounds the two
// leaves in both exports, even after openDoorways removes their triangles.
function fitIF101Door(room) {
  const part = name => room.children.find(o => o.material?.userData.source_material === name);
  const panes = part('Jendela'), frame = part('Border_Pintu');
  if (!panes || !frame || room.getObjectByName('IF101-door')) return;
  const open = panes.geometry.index?.count === 0;
  const {min, max} = panes.geometry.boundingBox;
  const width = (max.x - min.x) / 2 - .005;
  const height = max.y - min.y - .01;
  const z = open ? frame.geometry.boundingBox.min.z - .016 : (min.z + max.z) / 2;
  frame.material = frame.material.clone();
  frame.material.color.setHex(0xe06930);
  const parts = new Parts(new T.MeshStandardMaterial({vertexColors: true, roughness: .52}));
  for (const side of [-1, 1]) {
    const hinge = side < 0 ? min.x : max.x;
    // Swing out past 90 degrees to leave the whole doorway clear in the game.
    const angle = open ? -side * 2.04 : 0;
    const box = (x, y, w, h, d, colour, offset = 0) => {
      const panel = new T.BoxGeometry(w, h, d).translate(-side * x, y, offset);
      parts.add(panel.rotateY(angle).translate(hinge, min.y, z), colour);
    };
    box(width / 2, height / 2 + .006, width, height, .05, 0xff7834);
    box(width - .076, 1.01, .055, .205, .064, 0x535960);
    box(width - .076, 1.04, .03, .03, .152, 0xbfc3c7);
    for (const offset of [-.078, .078]) box(width - .132, 1.04, .14, .032, .025, 0xc7cbcf, offset);
  }
  const {geometry, material} = parts.build();
  const door = new T.Mesh(geometry, material);
  door.name = 'IF101-door';
  room.add(door);
}

// The last bay of the IF 101 corridor backs onto the motorcycle path.
// In both TC exports the two faces are split at the same joints, measured
// from the north end of the wall. Keep the upper floors and pillar intact.
export function openParkingPassage(building) {
  building.traverse(node => {
    if (node.userData.source_object === 'IF_101') fitIF101Door(node);
    if (!['Lantai_1', 'Lantai_'].includes(node.userData.source_object)) return;
    const wall = node.children.find(o => o.material?.userData.source_material === 'Tembok');
    if (!wall || wall.getObjectByName('IF101-lintel')) return;
    const g = wall.geometry, {min, max} = g.boundingBox;
    // Take out the front cap too. Otherwise a freestanding 50 cm strip
    // of wall splits the entrance to the diagonal walk from the IF 101 door.
    const start = max.z - 15.05, end = max.z - 10.5648;
    const inBay = index => {
      const z = g.attributes.position.getZ(index);
      return z >= start - .001 && z <= end + .001;
    };
    const indices = g.index.array, kept = [];
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      if (!(inBay(a) && inBay(b) && inBay(c))) kept.push(a, b, c);
    }
    if (indices.length - kept.length !== 30) return;
    wall.geometry = g.clone().setIndex(kept);
    const block = (name, bottom, top, z0, z1) => {
      const part = new T.Mesh(new T.BoxGeometry(max.x - min.x, top - bottom, z1 - z0), wall.material);
      part.position.set((min.x + max.x) / 2, (top + bottom) / 2, (z0 + z1) / 2);
      part.name = name;
      wall.add(part);
    };
    const right = start + 3.26;
    block('IF101-return', min.y, max.y, right, end);
    block('IF101-lintel', min.y + 3.4, max.y, start, right);
    block('IF101-sill', min.y - .05, min.y, start, right);
  });
}
