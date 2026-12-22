// Chạy Bão — cảnh bàn chơi 2.5D trên một canvas phủ kín cửa sổ.
// Một chỗ duy nhất đổi ô (cột, hàng) thành điểm trong cảnh: px() / py(). Cột giữ thẳng, chiều dọc nén lại (R < C),
// đồ vật và nhân vật đứng thẳng, vẽ xếp lớp theo y. Lớp SVG trong suốt phía trên chỉ để bấm (data-n, data-s, data-p).
import * as G from './game.js';
import * as A from './art.js';

const { TT } = G;
let STALLS, N, MARKETS, TENT, GW, GH, CUA, STARTS; // theo bản đồ của ván đang xem, đặt trong setGeo()
export const C = 72, R = 52, M = 48, T = 40;
export const px = c => M + (c + .5) * C, py = r => T + (r + .5) * R;
export let VW = 0, VH = 0;
const TW = 62, TH = 60, SQ = .7, SIDE = 8; // ô: rộng, "cao" trước khi nén, tỉ lệ nén mặt ô, bề dày
const TXT = { start: 'Bắt đầu', loc: 'Lốc xoáy', cay: 'Vào lều', mat: '−1 thùng', them: '+1 lá', bot: '−1 lá', hoi: 'Hồi', ngap: 'Mất lượt', pha: 'Bến phà', cua: 'Cửa lều', cho: 'Chợ' };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
// ngẫu nhiên cố định theo số: cảnh luôn giống nhau giữa các máy và các lần vẽ
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- nướng SVG thành bitmap ----------
// gần: bản đã xong gần nhất của mỗi hình, dùng tạm khi phóng to mà bản nét chưa kịp vẽ. Mỗi hình chỉ giữ 2 cỡ để điện thoại không hết bộ nhớ.
const baked = new Map(), gan = new Map(), cac = new Map(); let nIcon = 0; // nIcon: số hình ô đã xong, để biết lúc nào phải vẽ lại đảo
function bake(key, vb, inner, res, after) {
  const k = key + '@' + res; let b = baked.get(k); if (b) return b;
  b = { ready: false, vb, cv: null, key }; baked.set(k, b); if (typeof inner === 'function') inner = inner();
  const w = Math.ceil(vb[2] * res), h = Math.ceil(vb[3] * res), im = new Image();
  im.onload = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.drawImage(im, 0, 0, w, h); if (after) { x.scale(res, res); x.translate(-vb[0], -vb[1]); after(x); } b.cv = cv; b.ready = true; if (vb[2] === 36) nIcon++; gan.set(key, b); const l = cac.get(key) || []; l.push(k); if (l.length > 2) baked.delete(l.shift()); cac.set(key, l); if (bake.on) bake.on(); };
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${w}" height="${h}">${inner}</svg>`);
  return b;
}
// trời tối thì nhuộm sẵn từng hình (10 mức, chỉ nhuộm lại khi đổi mức) thay vì phủ tối cả màn: nhờ vậy ô đang chọn được, vòng đồng hồ và mũi tên luôn sáng rõ
let DARK = 0;
function shade(src, old, q) {
  const c = old || document.createElement('canvas'); if (c.width !== src.width || c.height !== src.height) { c.width = src.width; c.height = src.height; } const x = c.getContext('2d');
  x.globalCompositeOperation = 'copy'; x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = A.mix('#ffffff', '#7076b0', Math.min(1, q / 10)); x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0); return c;
}
const put = (x, b, k = 1) => { if (b && !b.ready) b = gan.get(b.key); if (!b || !b.ready) return; const q = Math.round(DARK * k); if (q > 0 && b.tq !== q) { b.tc = shade(b.cv, b.tc, q); b.tq = q; } x.drawImage(q > 0 ? b.tc : b.cv, b.vb[0], b.vb[1], b.vb[2], b.vb[3]); };

// ---------- bờ đảo: chữ nhật bo góc, mép lượn ----------
let coast = [];
const makeCoast = () => {
  const x0 = 12, x1 = VW - 12, y0 = T - 17, y1 = T + GH * R + 14, r = 62, pts = [];
  const seg = (ax, ay, bx, by, nx, ny) => { const n = Math.round(Math.hypot(bx - ax, by - ay) / 13); for (let i = 0; i < n; i++) pts.push([lerp(ax, bx, i / n), lerp(ay, by, i / n), nx, ny]); };
  const arc = (cx, cy, a) => { for (let i = 0; i < 9; i++) { const t = a + i / 9 * Math.PI / 2; pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t), Math.cos(t), Math.sin(t)]); } };
  seg(x0 + r, y0, x1 - r, y0, 0, -1); arc(x1 - r, y0 + r, -Math.PI / 2); seg(x1, y0 + r, x1, y1 - r, 1, 0); arc(x1 - r, y1 - r, 0);
  seg(x1 - r, y1, x0 + r, y1, 0, 1); arc(x0 + r, y1 - r, Math.PI / 2); seg(x0, y1 - r, x0, y0 + r, -1, 0); arc(x0 + r, y0 + r, Math.PI);
  const L = pts.length; return pts.map((p, i) => { const t = i / L * TAU; return [...p, 4.2 * Math.sin(t * 9 + 1) + 3 * Math.sin(t * 17 + 2.3) + 1.8 * Math.sin(t * 31)]; });
};
function coastPath(x, e, dy = 0, wob = 0, t = 0) {
  const L = coast.length, P = i => { const p = coast[(i + L) % L], k = e + p[4] + (wob ? wob * Math.sin(i * .55 + t) : 0); return [p[0] + p[2] * k, p[1] + p[3] * k * (p[3] > 0 ? 1 : .8) + dy]; };
  x.beginPath(); let a = P(-1), b = P(0); x.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  for (let i = 0; i < L; i++) { a = P(i); b = P(i + 1); x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  x.closePath();
}
const slab = (x, w = TW, h = TH, r = 14) => { x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, r); };

// ---------- đồ vật cố định ----------
const stallAt = i => { const [c, r] = STALLS[i][2], top = r % 4 === 1; return { x: px(c), y: py(r) + (top ? .35 * R + 14 : 12), flip: c % 4 === 3 }; };
let MKS = [], TN = { x: 0, y: 0, s: .96 }, DECOR = [], BOATS = [], geo = '';
const DECOR_NHO = () => [
  ['palm', px(2), py(2) + 14, .92], ['palm', px(6), py(2) + 10, .98], ['palm', px(10), py(2) + 14, .92], ['palm', px(1.95), py(6) + 12, .94],
  ['bush', px(2.18), py(3) + 6, .72], ['bush2', px(5.8), py(3) + 8, .74], ['bush', px(10.2), py(3) + 7, .7], ['bush2', px(2.16), py(7) + 6, .7],
  ['barrel', px(1.78), py(1) + 4, .74], ['barrel', px(9.8), py(1) + 4, .74], ['barrel', px(8.72), py(5) + 8, .8], ['bush', px(8.7), py(6.7) + 14, .7],
  ['bush', 31, py(2.5), .62], ['bush2', 30, py(6.2), .62], ['bush2', VW - 31, py(1.6), .62], ['bush', VW - 32, py(6.7), .6],
  ['lamp', px(6.3), py(3.1), .82], ['lamp', px(2.6), py(5.2), .82], ['lamp', px(11.42), py(6.4) + 6, .82], ['lamp', px(4.9), py(5.5), .82]];
// Chợ Lớn: mỗi khối phố một cây dừa giữa sân, bụi và thùng phuy ở góc trống, đèn ở ngã tư
const DECOR_LON = () => {
  const o = [], has = (c, r) => STALLS.some(s => s[2][0] === c && s[2][1] === r), big = (bc, br) => [...MARKETS, TENT].some(m => m[0] === bc * 4 + 2 && m[1] === br * 4 + 1);
  for (let bc = 0; bc * 4 + 4 < GW; bc++) for (let br = 0; br * 4 + 4 < GH; br++) {
    const c = bc * 4 + 2, r = br * 4 + 2, q = bc * 7 + br * 13;
    if (!big(bc, br)) o.push(['palm', px(c) + rnd(q) * 8 - 4, py(r) + 12, .9 + rnd(q + 1) * .1]); else o.push(['palm', px(c - 1) + 6, py(r + .2) + 14, .8]);
    o.push([q % 2 ? 'bush' : 'bush2', px(c) + (q % 2 ? 15 : -15), py(r + 1) + 6, .7]);
    for (const [dc, dr] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (!has(c + dc, r + dr) && !big(bc, br)) o.push([['barrel', 'bush', 'bush2'][(q + dc + dr * 3 + 9) % 3], px(c + dc), py(r + dr) + 8, .8]);
    if ((bc + br) % 2) o.push(['lamp', px(c - 1.62), py(r - 1.5), .82]); else o.push(['lamp', px(c + 1.62), py(r + 1.42), .82]);
  }
  for (let k = 0; k < 5; k++) o.push([k % 2 ? 'bush' : 'bush2', k % 2 ? 31 : VW - 31, py(1.5 + k * 2.4), .62]);
  return o;
};
function setGeo(id) {
  G.setMap(id); if (geo === G.MAP.id) return false; geo = G.MAP.id;
  ({ STALLS, N, MARKETS, TENT, GW, GH, CUA, STARTS } = G);
  VW = M * 2 + GW * C; VH = T + GH * R + 54; coast = makeCoast();
  MKS = MARKETS.map(m => ({ x: px(m[0]), y: py(m[1] + 1) + 8, s: .86, r: m[1] })); TN = { x: px(TENT[0]), y: py(TENT[1] + 1) - 6, s: .96 };
  DECOR = geo === 'nho' ? DECOR_NHO() : DECOR_LON();
  BOATS = [['ghe', -32, T + 96, .78, 1], ['thung', VW + 40, VH - 232, 1, -1], ['thung', VW + 58, VH - 300, .8, 1], ['thung', -42, VH - 210, .94, 1], ['ghe', VW + 46, T + 60, .74, -1], ['ghe', -210, VH - 312, 1, 1], ['thung', VW + 190, T + 160, 1, 1]];
  return true;
}
const DEF = { palm: [A.PALM_VB, () => A.palm()], bush: [A.BUSH_VB, () => A.bush()], bush2: [A.BUSH_VB, () => A.bush('#4f9a62', '#ff9aa8')], barrel: [A.BARREL_VB, () => A.barrels()], lamp: [A.LAMP_VB, () => A.lamp()], thung: [A.THUNG_VB, () => A.thung()], ghe: [A.GHE_VB, () => A.ghe()] };

setGeo('nho');

export function Board(cv, svg, o = {}) {
  const ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W = 1, H = 1, dpr = 1, ins = { t: 0, r: 0, b: 0, l: 0 }, S = null, hl = new Set(), hlS = new Set(), pk = new Set(), pick = new Set();
  let cam = { x: 0, y: 0, s: 1 }, goal = null, fitS = 1, minS = 1, land = null, landKey = '', landT = null, landTK = '', weather = 0, wNow = 0, flash = 0, res = 2, dem = 0, demN = 0, demC = null;
  const act = []; let fv = 0; document.fonts.load('400 14px Lalezar', 'Chợ Đầu Mối ơ').then(() => { fv++; }, () => { });
  let mvK = -1, last = 0, raf = 0, tags = new Map(), emo = [], fxs = [], ottK = 0, melK = 0, gNew = new Map(), myGeo = geo, q3 = 2, slow = 0, roll = { k: '', t: -1e9, v: 1, i: -1 }, pops = [], sweep = [], dead0 = null;

  // ---------- camera ----------
  // vùng phải luôn thấy: từ đầu người đứng ở hàng trên cùng tới mép dưới hàng ô cuối; bãi cát ngoài vùng này được phép nằm dưới các cụm nút
  const BX = 8, BY = -10; let BW = VW - 16, BH = VH - 36;
  const safe = () => ({ x: ins.l, y: ins.t, w: W - ins.l - ins.r, h: H - ins.t - ins.b });
  function bound(c) {
    const f = safe(), vw = f.w / c.s, vh = f.h / c.s, ox = f.x / c.s, oy = f.y / c.s;
    c.x = BW <= vw ? BX + (BW - vw) / 2 - ox : clamp(c.x, BX - ox - 14, BX + BW - vw - ox + 14);
    c.y = BH <= vh ? BY + (BH - vh) / 2 - oy : clamp(c.y, BY - oy - 14, BY + BH - vh - oy + 14);
    return c;
  }
  let baseS = 1, near = false, fk = '', lod = 0;
  function resize(insets, close) { // close: màn hẹp, phóng cho đảo vừa chiều cao rồi camera đi theo ván
    if (insets) ins = insets; if (close != null) near = close;
    const r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, [1, 1.5, 2][q3]);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const f = safe(); fitS = Math.min(f.w / BW, f.h / BH); minS = fitS; baseS = near ? Math.max(fitS, clamp(f.h / BH, VH > 620 ? .62 : .5, .98)) : fitS;
    cam = bound({ x: 0, y: 0, s: baseS }); goal = null; fk = ''; if (o.mini) o.mini.hidden = baseS < fitS * 1.05; crisp(); if (S) follow(false); sync(); paint();
  }
  // độ nét khi nướng hình theo mức phóng đang dừng, không đổi giữa lúc camera đang chạy; nhìn xa thì ô chỉ còn hình, bỏ chữ
  const crisp = () => { const s = Math.max(cam.s, baseS); res = [1, 1.5, 2, 3, 4].find(v => v >= s * dpr - .05) || 4; lod = s < .7 ? 1 : 0; };
  const zoomed = () => cam.s > fitS * 1.02 || baseS > fitS * 1.02;
  function follow(smooth = true) { // đưa người tới lượt vào giữa; đang phải chọn ô / sạp / người thì thu vừa đủ để thấy hết chỗ chọn được
    if (!S || !zoomed()) return; const p = S.players[S.cur], f = safe(); if (!p) return;
    const at = q => q.sh ? [TN.x, TN.y - 20] : [px(N[q.pos].c), py(N[q.pos].r) - 12], pts = [at(p)]; let s = baseS;
    hl.forEach(n => pts.push([px(N[n].c), py(N[n].r)])); hlS.forEach(i => { const q = stallAt(i); pts.push([q.x, q.y - 26]); }); pick.forEach(i => pts.push(at(S.players[i])));
    let x0 = Math.min(...pts.map(q => q[0])) - 44, x1 = Math.max(...pts.map(q => q[0])) + 44, y0 = Math.min(...pts.map(q => q[1])) - 40, y1 = Math.max(...pts.map(q => q[1])) + 40;
    if (pts.length > 1) { s = clamp(Math.min(f.w / (x1 - x0), f.h / (y1 - y0)), Math.max(fitS, Math.min(baseS, .62)), baseS); /* không thu nhỏ tới mức ô khó bấm; phần còn lại đã có mũi tên hai mép */ if ((x1 - x0) * s > f.w) { x0 = x1 = at(p)[0]; } }
    const c = bound({ s, x: (x0 + x1) / 2 - (f.x + f.w / 2) / s, y: (y0 + y1) / 2 - (f.y + f.h / 2) / s });
    if (smooth && !calm) goal = c; else { cam = c; goal = null; sync(); }
  }
  function zoom(k, sx = W / 2, sy = H / 2) { const s = clamp(cam.s * k, minS, 2.6), wx = cam.x + sx / cam.s, wy = cam.y + sy / cam.s; cam = bound({ s, x: wx - sx / s, y: wy - sy / s }); goal = null; sync(); clearTimeout(zoom.t); zoom.t = setTimeout(crisp, 250); }
  const sync = () => svg.setAttribute('viewBox', `${cam.x} ${cam.y} ${W / cam.s} ${H / cam.s}`);
  const panTo = (x, y) => { const f = safe(); goal = null; cam = bound({ s: cam.s, x: x - (f.x + f.w / 2) / cam.s, y: y - (f.y + f.h / 2) / cam.s }); sync(); };
  { // kéo để xem, chụm / lăn chuột để phóng; kéo quá 6px thì không tính là bấm
    const ps = new Map(); let moved = 0, d0 = 0;
    svg.addEventListener('pointerdown', e => { ps.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; d0 = 0; });
    svg.addEventListener('pointermove', e => {
      const p = ps.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1];
      if (ps.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 6 && zoomed()) { goal = null; cam.x -= dx / cam.s; cam.y -= dy / cam.s; bound(cam); sync(); } }
      ps.set(e.pointerId, [e.clientX, e.clientY]);
      if (ps.size === 2) { const [a, b] = [...ps.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; if (d0) zoom(d / d0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); d0 = d; }
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) svg.addEventListener(n, e => { ps.delete(e.pointerId); d0 = 0; });
    svg.addEventListener('click', e => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
    svg.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0014), e.clientX, e.clientY); }, { passive: false });
  }

  // ---------- đảo, đường, ô: vẽ sẵn, chỉ vẽ lại khi ô đổi trạng thái hoặc đổi độ phóng ----------
  function drawTile(x, id, up = 0, glow = 0) {
    const d = N[id], t = d.t, s = t === 'sap' ? (S ? S.st[d.st] : { cr: 1 }) : null, off = s && (s.dead || !s.cr);
    let top = TT[t][2], rim = null;
    if (t === 'sap') { top = off ? '#cfc8bb' : '#fff3d9'; rim = off ? '#a8a194' : STALLS[d.st][1]; }
    else if (t === 'trong') top = '#ecd9ab'; else if (t === 'start') top = '#fffaf0'; else if (t === 'cho') top = '#ef6a3a';
    const X = px(d.c), Y = py(d.r) - up;
    x.save(); x.translate(X, Y + up + 5); x.scale(1, SQ); x.fillStyle = 'rgba(58,30,40,.25)'; slab(x, TW + 5, TH + 8, 16); x.fill(); x.restore();
    x.save(); x.translate(X, Y + SIDE); x.scale(1, SQ); slab(x); x.fillStyle = A.dk(rim && !off ? rim : top, .34); x.fill(); x.lineWidth = 2.2; x.strokeStyle = A.INK; x.stroke(); x.fillRect(-TW / 2 + 1, -SIDE / SQ, TW - 2, SIDE / SQ); x.restore();
    x.save(); x.translate(X, Y); x.scale(1, SQ); slab(x); x.fillStyle = top; x.fill();
    x.save(); x.clip(); x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(-8, -TH * .62, TW * .7, TH * .55, 0, 0, TAU); x.fill(); x.restore();
    if (rim) { x.beginPath(); x.roundRect(-TW / 2 + 4, -TH / 2 + 4, TW - 8, TH - 8, 10); x.lineWidth = 4.4; x.strokeStyle = rim; x.stroke(); }
    if (t === 'trong') { x.beginPath(); x.roundRect(-TW / 2 + 7, -TH / 2 + 7, TW - 14, TH - 14, 8); x.lineWidth = 1.6; x.strokeStyle = 'rgba(140,100,50,.35)'; x.stroke(); }
    slab(x); x.lineWidth = 2.1; x.strokeStyle = A.INK; x.stroke();
    if (glow) { x.fillStyle = `rgba(255,255,255,${.1 + .22 * glow})`; x.fill(); x.lineWidth = 9; x.strokeStyle = A.INK; slab(x, TW + 5, TH + 5, 16); x.stroke(); x.lineWidth = 6; x.strokeStyle = '#ff7a3d'; x.stroke(); slab(x, TW - 3, TH - 3, 12); x.lineWidth = 2.2; x.strokeStyle = '#fff'; x.stroke(); }
    x.restore();
    if (A.TILE[t] && !(t === 'sap' && off) && t !== 'trong') {
      const lb = lod ? '' : TXT[t], b = bake('t:' + t, [-18, -16, 36, 30], A.TILE[t], res);
      x.save(); x.translate(X, Y + (lb ? -6.4 : -1)); { const k = lb ? .84 : lod ? 1.34 : 1.06; x.scale(k, k); } put(x, b, 0); x.restore();
      if (lb) { x.font = '700 11.6px "Be Vietnam Pro",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = t === 'start' ? '#5a2f1c' : '#fff'; if (t !== 'start') { x.lineWidth = 2.6; x.lineJoin = 'round'; x.strokeStyle = A.dk(top, .42); x.strokeText(lb, X, Y + 15.4); } x.fillText(lb, X, Y + 15.4); }
    }
  }
  let LB = [-120, -80, VW + 240, VH + 160]; // vùng nướng đảo (rộng hơn đảo để chứa nước nông)
  function drawLand() {
    const need = Math.min(res, 3.2, Math.sqrt([4e6, 7e6, 11e6][q3] / (LB[2] * LB[3]))), cvL = land || (land = document.createElement('canvas'));
    cvL.width = LB[2] * need; cvL.height = LB[3] * need; const x = cvL.getContext('2d'); x.scale(need, need); x.translate(-LB[0], -LB[1]);
    x.lineJoin = x.lineCap = 'round';
    // nước nông quanh đảo
    for (const [e, a] of [[58, .16], [42, .2], [28, .26], [17, .34]]) { coastPath(x, e, 14); x.fillStyle = `rgba(108,214,205,${a})`; x.fill(); }
    // cầu cảng ở ô xuất phát
    for (const sn of STARTS) { const d = N[sn], side = d.c === 0 ? 0 : d.r === 0 ? 1 : 2, y = side === 0 ? py(d.r) - 3 : 0; x.save(); if (side) { x.translate(px(d.c), side === 1 ? 8 : VH - 26); x.rotate(side === 1 ? Math.PI / 2 : -Math.PI / 2); x.scale(.72, 1); } x.fillStyle = 'rgba(11,42,58,.35)'; x.fillRect(-66, y + 13, 92, 17); for (const cx of [-60, -30, 0]) { x.fillStyle = '#6b4526'; x.strokeStyle = A.INK; x.lineWidth = 1.7; for (const cy of [y - 13, y + 11]) { x.beginPath(); x.roundRect(cx - 3.4, cy - 4, 6.8, 22, 2.4); x.fill(); x.stroke(); } } for (let i = 0; i < 9; i++) { x.fillStyle = ['#d9a562', '#cf9750', '#e3b377'][i % 3]; x.beginPath(); x.roundRect(-68 + i * 10.4, y - 12, 10.4, 25, 1.4); x.fill(); x.lineWidth = 1.5; x.stroke(); } x.restore(); }
    // vách đảo rồi mặt cát
    coastPath(x, 0, 21); x.fillStyle = '#7d5532'; x.fill(); x.lineWidth = 2.6; x.strokeStyle = A.INK; x.stroke();
    coastPath(x, 0, 11); x.fillStyle = '#b07f4a'; x.fill();
    coastPath(x, 0, 0); const g = x.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#f7e3b0'); g.addColorStop(1, '#e8c988'); x.fillStyle = g; x.fill(); x.lineWidth = 2.4; x.strokeStyle = A.INK; x.stroke();
    x.save(); coastPath(x, -1.6, 0); x.clip();
    coastPath(x, -4, 1); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.55)'; x.stroke();
    for (let i = 0; i < VW * VH / 1350; i++) { x.fillStyle = i % 3 ? 'rgba(176,130,66,.4)' : 'rgba(255,250,232,.7)'; x.beginPath(); x.ellipse(rnd(i) * VW, rnd(i + 900) * VH, 1 + rnd(i + 50) * 1.4, .8 + rnd(i + 70) * .8, 0, 0, TAU); x.fill(); }
    // sân trong mỗi khối phố: cỏ, riêng quanh chợ lát gạch
    for (let bc = 0; bc * 4 + 4 < GW; bc++) for (let br = 0; br * 4 + 4 < GH; br++) {
      const x0 = px(bc * 4) + 38, x1 = px(bc * 4 + 4) - 38, y0 = py(br * 4) + 33, y1 = py(br * 4 + 4) - 27, brick = MARKETS.some(m => m[0] === bc * 4 + 2 && m[1] === br * 4 + 1), w = x1 - x0, h = y1 - y0;
      x.save(); x.beginPath(); x.roundRect(x0, y0, w, h, 24); x.fillStyle = brick ? '#d99a6c' : '#a9c964'; x.fill(); x.lineWidth = 3; x.strokeStyle = brick ? '#a9683f' : '#7fa53f'; x.stroke(); x.clip();
      if (brick) { x.lineWidth = 1.4; x.strokeStyle = 'rgba(120,62,36,.45)'; for (let k = 0, yy = y0; yy < y1; yy += 11, k++) { x.beginPath(); x.moveTo(x0, yy); x.lineTo(x1, yy); for (let xx = x0 + (k % 2 ? 0 : 11); xx < x1; xx += 22) { x.moveTo(xx, yy); x.lineTo(xx, yy + 11); } x.stroke(); } }
      else { x.fillStyle = 'rgba(196,222,120,.75)'; for (let i = 0; i < 7; i++) { const q = i + bc * 31 + br * 77; x.beginPath(); x.ellipse(x0 + rnd(q) * w, y0 + rnd(q + 5) * h, 22 + rnd(q + 9) * 24, 9 + rnd(q + 3) * 8, 0, 0, TAU); x.fill(); }
        x.lineWidth = 1.5; x.strokeStyle = '#7c9f3e'; for (let i = 0; i < 46; i++) { const q = i * 3 + bc * 131 + br * 517, a = x0 + rnd(q) * w, b = y0 + rnd(q + 1) * h; x.beginPath(); x.moveTo(a - 2.4, b - 3); x.lineTo(a - .8, b); x.lineTo(a + .6, b - 4); x.lineTo(a + 1.6, b); x.lineTo(a + 3.4, b - 2.6); x.stroke(); }
        for (let i = 0; i < 12; i++) { const q = i * 7 + bc * 41 + br * 91; x.fillStyle = ['#fff6e6', '#ffd35a', '#ff9aa8'][i % 3]; x.beginPath(); x.arc(x0 + rnd(q + 2) * w, y0 + rnd(q + 4) * h, 1.7, 0, TAU); x.fill(); } }
      x.restore();
    }
    // đường đất
    const road = (w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); N.forEach(n => n.adj.forEach(v => { if (v > n.id) { x.moveTo(px(n.c), py(n.r) + 4); x.lineTo(px(N[v].c), py(N[v].r) + 4); } })); x.stroke(); };
    road(43, '#a87846'); road(38, '#d3a469'); road(26, '#dfb67e');
    // lối nhỏ từ ô vào sạp, chợ, lều
    const lane = (ax, ay, bx, by) => { for (const [w, c] of [[17, '#a87846'], [13, '#e6c48d']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); } };
    STALLS.forEach((s, i) => { const p = stallAt(i); s[3].forEach(([c, r]) => { const h = r === s[2][1]; lane(px(c), py(r) + 4, h ? p.x : px(c), h ? py(r) + 4 : p.y - 6); }); });
    MKS.forEach(k => lane(k.x, py(k.r - 1), k.x, k.y - 10)); lane(px(N[CUA].c), py(N[CUA].r) + 4, TN.x, py(N[CUA].r) + 4); lane(TN.x, py(N[CUA].r) + 4, TN.x, TN.y - 4);
    x.restore();
    for (const n of [...N].sort((a, b) => a.r - b.r)) drawTile(x, n.id);
  }

  // ---------- nhân vật ----------
  const spot = L => L === 1 ? [[0, 0]] : L === 2 ? [[-14, 0], [14, 3]] : L === 3 ? [[-16, -5], [16, -5], [0, 9]] : L === 4 ? [[-16, -7], [15, -7], [-14, 9], [17, 9]] : [[-19, -8], [1, -9], [20, -8], [-19, 9], [1, 10], [20, 9]];
  const gscale = L => L === 1 ? .98 : L === 2 ? .9 : L <= 4 ? .82 : .72;
  let more = [];
  function place(S) { // chỗ đứng của từng người (nhiều người một ô thì dàn ra)
    const by = {}, out = {}; more = []; S.players.forEach(p => { if (p.out) return; const k = p.sh ? 'L' : p.pos; (by[k] = by[k] || []).push(p.i); });
    for (const k in by) { let l = by[k]; if (l.length > 6) { l = l.slice().sort((a, b) => (b === S.cur) - (a === S.cur) || (b === o.me) - (a === o.me) || pick.has(b) - pick.has(a) || S.players[b].cr - S.players[a].cr); const hid = l.slice(6), c = k === 'L' ? [TN.x, TN.y] : [px(N[k].c), py(N[k].r)]; hid.forEach(i => { out[i] = { x: c[0], y: c[1], g: .7, hid: 1 }; }); more.push({ x: c[0] + (k === 'L' ? 54 : 27), y: c[1] - (k === 'L' ? 16 : 36), n: hid.length }); l = l.slice(0, 6); } /* ô đông quá 6 người: vẽ 6, còn lại gom vào dấu +N */ const pos = spot(l.length), g = gscale(l.length); l.forEach((i, j) => { if (k === 'L') { out[i] = { x: TN.x + (j - (l.length - 1) / 2) * Math.min(26, 90 / l.length), y: TN.y + 7 + (j % 2) * 3, g: .8 }; return; } const n = N[k], near = l.length === 1 && n.adj.some(v => N[v].c === n.c && by[v]), [dx0, dy] = pos[j % pos.length], dx = near ? (n.r % 2 ? 12 : -12) : dx0; /* ô trên/dưới có người: đứng lệch ra để không che mặt nhau */ out[i] = { x: px(n.c) + dx, y: py(n.r) + 7 + dy, g }; }); }
    return out;
  }
  function view(s, v = {}) {
    if (s.map !== myGeo || geo !== (s.map || 'nho')) { setGeo(s.map); if (myGeo !== geo) { S = null; dead0 = null; stLast.length = wreck.length = act.length = sweep.length = 0; } myGeo = geo; BW = VW - 16; BH = VH - 36; LB = [-120, -80, VW + 240, VH + 160]; landKey = landTK = ''; coastClip.p = null; resize(); }
    G.setMap(s.map); const first = !S; S = s; if (v.me != null) o.me = v.me; o.chung = !!v.chung; hl = new Set(v.reach || []); hlS = new Set(v.stalls || []); pk = new Set(v.peek || []); pick = new Set(v.pick || []); tags = v.tags || new Map();
    const P = place(S), now = performance.now();
    S.players.forEach(p => {
      const g = P[p.i]; let a = act[p.i]; if (!g) { act[p.i] = null; return; }
      if (!a) a = act[p.i] = { x: g.x, y: g.y, g: g.g, face: 1, q: [], t0: 0, ph: rnd(p.i + 3) * 6, bump: 0, cr: p.cr };
      a.look = p.look; a.g = g.g; a.hid = g.hid; const end = { x: g.x, y: g.y };
      if (S.mv && S.mv.k !== mvK && S.mv.who === p.i && !first) a.q = S.mv.path.length > 1 ? S.mv.path.slice(1).map((n, j, l) => j === l.length - 1 ? end : { x: px(N[n].c), y: py(N[n].r) + 7 }) : [{ ...end, far: 1 }];
      else if (a.q.length) a.q[a.q.length - 1] = { ...end, far: a.q[a.q.length - 1].far }; else if (Math.hypot(a.x - g.x, a.y - g.y) > 1) a.q = [{ ...end, far: Math.hypot(a.x - g.x, a.y - g.y) > 90 }];
    });
    if (S.ott && S.ott.k !== ottK) { if (!first) fxs.push({ k: 'ott', o: S.ott, d: 2600 }); ottK = S.ott.k; }
    if (S.roll && S.roll.k !== melK) { if (!first) fxs.push({ k: 'dua', way: S.roll.way, d: 120 * S.roll.way.length + 500 }); melK = S.roll.k; }
    { const old = gNew; gNew = new Map(); (S.gr || []).forEach(g => { const id = g.k + g.n; gNew.set(id, old.has(id) ? old.get(id) : first ? -1e9 : now); }); }
    const rk = S.dice.length ? [S.round, S.cur, S.dice[0], S.again, S.tries].join('.') : ''; if (rk && rk !== roll.k) roll = { k: rk, t: first ? -1e9 : now, v: S.dice[0], i: S.cur }; if (!rk) roll.k = '';
    const dn = S.st.map(q => !!q.dead); if (dead0) { let n = 0; dn.forEach((d, i) => { if (d && !dead0[i] && stLast[i] && !calm) sweep[i] = { b: stLast[i], n: n++, t: 0 }; }); } dead0 = dn;
    if (S.mv) mvK = S.mv.k; if (v.weather != null) weather = v.weather; dem = v.dem ? 1 : 0; if (first) { wNow = weather; demN = dem; }
    const key = S.st.map(q => q.dead ? 'x' : q.cr ? 1 : 0).join(''); if (key !== landKey.split('@')[0]) landKey = '';
    hits();
    const k2 = [S.round, S.cur, S.mv.k, S.phase, ...hl, 's', ...hlS, 'p', ...pick].join(); if (k2 !== fk) { fk = k2; follow(!first); } // chỉ dời camera khi có việc mới, không giật khỏi chỗ đang xem
  }
  const CROWN = { trau: -64, vit: -57.5, rua: -59, tho: -60, gio: -57, ga: -62, haicau: -58, canhcut: -61, muc: -70, cua: -63, nhim: -62, sutu: -58 }; // đỉnh đầu, chỗ đặt thùng
  function drawActor(x, i, a, t, dt) {
    const p = S.players[i], L = a.look, pt = parts(L); if (a.hid && !a.q.length) { a.top = a.y - 60; return; }
    if (!a.q.length && a.cr !== p.cr) { a.bump = t; a.up = p.cr > a.cr; a.cr = p.cr; }
    let hop = 0, sx = 1, sy = 1, run = 0;
    if (a.q.length) {
      const q = a.q[0]; if (!a.t0) { a.t0 = t; a.fx = a.x; a.fy = a.y; if (Math.abs(q.x - a.x) > 4) a.face = q.x > a.x ? 1 : -1; }
      const D = q.far ? 620 : 270, k = clamp((t - a.t0) / D, 0, 1), e = q.far ? ease(k) : k; a.x = lerp(a.fx, q.x, e); a.y = lerp(a.fy, q.y, e);
      hop = Math.sin(k * Math.PI) * (q.far ? 70 : 17); run = Math.sin(k * Math.PI * 2); sy = 1 + Math.sin(k * Math.PI) * .07; if (k > .86) { sy = 1 - (k - .86) * .7; sx = 1 + (k - .86) * .6; }
      if (k >= 1) { a.q.shift(); a.t0 = 0; if (o.onStep) o.onStep(i, a.q.length); }
    } else if (!calm) { const b = Math.sin(t / 420 + a.ph); sy = 1 + b * .018; sx = 1 - b * .012; }
    a.big = lerp(a.big ?? 1, p.to ? 1.55 : 1, .12); const cur = i === S.cur && !S.over, g = a.g * 1.02 * a.big, ghost = p.hide;
    if (ghost) { x.save(); x.globalAlpha = .42 + (calm ? 0 : .1 * Math.sin(t / 300)); }
    // vòng dưới chân: người tới lượt (kèm đồng hồ), người chọn được
    if (S.teams && !cur && !pick.has(i)) { const tc = G.TEAMS[p.team]; x.save(); x.translate(a.x, a.y - 1); x.scale(1, .5); x.lineWidth = 6.4; x.strokeStyle = 'rgba(42,27,51,.5)'; x.beginPath(); x.arc(0, 0, 20 * g, 0, TAU); x.stroke(); x.lineWidth = 4; x.strokeStyle = tc ? tc.c : '#fff'; x.stroke(); x.restore(); }
    if (cur || pick.has(i)) {
      x.save(); x.translate(a.x, a.y - 1); x.scale(1, .5); const r = 25 * g + (calm ? 0 : Math.sin(t / 260) * 1.2);
      x.lineWidth = 8; x.strokeStyle = 'rgba(42,27,51,.55)'; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke();
      const k = cur && o.clock ? o.clock() : 1; x.lineWidth = 5.4; x.lineCap = 'round'; x.strokeStyle = pick.has(i) ? '#4aa8ff' : '#ff7a3d'; x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k, .02, 1)); x.stroke(); x.restore();
    }
    x.save(); x.translate(a.x, a.y);
    x.save(); const sh = 1 - hop / 110; x.fillStyle = `rgba(42,27,51,${.3 * sh})`; x.beginPath(); x.ellipse(2, 0, 15 * g * sh, 5.4 * g * sh, 0, 0, TAU); x.fill(); x.restore();
    x.translate(0, -hop); if (p.say && !calm) x.rotate(Math.sin(t / 330 + a.ph) * .13); x.scale(a.face * sx * g, sy * g);
    const carry = a.cr > 0, rot = (b, [cx, cy], an, flip) => { x.save(); if (flip) x.scale(-1, 1); x.translate(cx, cy); x.rotate(an); x.translate(-cx, -cy); put(x, b, .45); x.restore(); };
    put(x, pt.tail, .45); rot(pt.leg, A.PIV.leg, run * .55, true); rot(pt.leg, A.PIV.leg, -run * .55 * -1);
    const am = carry ? -2.35 : run * .8, idle = carry || run ? 0 : Math.sin(t / 420 + a.ph) * .06;
    if (!carry) rot(pt.arm, A.PIV.arm, am + idle, true); put(x, pt.body, .45); if (!carry) rot(pt.arm, A.PIV.arm, -am + idle);
    x.save(); x.translate(0, calm ? 0 : Math.sin(t / 420 + a.ph + .6) * .5); put(x, pt.head, .45);
    if (carry) { // thùng đội trên đầu, hai tay giơ lên giữ
      const top = CROWN[L] || -53, n = Math.min(a.cr, 2), bt = (t - a.bump) / 420, bo = a.bump && bt < 1 ? Math.sin(bt * Math.PI) * (a.up ? 11 : -3) : 0, sw = calm ? 0 : Math.sin(t / 300 + a.ph) * .03 + run * .05;
      const cb = bake('crate', [-11, -17, 23, 19], A.crate(), res);
      x.save(); x.translate(0, top + 1 - bo); x.rotate(sw); for (let k = 0; k < n; k++) { x.save(); x.translate(k ? .8 : 0, -k * 12.6); x.scale(1.14, 1.14); put(x, cb, .45); x.restore(); }
      if (a.cr > 2) { x.scale(a.face, 1); x.fillStyle = '#ff7a3d'; x.strokeStyle = A.INK; x.lineWidth = 1.8; x.beginPath(); x.arc(11.5, -24, 8, 0, TAU); x.fill(); x.stroke(); x.fillStyle = A.INK; x.font = '800 11px "Be Vietnam Pro",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(a.cr, 11.5, -23.5); }
      x.restore(); rot(pt.arm, A.PIV.arm, am + sw, true); rot(pt.arm, A.PIV.arm, am - sw);
    }
    x.restore(); x.restore(); if (ghost) x.restore();
    a.top = a.y - hop - (carry ? 6 - (CROWN[L] || -53) + Math.min(a.cr, 2) * 14.4 : 62) * g; // đỉnh đầu (kể cả thùng), chỗ đặt tên, xí ngầu, chữ nổi
  }
  // ---------- đường đang đi, tên và xí ngầu của người tới lượt, chữ nổi ----------
  const uz = () => clamp(1 / cam.s, .72, 1.6); // giữ cỡ chữ gần như không đổi trên màn hình dù đang phóng hay thu
  function drawPath(x, t) { // từ chỗ đang đứng tới ô sẽ dừng
    act.forEach((a, i) => {
      if (!a || !a.q.length || a.q[0].far) return; const e = a.q[a.q.length - 1], go = () => { x.beginPath(); x.moveTo(a.x, a.y - 2); a.q.forEach(q => x.lineTo(q.x, q.y - 2)); x.stroke(); };
      x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = A.INK; x.lineWidth = 11; go(); x.strokeStyle = '#fff'; x.lineWidth = 7.4; go(); x.strokeStyle = '#ff7a3d'; x.lineWidth = 5; x.setLineDash([1, 11]); x.lineDashOffset = -t / 26; go(); x.setLineDash([]);
      x.translate(e.x, e.y - 2); x.scale(1, .56); const r = 21 + Math.sin(t / 130) * 2.4; for (const [w, c] of [[11, A.INK], [6, '#ff7a3d']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); } x.restore();
    });
  }
  const pill = (x, w, h, r, fill, lw) => { x.beginPath(); x.roundRect(-w / 2, -h, w, h, r); x.fillStyle = fill; x.fill(); x.lineWidth = lw; x.strokeStyle = A.INK; x.stroke(); };
  function drawTag(x, t) {
    const a = S && !S.over && act[S.cur]; if (!a || a.top == null) return; const p = S.players[S.cur], u = uz(), mine = p.i === o.me, walk = a.q.length && !a.q[0].far;
    const dieOn = roll.i === S.cur && S.dice.length && (['rolling', 'shrolling', 'move'].includes(S.phase) || t - roll.t < 1900), tran = cam.y + (ins.t + 2) / cam.s, cao = (32 + (walk ? 34 : dieOn ? 40 : 0)) * u, ben = a.top - cao < tran; // sát mép trên thì đứng sang bên, không chui xuống dưới dải lượt
    const phai = a.x < cam.x + (W - ins.r) / cam.s - 110 * u;
    x.save(); x.translate(ben ? a.x + (phai ? 1 : -1) * (24 + 32 * u) : a.x, ben ? Math.max(a.y - 6, tran + cao) : a.top - (6 + (calm || walk ? 0 : 1.6 * Math.sin(t / 260))) * u); x.scale(u, u); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.font = '800 13.5px "Be Vietnam Pro",sans-serif'; const nm = mine && !o.chung ? 'Bạn' : p.name, w = x.measureText(nm).width + 18, c = mine ? '#ff7a3d' : '#fffdf6';
    if (!ben) { x.beginPath(); x.moveTo(-6, -7); x.lineTo(0, 1); x.lineTo(6, -7); x.closePath(); x.lineWidth = 4.4; x.strokeStyle = A.INK; x.stroke(); } x.translate(0, -5); pill(x, w, 21, 10.5, c, 2.2); if (!ben) { x.beginPath(); x.moveTo(-4.6, -1.4); x.lineTo(0, 4); x.lineTo(4.6, -1.4); x.closePath(); x.fillStyle = c; x.fill(); }
    x.fillStyle = '#1f2a30'; x.fillText(nm, 0, -10);
    x.translate(0, -25);
    if (walk) { // đang đi: số bước còn lại
      const n = a.q.length, k = clamp((t - (a.t0 || t)) / 270, 0, 1), z = 1 + .28 * (1 - k); x.translate(0, -17); x.scale(z, z); x.beginPath(); x.arc(0, 0, 16.5, 0, TAU); x.fillStyle = '#ff7a3d'; x.fill(); x.lineWidth = 2.6; x.strokeStyle = A.INK; x.stroke(); x.font = '400 25px Lalezar,"Baloo 2",sans-serif'; x.fillStyle = '#1f2a30'; x.fillText(n, 0, 2.4);
    } else if (dieOn) { // vừa đổ: xí ngầu rơi xuống đầu rồi đứng yên cho thấy số
      const k = (t - roll.t) / 620, on = k < 1 && !calm, v = on && k < .72 ? 1 + Math.floor(rnd(Math.floor(k * 12) + roll.v) * 6) : roll.v, y = on ? (k < .5 ? -78 * (1 - (k / .5) ** 2) : -22 * Math.sin((k - .5) / .5 * Math.PI)) : 0, z = on ? 1.25 - .25 * k : 1 + (t - roll.t < 900 && !calm ? Math.sin((t - roll.t - 620) / 280 * Math.PI) * .22 : 0);
      if (S.bonus > 0 && !(on && k < .72)) { const s = '+' + S.bonus; x.save(); x.translate(37, -17); x.font = '400 21px Lalezar,"Baloo 2",sans-serif'; pill(x, x.measureText(s).width + 14, 24, 12, '#ffc93c', 2.4); x.fillStyle = '#1f2a30'; x.fillText(s, 0, -10.4); x.restore(); } // bước cộng thêm đứng cạnh xí ngầu
      x.translate(0, -19 + y); x.rotate(on ? (1 - k) * -7 : 0); x.scale(z, z); const b = bake('die' + v, [-20, -22, 42, 43], A.die(v), res); if (b.ready) dieB = b; if (dieB) put(x, b.ready ? b : dieB, 0);
    }
    x.restore();
  }
  let dieB = null;
  // trạng thái đang dính: tối đa 3 hình xếp dọc bên phải đầu; việc xấu nhấp nháy nhẹ
  const icon = (x, k, X, Y, z) => { const b = bake('st:' + k, [-14, -14, 28, 28], A.ST[k], Math.max(res, 2)); x.save(); x.translate(X, Y); x.scale(z, z); put(x, b, 0); x.restore(); };
  function drawMarks(x, t) {
    const u = clamp(uz() * .66, .5, .95);
    act.forEach((a, i) => {
      if (!a || a.top == null || a.hid) return; const p = S.players[i], l = G.marks(S, p).filter(m => m.k !== 'sh'); if (!l.length) return;
      const X = a.x + 17 * a.g * (a.big || 1) + 6 * u, Y = a.y - 54 * a.g * (a.big || 1); l.slice(0, 3).forEach((m, j) => icon(x, m.k, X, Y + j * 25 * u, u * (m.g < 0 && !calm ? 1 + .09 * Math.sin(t / 210 + i) : 1)));
      if (l.length > 3) { x.save(); x.translate(X, Y + 72 * u); x.scale(u, u); x.font = '800 15px "Be Vietnam Pro",sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = A.INK; x.strokeText('+' + (l.length - 3), 0, 0); x.fillStyle = '#fff'; x.fillText('+' + (l.length - 3), 0, 0); x.restore(); }
    });
  }
  function drawMine(x, t) { // chấm "Bạn" trên đầu mình khi chưa tới lượt: đông người vẫn tìm ra mình ngay
    const a = act[o.me]; if (!a || a.top == null || S.cur === o.me || S.over || o.chung) return; const u = uz() * .82;
    x.save(); x.translate(a.x, a.top - 3 - (calm ? 0 : 1.4 * Math.sin(t / 300))); x.scale(u, u); x.font = '800 12.5px "Be Vietnam Pro",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText('Bạn').width + 14; x.beginPath(); x.moveTo(-5, -6); x.lineTo(0, 1); x.lineTo(5, -6); x.closePath(); x.fillStyle = '#4aa8ff'; x.lineWidth = 4; x.strokeStyle = A.INK; x.stroke(); x.fill(); x.translate(0, -5); pill(x, w, 18, 9, '#4aa8ff', 2); x.fillStyle = '#10222c'; x.fillText('Bạn', 0, -8.6); x.restore();
  }
  function drawMore(x) { more.forEach(m => { const u = uz() * .9; x.save(); x.translate(m.x, m.y); x.scale(u, u); x.font = '800 13px "Be Vietnam Pro",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; pill(x, x.measureText('+' + m.n).width + 14, 20, 10, '#fffdf6', 2.2); x.fillStyle = A.INK; x.fillText('+' + m.n, 0, -9.6); x.restore(); }); }
  function drawEmo(x, t) {
    emo = emo.filter(e => !e.t || t - e.t < 2700); for (const e of emo) {
      const a = act[e.i]; if (!a || a.top == null) { e.t = e.t || t; continue; } e.t = e.t || t; const k = t - e.t, u = uz(), z = calm ? 1 : k < 170 ? k / 170 * 1.2 : 1 + .2 * Math.max(0, 1 - (k - 170) / 140), b = bake('emo:' + e.k, [-17, -19, 34, 34], A.EMO[e.k], Math.max(res, 2.5));
      x.save(); x.globalAlpha = clamp((2700 - k) / 260, 0, 1); x.translate(a.x - 20 * u, Math.max(cam.y + (ins.t + 26) / cam.s, a.top - 6)); x.scale(u * z, u * z); x.rotate(calm ? 0 : Math.sin(k / 130) * .1); x.beginPath(); x.moveTo(12, 6); x.lineTo(21, 15); x.lineTo(2, 17); x.closePath(); x.fillStyle = '#fffdf6'; x.lineWidth = 5; x.strokeStyle = A.INK; x.stroke(); x.beginPath(); x.arc(0, -3, 22, 0, TAU); x.stroke(); x.fill(); x.beginPath(); x.moveTo(12, 6); x.lineTo(21, 15); x.lineTo(2, 17); x.closePath(); x.fill(); x.translate(0, -1); put(x, b, 0); x.restore();
    }
  }
  function drawGround(g, x, t) { // thùng rơi (dù thả xuống) và sầu riêng nằm trên ô
    const n = N[g.n]; if (!n) return; const t0 = gNew.get(g.k + g.n) || -1e9, k = calm ? 1 : clamp((t - t0) / 900, 0, 1), fall = 150 * (1 - k) ** 2, th = g.k === 'thung';
    x.save(); x.translate(px(n.c) + (th ? 0 : 4), py(n.r) + 9 - fall); if (th && k < 1) { x.save(); x.translate(0, -24); const b = bake('du', [-24, -30, 48, 34], `<path d="M-20 -8Q-19 -26 0 -26Q19 -26 20 -8Q13 -13 7 -8Q0 -13 -7 -8Q-13 -13 -20 -8Z" fill="#e2442f" stroke="${A.INK}" stroke-width="2"/><path d="M-20 -8L-5 3M20 -8L5 3M-7 -8L-2 3M7 -8L2 3" stroke="${A.INK}" stroke-width="1.4"/>`, res); put(x, b, .3); x.restore(); }
    const z = 1.05 + (th && !calm ? .05 * Math.sin(t / 240 + g.n) : 0); x.scale(z, z); if (th) { x.fillStyle = 'rgba(42,27,51,.28)'; x.beginPath(); x.ellipse(1, 0 + fall * .2, 13, 4, 0, 0, TAU); x.fill(); x.scale(1.15, 1.15); put(x, bake('crate', [-11, -17, 23, 19], A.crate(), res), .3); } else put(x, bake('sau', A.GR_VB, A.durian(), res), .3); x.restore();
  }
  // Sinh tồn: vùng bão đã chiếm phủ nước dâng, vùng sắp chiếm viền cam nhấp nháy
  const zoneRect = q => q ? [px(q[0]) - C / 2, py(q[1]) - R / 2 - 4, (q[2] - q[0] + 1) * C, (q[3] - q[1] + 1) * R + 6] : null;
  function drawZone(x, t) {
    const z = S.z; if (!z) return; const SF = G.MAP.SAFE, ring = (a, b) => { x.beginPath(); const A0 = a ? zoneRect(a) : [-80, -60, VW + 160, VH + 120]; x.roundRect(...A0, a ? 26 : 90); if (b) x.roundRect(...zoneRect(b), 26); };
    if (z.k > 0) {
      x.save(); coastPath(x, 0, 0); x.clip(); ring(null, SF[z.k]); x.fillStyle = 'rgba(58,44,120,.62)'; x.fill('evenodd'); x.clip('evenodd'); x.lineCap = 'round'; const a = calm ? 0 : t / 900;
      for (let j = 0; j * 34 < VH; j++) for (let i = 0; i * 96 < VW + 96; i++) { const q = i * 31 + j * 77, xx = i * 96 + rnd(q) * 50 + Math.sin(a + rnd(q + 3) * 6) * 9, yy = j * 34 + rnd(q + 1) * 16; x.strokeStyle = `rgba(206,196,255,${.2 + .25 * rnd(q + 2)})`; x.lineWidth = 2.6; x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + 8, yy - 7, xx + 16, yy); x.quadraticCurveTo(xx + 24, yy + 7, xx + 32, yy); x.stroke(); }
      x.restore(); if (SF[z.k]) { x.save(); x.beginPath(); x.roundRect(...zoneRect(SF[z.k]), 26); x.lineWidth = 7; x.strokeStyle = 'rgba(40,26,90,.8)'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#c9bcff'; x.stroke(); x.restore(); }
    }
    if (z.warn > z.k) { const pu = calm ? .5 : .5 + .5 * Math.sin(t / 330); x.save(); coastPath(x, 0, 0); x.clip(); ring(SF[z.k], SF[z.warn]); x.fillStyle = `rgba(255,96,40,${.16 + .16 * pu})`; x.fill('evenodd'); x.restore(); if (SF[z.warn]) { x.save(); x.beginPath(); x.roundRect(...zoneRect(SF[z.warn]), 26); x.setLineDash([18, 12]); x.lineDashOffset = calm ? 0 : -t / 40; x.lineWidth = 7; x.strokeStyle = A.INK; x.stroke(); x.lineWidth = 4; x.strokeStyle = '#ff7a3d'; x.stroke(); x.restore(); } }
  }
  // nhãn báo trước trên ô chọn được: hình nhỏ + dấu lợi / hại
  const TG = { thung: 'crate', la: 'card', da: 'da', bola: 'card', mat: 'crate' };
  function drawTags(x, t) {
    const u = clamp(uz() * .78, .6, 1.05); tags.forEach((g, n) => { // Đường Trơn: mũi tên từ ô chọn sang ô sẽ trượt tới
      if (!hl.has(n) || g.to == null || !N[g.to]) return; const x0 = px(N[n].c), y0 = py(N[n].r), dx = px(N[g.to].c) - x0, dy = py(N[g.to].r) - y0, L = Math.hypot(dx, dy) || 1, k = calm ? 0 : (t / 520 % 1) * 5; x.save(); x.translate(x0 + dx * .3, y0 + dy * .3 - 3); x.rotate(Math.atan2(dy, dx)); x.translate(k, 0); x.lineCap = x.lineJoin = 'round'; const w = L * .42;
      for (const [lw, c] of [[10.5, A.INK], [5.6, '#8fe0f5']]) { x.lineWidth = lw; x.strokeStyle = c; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.moveTo(w - 9, -8); x.lineTo(w, 0); x.lineTo(w - 9, 8); x.stroke(); } x.restore();
    });
    tags.forEach((g, n) => {
      if (!hl.has(n) || !g.g) return; const X = px(N[n].c) + 25, Y = py(N[n].r) - 23, good = g.g > 0;
      if (g.x === 2) { x.save(); x.translate(X - 3, Y); x.scale(u, u); x.beginPath(); x.roundRect(-18, -12.4, 36, 24.8, 12.4); x.fillStyle = '#ffd040'; x.fill(); x.lineWidth = 2.6; x.strokeStyle = A.INK; x.stroke(); x.font = '400 21px Lalezar,"Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1f2a30'; x.fillText('×2', 0, 1.6); x.restore(); return; } x.save(); x.translate(X, Y); x.scale(u, u); x.beginPath(); x.arc(0, 0, 11.4, 0, TAU); x.fillStyle = good ? '#2f9e57' : '#d6281e'; x.fill(); x.lineWidth = 2.4; x.strokeStyle = A.INK; x.stroke(); x.lineWidth = 3.4; x.lineCap = 'round'; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(-5, 0); x.lineTo(5, 0); if (good) { x.moveTo(0, -5); x.lineTo(0, 5); } x.stroke(); x.restore();
    });
  }
  function drawFx(x, t) { // hiệu ứng ngắn: oẳn tù tì, dưa hấu lăn, vòi rồng, nổ, khói, quạt, tim
    fxs = fxs.filter(f => !f.t || t - f.t < f.d); for (const f of fxs) {
      if (!f.t) { if (f.wait && act.some(a => a && a.q.length)) continue; f.t = t; } const e = t - f.t, k = clamp(e / f.d, 0, 1), u = uz(), a = f.i != null ? act[f.i] : null;
      x.save();
      if (f.k === 'ott') for (const [i, v] of [[f.o.a, f.o.x], [f.o.b, f.o.y]]) { const q = act[i]; if (!q || q.top == null) continue; const show = e > 760, win = f.o.w === i, z = show ? (win ? 1.35 : f.o.w < 0 ? 1.1 : .85) : 1.05, b = bake('hand' + (show ? v : 0), [-17, -20, 34, 36], A.HAND[A.HANDK[show ? v : 0]], 3.5); x.save(); x.translate(q.x, Math.max(cam.y + (ins.t + 30) / cam.s, q.top - 34 * u) + (show || calm ? 0 : -9 * Math.abs(Math.sin(e / 121)) * u)); x.scale(u * z, u * z); x.globalAlpha = clamp((f.d - e) / 250, 0, 1); x.beginPath(); x.arc(0, 0, 25, 0, TAU); x.fillStyle = !show ? '#fffdf6' : win ? '#ffd040' : f.o.w < 0 ? '#fffdf6' : '#c9ced4'; x.fill(); x.lineWidth = 3; x.strokeStyle = A.INK; x.stroke(); x.translate(0, 1); x.scale(1.12, 1.12); put(x, b, 0); x.restore(); }
      else if (f.k === 'dua') { const w = f.way, p = clamp(e / 120, 0, w.length - 1), i = Math.min(w.length - 2, Math.floor(p)), m = p - i, X = lerp(px(N[w[i]].c), px(N[w[i + 1]].c), m), Y = lerp(py(N[w[i]].r), py(N[w[i + 1]].r), m); x.globalAlpha = clamp((f.d - e) / 300, 0, 1); x.fillStyle = 'rgba(42,27,51,.3)'; x.beginPath(); x.ellipse(X, Y + 6, 15, 5, 0, 0, TAU); x.fill(); x.translate(X, Y - 8 - (p >= w.length - 1 ? Math.sin(clamp((e - 120 * (w.length - 1)) / 400, 0, 1) * Math.PI) * 22 : 0)); x.rotate(e / 90 * (N[w[1]].c < N[w[0]].c ? -1 : 1)); x.scale(1.05, 1.05); put(x, bake('dua', [-17, -17, 34, 34], A.melon(), res), 0); }
      else if (f.k === 'chuyen') { // Chuyền Bài: mỗi người ném 2 lá sang người kế tiếp
        const c = S.players.filter(q => !q.out && act[q.i]); for (let m = 0; m < c.length; m++) for (let j = 0; j < 2; j++) { const A0 = act[c[m].i], B0 = act[c[(m + 1) % c.length].i], q = ease(clamp(k * 1.35 - j * .16, 0, 1)); if (q <= 0 || q >= 1) continue; const cao = 26 + Math.min(70, Math.hypot(B0.x - A0.x, B0.y - A0.y) * .25); x.save(); x.translate(lerp(A0.x, B0.x, q), lerp(A0.y, B0.y, q) - 34 - Math.sin(q * Math.PI) * cao); x.rotate((q - .5) * 5 + j); x.scale(u, u); x.beginPath(); x.roundRect(-9, -12.5, 18, 25, 4); x.fillStyle = '#fff8e6'; x.fill(); x.lineWidth = 2.6; x.strokeStyle = A.INK; x.stroke(); x.lineWidth = 2.6; x.lineCap = 'round'; x.strokeStyle = '#2f8c96'; x.beginPath(); x.moveTo(-3.5, -4.5); x.lineTo(3.5, 4.5); x.moveTo(3.5, -4.5); x.lineTo(-3.5, 4.5); x.stroke(); x.restore(); } }
      else if (f.k === 'voirong') { const X = lerp(-40, VW + 40, ease(k)), Y = VH * .5 + Math.sin(k * 7) * VH * .24; x.translate(X, Y); x.lineCap = 'round'; for (let j = 0; j < 11; j++) { x.globalAlpha = .85 * Math.sin(k * Math.PI); x.lineWidth = 9 - j * .3; x.strokeStyle = j % 2 ? '#dfe6f5' : '#8f9cc0'; const r = 14 + j * 9; x.beginPath(); x.ellipse(Math.sin(e / 160 + j * .6) * 10, -j * 19, r, r * .3, 0, e / 60 + j, e / 60 + j + 4.6); x.stroke(); } }
      else if (f.k === 'no' && a) { x.translate(a.x, a.y - 40); for (let j = 0; j < 14; j++) { const an = j / 14 * TAU + .3, r = 12 + 62 * (1 - (1 - k) ** 3) * (.6 + rnd(j) * .5); x.globalAlpha = 1 - k; x.fillStyle = ['#ffd040', '#ff7a3d', '#e2332f', '#fff'][j % 4]; x.strokeStyle = A.INK; x.lineWidth = 1.6; x.beginPath(); x.arc(Math.cos(an) * r, Math.sin(an) * r * .8, 7 * (1 - k * .5), 0, TAU); x.fill(); x.stroke(); } if (k < .3) { x.globalAlpha = 1 - k / .3; x.fillStyle = '#fff6cf'; x.beginPath(); x.arc(0, 0, 44 * (.5 + k * 2), 0, TAU); x.fill(); } }
      else if (f.k === 'khoi' && a) { x.translate(a.x, a.y - 26); for (let j = 0; j < 9; j++) { const an = j / 9 * TAU, r = 8 + 30 * k * (.7 + rnd(j) * .6); x.globalAlpha = (1 - k) * .9; x.fillStyle = f.c || '#eef3f8'; x.beginPath(); x.arc(Math.cos(an) * r, Math.sin(an) * r * .7 - k * 16, 13 * (1 - k * .4), 0, TAU); x.fill(); } }
      else if (f.k === 'gio' && a) { x.translate(a.x, a.y - 10); x.scale(1, .6); x.lineCap = 'round'; for (let j = 0; j < 3; j++) { const q = clamp(k * 1.6 - j * .25, 0, 1); if (q <= 0) continue; x.globalAlpha = 1 - q; x.lineWidth = 9 * (1 - q) + 2; x.strokeStyle = '#fff'; x.beginPath(); x.arc(0, 0, 24 + q * 150, 0, TAU); x.stroke(); } }
      else if (f.k === 'hut' && a) { x.translate(a.x, a.y - 10); x.scale(1, .6); for (let j = 0; j < 3; j++) { const q = clamp(k * 1.6 - j * .25, 0, 1); if (q <= 0 || q >= 1) continue; x.globalAlpha = q; x.lineWidth = 7; x.strokeStyle = j % 2 ? '#e2442f' : '#fff'; x.beginPath(); x.arc(0, 0, 24 + (1 - q) * 140, 0, TAU); x.stroke(); } }
      else if ((f.k === 'timbay' || f.k === 'loc') && a) { const h = f.k === 'timbay', b = h ? bake('emo:tim', [-17, -19, 34, 34], A.EMO.tim, 2.5) : bake('crate', [-11, -17, 23, 19], A.crate(), res); for (let j = 0; j < 6; j++) { const q = clamp(k * 1.5 - j * .09, 0, 1); if (q <= 0 || q >= 1) continue; x.save(); x.globalAlpha = 1 - q; x.translate(a.x + (rnd(j + 3) - .5) * 60, a.y - 30 - q * 80); x.scale(.5 + rnd(j) * .3, .5 + rnd(j) * .3); put(x, b, 0); x.restore(); } }
      x.restore();
    }
  }
  function drawPops(x, t) { // "+1 thùng", "−1 lá", "Mất lượt": bật lên ngay trên đầu người bị ảnh hưởng, đợi họ đi tới nơi mới hiện
    const n = {}; pops = pops.filter(p => !p.t || t - p.t < p.d); for (const p of pops) {
      const a = act[p.i]; if (!a || a.top == null) { p.t = p.t || t; continue; } if (!p.t) { if (a.q.length || n[p.i]) { if (n[p.i] && n[p.i] !== p) n[p.i].d = Math.min(n[p.i].d, 1150); n[p.i] = n[p.i] || p; continue; } p.t = t; } n[p.i] = p;
      const e = t - p.t, u = uz(), k = clamp(e / 200, 0, 1), z = calm ? 1 : k < 1 ? k * 1.25 : 1.25 - .25 * clamp((e - 200) / 130, 0, 1), up = calm ? 0 : 30 * ease(clamp(e / p.d, 0, 1)); x.save(); x.globalAlpha = clamp((p.d - e) / 300, 0, 1);
      x.translate(a.x, Math.max(cam.y + (ins.t + 20) / cam.s, a.top - (p.i === S.cur ? 44 * u : 14) - up)); x.scale(u * z, u * z); x.font = '400 27px Lalezar,"Baloo 2",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left'; const w = x.measureText(p.s).width, iw = p.ic ? 27 : 0, x0 = -(w + iw) / 2;
      x.lineWidth = 7; x.strokeStyle = A.INK; x.strokeText(p.s, x0, 0); x.fillStyle = p.c || '#fff'; x.fillText(p.s, x0, 0); if (p.ic) { const c = p.ic === 'crate', b = bake('pop' + p.ic, c ? [-11, -17, 23, 19] : [-10, -12, 20, 24], c ? A.crate() : A.ICO.card.replace(/<\/?svg[^>]*>/g, ''), res); x.translate(x0 + w + 15, c ? 6 : -1); x.scale(c ? 1.15 : .95, c ? 1.15 : .95); if (b.ready) put(x, b, 0); } x.restore();
    }
  }
  function drawSweep(x, i, p, t) { // sạp bị bão nhấc bay; true: vẫn còn đứng, chưa tới lượt bay
    const w = sweep[i]; if (!w) return false; if (!w.t) { if (act.some(a => a && a.q.length)) return true; w.t = t + 500 + w.n * 280; } const k = (t - w.t) / 1050; if (k < 0) { x.translate(Math.sin(t / 22) * 1.8, 0); return true; } if (k >= 1) { sweep[i] = null; return false; }
    w.k = k; return false;
  }
  function drawFly(x, t) { sweep.forEach((w, i) => { if (!w || !w.t || t < w.t) return; const k = clamp((t - w.t) / 1050, 0, 1), p = stallAt(i), e = k * k; x.save(); x.translate(p.x + Math.sin(k * 9) * 26 * k + e * 60, p.y - 24 - e * 230); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineCap = 'round'; for (let j = 0; j < 4; j++) { x.globalAlpha = (1 - k) * .9; x.lineWidth = 4 - j * .6; x.beginPath(); x.ellipse(0, 26 + j * 13, 46 - j * 9, 11 - j * 2, 0, t / 70 + j, t / 70 + j + 4); x.stroke(); } x.globalAlpha = clamp((1 - k) * 2.4, 0, 1); x.rotate(k * 5.2); x.scale(1 - k * .45, 1 - k * .45); x.translate(0, 26); put(x, w.b, 1); x.restore(); }); }
  const PB = [-37, -78, 74, 84], partC = {};
  function parts(k) { const c = partC[k]; if (c && c.res === res) return c.r; const p = A.parts(k), r = {}; partC[k] = { res, r }; for (const n in p) r[n] = p[n] ? bake('ch:' + k + n, PB, p[n], Math.min(res, 3.5)) : null; return r; }

  // ---------- trời và biển ----------
  const cloud = (() => { const c = document.createElement('canvas'); c.width = 420; c.height = 220; const x = c.getContext('2d'); for (let i = 0; i < 9; i++) { const cx = 90 + rnd(i + 20) * 240, cy = 80 + rnd(i + 40) * 60, r = 46 + rnd(i + 60) * 44, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(20,18,48,.5)'); g.addColorStop(1, 'rgba(20,18,48,0)'); x.fillStyle = g; x.fillRect(0, 0, 420, 220); } return c; })();
  function sea(x, t) {
    const w = wNow, g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, A.mix('#3aa7ad', '#40517c', w)); g.addColorStop(.55, A.mix('#23808f', '#2a3560', w)); g.addColorStop(1, A.mix('#155a70', '#191f42', w));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save(); x.scale(cam.s, cam.s); x.translate(-cam.x, -cam.y); x.lineCap = 'round';
    const X0 = Math.floor(cam.x / 118) - 1, X1 = Math.ceil((cam.x + W / cam.s) / 118) + 1, Y0 = Math.floor(cam.y / 40) - 1, Y1 = Math.ceil((cam.y + H / cam.s) / 40) + 1, amp = 1 + w * 1.6;
    for (let j = Y0; j <= Y1; j++) for (let i = X0; i <= X1; i++) {
      const q = i * 53 + j * 197, k = rnd(q), ph = t / (1500 - w * 700) + k * 9, a = (.16 + .2 * k) * (.55 + .45 * Math.sin(ph)), xx = i * 118 + k * 70 + Math.sin(ph) * 7, yy = j * 40 + rnd(q + 1) * 22; if (a < .05) continue;
      x.strokeStyle = `rgba(214,250,246,${a})`; x.lineWidth = 2 + k; x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + 9, yy - 6 * amp, xx + 18, yy); if (k > .4) x.quadraticCurveTo(xx + 27, yy - 6 * amp, xx + 36, yy); x.stroke();
    }
    x.restore();
  }
  function surf(x, t) { // bọt sóng vỗ quanh đảo
    for (let k = 0; k < 2; k++) { const u = calm ? .3 + k * .4 : (t / 3600 + k * .5) % 1; coastPath(x, 3 + (1 - u) * 24, 21, 2.4, t / 700 + k * 3); x.lineWidth = 2.4 + u * 3.4; x.strokeStyle = `rgba(255,255,255,${(.62 - .34 * wNow) * Math.sin(u * Math.PI)})`; x.stroke(); }
    coastPath(x, 1.6, 22, 1.4, t / 500); x.lineWidth = 4; x.strokeStyle = `rgba(255,255,255,${.8 - .35 * wNow})`; x.stroke();
  }
  function sky(x, t) {
    const w = wNow;
    { // đèn lên khi trời tối
      if (w > .3) { x.save(); x.globalCompositeOperation = 'lighter'; x.scale(cam.s, cam.s); x.translate(-cam.x, -cam.y); const gl = (gx, gy, r, a) => { const f = 1 + (calm ? 0 : Math.sin(t / 130 + gx) * .05), g = x.createRadialGradient(gx, gy, 0, gx, gy, r * f); g.addColorStop(0, `rgba(255,190,90,${a})`); g.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = g; x.fillRect(gx - r * 1.1, gy - r * 1.1, r * 2.2, r * 2.2); }; const k = clamp((w - .3) / .5, 0, 1); DECOR.forEach(d => { if (d[0] === 'lamp') gl(d[1] + 5, d[2] - 34, 74, .5 * k); }); STALLS.forEach((s, i) => { if (S && S.st[i].cr > 0) { const p = stallAt(i); gl(p.x, p.y - 26, 50, .3 * k); } }); MKS.forEach(m => gl(m.x, m.y - 26, 96, .34 * k)); x.restore(); }
    }
    x.save(); x.scale(cam.s, cam.s); x.translate(-cam.x, -cam.y); x.globalAlpha = .16 + w * .26; // bóng mây trôi
    for (let i = 0; i < (q3 ? 4 : 2); i++) { const sp = VW + 900, cx = ((t / (52 - w * 26) + i * sp / 4 + rnd(i) * 200) % sp) - 640, cy = -60 + rnd(i + 7) * (VH - 80), sc = 1.1 + rnd(i + 3) * .7; x.drawImage(cloud, cx, cy, 420 * sc, 220 * sc); } x.restore();
    if (w > .42 && !calm) { const n = Math.round((w - .42) * [90, 260, 420][q3] * Math.min(1, W / 1200)); x.lineWidth = 1.5; x.strokeStyle = 'rgba(214,232,255,.5)'; x.beginPath(); for (let i = 0; i < n; i++) { const v = .8 + rnd(i) * .5, yy = (rnd(i + 200) * 1.2 + t / 760 * v) % 1.2 * H - H * .1, xx = (rnd(i + 500) * 1.2 - (yy / H) * .16) * W, l = 13 + rnd(i + 800) * 14; x.moveTo(xx, yy); x.lineTo(xx - l * .26, yy + l); } x.stroke(); }
    if (w > .8 && !calm) { if (flash <= 0 && Math.random() < .0022) flash = 1; if (flash > 0) { x.fillStyle = `rgba(226,234,255,${flash * .4})`; x.fillRect(0, 0, W, H); flash -= .07; } }
  }

  // Mất Điện: màn tối, chỉ sáng quanh người và ô chọn được
  function toi(x) {
    demN = calm ? dem : lerp(demN, dem, .05); if (demN < .02) { demN = dem ? demN : 0; return; } const k = 4, w = Math.max(1, Math.ceil(W / k)), h = Math.max(1, Math.ceil(H / k)); if (!demC) demC = document.createElement('canvas'); if (demC.width !== w || demC.height !== h) { demC.width = w; demC.height = h; }
    const c = demC.getContext('2d'), z = cam.s / k; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.fillStyle = `rgba(9,13,44,${.68 * demN})`; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; c.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
    const den = (X, Y, r, a) => { const g = c.createRadialGradient(X, Y, r * .2, X, Y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X - r, Y - r, r * 2, r * 2); };
    act.forEach((a, i) => { if (a && !a.hid) den(a.x, a.y - 20, i === o.me || i === S.cur ? 150 : 74, i === o.me || i === S.cur ? 1 : .8); }); for (const n of [...hl, ...pk]) den(px(N[n].c), py(N[n].r), 64, .9); hlS.forEach(i => { const p = stallAt(i); den(p.x, p.y - 26, 70, .9); });
    STALLS.forEach((s, i) => { if (S.st[i].cr > 0) { const p = stallAt(i); den(p.x, p.y - 20, 54, .3); } }); // sạp còn hàng vẫn đọc được tên
    x.save(); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(demC, 0, 0, w * k, h * k); x.restore();
  }

  // ---------- một khung hình ----------
  const stLast = [], wreck = [];
  function paint(t = performance.now()) {
    const dt = Math.min(60, t - last); last = t; if (S && geo !== myGeo) return; wNow = calm ? weather : lerp(wNow, weather, .02); DARK = Math.round(clamp(wNow, 0, 1) * 9);
    if (goal) { // giữ tâm nhìn đi thẳng trong lúc phóng
      const mx = W / 2, my = H / 2, a = [cam.x + mx / cam.s, cam.y + my / cam.s], b = [goal.x + mx / goal.s, goal.y + my / goal.s], s = lerp(cam.s, goal.s, .13), cx = lerp(a[0], b[0], .13), cy = lerp(a[1], b[1], .13);
      cam = { s, x: cx - mx / s, y: cy - my / s }; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < .6 && Math.abs(s - goal.s) < .003) { cam = goal; goal = null; } sync(); }
    const lk = (S ? S.st.map(q => q.dead ? 'x' : q.cr ? 1 : 0).join('') : '') + '@' + geo + Math.min(res, 3.2) + q3 + lod + (document.fonts.status) + nIcon;
    if (lk !== landKey && !o.sea) { landKey = lk; drawLand(); }
    const x = ctx; x.setTransform(dpr, 0, 0, dpr, 0, 0); sea(x, t); if (o.sea) return sky(x, t); // phòng chờ: chỉ có biển và trời
    x.save(); x.scale(cam.s, cam.s); x.translate(-cam.x, -cam.y); x.lineJoin = 'round';
    const lq = Math.min(12, DARK + (hl.size || hlS.size ? 3 : 0)), lk2 = landKey + lq; if (lq && lk2 !== landTK) { landT = shade(land, landT, lq); landTK = lk2; } // đang chọn ô thì nền dịu xuống
    x.drawImage(lq ? landT : land, LB[0], LB[1], LB[2], LB[3]); // đảo
    surfUnder(x, t); if (S) drawZone(x, t);
    BOATS.forEach(([k, bx, by, s, f], i) => { const [vb, fn] = DEF[k], b = bake(k, vb, fn, res), u = calm ? 0 : t / 900 + i * 1.7; x.save(); x.translate(bx, by + Math.sin(u) * 2.6); x.rotate(Math.sin(u * .8) * .035 * (1 + wNow)); x.scale(f * s, s); put(x, b); x.restore(); });
    // ô đang chọn được: nhô lên, viền cam nhấp nháy
    const pu = calm ? .6 : .5 + .5 * Math.sin(t / 240);
    if (S) { for (const n of pk) if (!hl.has(n)) { x.save(); x.translate(px(N[n].c), py(N[n].r)); x.scale(1, SQ); slab(x, TW + 6, TH + 6, 16); x.setLineDash([9, 7]); x.lineDashOffset = -t / 60; x.lineWidth = 4.4; x.strokeStyle = '#fff'; x.stroke(); x.restore(); } for (const n of [...hl].sort((a, b) => N[a].r - N[b].r)) drawTile(x, n, 3 + pu * 3, pu); }
    if (S) drawPath(x, t);
    // đồ vật + nhân vật xếp theo y
    const items = [];
    DECOR.forEach(([k, dx, dy, s], i) => items.push([dy, () => { const [vb, fn] = DEF[k], b = bake(k, vb, fn, res); x.save(); x.translate(dx, dy); if (k === 'palm' && !calm) x.transform(1, 0, Math.sin(t / 900 + i) * (.018 + wNow * .07) - wNow * .06, 1, 0, 0); x.scale(i % 2 ? -s : s, s); put(x, b); x.restore(); }]));
    if (S) {
      STALLS.forEach((s, i) => { const p = stallAt(i), st = S.st[i]; items.push([p.y, () => {
        const b = bake(`s:${geo}${i}:${st.dead ? 'x' : st.cr}:${fv}`, A.STALL_VB, () => A.stall(s[0], s[1], st, p.flip), res, st.dead ? null : c => { c.font = '400 14.6px Lalezar,"Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = st.cr ? '#4a2416' : '#8a8073'; const mw = c.measureText(s[0]).width, k = Math.min(1, 66 / mw); c.save(); c.translate(0, -6.2); c.scale(k, 1); c.fillText(s[0], 0, 0); c.restore(); });
        if (b.ready && !st.dead) { stLast[i] = b; gan.set('S' + geo + i, b); } else if (b.ready) wreck[i] = b; x.save(); x.translate(p.x, p.y); if (drawSweep(x, i, p, t)) { put(x, sweep[i].b, 1); x.restore(); return; } if (hlS.has(i)) { const q = 1.04 + pu * .04; x.scale(q, q); x.shadowColor = '#ff7a3d'; x.shadowBlur = 26 * cam.s; } const bb = b.ready ? b : (st.dead ? wreck[i] || stLast[i] : stLast[i]) || gan.get(b.key) || gan.get('S' + geo + i); if (bb) put(x, bb, hlS.has(i) ? 0 : 1); x.restore();
      }]); });
      MKS.forEach(MK => items.push([MK.y, () => { const b = bake('market' + fv, A.MARKET_VB, A.market, res, c => { c.font = '400 15.5px Lalezar,"Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe9a8'; c.fillText('Chợ Đầu Mối', 0, -38.4); }); x.save(); x.translate(MK.x, MK.y); x.scale(MK.s, MK.s); put(x, b); x.restore(); }]));
      (S.gr || []).forEach(g => items.push([py(N[g.n].r) + 2, () => drawGround(g, x, t)]));
      if (!S.noTent) items.push([TN.y - 1, () => { x.save(); x.translate(TN.x, TN.y); x.scale(TN.s, TN.s); put(x, bake('tentB', A.TENT_VB, A.tentBack, res)); put(x, bake('tentF', A.TENT_VB, A.tentFront, res)); x.restore(); }]);
      act.forEach((a, i) => { if (a) items.push([a.y + (i === S.cur ? .5 : 0), () => drawActor(x, i, a, t, dt)]); });
    }
    items.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
    if (S) { toi(x); drawTags(x, t); drawMore(x); drawMarks(x, t); drawFly(x, t); drawMine(x, t); drawTag(x, t); drawFx(x, t); drawEmo(x, t); drawPops(x, t); }
    x.restore(); sky(x, t);
  }
  // bọt sóng: chỉ vẽ phần nằm ngoài đảo (cắt bằng luật chẵn lẻ)
  function surfUnder(x, t) { x.save(); const big = new Path2D(); big.rect(-600, -500, VW + 1200, VH + 1000); coastClip(x, big); surf(x, t); x.restore(); }
  function coastClip(x, big) { const p = new Path2D(); const rec = { beginPath() { }, moveTo: (a, b) => p.moveTo(a, b), quadraticCurveTo: (...a) => p.quadraticCurveTo(...a), closePath: () => p.closePath() }; if (!coastClip.p) { coastPath(rec, 1, 0); const q = new Path2D(p); coastClip.p = p; const p2 = new Path2D(); const r2 = { beginPath() { }, moveTo: (a, b) => p2.moveTo(a, b), quadraticCurveTo: (...a) => p2.quadraticCurveTo(...a), closePath: () => p2.closePath() }; coastPath(r2, .6, 21); coastClip.p2 = p2; } const a = new Path2D(big); a.addPath(coastClip.p); x.clip(a, 'evenodd'); const b = new Path2D(big); b.addPath(coastClip.p2); x.clip(b, 'evenodd'); }

  // ---------- vùng bấm ----------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function hits() {
    let h = ''; const P = place(S);
    STALLS.forEach((s, i) => { const p = stallAt(i), on = hlS.has(i), st = S.st[i]; h += `<rect class="hs${on ? ' on' : ''}" data-s="${i}" data-tip="${esc('Sạp ' + s[0])}|${st.dead ? 'Đã bị bão cuốn.' : `Còn ${st.cr} thùng.`}" x="${p.x - 40}" y="${p.y - 62}" width="80" height="64" rx="8"${on ? ` tabindex="0" role="button" aria-label="${esc('Sạp ' + s[0])}, còn ${st.cr} thùng"` : ''}/>`; });
    N.forEach(n => { const on = hl.has(n.id), nm = G.nodeName(n.id), d = n.t === 'sap' ? `Dừng ở đây để lấy 1 thùng. Sạp còn ${S.st[n.st].cr} thùng.` : TT[n.t][1] || 'Không có gì đặc biệt.'; h += `<rect class="hn${on ? ' on' : ''}" data-n="${n.id}" data-tip="${esc(nm)}|${esc(d)}" x="${px(n.c) - 34}" y="${py(n.r) - 24}" width="68" height="54" rx="12"${on ? ` tabindex="0" role="button" aria-label="${esc(nm)}"` : ''}/>`; });
    S.players.forEach(p => { const g = P[p.i]; if (g && !g.hid) h += `<rect class="hp${pick.has(p.i) ? ' on' : ''}" data-p="${p.i}" x="${g.x - 15}" y="${g.y - 52}" width="30" height="54" rx="12"${pick.has(p.i) ? ` tabindex="0" role="button" aria-label="Chọn ${esc(p.name)}"` : ''}/>`; });
    if (svg._h !== h) { svg.innerHTML = h; svg._h = h; }
  }

  const spots = () => [...[...hl].map(n => px(N[n].c)), ...[...hlS].map(i => stallAt(i).x), ...[...pick].map(i => act[i] ? act[i].x : 0)];
  function off() { const o = { l: 0, r: 0 }; if (!zoomed() || goal) return o; const f = safe(), a = cam.x + f.x / cam.s, b = cam.x + (f.x + f.w) / cam.s; spots().forEach(x => { if (x < a + 6) o.l++; else if (x > b - 6) o.r++; }); return o; }
  function shift(d) { const f = safe(), a = cam.x + f.x / cam.s, b = a + f.w / cam.s, out = spots().filter(x => d < 0 ? x < a + 6 : x > b - 6); if (!out.length) return; const t = d < 0 ? Math.max(...out) - 60 : Math.min(...out) + 60, x = cam.x + (d < 0 ? Math.min(t - a, -f.w / cam.s * .55) : Math.max(t - b, f.w / cam.s * .55)), c = bound({ s: cam.s, x, y: cam.y }); if (calm) { cam = c; sync(); } else goal = c; }
  // bản đồ nhỏ: sạp còn hàng, người chơi, ô chọn được và khung đang nhìn; chạm hoặc kéo để dời
  const mc = o.mini, MX = 14, MY = 12; let MW = VW - 28, MH = VH - 40, fr = 0;
  function mini() {
    if (!mc || !S || !mc.offsetWidth) return; MW = VW - 28; MH = VH - 40; const w = mc.clientWidth, h = mc.clientHeight; if (mc.width !== w * 2) { mc.width = w * 2; mc.height = h * 2; }
    const x = mc.getContext('2d'), k = Math.min(w * 2 / MW, h * 2 / MH); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w * 2, h * 2); x.setTransform(k, 0, 0, k, (w * 2 - MW * k) / 2 - MX * k, (h * 2 - MH * k) / 2 - MY * k);
    coastPath(x, 0, 0); x.fillStyle = '#ecd29a'; x.fill(); x.strokeStyle = '#b98c50'; x.lineWidth = 30; x.lineCap = 'round'; x.beginPath(); N.forEach(n => n.adj.forEach(v => { if (v > n.id) { x.moveTo(px(n.c), py(n.r)); x.lineTo(px(N[v].c), py(N[v].r)); } })); x.stroke();
    STALLS.forEach((s, i) => { if (S.st[i].cr > 0 && !S.st[i].dead) { const p = stallAt(i); x.fillStyle = hlS.has(i) ? '#ff7a3d' : s[1]; x.fillRect(p.x - 26, p.y - 42, 52, 36); } });
    x.fillStyle = '#ff7a3d'; hl.forEach(n => x.fillRect(px(N[n].c) - 34, py(N[n].r) - 24, 68, 48));
    if (S.z) for (const [q, c, a] of [[S.z.k, '#4a3a90', .6], [S.z.warn > S.z.k ? S.z.warn : -1, '#ff6028', .35]]) if (q > 0) { x.save(); x.globalAlpha = a; x.fillStyle = c; x.beginPath(); x.rect(MX, MY, MW, MH); const z = zoneRect(G.MAP.SAFE[q]); if (z) x.rect(...z); x.fill('evenodd'); x.restore(); }
    act.forEach((a, i) => { if (!a) return; const me = i === S.cur, mi = i === o.me; if (S.players.length > 12 && !me && !mi) { x.beginPath(); x.arc(a.x, a.y - 14, 20, 0, TAU); x.fillStyle = S.teams ? G.TEAMS[S.players[i].team].c : '#fff'; x.fill(); x.lineWidth = 6; x.strokeStyle = A.INK; x.stroke(); return; } x.beginPath(); x.arc(a.x, a.y - 14, me || mi ? 34 : 24, 0, TAU); x.fillStyle = (A.CH[a.look] || A.CH.gio).fur; x.fill(); x.lineWidth = me ? 13 : 8; x.strokeStyle = me ? '#ff5a1c' : mi ? '#1f86e8' : A.INK; x.stroke(); });
    const f = safe(); x.lineWidth = 15; x.strokeStyle = '#fff'; x.beginPath(); const vx = Math.max(MX + 8, cam.x + f.x / cam.s), vy = Math.max(MY + 8, cam.y + f.y / cam.s); x.roundRect(vx, vy, Math.min(MX + MW - 8, cam.x + (f.x + f.w) / cam.s) - vx, Math.min(MY + MH - 8, cam.y + (f.y + f.h) / cam.s) - vy, 20); x.stroke();
  }
  if (mc) { const go = e => { const r = mc.getBoundingClientRect(), k = Math.min(r.width / MW, r.height / MH); panTo(MX + (e.clientX - r.left - (r.width - MW * k) / 2) / k, MY + (e.clientY - r.top - (r.height - MH * k) / 2) / k); }; mc.addEventListener('pointerdown', e => { mc.setPointerCapture(e.pointerId); go(e); }); mc.addEventListener('pointermove', e => { if (e.buttons) go(e); }); }

  // màn cảm ứng: lúc không có gì chuyển động thì vẽ 30 hình/giây cho đỡ nóng máy và tốn pin
  const eco = matchMedia('(pointer:coarse)').matches;
  const loop = t => { raf = requestAnimationFrame(loop); if (document.hidden) return; fr++; if (eco && fr % 2 && !goal && !pops.length && !emo.length && !fxs.length && !sweep.some(Boolean) && t - roll.t > 1000 && !act.some(a => a && a.q.length)) return; const p0 = performance.now(); paint(t); if (fr % 6 < 2) mini(); slow = slow * .95 + (performance.now() - p0) * .05; if (o.auto !== false && q3 > 0 && fr > 240 && slow > 15) { q3--; slow = 0; fr = 0; resize(); if (o.onQuality) o.onQuality(q3); } };
  return {
    emo(i, k) { if (act[i] && A.EMO[k]) { emo = emo.filter(e => e.i !== i); emo.push({ i, k, t: 0 }); } },
    fx(k, i, d = 1100, c) { if (!calm) fxs.push({ k, i, d, c, wait: k === 'no' }); },
    reset() { S = null; act.length = 0; pops = []; emo = []; fxs = []; sweep = []; stLast.length = wreck.length = 0; dead0 = null; ottK = melK = 0; mvK = -1; gNew = new Map(); roll = { k: '', t: -1e9, v: 1, i: -1 }; landKey = ''; fk = ''; },
    quality(q, auto) { o.auto = auto; if (q !== q3) { q3 = q; resize(); } }, get q() { return q3; },
    pop(i, s, c, ic, d = 1900) { if (act[i]) pops.push({ i, s, c, ic, d, t: 0 }); }, // chữ nổi trên đầu người i
    view, resize, zoom, follow, paint, off, shift, start() { if (!raf) raf = requestAnimationFrame(loop); }, stop() { cancelAnimationFrame(raf); raf = 0; },
    toScreen: (x, y) => [(x - cam.x) * cam.s, (y - cam.y) * cam.s], where: i => act[i] ? [(act[i].x - cam.x) * cam.s, (act[i].y - cam.y) * cam.s] : null,
    rect: () => ({ x: -cam.x * cam.s, y: -cam.y * cam.s, w: VW * cam.s, h: VH * cam.s, s: cam.s, fit: fitS }), setWeather: w => { weather = w; }, busy: () => act.some(a => a && a.q.length),
  };
}
