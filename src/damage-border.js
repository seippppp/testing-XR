export class DamageBorder{
  constructor(scene){
    const T=AFRAME.THREE;
    const geometry=new T.PlaneGeometry(2,2);
    const material=new T.ShaderMaterial({
      uniforms:{strength:{value:0}},
      vertexShader:`
        varying vec2 screenPosition;
        void main(){
          screenPosition=position.xy;
          gl_Position=vec4(screenPosition,0.0,1.0);
        }
      `,
      fragmentShader:`
        uniform float strength;
        varying vec2 screenPosition;
        void main(){
          float edge=max(abs(screenPosition.x),abs(screenPosition.y));
          float opacity=smoothstep(0.76,1.0,edge)*strength;
          gl_FragColor=vec4(0.96,0.035,0.055,opacity);
        }
      `,
      transparent:true,
      depthTest:false,
      depthWrite:false,
      toneMapped:false
    });
    // Clip space fills the desktop viewport and each eye's viewport in WebXR.
    this.mesh=new T.Mesh(geometry,material);
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=1000;
    this.reset();
    scene.add(this.mesh);
  }

  hit(){this.hold=.14;}

  update(dt,gentle){
    const strength=this.mesh.material.uniforms.strength;
    const target=this.hold>0?(gentle?.38:.78):0;
    const rate=target>strength.value?28:8;
    strength.value+=(target-strength.value)*(1-Math.exp(-rate*dt));
    this.hold=Math.max(0,this.hold-dt);
    this.mesh.visible=strength.value>.004;
  }

  reset(){
    this.hold=0;
    this.mesh.material.uniforms.strength.value=0;
    this.mesh.visible=false;
  }

  dispose(){
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
