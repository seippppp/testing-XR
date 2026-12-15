import {alongRoute, aparRoute, evacuationRoute} from './building-map.mjs';
import {fireClearingRoute} from './scenario-core.mjs';

// Height of the pupil centers in nara.glb.
const EYE_OFFSET=.426;
const PLAYER_EYE_CLEARANCE=.15;
const STILL_SPEED=.12;
const INTRO_DISTANCE=1.6;
const MAX_SPEED=3;
const TURN_SPEED=4;

function routeProgress(points, player){
  let distance=0, progress=0, gap=Infinity;
  for(let i=1;i<points.length;i++){
    const a=points[i-1], b=points[i];
    const dx=b.x-a.x, dy=b.y-a.y, dz=b.z-a.z;
    const length=Math.hypot(dx,dy,dz);
    if(!length)continue;
    const t=Math.max(0,Math.min(1,((player.x-a.x)*dx+(player.y-a.y)*dy+(player.z-a.z)*dz)/length**2));
    const offset=Math.hypot(player.x-a.x-t*dx,player.y-a.y-t*dy,player.z-a.z-t*dz);
    if(offset<gap){gap=offset;progress=distance+t*length;}
    distance+=length;
  }
  return {progress,gap:points.length===1?Math.hypot(player.x-points[0].x,player.y-points[0].y,player.z-points[0].z):gap};
}

export class NaraGuide{
  constructor(model){
    this.model=model;
    this.reset();
  }

  reset(){
    this.model.visible=false;
    this.route=null;
    this.fireIds=null;
    this.destination=null;
    this.retryAt=0;
    this.distance=0;
    this.previousPlayer=null;
  }

  update(player,fires,time,dt,eye,view,{exit,clearFire,stations}={}){
    const previous=this.previousPlayer;
    const walking=previous&&dt>0&&Math.hypot(player.x-previous.x,player.z-previous.z)>STILL_SPEED*dt;
    this.previousPlayer=player;
    const fireIds=fires.map(fire=>fire.id).join(',');
    let tracking=this.route&&routeProgress(this.route.points,player);
    const hazardsChanged=this.fireIds!==fireIds;
    const destination=stations?'apar':exit;
    if(hazardsChanged||this.destination!==destination||(tracking?.gap>3||!tracking)&&time>=this.retryAt){
      if(stations){
        this.route=stations.map(station=>aparRoute(player,station,fires)).filter(Boolean)
          .sort((a,b)=>a.length-b.length)[0]??null;
      }else{
        this.route=clearFire?fireClearingRoute(player,fires,exit):evacuationRoute(player,fires,exit?[exit]:undefined);
      }
      this.destination=destination;
      this.fireIds=fireIds;
      this.retryAt=time+500;
      tracking=this.route&&routeProgress(this.route.points,player);
      this.distance=(tracking?.progress??0)+1.25;
    }
    const position=this.model.position;
    const eyeY=eye.y-PLAYER_EYE_CLEARANCE-EYE_OFFSET;
    if(!this.model.visible){
      const flat=Math.hypot(view.x,view.z);
      const dx=flat>.001?view.x/flat:0;
      const dz=flat>.001?view.z/flat:-1;
      position.set(eye.x+dx*INTRO_DISTANCE,eyeY,eye.z+dz*INTRO_DISTANCE);
      this.model.rotation.y=Math.atan2(-dx,-dz);
      this.model.visible=true;
      return;
    }

    let targetX=position.x,targetZ=position.z;
    let lookX=eye.x-position.x,lookZ=eye.z-position.z;
    if(walking&&this.route){
      const target=tracking.progress+2.6;
      if(tracking.progress>this.distance||this.distance-target>3)this.distance=tracking.progress+1.25;
      this.distance+=Math.max(0,Math.min(target-this.distance,1.8*dt));
      const point=alongRoute(this.route.points,this.distance);
      targetX=point.x;targetZ=point.z;
      if(Math.hypot(targetX-position.x,targetZ-position.z)>.02){
        lookX=targetX-position.x;lookZ=targetZ-position.z;
      }
    }
    const dx=targetX-position.x,dy=eyeY-position.y,dz=targetZ-position.z;
    const gap=Math.hypot(dx,dy,dz);
    const blend=gap>0?Math.min(1-Math.exp(-8*dt),MAX_SPEED*dt/gap):0;
    position.set(position.x+dx*blend,position.y+dy*blend,position.z+dz*blend);
    if(Math.hypot(lookX,lookZ)>.01){
      const angle=Math.atan2(lookX,lookZ)-this.model.rotation.y;
      const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
      this.model.rotation.y+=Math.max(-TURN_SPEED*dt,Math.min(TURN_SPEED*dt,turn*(1-Math.exp(-10*dt))));
    }
  }
}
