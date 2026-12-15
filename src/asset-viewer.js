/* Plain A-Frame; no bundler. GLB assets also work with Three.js GLTFLoader. */
AFRAME.registerComponent('asset-viewer', {
  init() {
    this.model = document.querySelector('#model');
    this.props = document.querySelector('#props');
    this.doorways = import('./doorways.js');
    this.additions = Promise.all([
      import('./east-courtyard.js').then(({eastCourtyard}) =>
        this.addLayer('east-courtyard', eastCourtyard({standalone: true}), 'floor-1', [.0077, 0, .012])),
      ...[2, 3].map(level => import('./parking-passage.js').then(({passageSlab, passageOffsets}) =>
        this.addLayer('passage-' + level, passageSlab(level), 'floor-' + level, passageOffsets[level]))),
      import('./office-furniture.js').then(({officeFurniture, floor2Offset}) =>
        this.addLayer('office-furniture', officeFurniture(), 'floor-2', floor2Offset)),
      import('./lab-furniture.js').then(({labFurniture, floor3Offset}) =>
        this.addLayer('lab-furniture', labFurniture(), 'floor-3', floor3Offset))
    ]);
    import('./classroom-furniture.js').then(({classroomFurniture}) => {
      this.props.setObject3D('classroom-furniture', classroomFurniture());
    });
    this.camera = document.querySelector('#camera');
    this.rig = document.querySelector('#rig');
    this.status = document.querySelector('#status');
    this.error = document.querySelector('#error');
    this.pointers = new Map();
    this.distance = 130;
    this.target = new THREE.Vector3(0, 5, 0);
    // Nara and APAR are child entities and their model events bubble here.
    this.model.addEventListener('model-loaded', event => {
      if (event.target === this.model) this.onLoaded();
    });
    this.model.addEventListener('model-error', event => { if (event.target === this.model) this.error.textContent = 'Model gagal dimuat. Periksa file GLB dan jalankan melalui npm start.'; });
    document.querySelector('#asset').addEventListener('change', e => this.load(e.target.value));
    document.querySelector('#reset').addEventListener('click', () => this.frame());
    this.el.addEventListener('enter-vr', () => this.enterVR());
    this.el.addEventListener('exit-vr', () => { this.model.object3D.position.set(0, 0, 0); this.model.object3D.scale.setScalar(1); this.rig.object3D.position.set(0, 0, 0); this.frame(); });
    this.el.addEventListener('render-target-loaded', () => this.bindCanvas());
    this.el.addEventListener('rendererresize', () => this.frame());
    if (this.el.canvas) this.bindCanvas();
    this.load('if-building');
  },
  load(id) {
    this.status.textContent = 'Memuat model…'; this.error.textContent = '';
    this.props.setAttribute('visible', id === 'if-building' || id === 'floor-1');
    // The standalone ground floor and complete TC export are centered separately.
    this.props.object3D.position.set(id === 'floor-1' ? -.0836 : 0, 0, id === 'floor-1' ? .01195 : 0);
    this.model.setAttribute('gltf-model', `url(assets/models/${id}.glb)`);
  },
  addLayer(name, group, floor, offset) {
    group.visible = false;
    this.model.setObject3D(name, group);
    return {group, floor, offset};
  },
  async onLoaded() {
    const [{closeIF107Windows, openParkingPassage}, floors] = await Promise.all([this.doorways, this.additions]);
    const id = document.querySelector('#asset').value;
    for (const {group, floor, offset} of floors) {
      group.visible = id === 'if-building' || id === floor;
      if (id === floor) group.position.fromArray(offset);
      else group.position.set(0, 0, 0);
    }
    this.model.object3D.position.set(0, 0, 0);
    this.model.object3D.scale.setScalar(1);
    const mesh = this.model.getObject3D('mesh');
    closeIF107Windows(mesh);
    openParkingPassage(mesh);
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    for (const {group} of floors) if (group.visible) box.expandByObject(group);
    this.size = box.getSize(new THREE.Vector3());
    this.target.set((box.min.x + box.max.x) / 2, Math.max(this.size.y * .35, 1.5), 0);
    let triangles = 0, draws = 0;
    mesh.traverse(o => {
      if (!o.isMesh) return;
      if (o.material.transparent) o.material.depthWrite = false;
      triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      draws += Math.max(1, o.geometry.groups.length);
    });
    this.status.textContent = `${Math.round(triangles).toLocaleString('id-ID')} segitiga · ${draws} bagian material`;
    this.model.emit('nara-asset-ready', { model: mesh, size: this.size });
    if (this.el.is('vr-mode')) this.enterVR(); else this.frame();
  },
  frame() {
    if (!this.size || !this.el.camera || this.el.is('vr-mode')) return;
    const {clientWidth: w, clientHeight: h} = this.el.canvas;
    if (!w || !h) return;
    const panel = document.querySelector('.panel').getBoundingClientRect();
    // Reserve space for the model chooser without rotating the building.
    const wide = w - panel.right >= h * .85;
    const dx = wide ? panel.right * .42 : 0;
    const dy = wide ? 0 : Math.min(h * .3, (h - panel.top) / 2);
    this.el.camera.setViewOffset(w, h, -dx, dy, w, h);
    const aspect = (w - dx * 2) / h;
    // Match IF-Kiosk's default TC framing. Back up on narrow screens.
    const span = Math.max(this.size.x, this.size.z);
    const offset = new THREE.Vector3(-.08, .62, 1.28).multiplyScalar(span).sub(this.target);
    this.distance = offset.length() / Math.min(1, aspect, (h - 2 * dy) / (h * .65));
    this.yaw = Math.atan2(offset.x, offset.z);
    this.pitch = Math.asin(offset.y / offset.length());
    this.updateCamera();
  },
  updateCamera() {
    if (!this.size || this.el.is('vr-mode')) return;
    const p = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(this.distance).add(this.target);
    this.camera.object3D.position.copy(p);
    this.camera.object3D.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(p, this.target, new THREE.Vector3(0, 1, 0)));
  },
  enterVR() {
    if (!this.size) return;
    this.el.camera.clearViewOffset();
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
