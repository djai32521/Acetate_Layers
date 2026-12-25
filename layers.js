/* layers.js — 한 장의 사진을 투명 레이어로 나누는 엔진과 파일 내보내기 */
window.Layers = (() => {
  const C = window.Cutter; let uid = 1;
  const mk = (canvas, name, extra = {}) => ({ id: uid++, name, c: canvas, vis: true, op: 1, dx: 0, dy: 0, lift: 0, ...extra });
  const put = (rgba, w, h) => { const c = C.canvas(w, h); c.getContext("2d", { willReadFrequently: true }).putImageData(new ImageData(rgba, w, h), 0, 0); return c; };

  /** 알려진 픽셀(known)만으로 나머지를 메운다 — 피라미드 push-pull. 결과는 부드럽게 번진 색 */
  function inpaint(rgba, known, w, h) {
    const lv = [{ w, h, d: new Float32Array(w * h * 4) }]; for (let i = 0; i < w * h; i++) if (known[i]) { lv[0].d[i * 4] = rgba[i * 4]; lv[0].d[i * 4 + 1] = rgba[i * 4 + 1]; lv[0].d[i * 4 + 2] = rgba[i * 4 + 2]; lv[0].d[i * 4 + 3] = 1; }
    while (lv[lv.length - 1].w > 1 || lv[lv.length - 1].h > 1) { const a = lv[lv.length - 1], W = (a.w + 1) >> 1, H = (a.h + 1) >> 1, d = new Float32Array(W * H * 4); for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = (y * a.w + x) * 4, j = ((y >> 1) * W + (x >> 1)) * 4; d[j] += a.d[i]; d[j + 1] += a.d[i + 1]; d[j + 2] += a.d[i + 2]; d[j + 3] += a.d[i + 3]; } for (let j = 0; j < d.length; j += 4) if (d[j + 3] > 1) { const k = 1 / d[j + 3]; d[j] *= k; d[j + 1] *= k; d[j + 2] *= k; d[j + 3] = 1; } lv.push({ w: W, h: H, d }); }
    for (let q = lv.length - 2; q >= 0; q--) { const a = lv[q], b = lv[q + 1]; for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = (y * a.w + x) * 4, m = 1 - a.d[i + 3]; if (m <= 0.001) continue; const fx = Math.max(0, x / 2 - 0.25), fy = Math.max(0, y / 2 - 0.25), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(b.w - 1, x0 + 1), y1 = Math.min(b.h - 1, y0 + 1), tx = fx - x0, ty = fy - y0; for (let k = 0; k < 3; k++) { const v = (b.d[(y0 * b.w + x0) * 4 + k] * (1 - tx) + b.d[(y0 * b.w + x1) * 4 + k] * tx) * (1 - ty) + (b.d[(y1 * b.w + x0) * 4 + k] * (1 - tx) + b.d[(y1 * b.w + x1) * 4 + k] * tx) * ty; a.d[i + k] += v * m; } a.d[i + 3] = 1; } }
    const o = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { if (known[i]) { o[i * 4] = rgba[i * 4]; o[i * 4 + 1] = rgba[i * 4 + 1]; o[i * 4 + 2] = rgba[i * 4 + 2]; } else { o[i * 4] = lv[0].d[i * 4]; o[i * 4 + 1] = lv[0].d[i * 4 + 1]; o[i * 4 + 2] = lv[0].d[i * 4 + 2]; } o[i * 4 + 3] = 255; } return o;
  }

  /* ---------- 자동: 슈퍼픽셀(SLIC) → 비슷한 이웃끼리 병합 → N개 영역 ---------- */
  function regions(small, N) {
    const { width: w, height: h, data } = small, n = w * h, lab = C.toLab(data), S = Math.max(5, Math.round(Math.sqrt(n / 520))), cs = [];
    for (let y = S >> 1; y < h; y += S) for (let x = S >> 1; x < w; x += S) { const p = (y * w + x) * 3; cs.push([lab[p], lab[p + 1], lab[p + 2], x, y]); }
    const lb = new Int32Array(n), ds = new Float32Array(n), kk = (11 / S) ** 2;
    for (let it = 0; it < 7; it++) { ds.fill(1e9); cs.forEach((c, j) => { for (let y = Math.max(0, (c[4] - S) | 0); y <= Math.min(h - 1, c[4] + S); y++) for (let x = Math.max(0, (c[3] - S) | 0); x <= Math.min(w - 1, c[3] + S); x++) { const i = y * w + x, p = i * 3, d = (lab[p] - c[0]) ** 2 + (lab[p + 1] - c[1]) ** 2 + (lab[p + 2] - c[2]) ** 2 + kk * ((x - c[3]) ** 2 + (y - c[4]) ** 2); if (d < ds[i]) { ds[i] = d; lb[i] = j; } } }); const s = cs.map(() => [0, 0, 0, 0, 0, 0]); for (let i = 0; i < n; i++) { const q = s[lb[i]], p = i * 3; q[0] += lab[p]; q[1] += lab[p + 1]; q[2] += lab[p + 2]; q[3] += i % w; q[4] += (i / w) | 0; q[5]++; } s.forEach((q, j) => { if (q[5]) cs[j] = [q[0] / q[5], q[1] / q[5], q[2] / q[5], q[3] / q[5], q[4] / q[5]]; }); }
    const R = new Map(); for (let i = 0; i < n; i++) { let q = R.get(lb[i]); if (!q) R.set(lb[i], (q = { a: 0, m: [0, 0, 0], nb: new Map() })); q.a++; for (let k = 0; k < 3; k++) q.m[k] += lab[i * 3 + k]; }
    for (const q of R.values()) q.m = q.m.map((v) => v / q.a);
    const link = (a, b, e) => { const A = R.get(a).nb, B = R.get(b).nb, q = A.get(b) || [0, 0]; q[0]++; q[1] += e; A.set(b, q); B.set(a, q); }, de = (i, j) => Math.hypot(lab[i * 3] - lab[j * 3], lab[i * 3 + 1] - lab[j * 3 + 1], lab[i * 3 + 2] - lab[j * 3 + 2]);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (x < w - 1 && lb[i] !== lb[i + 1]) link(lb[i], lb[i + 1], de(i, i + 1)); if (y < h - 1 && lb[i] !== lb[i + w]) link(lb[i], lb[i + w], de(i, i + w)); }
    const parent = new Map(); const cost = (A, B, e) => { const d = (A.m[0] - B.m[0]) ** 2 * 0.6 + (A.m[1] - B.m[1]) ** 2 + (A.m[2] - B.m[2]) ** 2, s = Math.min(A.a, B.a) / n; return (d + 20) * Math.pow((A.a * B.a) / (A.a + B.a), 0.55) * (0.25 + Math.min(1.6, e[1] / e[0] / 14)) * (s < 0.006 ? 0.05 : 1); };
    while (R.size > N) { let bc = 1e18, ba, bb; for (const [a, A] of R) for (const [b, e] of A.nb) if (a < b) { const c = cost(A, R.get(b), e); if (c < bc) { bc = c; ba = a; bb = b; } } if (ba === undefined) break; const A = R.get(ba), B = R.get(bb), t = A.a + B.a; A.m = A.m.map((v, k) => (v * A.a + B.m[k] * B.a) / t); A.a = t; A.nb.delete(bb); for (const [c, e] of B.nb) { if (c === ba) continue; const q = R.get(c); q.nb.delete(bb); const o = A.nb.get(c); const z = o ? [o[0] + e[0], o[1] + e[1]] : e; A.nb.set(c, z); q.nb.set(ba, z); } R.delete(bb); parent.set(bb, ba); }
    const root = (i) => { while (parent.has(i)) i = parent.get(i); return i; }, ids = [...R.keys()], map = new Map(ids.map((k, i) => [k, i])), out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = map.get(root(lb[i]));
    // 깊이 추정: 아래쪽에 닿을수록 앞, 다른 영역에 둘러싸이면 그보다 앞
    const info = ids.map((k, j) => ({ j, ys: [], per: 0, sh: ids.map(() => 0), lab: R.get(k).m, a: R.get(k).a, cx: 0 })); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const q = info[out[i]]; q.ys.push(y); q.cx += x; for (const o of [x < w - 1 ? i + 1 : -1, i + w < n ? i + w : -1]) if (o >= 0 && out[o] !== out[i]) { q.sh[out[o]]++; q.per++; info[out[o]].sh[out[i]]++; info[out[o]].per++; } }
    for (const q of info) { q.bot = q.ys[Math.floor(q.ys.length * 0.97)] / h; q.top = q.ys[Math.floor(q.ys.length * 0.03)] / h; q.cy = q.ys[q.ys.length >> 1] / h; q.cx = q.cx / q.a / w; q.z = q.bot * 0.7 + q.cy * 0.3; delete q.ys; }
    for (let r = 0; r < 3; r++) for (const q of info) q.sh.forEach((s, o) => { if (s > q.per * 0.55 && info[o].a > q.a && q.z <= info[o].z) q.z = info[o].z + 0.01; }); info.sort((a, b) => a.z - b.z);
    return { label: out, w, h, info };
  }
  const HUE = (L, a, b) => { const c = Math.hypot(a, b); if (c < 11) return L > 82 ? "white" : L < 26 ? "black" : "gray"; const d = (Math.atan2(b, a) * 180) / Math.PI; return d < -140 || d > 165 ? "teal" : d < -65 ? "blue" : d < -20 ? "purple" : d < 18 ? "pink" : d < 48 ? "red" : d < 74 ? "orange" : d < 105 ? "yellow" : "green"; };

  async function auto(src, N, nameOf, tick) {
    const W = src.width, H = src.height, sm = C.pixels(C.shrink(src, 240)), R = regions(sm, N), base = C.pixels(src), n = W * H, al = [], e = Math.round(Math.max(W, H) * 0.022);
    for (const q of R.info) { const m = new Float32Array(R.w * R.h); for (let i = 0; i < m.length; i++) m[i] = R.label[i] === q.j ? 1 : 0; al.push(C.refine({ mask: m, w: R.w, h: R.h }, base)); await tick?.(); }
    // 어느 레이어에도 속하지 않는 틈은 가장 강한 레이어에게 준다
    const own = new Uint8Array(n); for (let i = 0; i < n; i++) { let b = 0, v = -1; for (let k = 0; k < al.length; k++) if (al[k][i] >= v) { v = al[k][i]; b = k; } own[i] = b; }
    const out = [];
    for (let k = 0; k < al.length; k++) {
      const known = new Uint8Array(n), a = new Uint8ClampedArray(n); let cnt = 0; for (let i = 0; i < n; i++) if (own[i] === k) { known[i] = 1; cnt++; } if (cnt < n * 0.0015) continue;
      const er = erode(known, W, H, 2), fill = inpaint(base.data, cnt > 900 ? er : known, W, H); for (let i = 0; i < n; i++) if (known[i]) { fill[i * 4] = base.data[i * 4]; fill[i * 4 + 1] = base.data[i * 4 + 1]; fill[i * 4 + 2] = base.data[i * 4 + 2]; }
      if (!out.length) a.fill(255); else { const near = C.edt(known, W, H); for (let i = 0; i < n; i++) a[i] = own[i] === k ? 255 : own[i] > k && near[i] < e ? 255 * Math.min(1, (e - near[i]) / 6 + 0.0) : near[i] < 1.5 ? al[k][i] : 0; }
      for (let i = 0; i < n; i++) fill[i * 4 + 3] = a[i]; const q = R.info[k]; out.push(mk(put(fill, W, H), nameOf(q, HUE(...q.lab), out.length === 0))); await tick?.();
    }
    return out;
  }
  function erode(m, w, h, r) { let a = m; for (let q = 0; q < r; q++) { const o = a.slice(); for (let i = 0; i < a.length; i++) if (a[i]) { const x = i % w; if ((x && !a[i - 1]) || (x < w - 1 && !a[i + 1]) || (i >= w && !a[i - w]) || (i + w < a.length && !a[i + w])) o[i] = 0; } a = o; } return a; }

  /** 상자 안의 물체를 새 레이어로 떼어 내고, 아래 레이어의 빈자리를 메운다 */
  function extract(doc, box, name) {
    const { src } = doc, W = src.width, H = src.height, n = W * H, im = C.pixels(src), seg = C.segment(C.pixels(C.shrink(src, 340)), { box, fillHoles: false, thin: true }); if (seg.coverage < 0.0012) return null;
    const a = C.refine(seg, im), hit = new Uint8Array(n); let c = 0; for (let i = 0; i < n; i++) if (a[i] > 8) { hit[i] = 1; c++; } if (c < 60) return null; const orig = new Uint8ClampedArray(im.data); C.decontaminate(im.data, a, W, H, 6); for (let i = 0; i < n; i++) im.data[i * 4 + 3] = a[i];
    const near = C.edt(hit, W, H); doc.layers = doc.layers.filter((L) => { const d = C.pixels(L.c), k = new Uint8Array(n); let all = 0, left = 0; for (let i = 0; i < n; i++) if (d.data[i * 4 + 3] > 127) { all++; if (near[i] > 3) { k[i] = 1; left++; } } if (all === left) return true; if (left < all * 0.12) return false; const f = inpaint(d.data, k, W, H); for (let i = 0; i < n; i++) f[i * 4 + 3] = d.data[i * 4 + 3]; L.c = put(f, W, H); L.film = null; return true; });
    const L = mk(put(im.data, W, H), name); doc.layers.push(L); void orig; return L;
  }
  /** 붓: 원본에서 되살리거나(add) 지운다. 지운 자리는 바로 아래 레이어에 원본을 돌려준다 */
  function brush(doc, L, pts, r, add) {
    const W = doc.src.width, H = doc.src.height, m = C.canvas(W, H), q = m.getContext("2d"); q.lineWidth = r * 2; q.lineCap = q.lineJoin = "round"; q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y + 0.01))); q.stroke(); q.globalCompositeOperation = "source-in"; q.drawImage(doc.src, 0, 0);
    const g = L.c.getContext("2d"), k = doc.layers.indexOf(L); if (add) g.drawImage(m, 0, 0); else { if (!k) return false; g.globalCompositeOperation = "destination-out"; g.drawImage(m, 0, 0); g.globalCompositeOperation = "source-over"; const mid = C.canvas(1, 1).getContext("2d", { willReadFrequently: true }), [x, y] = pts[pts.length >> 1]; let to = doc.layers[0]; for (let j = k - 1; j >= 0; j--) { mid.clearRect(0, 0, 1, 1); mid.drawImage(doc.layers[j].c, -Math.round(x), -Math.round(y)); if (mid.getImageData(0, 0, 1, 1).data[3] > 127) { to = doc.layers[j]; break; } } to.c.getContext("2d").drawImage(m, 0, 0); to.film = null; } L.film = null; return true;
  }
  const mergeDown = (doc, L) => { const k = doc.layers.indexOf(L); if (k < 1) return false; const B = doc.layers[k - 1], g = B.c.getContext("2d"); g.globalAlpha = L.op; g.globalCompositeOperation = doc.mode === "ink" ? "multiply" : "source-over"; g.drawImage(L.c, Math.round(L.dx - B.dx), Math.round(L.dy - B.dy)); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; B.film = null; doc.layers.splice(k, 1); return true; };

  /** 색판 분리: 원본 = 흰 빛 × 시안판 × 마젠타판 × 노랑판 × 먹판 (빛이 필름을 통과하는 방식과 같다) */
  function inks(src, names) {
    const W = src.width, H = src.height, d = C.pixels(src).data, n = W * H, P = [[0, 255, 255], [255, 0, 255], [255, 255, 0], [0, 0, 0]], o = P.map(() => new Uint8ClampedArray(n * 4));
    for (let i = 0; i < n; i++) { const r = d[i * 4] / 255, g = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255, k = Math.round(Math.max(0, (1 - Math.max(r, g, b) - 0.08) * 0.95) * 255) / 255, v = [1 - r / (1 - k), 1 - g / (1 - k), 1 - b / (1 - k), k]; for (let j = 0; j < 4; j++) { const q = o[j]; q[i * 4] = P[j][0]; q[i * 4 + 1] = P[j][1]; q[i * 4 + 2] = P[j][2]; q[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, v[j])) * 255); } }
    return [2, 1, 0, 3].map((j) => mk(put(o[j], W, H), names[j]));
  }
  function flatten(doc, { all = false } = {}) { const c = C.canvas(doc.src.width, doc.src.height), g = c.getContext("2d", { willReadFrequently: true }); if (doc.mode === "ink") { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "multiply"; } for (const L of doc.layers) if (all || L.vis) { g.globalAlpha = all ? 1 : L.op; g.drawImage(L.c, all ? 0 : L.dx, all ? 0 : L.dy); } return c; }
  /** 전부 겹쳤을 때 원본과의 평균 색 차이(0~255) */
  function error(doc) { const a = C.pixels(doc.src).data, b = C.pixels(flatten(doc, { all: true })).data; let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return s / (a.length * 0.75); }

  /* ---------- 내보내기: 무압축 ZIP, OpenRaster(.ora) ---------- */
  const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const png = async (c) => new Uint8Array(await (await new Promise((r) => c.toBlob(r))).arrayBuffer());
  function zip(files, type = "application/zip") {
    const enc = new TextEncoder(), parts = [], dir = []; let off = 0; const now = new Date(), dt = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(), tm = (now.getHours() << 11) | (now.getMinutes() << 5);
    for (const [name, data] of files) { const nb = enc.encode(name), b = typeof data === "string" ? enc.encode(data) : data, c = crc(b), h = new DataView(new ArrayBuffer(30)); [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, tm, 2], [12, dt, 2], [14, c, 4], [18, b.length, 4], [22, b.length, 4], [26, nb.length, 2], [28, 0, 2]].forEach(([o, v, s]) => (s === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true))); parts.push(new Uint8Array(h.buffer), nb, b); const e = new DataView(new ArrayBuffer(46)); [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, tm, 2], [14, dt, 2], [16, c, 4], [20, b.length, 4], [24, b.length, 4], [28, nb.length, 2], [42, off, 4]].forEach(([o, v, s]) => (s === 4 ? e.setUint32(o, v, true) : e.setUint16(o, v, true))); dir.push(new Uint8Array(e.buffer), nb); off += 30 + nb.length + b.length; }
    const ds = dir.reduce((a, b) => a + b.length, 0), z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, ds, true); z.setUint32(16, off, true); return new Blob([...parts, ...dir, new Uint8Array(z.buffer)], { type });
  }
  const safe = (s) => s.replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 40), x = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  async function toZip(doc) { const f = []; for (const [i, L] of doc.layers.entries()) f.push([`${String(i + 1).padStart(2, "0")}_${safe(L.name)}.png`, await png(L.c)]); f.push(["layers.json", JSON.stringify({ width: doc.src.width, height: doc.src.height, blend: doc.mode === "ink" ? "multiply" : "normal", order: "bottom-to-top", layers: doc.layers.map((L, i) => ({ file: f[i][0], name: L.name, visible: L.vis, opacity: +L.op.toFixed(2), x: Math.round(L.dx), y: Math.round(L.dy) })) }, null, 2)]); return zip(f); }
  async function toOra(doc) {
    const W = doc.src.width, H = doc.src.height, f = [["mimetype", "image/openraster"]], ink = doc.mode === "ink", lay = doc.layers.map((L, i) => `<layer name="${x(L.name)}" src="data/layer${i}.png" x="${Math.round(L.dx)}" y="${Math.round(L.dy)}" opacity="${L.op.toFixed(3)}" visibility="${L.vis ? "visible" : "hidden"}" composite-op="${ink ? "svg:multiply" : "svg:src-over"}"/>`).reverse(); if (ink) lay.push('<layer name="paper" src="data/paper.png" x="0" y="0" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>');
    f.push(["stack.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<image version="0.0.3" w="${W}" h="${H}" xres="72" yres="72"><stack>${lay.join("")}</stack></image>`]); for (const [i, L] of doc.layers.entries()) f.push([`data/layer${i}.png`, await png(L.c)]); if (ink) { const p = C.canvas(W, H), g = p.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); f.push(["data/paper.png", await png(p)]); } const m = flatten(doc); f.push(["mergedimage.png", await png(m)], ["Thumbnails/thumbnail.png", await png(C.shrink(m, 256))]); return zip(f, "image/openraster");
  }
  return { mk, auto, extract, brush, mergeDown, inks, flatten, error, inpaint, toZip, toOra, png, safe, HUE };
})();
