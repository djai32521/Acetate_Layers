/* table3d.js — three.js 라이트 테이블. 필름 한 장 = 투명 평면 한 장 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const CAM = { iso: [7.5, 9.5, 11.5], side: [2.5, 3.2, 16], top: [0, 16.5, 0.02], sway: [0, 16, 0.02] };
export class Table3D {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); this.r.toneMapping = THREE.NoToneMapping; this.r.setClearColor(0x3d453f);
    this.s = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(36, 1, 0.1, 100); this.cam.position.set(...CAM.iso); this.ctl = new OrbitControls(this.cam, canvas); Object.assign(this.ctl, { enableDamping: true, dampingFactor: 0.09, maxPolarAngle: 1.5, minDistance: 5, maxDistance: 30, enablePan: false }); this.ctl.addEventListener("start", () => { if (this.over) { const p = this.cam.position; p.z = Math.max(p.z, Math.abs(p.x) * 1.6 + 0.4); } this.goal = null; this.sway = this.over = false; this.flat = 0; this.cam.up.set(0, 1, 0); this.onfree?.(); });
    const glow = (w, h, stops, round) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), q = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2); stops.forEach(([o, k]) => q.addColorStop(o, k)); g.fillStyle = q; if (round) { g.beginPath(); g.roundRect(0, 0, w, h, round); g.fill(); } else g.fillRect(0, 0, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const flat = (w, h, map, y, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = o.order ?? 0; this.s.add(m); return m; };
    flat(60, 60, glow(512, 512, [[0, "#fff3cf"], [0.17, "#b9b69a"], [0.32, "#5c665c"], [0.6, "#3d453f"], [1, "#3d453f"]]), -0.75, { order: -3 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.7, 10), new THREE.MeshBasicMaterial({ color: 0x23282a })); body.position.y = -0.4; body.renderOrder = -2; this.s.add(body);
    flat(12.8, 9.4, glow(640, 470, [[0, "#ffffff"], [0.72, "#ffffff"], [1, "#f3ecd8"]], 14), -0.04, { order: -1 }); this.group = new THREE.Group(); this.s.add(this.group); this.films = new Map(); this.gap = 1; this.t = 0; this.cur = 0;
  }
  resize(w, h, dpr) { this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.fit = Math.max(1, 1.38 / this.cam.aspect); this.cam.updateProjectionMatrix(); }
  /** items: [{id, tex(canvas), key, op, vis, dx, dy, lift}] 아래→위 */
  sync(items, ink, aspect) {
    this.aspect = aspect; const seen = new Set(), w = Math.min(10.6, 8.2 * aspect), h = w / aspect; items.forEach((it, i) => {
      seen.add(it.id); let f = this.films.get(it.id); if (!f) { f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })); f.rotation.x = -Math.PI / 2; f.userData = { a: 0 }; this.group.add(f); this.films.set(it.id, f); }
      if (f.userData.key !== it.key) { f.material.map?.dispose(); const t = new THREE.CanvasTexture(it.tex); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; f.material.map = t; f.material.blending = ink ? THREE.MultiplyBlending : THREE.NormalBlending; f.material.needsUpdate = true; f.userData.key = it.key; }
      f.scale.set(w, h, 1); f.renderOrder = i + 1; Object.assign(f.userData, { i, op: ink ? 1 : it.op, vis: it.vis, x: it.dx * w, z: it.dy * h, lift: it.lift, ink });
    });
    for (const [id, f] of this.films) if (!seen.has(id)) { this.group.remove(f); f.material.map?.dispose(); f.material.dispose(); f.geometry.dispose(); this.films.delete(id); } this.n = items.length;
  }
  view(name) { this.goal = new THREE.Vector3(...CAM[name]); this.sway = name === "sway"; this.over = this.sway || name === "top"; this.name = name; this.t = 0; }
  frame(dt, gap) {
    const e = 1 - Math.exp(-dt * 5); this.cur += (gap - this.cur) * e; const mid = ((this.n - 1) * this.cur) / 2;
    for (const f of this.films.values()) { const u = f.userData, y = 0.03 + u.i * (0.012 + this.cur) + u.lift; f.position.y = u.placed ? f.position.y + (y - f.position.y) * e : y + 3; f.position.x += (u.x - f.position.x) * e; f.position.z += (u.z - f.position.z) * e; u.placed = true; u.a += ((u.vis ? u.op : 0) - u.a) * e; f.material.opacity = u.a; f.visible = u.ink ? u.vis : u.a > 0.01; }
    this.ctl.target.y += ((this.name === "side" || this.name === "iso" ? mid * 0.85 : 0) - this.ctl.target.y) * e; this.t += dt;
    if (this.goal) { const k = this.fit || 1, g = this.goal.clone().multiplyScalar(k * (1 + Math.max(0, mid - 1.2) * 0.12)); if (this.sway) { g.x += Math.sin(this.t * 0.9) * 5.2 * k; g.z += (1 + Math.cos(this.t * 0.9)) * 1.3 * k; } this.cam.position.lerp(g, 1 - Math.exp(-dt * 3)); if (!this.sway && this.cam.position.distanceTo(g) < 0.02) this.goal = null; }
    // 바로 위에서 볼 때는 책상의 먼 쪽을 늘 화면 위로 고정한다(방위각이 휙 도는 것을 막음)
    this.flat = (this.flat || 0) + ((this.over ? 1 : 0) - (this.flat || 0)) * e; if (!this.over && this.flat < 0.002) this.flat = 0;
    this.cam.up.set(0, 1 - this.flat, -this.flat).normalize(); if (this.over) this.cam.lookAt(this.ctl.target); else this.ctl.update(dt);
    this.r.render(this.s, this.cam);
  }
}
