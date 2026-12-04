import {narration} from './nara-lines.js';

export class IncidentAudio {
  constructor(context){
    this.ctx=context;this.buffers=new Map();this.serial=0;this.active=false;
    this.mix=context.createGain();this.mix.gain.value=0;this.mix.connect(context.destination);
    this.fire=context.createGain();this.fire.gain.value=.12;
    this.pan=context.createStereoPanner();this.fire.connect(this.pan).connect(this.mix);
    this.buffer('fire-bed.mp3').then(buffer=>{
      if(!buffer||context.state==='closed')return;
      this.loop=context.createBufferSource();this.loop.buffer=buffer;this.loop.loop=true;
      this.loop.connect(this.fire);this.loop.start();
    });
    this.buffer('concrete-fall.mp3');
  }
  buffer(name){
    if(!this.buffers.has(name))this.buffers.set(name,
      fetch('assets/audio/'+name).then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer();})
        .then(bytes=>this.ctx.decodeAudioData(bytes)).catch(()=>null));
    return this.buffers.get(name);
  }
  enable(active){
    if(this.active===active)return;
    this.active=active;this.mix.gain.setTargetAtTime(active?1:0,this.ctx.currentTime,.05);
    if(!active){this.serial++;this.voice?.stop();this.voice=null;this.impact?.stop();this.impact=null;}
  }
  async speak(line){
    const id=++this.serial;
    this.voice?.stop();this.voice=null;
    if(!this.active || !narration[line])return;
    const buffer=await this.buffer(narration[line]);
    if(!buffer||!this.active||id!==this.serial)return;
    const source=this.ctx.createBufferSource();source.buffer=buffer;source.connect(this.mix);
    this.voice=source;source.onended=()=>{source.disconnect();if(this.voice===source)this.voice=null;};source.start();
  }
  locate(p,listener,heading){
    const dx=p.x-listener.x,dz=p.z-listener.z,d=Math.hypot(dx,dz,p.y-listener.y);
    const pan=Math.max(-1,Math.min(1,(-heading.z*dx+heading.x*dz)/Math.max(1,d)));
    return {pan,d};
  }
  update(p,listener,heading){
    if(!p){this.fire.gain.setTargetAtTime(0,this.ctx.currentTime,.16);return;}
    const {pan,d}=this.locate(p,listener,heading),now=this.ctx.currentTime;
    this.pan.pan.setTargetAtTime(pan*.8,now,.16);
    this.fire.gain.setTargetAtTime((this.voice?.13:.28)/(1+.075*d),now,.18);
  }
  async collapse(p,listener,heading){
    if(!this.active)return;
    const buffer=await this.buffer('concrete-fall.mp3');
    if(!buffer||!this.active)return;
    const {pan,d}=this.locate(p,listener,heading);
    const source=this.ctx.createBufferSource(),stereo=this.ctx.createStereoPanner(),gain=this.ctx.createGain();
    stereo.pan.value=pan;gain.gain.value=.8/(1+.075*d);source.buffer=buffer;
    source.connect(stereo).connect(gain).connect(this.mix);this.impact=source;
    source.onended=()=>{source.disconnect();stereo.disconnect();gain.disconnect();if(this.impact===source)this.impact=null;};source.start();
  }
}
