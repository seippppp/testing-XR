

// xr-standard maps thumbsticks to axes 2/3. Some two-axis controllers expose 0/1.
export function thumbstick(sources,hand){
  for(const source of sources||[]){
    if(source.handedness!==hand||!source.gamepad)continue;
    const axes=source.gamepad.axes,offset=axes.length>=4?2:0;
    return {x:axes[offset]||0,y:axes[offset+1]||0};
  }
  return {x:0,y:0};
}
// The primary trigger occupies button 0 in the WebXR gamepad mapping.
export function rightTriggerPressed(sources){
  for(const source of sources||[]){
    if(source.handedness==='right'&&source.gamepad?.mapping==='xr-standard'){
      return Boolean(source.gamepad.buttons[0]?.pressed);
    }
  }
  return false;
}
export function controllerStep(position,stick,heading,dt,move){
  const length=Math.hypot(stick.x,stick.y);
  if(length<=.15)return position;
  const magnitude=Math.min(1,(length-.15)/.85)*1.65*dt/length;
  const dx=(-heading.z*stick.x-heading.x*stick.y)*magnitude;
  const dz=( heading.x*stick.x-heading.z*stick.y)*magnitude;
  return move(position,dx,dz);
}
