/* Plain A-Frame; no bundler. GLB assets also work with Three.js GLTFLoader. */
AFRAME.registerComponent('asset-viewer', {
  init() {
    this.model = document.querySelector('#model');
    this.props = document.querySelector('#props');
    this.camera = document.querySelector('#camera');
    this.rig = document.querySelector('#rig');
    this.status = document.querySelector('#status');
    this.error = document.querySelector('#error');
    this.pointers = new Map();
    this.yaw = .65; this.pitch = .8; this.distance = 130;
    this.target = new THREE.Vector3(0, 5, 0);
    this.model.addEventListener('model-loaded', () => this.onLoaded());
    this.model.addEventListener('model-error', () => { this.error.textContent = 'Model gagal dimuat. Periksa file GLB dan jalankan melalui npm start.'; });
    document.querySelector('#asset').addEventListener('change', e => this.load(e.target.value));
    document.querySelector('#reset').addEventListener('click', () => { this.yaw = .65; this.pitch = .8; this.frame(); });
    this.el.addEventListener('enter-vr', () => this.enterVR());
    this.el.addEventListener('exit-vr', () => { this.model.object3D.position.set(0, 0, 0); this.model.object3D.scale.setScalar(1); this.rig.object3D.position.set(0, 0, 0); this.frame(); });
    this.el.addEventListener('render-target-loaded', () => this.bindCanvas());
    if (this.el.canvas) this.bindCanvas();
    this.load('if-building');
  },
  load(id) {
    this.status.textContent = 'Memuat model…'; this.error.textContent = '';
    this.props.setAttribute('visible', id === 'if-building' || id === 'floor-1');
    this.model.setAttribute('gltf-model', `url(assets/models/${id}.glb)`);
  },
  onLoaded() {
    this.model.object3D.position.set(0, 0, 0);
    this.model.object3D.scale.setScalar(1);
    const mesh = this.model.getObject3D('mesh');
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    this.size = box.getSize(new THREE.Vector3());
    this.target.copy(box.getCenter(new THREE.Vector3()));
    let triangles = 0, draws = 0;
    mesh.traverse(o => { if (o.isMesh) { triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; draws += Math.max(1, o.geometry.groups.length); } });
    this.status.textContent = `${Math.round(triangles).toLocaleString('id-ID')} segitiga · ${draws} bagian material`;
    this.model.emit('nara-asset-ready', { model: mesh, size: this.size });
    if (this.el.is('vr-mode')) this.enterVR(); else this.frame();
  },
  frame() {
    if (!this.size) return;
    const aspect = this.el.camera?.aspect || 1;
    this.distance = this.size.length() / Math.sin(25 * Math.PI / 180) * .65 / Math.min(1, aspect);
    this.updateCamera();
  },
  updateCamera() {
    if (this.el.is('vr-mode')) return;
    const p = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(this.distance).add(this.target);
    this.camera.object3D.position.copy(p);
    this.camera.object3D.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(p, this.target, new THREE.Vector3(0, 1, 0)));
  },
  enterVR() {
    if (!this.size) return;
    const scale = 1.8 / Math.max(this.size.x, this.size.y, this.size.z);
    this.camera.object3D.position.set(0, 1.6, 0);
    this.camera.object3D.rotation.set(0, 0, 0);
    this.model.object3D.scale.setScalar(scale);
    this.model.object3D.position.set(0, .8, -2);
  },
  bindCanvas() {
    if (this.bound) return;
    this.bound = true;
    const canvas = this.el.canvas;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => { this.pointers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      const previous = this.pointers.get(e.pointerId);
      if (!previous) return;
      if (this.pointers.size === 1) {
        this.yaw -= (e.clientX - previous[0]) * .006;
        this.pitch = THREE.MathUtils.clamp(this.pitch + (e.clientY - previous[1]) * .006, .05, 1.5);
      } else {
        const other = [...this.pointers].find(([id]) => id !== e.pointerId)[1];
        const oldDistance = Math.hypot(previous[0]-other[0], previous[1]-other[1]);
        const newDistance = Math.hypot(e.clientX-other[0], e.clientY-other[1]);
        this.distance = THREE.MathUtils.clamp(this.distance * oldDistance / Math.max(1, newDistance), 2, 600);
      }
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]); this.updateCamera();
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, e => this.pointers.delete(e.pointerId));
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.distance = THREE.MathUtils.clamp(this.distance * Math.exp(e.deltaY * .001), 2, 600); this.updateCamera(); }, { passive: false });
  }
});
