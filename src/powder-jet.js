const T=AFRAME.THREE;

// World-space puffs retain their flight path when the nozzle turns.
export class PowderJet {
  constructor(scene){
    this.count=120;this.cursor=0;this.fraction=0;
    const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
    this.centres=new T.InstancedBufferAttribute(new Float32Array(this.count*3),3).setUsage(T.DynamicDrawUsage);
    this.appearance=new T.InstancedBufferAttribute(new Float32Array(this.count*3),3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('centre',this.centres);geometry.setAttribute('puff',this.appearance);geometry.instanceCount=this.count;
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
      vertexShader:`attribute vec3 centre,puff;varying vec2 st;varying float opacity;
      void main(){st=uv;opacity=puff.y;vec4 eye=viewMatrix*vec4(centre,1.);
      float c=cos(puff.z),s=sin(puff.z);eye.xy+=mat2(c,-s,s,c)*position.xy*puff.x;
      gl_Position=projectionMatrix*eye;}`,
      fragmentShader:`varying vec2 st;varying float opacity;
      void main(){vec2 p=st-.5;float d=length(p)*2.;
      float w=sin(p.x*19.+sin(p.y*17.))*sin(p.y*15.-p.x*4.);
      float density=(1.-smoothstep(.05,1.,d+w*.12))*opacity;
      if(density<.008)discard;gl_FragColor=vec4(vec3(.9,.89,.85)*(1.+.05*w),density);}`});
    this.mesh=new T.Mesh(geometry,material);this.mesh.frustumCulled=false;this.mesh.renderOrder=4;scene.add(this.mesh);
    this.pool=Array.from({length:this.count},()=>({age:2,position:new T.Vector3(),velocity:new T.Vector3()}));
    this.side=new T.Vector3();this.up=new T.Vector3();this.vertical=new T.Vector3(0,1,0);
  }
  clear(){
    for(const p of this.pool)p.age=2;
    this.fraction=0;this.mesh.visible=false;
  }
  update(dt,emitting,origin,forward,range){
    if(emitting){
      this.side.crossVectors(forward,this.vertical);
      if(this.side.lengthSq()<.001)this.side.set(1,0,0);
      this.side.normalize();this.up.crossVectors(this.side,forward);
      this.fraction+=dt*115;
      while(this.fraction>=1){
        this.fraction--;const p=this.pool[this.cursor++%this.count];
        p.age=0;p.position.copy(origin);p.spin=Math.random()*6.28;
        const speed=8.7+Math.random()*1.5;
        p.travel=Math.min(range/speed,.78);p.life=p.travel+.23+Math.random()*.16;
        p.velocity.copy(forward).multiplyScalar(speed)
          .addScaledVector(this.side,(Math.random()-.5)*1.22).addScaledVector(this.up,(Math.random()-.5)*.9);
      }
    }
    let visible=false;
    this.pool.forEach((p,i)=>{
      if(p.age>=p.life||p.age>=2){this.appearance.setXYZ(i,0,0,0);return;}
      visible=true;const flight=Math.min(dt,Math.max(0,p.travel-p.age));
      p.position.addScaledVector(p.velocity,flight);p.velocity.y-=flight*.95;p.age+=dt;
      const fade=Math.max(0,1-p.age/p.life);
      this.centres.setXYZ(i,p.position.x,p.position.y,p.position.z);
      this.appearance.setXYZ(i,.075+p.age*(1.1+.3*Math.sin(p.spin)),.62*fade,p.spin+p.age*.6);
    });
    this.mesh.visible=visible;this.centres.needsUpdate=true;this.appearance.needsUpdate=true;
  }
}
