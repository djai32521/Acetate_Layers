/* scenes.js — 예시 장면 3장. 전부 캔버스로 직접 그린 한 장짜리 불투명 그림이다(레이어 정보는 들어 있지 않다). */
window.SCENES = (() => {
  const W = 1200, H = 800;
  const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lin = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
  const el = (g, x, y, a, b, f, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = f; g.fill(); };
  const P = (g, d, f, s, w = 5) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(p); } };
  const ridge = (g, r, y, amp, step, f) => { g.beginPath(); g.moveTo(0, H); let v = y; for (let x = 0; x <= W + step; x += step) { v = y + (r() - 0.5) * amp; g.lineTo(x, v); } g.lineTo(W, H); g.closePath(); g.fillStyle = f; g.fill(); };
  function grain(g, seed, a = 7) { const d = g.getImageData(0, 0, W, H), r = rng(seed); for (let i = 0; i < d.data.length; i += 4) { const n = (r() - 0.5) * a * 2; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0); }
  function make(fn, seed) { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }); fn(g, rng(seed)); grain(g, seed); return c; }

  function harbor(g, r) {
    g.fillStyle = lin(g, 0, 0, 0, 520, "#f6a56b", "#fbc98a", "#fde6b5"); g.fillRect(0, 0, W, 540);
    el(g, 350, 300, 74, 74, "#fff6d8");
    g.fillStyle = "rgba(255,245,225,.75)"; for (const [x, y, s] of [[150, 130, 1], [620, 90, 1.25], [560, 210, 0.7]]) { el(g, x, y, 90 * s, 17 * s, g.fillStyle); el(g, x + 40 * s, y - 15 * s, 52 * s, 20 * s, g.fillStyle); el(g, x - 34 * s, y - 9 * s, 40 * s, 15 * s, g.fillStyle); }
    P(g, "M0 455 L90 400 L190 430 L300 372 L420 440 L540 405 L660 452 L760 420 L900 460 L1200 440 V540 H0Z", lin(g, 0, 370, 0, 520, "#a9758f", "#c08f9c"));
    g.fillStyle = lin(g, 0, 500, 0, 800, "#2f8f9d", "#1b6379", "#114a62"); g.fillRect(0, 500, W, 300);
    g.fillStyle = "rgba(255,225,170,.5)"; for (let i = 0; i < 26; i++) { const y = 512 + i * 7, w = 24 + i * 2.6 + r() * 34; g.fillRect(350 - w / 2 + (r() - 0.5) * 24, y, w, 2.6); }
    // 돛단배
    P(g, "M430 590 L650 590 Q628 640 580 644 L488 644 Q448 640 430 590Z", lin(g, 0, 590, 0, 644, "#8c2f2b", "#5e1c20")); P(g, "M430 590 L650 590 L646 602 L436 602Z", "#f3e9d8"); P(g, "M540 590 L540 340", null, "#4c2b22", 8); P(g, "M552 352 Q650 470 640 572 L552 572Z", lin(g, 552, 0, 645, 0, "#fffdf6", "#ecdcc2")); P(g, "M528 372 Q470 480 456 572 L528 572Z", lin(g, 456, 0, 528, 0, "#ef6a45", "#d94a30"));
    // 절벽과 등대
    P(g, "M760 800 L790 600 Q830 556 900 552 L1080 540 Q1160 536 1200 550 V800Z", lin(g, 760, 540, 1100, 800, "#6a5a55", "#4a3d40", "#2f282f")); P(g, "M786 612 Q830 556 900 552 L1080 540 Q1160 536 1200 550 V580 Q1120 562 1050 572 Q920 580 860 596 Q820 604 786 612Z", "#7d9a4f");
    P(g, "M930 560 L950 230 L1050 230 L1070 552Z", lin(g, 930, 0, 1070, 0, "#ffffff", "#f7f2ea", "#c9c0ba")); for (const [y0, y1] of [[290, 350], [420, 485]]) { const a = (y) => 950 - ((y - 230) / 330) * 20, b = (y) => 1050 + ((y - 230) / 322) * 20; P(g, `M${a(y0)} ${y0} L${b(y0)} ${y0} L${b(y1)} ${y1} L${a(y1)} ${y1}Z`, lin(g, 930, 0, 1070, 0, "#e2493a", "#c93329", "#8f1f20")); }
    P(g, "M936 230 H1064 V214 H936Z", "#8f1f20"); P(g, "M962 214 H1038 V156 H962Z", "#ffe9a3"); P(g, "M962 214 V156 M987 214 V156 M1013 214 V156 M1038 214 V156", null, "#8f1f20", 5); P(g, "M950 158 L1000 108 L1050 158Z", "#b52d27"); g.fillStyle = "#8f1f20"; g.fillRect(990, 372, 20, 30); g.fillRect(984, 512, 32, 44);
    // 앞쪽 풀
    for (let i = 0; i < 330; i++) { const x = r() * 640 - 20, y = 806, h = 50 + r() * 120 * (1 - x / 900); g.strokeStyle = ["#16351f", "#21492a", "#2d5c33"][i % 3]; g.lineWidth = 7 + r() * 6; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - h * 0.6, x + (r() - 0.3) * 46, y - h); g.stroke(); }
    for (let i = 0; i < 9; i++) { const x = 40 + i * 58 + r() * 20, y = 690 + r() * 50; for (let a = 0; a < 5; a++) el(g, x + Math.cos(a * 1.257) * 11, y + Math.sin(a * 1.257) * 11, 9, 9, "#ffd25a"); el(g, x, y, 7, 7, "#b5521f"); }
  }
  function camp(g, r) {
    g.fillStyle = lin(g, 0, 0, 0, 620, "#141b45", "#2b3a7a", "#6a5b9e"); g.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) el(g, r() * W, r() * 330, 1.2 + r() * 1.8, 1.2 + r() * 1.8, "#fff6d6");
    el(g, 930, 150, 66, 66, "#fff1c4"); el(g, 906, 134, 13, 13, "#efdca6"); el(g, 948, 172, 18, 18, "#efdca6");
    P(g, "M0 520 L180 300 L300 420 L470 230 L650 440 L790 330 L960 470 L1080 380 L1200 470 V640 H0Z", lin(g, 0, 230, 0, 600, "#6f7fb8", "#4d5c98")); P(g, "M470 230 L530 300 L492 296 L470 322 L440 292 L418 290Z M180 300 L222 342 L186 338 L160 352 L146 340Z", "#dfe6fb");
    P(g, "M0 470 Q300 440 600 462 T1200 466 V620 H0Z", "#1a3750");
    for (let i = 0; i < 26; i++) { const x = i * 50 - 20 + r() * 18, h = 130 + r() * 90, y = 600; P(g, `M${x} ${y - h} L${x + 40} ${y} L${x - 40} ${y}Z`, ["#17324a", "#1c3b52", "#142b41"][i % 3]); }
    g.fillStyle = lin(g, 0, 575, 0, 800, "#3f6a45", "#22412f"); g.beginPath(); g.moveTo(0, 590); g.quadraticCurveTo(600, 555, W, 592); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    P(g, "M250 690 L440 400 L650 690Z", lin(g, 250, 0, 650, 0, "#ffb545", "#f48a2a", "#c95a1b")); P(g, "M440 400 L650 690 L735 640 L520 385Z", "#a8431a"); P(g, "M440 440 L385 690 L500 690Z", "#ffe9a8"); P(g, "M440 440 L385 690 M440 440 L500 690", null, "#7a2f12", 5);
    g.save(); g.filter = "blur(26px)"; el(g, 880, 690, 150, 60, "rgba(255,170,70,.55)"); g.restore(); P(g, "M810 716 L950 690 M812 690 L948 718", null, "#5a3420", 20); P(g, "M880 560 C930 610 936 660 910 700 L848 700 C822 660 850 640 852 606 C866 620 876 600 880 560Z", lin(g, 0, 560, 0, 700, "#ffcf4a", "#ff7a26", "#e63f1c")); P(g, "M880 630 C902 656 900 680 892 700 L866 700 C856 680 872 664 880 630Z", "#fff2b0");
    P(g, "M-20 800 L40 420 L10 420 L70 270 L40 270 L95 120 L150 270 L122 270 L186 420 L150 420 L222 800Z", lin(g, 0, 120, 200, 800, "#0d2230", "#0a1a26")); P(g, "M1040 800 L1088 520 L1064 520 L1112 380 L1090 380 L1140 230 L1190 380 L1168 380 L1240 540 V800Z", lin(g, 1040, 230, 1240, 800, "#0d2230", "#0a1a26"));
  }
  function table(g, r) {
    g.fillStyle = lin(g, 0, 0, 0, 560, "#d9e7df", "#bcd4c9"); g.fillRect(0, 0, W, 560); g.fillStyle = "#fdfdf7"; g.fillRect(90, 60, 330, 360); g.fillStyle = lin(g, 0, 80, 0, 400, "#8fc7ea", "#d8eef4"); g.fillRect(110, 80, 290, 320); el(g, 200, 430, 130, 80, "#7fb18a"); g.fillStyle = "#fdfdf7"; g.fillRect(248, 70, 14, 340); g.fillRect(100, 236, 310, 12); g.fillStyle = "#fdfdf7"; g.fillRect(76, 400, 358, 26); g.fillStyle = lin(g, 0, 426, 0, 560, "#c5dacf", "#b3cdc0"); g.fillRect(60, 426, 390, 134);
    g.fillStyle = lin(g, 0, 540, 0, 800, "#b9773f", "#8a5128"); g.fillRect(0, 540, W, 260); g.strokeStyle = "rgba(80,40,15,.25)"; g.lineWidth = 3; for (const y of [600, 668, 744]) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(400, y - 8, 800, y + 10, W, y); g.stroke(); }
    // 꽃병
    g.lineCap = "round"; for (const [x, y] of [[560, 210], [640, 150], [720, 220], [610, 280], [690, 300]]) P(g, `M642 470 Q${(x + 642) / 2 + 14} ${(y + 470) / 2} ${x} ${y}`, null, "#3f7d46", 9); for (const [x, y, c] of [[560, 210, "#f2607d"], [640, 150, "#f7a23b"], [720, 220, "#f2607d"], [610, 280, "#fff0c9"], [690, 300, "#f7a23b"]]) { for (let a = 0; a < 7; a++) el(g, x + Math.cos(a * 0.9) * 28, y + Math.sin(a * 0.9) * 28, 23, 17, c, a * 0.9); el(g, x, y, 15, 15, "#7a3b1d"); }
    P(g, "M590 440 H694 Q690 480 716 530 Q744 620 690 650 H594 Q540 620 568 530 Q594 480 590 440Z", lin(g, 550, 0, 730, 0, "#6d8fe0", "#3f63c2", "#27439a")); P(g, "M585 432 H699 V452 H585Z", "#9db5f0"); P(g, "M562 560 Q642 590 722 560", null, "#dfe8ff", 7);
    // 주전자
    P(g, "M820 520 Q800 640 850 680 H1040 Q1090 640 1070 520 Q1040 470 945 470 Q850 470 820 520Z", lin(g, 810, 0, 1080, 0, "#ffe07a", "#f3bd2f", "#c48a14")); P(g, "M1066 540 Q1130 520 1140 450 L1166 456 Q1160 560 1066 610Z", "#dfa31f"); P(g, "M826 540 Q740 530 756 610 Q770 660 838 640", null, "#c48a14", 20); el(g, 945, 474, 92, 18, "#ffeaa0"); el(g, 945, 446, 18, 16, "#8a4a1f");
    // 과일
    el(g, 210, 660, 78, 74, lin(g, 140, 590, 280, 740, "#ff7a5c", "#e23b30", "#a81f24")); P(g, "M212 590 Q214 560 232 546", null, "#5b3319", 8); P(g, "M226 566 Q262 540 288 560 Q262 588 226 566Z", "#4f9a48"); el(g, 354, 690, 66, 62, lin(g, 290, 630, 420, 750, "#ffc05a", "#f59324", "#c9690f")); el(g, 352, 634, 7, 4, "#6c8a2c");
  }
  const L = [{ id: "harbor", ko: "등대 항구", en: "Lighthouse", fn: harbor, seed: 5 }, { id: "camp", ko: "별밤 캠핑", en: "Night camp", fn: camp, seed: 8 }, { id: "table", ko: "꽃병 정물", en: "Still life", fn: table, seed: 3 }];
  L.forEach((s) => { let c; s.canvas = () => (c ||= make(s.fn, s.seed)); }); return L;
})();
