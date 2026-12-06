// Chạy Bão — luật chơi dùng chung cho server và trình duyệt.
// Mọi hàm xuất ra nhận state s; bên trong dùng biến S tạm (JS đơn luồng nên an toàn).

export const C = 72, M = 48, GW = 13, GH = 9, VW = M * 2 + GW * C, VH = M * 2 + GH * C;
export const X = c => M + c * C + C / 2, Y = r => M + r * C + C / 2;
const rnd = n => Math.floor(Math.random() * n);
const d6 = () => 1 + rnd(6);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const WIN_MS = 9000;
// mã phòng tự do: chữ (có dấu cũng được), số, - và _, tối đa 16 ký tự; dấu cách thành -
export const roomCode = x => String(x || '').normalize('NFC').trim().replace(/\s+/g, '-').toUpperCase().replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 16);
export const TURN_MS = 30000; // mỗi lần tới lượt quyết định: quá 30 giây thì máy làm thay bước đó
// nhịp chơi (ms): máy nghĩ trước mỗi việc, trước khi chọn/phản ứng, mỗi ô khi quân đi
export const HOLD_MS = 5000; // sau khi đổ xí ngầu: chờ để người khác kịp dùng bài (Đóng Cửa, Khoá Chân…) rồi mới được đi
export const PACE = { act: 1600, quick: 1150, step: 300 };

// tên, màu, ô nhà, các lối vào, số thùng, sạp đồ ăn?
// Số lượng theo bộ gốc: 20 sạp, 32 thùng, 27 lối vào.
// 11 sạp đồ ăn 1 thùng (7 sạp 2 lối, 4 sạp 1 lối); 9 sạp đồ dùng 1 lối (6 sạp 2 thùng, 3 sạp 3 thùng).
export const STALLS = [
  ['Muối Biển', '#4f8aa3', [1, 1], [[1, 0], [0, 1]], 1, 1],
  ['Trà', '#4c8a3e', [7, 1], [[7, 0], [8, 1]], 1, 1],
  ['Mứt Gừng', '#c98316', [11, 1], [[11, 0], [12, 1]], 1, 1],
  ['Nước Mắm', '#a2562b', [1, 7], [[0, 7], [1, 8]], 1, 1],
  ['Mực Nướng', '#d9480f', [3, 7], [[4, 7], [3, 8]], 1, 1],
  ['Bánh Đa', '#c97a45', [7, 7], [[8, 7], [7, 8]], 1, 1],
  ['Chè', '#b5579a', [11, 7], [[12, 7], [11, 8]], 1, 1],
  ['Xôi Gấc', '#c2255c', [1, 3], [[0, 3]], 1, 1],
  ['Kẹo Lạc', '#a07818', [11, 3], [[12, 3]], 1, 1],
  ['Dừa Tươi', '#5c940d', [5, 7], [[5, 8]], 1, 1],
  ['Sữa Đậu', '#8d7a5a', [1, 5], [[0, 5]], 1, 1],
  ['Ngư Cụ', '#2b6cb0', [3, 1], [[3, 0]], 2, 0],
  ['Gốm Sứ', '#3f55a8', [5, 1], [[5, 0]], 2, 0],
  ['Dây Thừng', '#6d5bd0', [9, 1], [[9, 0]], 2, 0],
  ['Mây Tre', '#957033', [3, 3], [[3, 4]], 2, 0],
  ['Nón Lá', '#7a8f2a', [7, 3], [[8, 3]], 2, 0],
  ['Áo Phao', '#0b7285', [9, 7], [[9, 8]], 2, 0],
  ['Đèn Dầu', '#b98a00', [5, 3], [[4, 3]], 3, 0],
  ['Ô Dù', '#c8423b', [9, 3], [[9, 4]], 3, 0],
  ['Nến', '#d9607a', [3, 5], [[4, 5]], 3, 0]];
export const SPEC = {
  '0,0': 'start', '12,0': 'pha', '12,8': 'pha', '0,8': 'pha', '4,4': 'pha', '6,0': 'loc', '6,8': 'loc',
  '10,0': 'cay', '12,6': 'cay', '2,8': 'cay', '0,6': 'mat', '2,4': 'mat', '10,8': 'mat',
  '2,0': 'them', '8,2': 'them', '0,4': 'them', '10,4': 'them', '4,1': 'bot', '8,5': 'bot', '11,4': 'bot',
  '8,0': 'hoi', '5,4': 'hoi', '12,4': 'hoi', '0,2': 'ngap', '4,6': 'ngap', '7,4': 'ngap', '12,5': 'cua', '6,4': 'cho'};
export const FERRY = { '12,0': 'Mũi Đá', '12,8': 'Cầu Tre', '0,8': 'Bãi Cát', '4,4': 'Ngã Tư' };
export const MARKET = [6, 5], TENT = [10, 5];
// tên, mô tả, màu, chữ trên ô ("|" xuống dòng), nhóm
export const TT = {
  trong: ['Ô trống', '', '#f8ebc9', '', ''],
  start: ['Xuất phát', 'Nơi mọi người bắt đầu.', '#ffffff', 'Bắt đầu', ''],
  loc: ['Lốc Xoáy', 'Đổ xí ngầu, ra bao nhiêu thì bốc bấy nhiêu lá Bão.', '#5b3f99', 'Lốc|xoáy', 'xau'],
  cay: ['Cây Đổ', 'Bị đưa vào Lều Trú Ẩn.', '#6b4226', 'Vào|lều', 'xau'],
  mat: ['Rơi Hàng', 'Mất 1 thùng, thùng bị huỷ.', '#c62f2f', '−1|thùng', 'xau'],
  them: ['Nhặt Được', 'Bốc 1 vật phẩm.', '#23864f', '+1 lá', 'tot'],
  bot: ['Gió Cuốn', 'Bỏ 1 vật phẩm.', '#d06420', '−1 lá', 'xau'],
  hoi: ['Trạm Nghỉ', 'Hồi lại kỹ năng.', '#1f9e7a', 'Hồi|kỹ năng', 'tot'],
  ngap: ['Ngập Nước', 'Lượt sau không được di chuyển.', '#9e2a52', 'Mất|lượt', 'xau'],
  pha: ['Bến Phà', 'Được sang một Bến Phà khác.', '#1f6fb2', 'Bến|phà', 'di'],
  cua: ['Cửa Lều', 'Ra khỏi Lều Trú Ẩn thì đứng ở đây.', '#7a6a55', 'Cửa|lều', ''],
  cho: ['Chợ Đầu Mối', 'Lấy 1 thùng của sạp bất kỳ.', '#e2552b', 'Chợ', 'tot'],
  sap: ['Trước sạp', 'Lấy 1 thùng của sạp này.', '', '+1|thùng', 'tot']};
export const EVENT_TILES = ['loc', 'cay', 'mat', 'them', 'bot', 'hoi', 'ngap', 'pha'];
export const LOOKS = {
  gio: { n: 'Tí Gió', c: '#2f9e57' }, soc: { n: 'Bé Sóc', c: '#ee8a1f' }, meo: { n: 'Cô Mèo', c: '#8a59c4' },
  rua: { n: 'Ông Rùa', c: '#169c98' }, cu: { n: 'Chị Cú', c: '#2e67d1' }, gau: { n: 'Anh Gấu', c: '#d6403a' }};
export const LK = Object.keys(LOOKS);
// màu đội: c = màu cờ/nền, k = màu chữ trên nền sáng, fg = màu chữ trên nền c
export const TEAMS = { 1: { n: 'Đỏ', c: '#e0443a', k: '#a8231b', fg: '#fff' }, 2: { n: 'Xanh', c: '#2b6fd6', k: '#1a4b9c', fg: '#fff' }, 3: { n: 'Vàng', c: '#f2b51c', k: '#8a5a00', fg: '#3d2a00' } };
export const teamName = t => 'Đội ' + (TEAMS[t] ? TEAMS[t].n : t);

// ---------- bản đồ ----------
export const N = [], at = {};
const add = (c, r) => { const k = c + ',' + r; if (at[k] != null) return; at[k] = N.length; N.push({ id: N.length, c, r, t: SPEC[k] || 'trong', st: -1, k }); };
for (const r of [0, 4, 8]) for (let c = 0; c < GW; c++) add(c, r);
for (const c of [0, 4, 8, 12]) for (let r = 1; r < GH - 1; r++) if (r % 4) add(c, r);
export const ENTRIES = STALLS.map((s, i) => s[3].map(e => { const n = N[at[e.join(',')]]; n.t = 'sap'; n.st = i; return n.id; }));
N.forEach(n => n.adj = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => at[(n.c + a) + ',' + (n.r + b)]).filter(v => v != null));
export const START = at['0,0'], CUA = at['12,5'];
export const FER = N.filter(n => n.t === 'pha').map(n => n.id);
export const nodeName = n => { const d = N[n]; return d.t === 'sap' ? 'Trước sạp ' + STALLS[d.st][0] : d.t === 'pha' ? 'Bến ' + FERRY[d.k] : TT[d.t][0]; };

export function reach(start, k) {
  let cur = new Map([[start + '|-1', [start]]]);
  for (let s = 0; s < k; s++) {
    const nx = new Map();
    for (const [key, path] of cur) {
      const [u, pr] = key.split('|').map(Number);
      for (const v of N[u].adj) if (v !== pr) { const kk = v + '|' + u; if (!nx.has(kk)) nx.set(kk, path.concat(v)); }
    }
    cur = nx;
  }
  const res = new Map();
  for (const [key, path] of cur) { const n = +key.split('|')[0]; if (!res.has(n)) res.set(n, path); }
  return res;
}
function dist(from, ok) {
  if (!N[from]) return 99; // đang ở trong Lều
  const seen = new Set([from]); let q = [from], d = 0;
  while (q.length) { if (q.some(ok)) return d; const nq = []; for (const u of q) for (const v of N[u].adj) if (!seen.has(v)) { seen.add(v); nq.push(v); } q = nq; d++; }
  return 99;
}

// ---------- state helpers ----------
let S = null, FB = [];
const P = () => S.players[S.cur];
const PL = i => S.players[i];
const alive = () => S.players.filter(q => !q.out);
const others = p => S.players.filter(q => q !== p && !q.out);
const onB = q => !q.out && !q.sh && q.pos >= 0;
const log = m => { S.logN = (S.logN || 0) + 1; S.log.unshift(m); if (S.log.length > 150) S.log.length = 150; };
const left = () => S.st.reduce((a, s) => a + s.cr, 0);
const lastOk = () => S.last >= 0 && !S.st[S.last].dead && S.st[S.last].cr > 0;
const plabel = q => `${q.name} (${q.cr} thùng, ${q.hand.length} lá)`;
// thống kê sau ván: mỗi người một bảng đếm q.ss (ván cũ chưa có thì tạo khi cần)
const bump = (q, k, n = 1) => { if (!q || !n) return; const t = q.ss || (q.ss = {}); t[k] = (t[k] || 0) + n; if (q.cr > (t.top || 0)) t.top = q.cr; };
function drawItem() { if (!S.item.length) { S.item = shuffle(S.disc); S.disc = []; } const c = S.item.shift() || null; if (c && S.reveal) S.reveal = null; return c; }
function give(p, n) { let g = 0; for (let i = 0; i < n; i++) { const c = drawItem(); if (c) { p.hand.push(c); g++; } } bump(p, 'drawn', g); if (p.hand.length > 6) S.queue.unshift({ t: 'limit', seat: p.i }); return g; }
function setDie(v) { S.dice = [v]; S.steps = v + S.bonus; }
// dịch chuyển tức thời; người trong Lều chỉ ra được bằng escapeTo
function teleport(q, n) {
  if (q.out || !N[n]) return false;
  if (q.sh) { log(`${q.name} đang ở trong Lều, không di chuyển được.`); return false; }
  q.pos = n; S.mv = { k: S.mv.k + 1, who: q.i, path: [n] }; return true;
}
function toShelter(q) { if (q.sh || q.out) return; q.sh = true; q.pos = -1; bump(q, 'shelter'); log(`${q.name} bị đưa vào Lều Trú Ẩn.`); if (q.i === S.cur && ['roll', 'move', 'rolling'].includes(S.phase)) S.phase = 'after'; }
function escapeTo(q, n) { q.sh = false; q.pos = n; S.mv = { k: S.mv.k + 1, who: q.i, path: [n] }; log(`${q.name} ra khỏi Lều.`); if (q.i === S.cur && ['shelter', 'shrolling'].includes(S.phase)) S.phase = 'roll'; }
function freeze(q) {
  if (q.i === S.cur && !S.moved && ['roll', 'move', 'rolling', 'shelter', 'shrolling'].includes(S.phase)) { q.noMove = true; if (['roll', 'move', 'shelter'].includes(S.phase)) S.phase = 'after'; log(`${q.name} không được di chuyển lượt này.`); }
  else { q.stop = 1; log(`${q.name} sẽ không được di chuyển ở lượt tới.`); }
}
function loseCrate(q, why, to) {
  if (q.cr <= 0) return false;
  q.cr--; bump(q, 'lost'); if (to) { to.cr++; bump(to, 'stole'); log(`${to.name} lấy 1 thùng của ${q.name}.`); } else log(`${q.name} mất 1 thùng (${why}).`);
  return true;
}
function takeFrom(p, i, quiet) {
  const s = S.st[i];
  if (p.noTake) { log(`${p.name} đang bị Đóng Cửa, không lấy được thùng ở sạp.`); return; }
  if (s.dead || s.cr <= 0) { if (!quiet) log(`Sạp ${STALLS[i][0]} không còn hàng.`); return; }
  const had = s.cr; s.cr--; p.cr++; S.last = i; bump(p, 'take');
  log(`${p.name} lấy 1 thùng ở sạp ${STALLS[i][0]}.`);
  if (S.final) { S.over = { win: p.i, final: true }; S.phase = 'over'; S.t1 = Date.now(); S.queue = []; S.choice = null; S.win = null; log(`${p.name} lấy được thùng cuối và thắng chung kết!`); return; }
  S.queue.unshift({ t: 'win', type: 'take', data: { seat: p.i, stall: i, had } });
}
function stormDraw() {
  if (!S.storm.length) return;
  const i = S.storm.shift(), s = S.st[i], lost = s.cr; s.cr = 0; s.dead = true; FB.push(i); S.swept = (S.swept || 0) + lost;
  log(`Bão cuốn sạp ${STALLS[i][0]}${lost ? `, mất ${lost} thùng` : ''}.`);
  S.players.forEach(q => { if (!q.out && !q.sh && ENTRIES[i].includes(q.pos)) loseCrate(q, 'đứng trước sạp bị bão'); });
}

// ---------- lá vật phẩm & kỹ năng ----------
const beforeMove = p => S.phase === 'roll' && !p.noMove && !p.sh;
const NP = (key, prompt, f) => ({ key, kind: 'player', prompt, f });
const tOther = (p, q) => q !== p && !q.out;
const hasCards = (p, q) => q !== p && !q.out && q.hand.length > 0;
const hasCr = (p, q) => q !== p && !q.out && q.cr > 0;
const immune = (pl, q) => { if (pl.imm.includes(q.i)) { log(`${q.name} không bị ảnh hưởng.`); return true; } return false; };
const onPlay = (pl) => S.pl[pl.on];
const winPlay = w => w && w.type === 'card' ? S.pl[w.data.pid] : null;
function stealCard(pl, verb) { const p = PL(pl.seat), q = PL(pl.par.t); if (immune(pl, q) || !q.hand.length) return; const c = q.hand.splice(rnd(q.hand.length), 1)[0]; p.hand.push(c); log(`${p.name} ${verb} 1 vật phẩm của ${q.name}.`); if (p.hand.length > 6) S.queue.unshift({ t: 'limit', seat: p.i }); }
function summon(pl) {
  const p = PL(pl.seat), q = PL(pl.par.t); if (immune(pl, q)) return;
  if (p.sh) { if (!q.sh) { toShelter(q); log(`${p.name} kéo ${q.name} vào Lều.`); } return; }
  // ô đã chọn có thể không còn sát người dùng (bị Gậy phản, hoặc người dùng vừa bị dời chỗ)
  const adj = N[p.pos].adj; const n = adj.includes(pl.par.n) ? pl.par.n : adj[rnd(adj.length)];
  if (teleport(q, n)) { log(`${p.name} kéo ${q.name} tới cạnh mình.`); S.queue.unshift({ t: 'land', node: n, seat: q.i, noTake: 1 }); }
}
const summonNeeds = who => [NP('t', who, (p, q) => q !== p && !q.out && !q.sh), { key: 'n', kind: 'node', prompt: 'Đặt họ ở ô nào?', f: p => p.sh ? [] : N[p.pos].adj, skip: p => p.sh }];
const anyTarget = (p, q) => !q.out;

export const CARDS = {
  aomua: { n: 'Áo Mưa', x: 4, time: 'react', win: ['land'], d: 'Khi bạn dừng ở ô sự kiện: bỏ qua hiệu ứng của ô đó (cả tốt lẫn xấu).',
    ok: (p, w) => w.data.seat === p.i, eff: pl => { S.lcan = pl.w.data.lid; log(`${PL(pl.seat).name} mặc Áo Mưa, ô sự kiện không có tác dụng.`); } },
  ke: { n: 'Kệ Đi', x: 3, time: 'react', win: ['card'], d: 'Huỷ một lá vật phẩm người khác vừa dùng.',
    ok: (p, w) => { const o = winPlay(w); return o && o.kind === 'card' && o.seat !== p.i && !o.cancelled; }, eff: pl => { const o = onPlay(pl); if (o) { o.cancelled = true; log(`Lá ${CARDS[o.k].n} bị huỷ.`); } } },
  gay: { n: 'Gậy Ông Đập Lưng Ông', x: 2, time: 'react', win: ['card'], d: 'Khi bị một lá tấn công nhắm vào: hiệu ứng quay ngược về người dùng.',
    ok: (p, w) => { const o = winPlay(w); return o && o.kind === 'card' && CARDS[o.k].atk && o.par.t === p.i && !o.cancelled; },
    eff: pl => { const o = onPlay(pl); if (o) { const a = o.seat; o.seat = pl.seat; o.par.t = a; log(`Hiệu ứng ${CARDS[o.k].n} quay ngược về ${PL(a).name}.`); } } },
  ve: { n: 'Vé Phà', x: 2, time: 'turn', d: 'Trước khi đổ xí ngầu: tới một Bến Phà bất kỳ.', ok: p => beforeMove(p),
    needs: [{ key: 'n', kind: 'node', prompt: 'Tới bến phà nào?', f: p => FER.filter(f => f !== p.pos) }], eff: pl => { if (teleport(PL(pl.seat), pl.par.n)) log(`${PL(pl.seat).name} đi phà tới ${nodeName(pl.par.n)}.`); } },
  ongnhom: { n: 'Ống Nhòm', x: 2, time: 'turn', d: 'Lật ngửa lá trên cùng chồng vật phẩm cho mọi người xem; bạn chọn để nguyên hay bỏ nó đi.',
    ok: () => S.item.length + S.disc.length > 0,
    eff: pl => { if (!S.item.length) { S.item = shuffle(S.disc); S.disc = []; } const k = S.item[0]; if (!k) return; S.reveal = k; log(`Lá trên cùng chồng vật phẩm: ${CARDS[k].n}.`);
      S.choice = { seat: pl.seat, act: 'ongnhom', prompt: `Lá trên cùng là ${CARDS[k].n}. Để nguyên hay bỏ?`, opts: [{ v: 0, label: 'Để nguyên' }, { v: 1, label: 'Bỏ lá này' }] }; } },
  voichuoi: { n: 'Vỏ Chuối', x: 2, atk: 1, time: 'turn', d: 'Một người chơi trượt ngã: huỷ ngẫu nhiên 1 vật phẩm trên tay họ.',
    needs: [NP('t', 'Ai giẫm vỏ chuối?', hasCards)], eff: pl => { const q = PL(pl.par.t); if (immune(pl, q) || !q.hand.length) return; const c = q.hand.splice(rnd(q.hand.length), 1)[0]; S.disc.push(c); log(`${q.name} trượt ngã, mất lá ${CARDS[c].n}.`); } },
  tay: { n: 'Tay Nhanh', x: 2, atk: 1, time: 'turn', d: 'Lấy ngẫu nhiên 1 vật phẩm trên tay một người chơi.',
    needs: [NP('t', 'Lấy bài của ai?', hasCards)], eff: pl => stealCard(pl, 'lấy') },
  coi: { n: 'Còi Trưởng Chợ', x: 2, time: 'turn', d: 'Trước khi đổ xí ngầu: đổi chỗ hai người chơi bất kỳ (có thể gồm bạn).', ok: p => beforeMove(p),
    needs: [NP('t', 'Người thứ nhất?', (p, q) => onB(q)), NP('t2', 'Đổi chỗ với ai?', (p, q, par) => onB(q) && q.i !== par.t)],
    eff: pl => { const a = PL(pl.par.t), b = PL(pl.par.t2); if (pl.imm.includes(a.i) || pl.imm.includes(b.i) || a.sh || b.sh || a.out || b.out) { log('Không đổi chỗ được.'); return; } const t = a.pos; teleport(a, b.pos); if (teleport(b, t)) { log(`${a.name} và ${b.name} đổi chỗ cho nhau.`); // cả hai chịu hiệu ứng ô mới tới, không lấy thùng
      S.queue.unshift({ t: 'land', node: a.pos, seat: a.i, noTake: 1 }, { t: 'land', node: b.pos, seat: b.i, noTake: 1 }); } } },
  bam: { n: 'Bám Đuôi', x: 2, time: 'turn', d: 'Trước khi đổ xí ngầu: tới một ô sát cạnh người chơi bất kỳ; bạn chịu hiệu ứng của ô đó nhưng không được lấy thùng.', ok: p => beforeMove(p),
    needs: [NP('t', 'Bám theo ai?', (p, q) => q !== p && onB(q)), { key: 'n', kind: 'node', prompt: 'Đứng ở ô nào?', f: (p, par) => N[PL(par.t).pos].adj }],
    eff: pl => { if (teleport(PL(pl.seat), pl.par.n)) { log(`${PL(pl.seat).name} bám theo ${PL(pl.par.t).name}.`); S.queue.unshift({ t: 'land', node: pl.par.n, seat: pl.seat, noTake: 1 }); } } },
  daubung: { n: 'Đau Bụng', x: 1, atk: 1, time: 'turn', d: 'Một người chơi mất trọn lượt kế tiếp: không bốc bài, không đổ, không đi, không dùng bài.',
    needs: [NP('t', 'Ai bị đau bụng?', tOther)], eff: pl => { const q = PL(pl.par.t); if (immune(pl, q)) return; q.skip = 1; log(`${q.name} bị đau bụng, mất lượt tới.`); } },
  muibanh: { n: 'Mùi Bánh Nướng', x: 1, atk: 1, time: 'turn', d: 'Kéo một người chơi tới ô sát cạnh bạn; họ chịu hiệu ứng của ô đó nhưng không được lấy thùng. Nếu bạn đang trong Lều, kéo họ vào Lều cùng.',
    needs: summonNeeds('Kéo ai tới?'), eff: summon },
  rao: { n: 'Rào Đường', x: 2, atk: 1, time: 'react', win: ['roll'], d: 'Khi một người vừa đổ xí ngầu để đi: bạn chọn ô họ sẽ đi tới.',
    ok: (p, w) => !w.data.sh && w.data.seat !== p.i, tw: w => w.data.seat, eff: pl => { if (immune(pl, PL(pl.par.t))) return; S.ctrl = pl.seat; log(`${PL(pl.seat).name} sẽ chọn đường cho ${PL(pl.par.t).name}.`); } },
  dike: { n: 'Đi Ké', x: 2, time: 'react', win: ['take'], d: 'Khi người khác lấy thùng ở sạp có từ 2 thùng: bạn lấy ké 1 thùng ở sạp đó.',
    ok: (p, w) => w.data.had >= 2 && !S.st[w.data.stall].dead && S.st[w.data.stall].cr > 0 && w.data.seat !== p.i, eff: pl => takeFrom(PL(pl.seat), pl.w.data.stall) },
  coibao: { n: 'Còi Báo Động', x: 1, all: 1, time: 'any', win: ['roll'], d: 'Tất cả người chơi, kể cả bạn, vào Lều Trú Ẩn.',
    eff: pl => { log('Còi báo động! Mọi người chạy vào Lều.'); alive().forEach(q => { if (!pl.imm.includes(q.i)) toShelter(q); }); } },
  rure: { n: 'Rủ Rê', x: 1, atk: 1, time: 'any', d: 'Khi bạn đang trong Lều: kéo một người chơi vào Lều cùng bạn.', ok: p => p.sh,
    needs: [NP('t', 'Rủ ai vào Lều?', (p, q) => q !== p && !q.out && !q.sh)], eff: pl => { const q = PL(pl.par.t); if (immune(pl, q)) return; toShelter(q); } },
  khoachan: { n: 'Khoá Chân', x: 1, atk: 1, time: 'any', win: ['roll'], d: 'Một người chơi không được di chuyển trong 1 lượt, dưới mọi hình thức.',
    needs: [NP('t', 'Khoá chân ai?', anyTarget)], eff: pl => { const q = PL(pl.par.t); if (immune(pl, q)) return; freeze(q); } },
  dongcua: { n: 'Đóng Cửa', x: 1, atk: 1, time: 'any', win: ['roll'], d: 'Một người chơi không được lấy thùng ở sạp trong 1 lượt.',
    needs: [NP('t', 'Đóng cửa với ai?', tOther)], eff: pl => { const q = PL(pl.par.t); if (immune(pl, q)) return; q.noTake = 1; log(`${q.name} không được lấy thùng ở sạp trong 1 lượt.`); } },
  gianh: { n: 'Giành Hàng', x: 1, atk: 1, time: 'any', win: ['take'], d: 'Lấy 1 thùng của một người chơi khác.',
    needs: [NP('t', 'Giành của ai?', hasCr)], eff: pl => { const q = PL(pl.par.t); if (immune(pl, q)) return; loseCrate(q, '', PL(pl.seat)); } },
  qua: { n: 'Quà Tặng', x: 2, time: 'turn', d: 'Bốc thêm 2 vật phẩm.', eff: pl => { give(PL(pl.seat), 2); log(`${PL(pl.seat).name} bốc thêm 2 lá.`); } },
  phatqua: { n: 'Phát Quà', x: 2, all: 1, time: 'turn', d: 'Mỗi người chơi bốc thêm 1 vật phẩm.', eff: pl => { alive().forEach(q => { if (!pl.imm.includes(q.i)) give(q, 1); }); log('Mỗi người bốc thêm 1 lá.'); } },
  giayra: { n: 'Giấy Ra Lều', x: 2, time: 'turn', d: 'Đưa một người chơi (có thể là bạn) ra khỏi Lều, tới Cửa Lều.',
    needs: [NP('t', 'Đưa ai ra khỏi Lều?', (p, q) => q.sh && !q.out)], eff: pl => escapeTo(PL(pl.par.t), CUA) },
  thuyen: { n: 'Xuồng Cứu Hộ', x: 1, time: 'turn', d: 'Trước khi đổ xí ngầu: tới trước một sạp bất kỳ và lấy 1 thùng ở sạp đó.', ok: p => beforeMove(p),
    needs: [{ key: 's', kind: 'stall', prompt: 'Tới sạp nào?', f: () => true }, { key: 'n', kind: 'node', prompt: 'Đứng ở lối vào nào?', f: (p, par) => ENTRIES[par.s] }],
    eff: pl => { if (teleport(PL(pl.seat), pl.par.n)) { log(`${PL(pl.seat).name} chèo xuồng tới sạp ${STALLS[pl.par.s][0]}.`); S.queue.unshift({ t: 'land', node: pl.par.n, seat: pl.seat }); } } }, // tới nơi thì lấy thùng
  dathang: { n: 'Đặt Hàng Xa', x: 1, time: 'turn', d: 'Lấy 1 thùng ở sạp bất kỳ.',
    needs: [{ key: 's', kind: 'stall', prompt: 'Lấy ở sạp nào?', f: (p, i) => !S.st[i].dead && S.st[i].cr > 0 }], eff: pl => takeFrom(PL(pl.seat), pl.par.s) },
  xivang: { n: 'Xí Ngầu Vàng', x: 1, time: 'turn', d: 'Trong lượt của bạn, sau khi đổ: đổi xí ngầu thành số bất kỳ.', ok: () => S.phase === 'move',
    needs: [{ key: 'v', kind: 'num', prompt: 'Đổi thành số mấy?' }], eff: pl => { setDie(pl.par.v); log(`Xí ngầu đổi thành ${pl.par.v}.`); } },
  giay: { n: 'Giày Gió', x: 1, time: 'turn', d: 'Được đi thêm 2 bước trong lượt này.', ok: p => (S.phase === 'roll' || S.phase === 'move') && !p.sh,
    eff: () => { S.bonus += 2; if (S.phase === 'move') S.steps += 2; log('Đi thêm 2 bước.'); } },
};
for (let v = 1; v <= 6; v++) CARDS['xi' + v] = { n: `Xí Ngầu Số ${v}`, x: 1, time: 'any', win: ['roll'], d: `Đổi kết quả xí ngầu vừa đổ (của bất kỳ ai) thành ${v}.`,
  ok: (p, w) => w ? S.dice.length > 0 && S.dice[0] !== v : S.phase === 'move' && S.dice[0] !== v, eff: () => { setDie(v); log(`Xí ngầu đổi thành ${v}.`); } };

export const SKILLS = {
  dayManh: { n: 'Đẩy Mạnh', time: 'turn', d: 'Hất văng 1 vật phẩm trên tay một người và đẩy họ đi 2 ô theo hướng bạn chọn.',
    needs: [NP('t', 'Đẩy ai?', (p, q) => q !== p && onB(q)), { key: 'n', kind: 'node', prompt: 'Đẩy họ tới ô nào (cách 2 ô)?', f: (p, par) => [...reach(PL(par.t).pos, 2).keys()] }],
    eff: pl => { const q = PL(pl.par.t); if (q.hand.length) { const c = q.hand.splice(rnd(q.hand.length), 1)[0]; S.disc.push(c); log(`${q.name} bị hất văng lá ${CARDS[c].n}.`); } if (teleport(q, pl.par.n)) { log(`${q.name} bị đẩy đi 2 ô.`); S.queue.unshift({ t: 'land', node: pl.par.n, seat: q.i, noTake: 1 }); } } },
  choGiup: { n: 'Chở Giúp', time: 'turn', d: 'Trước khi đổ xí ngầu: chở một người (có thể là bạn) tới Bến Phà bất kỳ.', ok: p => S.phase === 'roll' && !p.sh,
    needs: [NP('t', 'Chở ai?', (p, q) => onB(q)), { key: 'n', kind: 'node', prompt: 'Tới bến phà nào?', f: (p, par) => FER.filter(f => f !== PL(par.t).pos) }],
    eff: pl => { if (teleport(PL(pl.par.t), pl.par.n)) log(`${PL(pl.par.t).name} được chở tới ${nodeName(pl.par.n)}.`); } },
  lumLat: { n: 'Lượm Lặt', time: 'any', d: 'Lấy ngẫu nhiên 2 lá từ chồng vật phẩm đã dùng.', ok: () => S.disc.length > 0,
    eff: pl => { const p = PL(pl.seat); for (let i = 0; i < 2 && S.disc.length; i++) p.hand.push(S.disc.splice(rnd(S.disc.length), 1)[0]); log(`${p.name} lượm lại lá đã dùng.`); if (p.hand.length > 6) S.queue.unshift({ t: 'limit', seat: p.i }); } },
  coQua: { n: 'Có Qua Có Lại', time: 'turn', d: 'Tặng 1 lá của bạn cho một người; người đó phải tặng lại bạn 2 lá.', ok: p => p.hand.length > 0,
    needs: [{ key: 'c', kind: 'hand', prompt: 'Tặng lá nào?' }, NP('t', 'Tặng cho ai?', tOther)],
    eff: pl => { const p = PL(pl.seat), q = PL(pl.par.t); const c = p.hand.splice(pl.par.c, 1)[0]; let back = 0; for (let i = 0; i < 2 && q.hand.length; i++) { p.hand.push(q.hand.splice(rnd(q.hand.length), 1)[0]); back++; } q.hand.push(c); log(`${p.name} tặng ${q.name} 1 lá, nhận lại ${back} lá.`); [p, q].forEach(x => { if (x.hand.length > 6) S.queue.unshift({ t: 'limit', seat: x.i }); }); } },
  diHo: { n: 'Đi Hộ', time: 'any', win: ['roll'], d: 'Đổ lại xí ngầu cho một người vừa đổ và tự chọn đường đi cho họ (dùng cho mình cũng được).',
    ok: (p, w) => w ? w.type === 'roll' && !w.data.sh : S.phase === 'move', tw: w => w.data.seat,
    eff: pl => { const d = d6(); setDie(d); log(`Đổ lại ra ${d}.`); if (pl.w || pl.seat !== S.cur) S.ctrl = pl.seat; } },
  batChuoc: { n: 'Bắt Chước', time: 'react', win: ['card'], d: 'Khi người khác dùng một lá vật phẩm: lá đó về tay bạn sau khi có tác dụng.',
    ok: (p, w) => { const o = winPlay(w); return o && o.kind === 'card' && o.seat !== p.i && !o.cancelled && o.copyTo < 0; }, eff: pl => { const o = onPlay(pl); if (o) o.copyTo = pl.seat; } },
  ghienAn: { n: 'Ghiền Ăn', time: 'turn', d: 'Lấy 1 thùng ở một sạp đồ ăn bất kỳ.',
    needs: [{ key: 's', kind: 'stall', prompt: 'Lấy ở sạp đồ ăn nào?', f: (p, i) => STALLS[i][5] && !S.st[i].dead && S.st[i].cr > 0 }], eff: pl => takeFrom(PL(pl.seat), pl.par.s) },
  tayVang: { n: 'Tay Vàng', time: 'turn', d: 'Sau khi đổ: đổi xí ngầu thành số bất kỳ.', ok: () => S.phase === 'move',
    needs: [{ key: 'v', kind: 'num', prompt: 'Đổi thành số mấy?' }], eff: pl => { setDie(pl.par.v); log(`Xí ngầu đổi thành ${pl.par.v}.`); } },
  lacQuan: { n: 'Lạc Quan', time: 'react', win: ['card'], d: 'Không bị ảnh hưởng bởi một lá vật phẩm người khác vừa dùng.',
    ok: (p, w) => { const o = winPlay(w); return o && o.kind === 'card' && o.seat !== p.i && !o.cancelled && (o.par.t === p.i || o.par.t2 === p.i || !!CARDS[o.k].all); }, eff: pl => { const o = onPlay(pl); if (o) o.imm.push(pl.seat); } },
  thuHo: { n: 'Thu Hộ', time: 'react', win: ['take'], d: 'Khi người khác vừa lấy thùng ở sạp: họ phải đưa thùng đó cho bạn.',
    ok: (p, w) => w.data.seat !== p.i && PL(w.data.seat).cr > 0, eff: pl => loseCrate(PL(pl.w.data.seat), '', PL(pl.seat)) },
  trautu: { n: 'Giữ Trật Tự', time: 'turn', d: 'Cấm một người dùng vật phẩm cho tới hết lượt kế tiếp của họ.',
    needs: [NP('t', 'Cấm ai?', tOther)], eff: pl => { const q = PL(pl.par.t); q.ban = 1; log(`${q.name} bị cấm dùng vật phẩm.`); } },
  buaQuen: { n: 'Bùa Quên', time: 'any', win: ['card'], d: 'Làm một người quên kỹ năng (úp kỹ năng của họ). Nếu họ vừa dùng kỹ năng, kỹ năng đó mất tác dụng.',
    ok: (p, w) => { const o = winPlay(w); if (o && o.kind === 'skill' && o.seat !== p.i && !o.cancelled) return true; return !w && others(p).some(q => q.skOn); },
    tw: w => { const o = winPlay(w); return o && o.kind === 'skill' ? o.seat : undefined; },
    needs: [NP('t', 'Làm ai quên kỹ năng?', (p, q) => q !== p && !q.out && q.skOn)],
    eff: pl => { const q = PL(pl.par.t); q.skOn = false; const o = onPlay(pl); if (o && o.kind === 'skill' && o.seat === q.i) o.cancelled = true; log(`${q.name} quên mất kỹ năng.`); } },
  muiThom: { n: 'Mùi Thơm', time: 'any', d: 'Kéo một người chơi tới ô sát cạnh bạn; họ chịu hiệu ứng của ô đó nhưng không được lấy thùng. Nếu bạn đang trong Lều, kéo họ vào cùng.', needs: summonNeeds('Kéo ai tới?'), eff: summon },
  kheoMom: { n: 'Khéo Mồm', time: 'any', d: 'Lấy ngẫu nhiên 1 vật phẩm trên tay một người chơi.', needs: [NP('t', 'Lấy bài của ai?', hasCards)], eff: pl => stealCard(pl, 'khéo léo lấy') },
  tuThien: { n: 'Làm Từ Thiện', time: 'turn', d: 'Bắt một người huỷ 1 thùng của họ.', needs: [NP('t', 'Ai phải bỏ 1 thùng?', hasCr)], eff: pl => loseCrate(PL(pl.par.t), 'làm từ thiện') },
  congBang: { n: 'Công Bằng', time: 'any', d: 'Mọi người khác bỏ ngẫu nhiên 1 vật phẩm; riêng bạn không bỏ.', ok: p => others(p).some(q => q.hand.length),
    eff: pl => { others(PL(pl.seat)).forEach(q => { if (q.hand.length) S.disc.push(q.hand.splice(rnd(q.hand.length), 1)[0]); }); log('Mọi người khác bỏ 1 vật phẩm.'); } },
  chayTiep: { n: 'Chạy Tiếp', time: 'turn', d: 'Sau khi đi xong: đổ xí ngầu và đi thêm một lần nữa.', ok: p => S.phase === 'after' && S.moved && !p.sh && !p.noMove,
    eff: pl => { S.phase = 'roll'; S.again = 1; S.moved = 0; S.dice = []; S.steps = 0; S.bonus = 0; log(`${PL(pl.seat).name} được đi thêm lần nữa.`); } },
  quenDuong: { n: 'Quen Đường', time: 'turn', d: 'Trước khi đổ xí ngầu: tới trước một sạp đang còn hàng và lấy 1 thùng ở sạp đó.', ok: p => beforeMove(p),
    needs: [{ key: 's', kind: 'stall', prompt: 'Tới sạp nào?', f: (p, i) => !S.st[i].dead && S.st[i].cr > 0 }, { key: 'n', kind: 'node', prompt: 'Đứng ở lối vào nào?', f: (p, par) => ENTRIES[par.s] }],
    eff: pl => { if (teleport(PL(pl.seat), pl.par.n)) { log(`${PL(pl.seat).name} quen đường tới sạp ${STALLS[pl.par.s][0]}.`); S.queue.unshift({ t: 'land', node: pl.par.n, seat: pl.seat }); } } }, // tới nơi thì lấy thùng
  thongHanh: { n: 'Giấy Thông Hành', time: 'turn', d: 'Đưa bạn hoặc 1 người ra khỏi Lều, tới Bến Phà bất kỳ.',
    needs: [NP('t', 'Đưa ai ra khỏi Lều?', (p, q) => q.sh && !q.out), { key: 'n', kind: 'node', prompt: 'Tới bến phà nào?', f: () => FER }], eff: pl => escapeTo(PL(pl.par.t), pl.par.n) },
  chanLoi: { n: 'Chặn Lối', time: 'react', win: ['roll'], d: 'Khi một người vừa đổ xí ngầu để đi: bạn chọn đường cho họ.',
    ok: (p, w) => !w.data.sh && w.data.seat !== p.i, eff: pl => { S.ctrl = pl.seat; log(`${PL(pl.seat).name} sẽ chọn đường cho ${PL(pl.w.data.seat).name}.`); } },
  moiTra: { n: 'Mời Trà', time: 'react', win: ['land'], d: 'Khi ai đó dừng ở ô sự kiện: ô đó không có tác dụng với họ.',
    ok: () => true, eff: pl => { S.lcan = pl.w.data.lid; log(`${PL(pl.seat).name} mời trà, ô sự kiện không có tác dụng.`); } },
  latNguoc: { n: 'Lật Ngược', time: 'react', win: ['roll'], d: 'Khi người khác vừa đổ xí ngầu: lật sang mặt đối diện (1↔6, 2↔5, 3↔4).',
    ok: (p, w) => w.data.seat !== p.i && S.dice.length > 0, eff: () => { setDie(7 - S.dice[0]); log(`Xí ngầu bị lật thành ${S.dice[0]}.`); } },
  ruNgu: { n: 'Ru Ngủ', time: 'any', win: ['roll'], d: 'Ru một người ngủ (có thể là bạn): họ không được di chuyển trong 1 lượt.',
    needs: [NP('t', 'Ru ai ngủ?', anyTarget)], eff: pl => freeze(PL(pl.par.t)) },
  huongKe: { n: 'Hưởng Ké', time: 'react', win: ['take'], d: 'Khi người khác lấy thùng ở sạp có từ 2 thùng: bạn lấy hết số thùng còn lại.',
    ok: (p, w) => w.data.had >= 2 && !S.st[w.data.stall].dead && S.st[w.data.stall].cr > 0 && w.data.seat !== p.i,
    eff: pl => { const p = PL(pl.seat), s = S.st[pl.w.data.stall]; if (p.noTake) { log(`${p.name} đang bị Đóng Cửa.`); return; } const n = s.cr; p.cr += n; s.cr = 0; bump(p, 'take', n); log(`${p.name} hưởng ké ${n} thùng ở sạp ${STALLS[pl.w.data.stall][0]}.`); } },
};
export const SK = Object.keys(SKILLS);
const defOf = pl => pl.kind === 'card' ? CARDS[pl.k] : SKILLS[pl.k];

// ---------- dùng lá / kỹ năng ----------
function needOpts(need, p, par) {
  // pl / card: để giao diện vẽ lựa chọn thành thẻ người chơi / thẻ vật phẩm
  if (need.kind === 'player') return alive().filter(q => need.f(p, q, par)).map(q => ({ v: q.i, label: plabel(q), pl: q.i }));
  if (need.kind === 'node') return need.f(p, par).map(n => ({ v: n, label: nodeName(n), node: n }));
  if (need.kind === 'stall') return S.st.map((_, i) => i).filter(i => need.f(p, i, par)).map(i => ({ v: i, label: `${STALLS[i][0]} (${S.st[i].cr} thùng)`, stall: i }));
  if (need.kind === 'num') return [1, 2, 3, 4, 5, 6].map(v => ({ v, label: String(v) }));
  if (need.kind === 'hand') return p.hand.map((k, i) => ({ v: i, label: CARDS[k].n, card: k }));
  return [];
}
function usable(p, kind, ref, w) {
  if (p.out || S.over) return false;
  let def, k;
  if (kind === 'card') { k = p.hand[ref]; def = CARDS[k]; if (!def || p.ban) return false; }
  else { k = ref; def = SKILLS[k]; if (!def || p.sk !== k || !p.skOn) return false; }
  if (w) {
    if (def.time === 'turn') return false;
    if (def.time === 'react' && !(def.win || []).includes(w.type)) return false;
  } else {
    if (def.time === 'react') return false;
    // lá/kỹ năng "bất cứ lúc nào" dùng được cả trong lượt người khác, miễn là không ai đang phải chọn gì
    if (p.i !== S.cur && def.time !== 'any') return false;
    if (S.choice || S.win || S.queue.length) return false;
    if (!['roll', 'move', 'after', 'shelter'].includes(S.phase)) return false;
    if (def.ok && !def.ok(p, null)) return false;
  }
  if (w && def.ok && !def.ok(p, w)) return false;
  const pre = {}; if (w && def.tw) { const t = def.tw(w); if (t !== undefined) pre.t = t; }
  const need = (def.needs || []).find(nd => pre[nd.key] === undefined && !(nd.skip && nd.skip(p, pre)));
  if (need && !needOpts(need, p, pre).length) return false;
  return true;
}
function reactList(q, w, specificOnly) {
  const out = [];
  q.hand.forEach((k, i) => { const d = CARDS[k]; if ((specificOnly ? (d.win || []).includes(w.type) : true) && usable(q, 'card', i, w)) out.push({ kind: 'card', ref: i, label: d.n }); });
  if (q.sk && q.skOn && !(specificOnly && q.muteSk)) { const d = SKILLS[q.sk]; if ((specificOnly ? (d.win || []).includes(w.type) : true) && usable(q, 'skill', q.sk, w)) out.push({ kind: 'skill', ref: q.sk, label: 'Kỹ năng: ' + d.n }); }
  return out;
}
function startPlay(p, kind, ref, w) {
  const k = kind === 'card' ? p.hand[ref] : ref;
  const pl = { id: ++S.pid, seat: p.i, kind, k, hi: kind === 'card' ? ref : -1, par: {}, imm: [], cancelled: false, copyTo: -1, w: w ? { type: w.type, data: w.data } : null, on: w && w.type === 'card' ? w.data.pid : 0 };
  const def = defOf(pl);
  if (w && def.tw) { const t = def.tw(w); if (t !== undefined) pl.par.t = t; }
  S.pl[pl.id] = pl;
  askNext(pl);
}
function askNext(pl) {
  const p = PL(pl.seat), def = defOf(pl);
  for (const need of def.needs || []) {
    if (pl.par[need.key] !== undefined) continue;
    if (need.skip && need.skip(p, pl.par)) { pl.par[need.key] = -1; continue; }
    const opts = needOpts(need, p, pl.par);
    if (!opts.length) { log('Không có lựa chọn hợp lệ.'); delete S.pl[pl.id]; return; }
    if (opts.length === 1 && need.kind === 'node' && need.key === 'n' && ENTRIES.some(e => e.includes(opts[0].v))) { pl.par[need.key] = opts[0].v; continue; }
    S.choice = { seat: p.i, act: 'param', prompt: `${def.n}: ${need.prompt}`, opts: opts.concat([{ v: 'x', label: 'Huỷ' }]), data: { pid: pl.id, key: need.key } };
    return;
  }
  commit(pl);
}
function commit(pl) {
  const p = PL(pl.seat), def = defOf(pl);
  if (pl.kind === 'card') p.hand.splice(pl.hi, 1); else p.skOn = false;
  bump(p, pl.kind === 'card' ? 'cards' : 'skills');
  const tg = [pl.par.t, pl.par.t2].filter(x => x != null && x >= 0 && S.players[x] && x !== p.i).map(x => PL(x).name);
  log(`${p.name} dùng ${pl.kind === 'card' ? 'lá' : 'kỹ năng'} ${def.n}${tg.length ? ` nhắm vào ${tg.join(' và ')}` : ''}.`);
  S.queue.unshift({ t: 'win', type: 'card', data: { pid: pl.id } }, { t: 'res', pid: pl.id });
}
function resolvePlay(pid) {
  const pl = S.pl[pid]; if (!pl) return;
  const def = defOf(pl);
  if (pl.cancelled) log(`${def.n} không có tác dụng.`);
  else {
    const before = S.dice.join(), ph = S.phase;
    def.eff(pl);
    // đổi xí ngầu ngoài khung "vừa đổ": mở lại khung đó để người khác kịp dùng Rào Đường, Lật Ngược… với số mới
    // (chỉ mở một lần: nhiều lá đổi xí ngầu chồng nhau không được xếp hai lượt "afterRoll", nếu không người đi sẽ được đi 2 lần)
    if (ph === 'move' && S.phase === 'move' && !S.moved && S.dice.join() !== before && !(pl.w && pl.w.type === 'roll') && !S.queue.some(q => q.t === 'afterRoll'))
      S.queue.push({ t: 'win', type: 'roll', data: { seat: S.cur, sh: 0 } }, { t: 'afterRoll' });
  }
  if (pl.kind === 'card') {
    if (pl.copyTo >= 0 && !pl.cancelled) { const q = PL(pl.copyTo); q.hand.push(pl.k); log(`${q.name} bắt chước, lá ${def.n} về tay.`); if (q.hand.length > 6) S.queue.unshift({ t: 'limit', seat: q.i }); }
    else S.disc.push(pl.k);
  }
  delete S.pl[pid];
}

// ---------- cửa sổ phản ứng ----------
function openWin(type, data) {
  const actor = type === 'card' ? (S.pl[data.pid] || {}).seat : data.seat;
  const pl = type === 'card' ? S.pl[data.pid] : null;
  // bật "tự bỏ qua" vẫn được hỏi khi chính mình bị một lá nhắm vào (để kịp dùng Gậy, Kệ Đi…)
  // …và khi chính mình dừng ở ô xấu (để kịp mặc Áo Mưa)
  const aimed = q => (!!pl && pl.kind === 'card' && (pl.par.t === q.i || pl.par.t2 === q.i || !!CARDS[pl.k].all))
    || (type === 'land' && data.seat === q.i && TT[N[data.node].t][4] === 'xau');
  const elig = alive().filter(q => {
    if (q.auto && !q.bot && !aimed(q)) return false;
    if (type !== 'land' && !(type === 'roll' && data.sh) && q.i === actor) return false;
    return reactList(q, { type, data }, true).length > 0;
  }).map(q => q.i);
  if (!elig.length) return;
  S.win = { type, data, elig, passed: [], dl: Date.now() + WIN_MS };
}
function closeWin() {
  if (S.win && S.win.type === 'roll' && !S.win.data.sh) S.rollAsked = S.win.elig.slice(); // đã được hỏi ngay sau khi đổ: khỏi chờ thêm
  S.win = null;
}
function respond(seat, kind, ref) {
  const w = S.win; S.win = null;
  S.queue.unshift({ t: 'win', type: w.type, data: w.data });
  startPlay(PL(seat), kind, ref, w);
}

// ---------- luồng lượt chơi ----------
const RUN = {
  win(q) { if (q.type === 'card') { const pl = S.pl[q.data.pid]; if (!pl || pl.cancelled) return; } openWin(q.type, q.data); },
  res(q) { resolvePlay(q.pid); },
  kick(q) { // q.by: người đá (mặc định người tới lượt); q.ch: những người đã dính trong chuỗi đá dây chuyền
    const v = PL(q.v), by = q.by != null ? PL(q.by) : P(); if (v.pos !== q.node || v.sh || v.out || by.out || by.sh || by.pos !== q.node) return;
    S.choice = { seat: by.i, act: 'kick', prompt: q.by != null ? `Bạn bị đá trúng chỗ ${v.name}: đá tiếp ${v.name} sang ô nào? (rồi lấy 1 thùng của họ)` : `Đá ${v.name} sang ô nào? (rồi lấy 1 thùng của họ)`, data: { v: q.v, by: by.i }, opts: N[q.node].adj.map(n => ({ v: n, label: nodeName(n), node: n })).concat([{ v: -1, label: 'Không đá' }]) };
  },
  land(q) { // q.seat: người dừng ở ô (mặc định người tới lượt); q.noTake: bị kéo tới nên không lấy thùng
    const t = N[q.node].t, p = q.seat != null ? PL(q.seat) : P();
    if (p.out || p.sh || p.pos !== q.node) return;
    if (q.noTake && (t === 'sap' || t === 'cho')) return;
    if (t === 'sap') takeFrom(p, N[q.node].st);
    else if (t === 'cho') {
      const o = S.st.map((s, i) => ({ s, i })).filter(o => !o.s.dead && o.s.cr > 0);
      if (o.length) S.choice = { seat: p.i, act: 'cho', prompt: 'Chợ Đầu Mối: lấy 1 thùng của sạp nào?', opts: o.map(o => ({ v: o.i, label: `${STALLS[o.i][0]} (${o.s.cr})`, stall: o.i })) };
      else log('Chợ Đầu Mối: không sạp nào còn hàng.');
    } else if (EVENT_TILES.includes(t)) {
      const lid = ++S.pid;
      S.queue.unshift({ t: 'win', type: 'land', data: { seat: p.i, node: q.node, lid } }, { t: 'tile', node: q.node, lid, seat: p.i });
    }
  },
  tile(q) {
    if (S.lcan === q.lid) return;
    const t = N[q.node].t, p = q.seat != null ? PL(q.seat) : P();
    if (p.out || p.sh || p.pos !== q.node) return;
    if (t === 'loc') { if (S.final) { log('Đua chung kết: Lốc Xoáy không có tác dụng.'); return; } bump(p, 'loc'); const r = d6(); S.dice = [r]; log(`${p.name} vào Lốc Xoáy, đổ ra ${r}: bốc ${r} lá Bão.`); for (let k = 0; k < r; k++) stormDraw(); }
    else if (t === 'cay') { log(`Cây đổ!`); toShelter(p); }
    else if (t === 'mat') { if (!loseCrate(p, 'Rơi Hàng')) log(`${p.name} chưa có thùng để mất.`); }
    else if (t === 'them') { give(p, 1); log(`${p.name} nhặt được 1 vật phẩm.`); }
    else if (t === 'bot') { if (p.hand.length) S.choice = { seat: p.i, act: 'discard', prompt: 'Gió Cuốn: chọn 1 vật phẩm để bỏ.', opts: p.hand.map((k, i) => ({ v: i, label: CARDS[k].n, card: k })) }; else log(`${p.name} không có vật phẩm để bỏ.`); }
    else if (t === 'hoi') { p.skOn = true; log(`${p.name} nghỉ chân, kỹ năng đã hồi.`); }
    else if (t === 'ngap') { p.stop = 1; log(`${p.name} lội vào chỗ Ngập Nước, lượt sau không được đi.`); }
    else if (t === 'pha') S.choice = { seat: p.i, act: 'pha', prompt: 'Bến Phà: sang bến khác không?', opts: [{ v: -1, label: 'Ở lại' }].concat(FER.filter(f => f !== p.pos).map(f => ({ v: f, label: nodeName(f), node: f }))) };
  },
  limit(q) {
    const p = PL(q.seat);
    if (p.hand.length > 6) { S.queue.unshift({ t: 'limit', seat: p.i }); S.choice = { seat: p.i, act: 'discard', prompt: `${p.name} đang giữ ${p.hand.length} lá, bỏ bớt 1 lá (tối đa 6).`, opts: p.hand.map((k, i) => ({ v: i, label: CARDS[k].n, card: k })) }; }
  },
  afterRoll() {
    const p = P();
    if (S.moved) return; // lần đổ này đã đi rồi (afterRoll thừa còn sót trong hàng đợi): không cho đi lại
    if (p.sh || p.noMove || S.phase === 'after') { S.phase = 'after'; S.ctrl = -1; return; }
    if (S.ctrl >= 0 && S.ctrl !== p.i) {
      const r = reach(p.pos, S.steps);
      S.choice = { seat: S.ctrl, act: 'dest', prompt: `Chọn ô ${p.name} sẽ đi tới (${S.steps} bước).`, opts: [...r.keys()].map(n => ({ v: n, label: nodeName(n), node: n })) };
      S.phase = 'move';
      return;
    }
    S.ctrl = -1; S.phase = 'move';
    S.holdW = holdWho(p).filter(i => !(S.rollAsked || []).includes(i)); S.rollAsked = []; S.hold = S.holdW.length ? Date.now() + HOLD_MS : 0;
  },
  shCheck() {
    const p = P();
    if (!p.sh) { S.phase = p.noMove ? 'after' : 'roll'; return; }
    if (p.noMove) { S.phase = 'after'; return; }
    if (S.dice[0] >= 5) { log(`${p.name} đổ ra ${S.dice[0]}, thoát khỏi Lều!`); escapeTo(p, CUA); }
    else { log(`${p.name} ra ${S.dice[0]}, vẫn kẹt trong Lều (lần ${S.tries}/2).`); S.phase = S.tries >= 2 ? 'after' : 'shelter'; }
  },
};
const RES = {
  param(v, d, seat) {
    const pl = S.pl[d.pid]; if (!pl) return;
    if (v === 'x') { delete S.pl[d.pid]; log(`${PL(seat).name} huỷ.`); return; }
    pl.par[d.key] = v; askNext(pl);
  },
  kick(v, d) {
    const p = d.by != null ? PL(d.by) : P(), q = PL(d.v); if (v < 0) { log(`${p.name} không đá ${q.name}.`); return; }
    q.pos = v; S.mv = { k: S.mv.k + 1, who: q.i, path: [v] }; bump(p, 'kick'); log(`${p.name} đá ${q.name} sang ô bên cạnh.`); loseCrate(q, '', p);
    // đá dây chuyền: bị đá trúng chỗ người khác thì được đá tiếp họ (người đã dính trong chuỗi thì thôi, để không đá vòng tròn)
    const ch = S.kch || (S.kch = [p.i]); if (!ch.includes(q.i)) ch.push(q.i);
    const hit = S.players.filter(r => r !== q && !r.out && !r.sh && r.pos === v && !ch.includes(r.i));
    hit.forEach(r => ch.push(r.i));
    const next = hit.map(r => ({ t: 'kick', v: r.i, node: v, by: q.i }));
    S.queue.unshift(...next, { t: 'land', node: v, seat: q.i, noTake: 1 });
  },
  cho(v) { takeFrom(P(), v); },
  pha(v, d, seat) { const q = PL(seat ?? S.cur); if (v >= 0) { if (teleport(q, v)) bump(q, 'ferry'), log(`${q.name} đi phà tới ${nodeName(v)}.`); } },
  discard(v, d, seat) { const p = PL(seat), k = p.hand.splice(v, 1)[0]; if (k) { S.disc.push(k); log(`${p.name} bỏ lá ${CARDS[k].n}.`); } },
  ongnhom(v) { if (v === 1 && S.item.length) { const k = S.item.shift(); S.disc.push(k); S.reveal = null; log(`Lá ${CARDS[k].n} bị bỏ đi.`); } },
  dest(v) { S.ctrl = -1; moveTo(P(), reach(P().pos, S.steps).get(v)); },
};
function resolveChoice(v, seat) { const ch = S.choice; S.choice = null; RES[ch.act](v, ch.data || {}, seat); }

// có người (không phải máy) đang cầm lá/kỹ năng "bất cứ lúc nào" dùng được ngay không
function holdWho(p) {
  return alive().filter(q => q !== p && !q.bot && (q.hand.some((k, i) => CARDS[k] && CARDS[k].time === 'any' && usable(q, 'card', i, null)) || (q.sk && SKILLS[q.sk].time === 'any' && usable(q, 'skill', q.sk, null)))).map(q => q.i);
}
function moveTo(p, path) {
  const n = path[path.length - 1];
  p.pos = n; S.moved = 1; S.mv = { k: S.mv.k + 1, who: p.i, path }; bump(p, 'steps', path.length - 1);
  S.phase = 'resolving';
  const here = S.players.filter(q => q !== p && !q.out && !q.sh && q.pos === n);
  S.kch = [p.i, ...here.map(q => q.i)]; // những người đã dính trong chuỗi đá của lần đi này
  here.forEach(q => S.queue.push({ t: 'kick', v: q.i, node: n }));
  S.queue.push({ t: 'land', node: n });
}
function proceed() {
  let guard = 0;
  while (!S.choice && !S.win && S.queue.length && !S.over && guard++ < 500) { const q = S.queue.shift(); RUN[q.t](q); }
  if (!S.choice && !S.win && !S.queue.length && S.phase === 'resolving') S.phase = 'after';
  // có người giành quyền chọn đường nhưng chưa có ô chọn: tạo ô chọn cho họ (hoặc trả quyền lại)
  if (!S.over && !S.choice && !S.win && !S.queue.length && S.phase === 'move' && S.ctrl >= 0) {
    const p = P(), c = PL(S.ctrl);
    if (S.ctrl === p.i || c.out || p.sh || p.noMove) S.ctrl = -1;
    else { const r = reach(p.pos, S.steps); S.choice = { seat: S.ctrl, act: 'dest', prompt: `Chọn ô ${p.name} sẽ đi tới (${S.steps} bước).`, opts: [...r.keys()].map(n => ({ v: n, label: nodeName(n), node: n })) }; }
  }
  checkEnd();
}
function startTurn() {
  const p = P();
  Object.assign(S, { kch: [], hold: 0, holdW: [], rollAsked: [], dice: [], steps: 0, bonus: 0, last: -1, tries: 0, choice: null, win: null, queue: [], ctrl: -1, moved: 0, again: 0, lcan: 0 });
  p.noMove = !!p.stop; p.stop = 0;
  log(`Lượt của ${p.name}.`);
  give(p, 1);
  if (p.noMove) { S.phase = 'after'; log(`${p.name} lượt này không được di chuyển.`); }
  else S.phase = p.sh ? 'shelter' : 'roll';
  proceed();
}
function nextTurn() {
  const p = P();
  if (p.ban) p.ban--; if (p.noTake) p.noTake--; p.noMove = false;
  let n = S.cur, guard = 0;
  for (;;) {
    do { n = (n + 1) % S.players.length; } while (PL(n).out);
    S.cur = n;
    if (n === S.first && !S.final) { S.round++; log(`Sang vòng ${S.round}.`); }
    const q = PL(n);
    if (q.skip && guard++ < 12) { q.skip = 0; if (q.ban) q.ban--; if (q.noTake) q.noTake--; log(`${q.name} mất lượt này.`); continue; }
    break;
  }
  startTurn();
}
function teamOf(q) { return S.teams ? q.team : q.i; }
function checkEnd() {
  if (S.over || S.final) return;
  if (S.st.every(s => s.dead) || left() === 0) finish();
}
export function scores(s) {
  S = s;
  const m = new Map();
  alive().forEach(q => { const t = teamOf(q); m.set(t, (m.get(t) || 0) + q.cr); });
  return m;
}
function finish() {
  const sc = scores(S), mx = Math.max(...sc.values()), top = [...sc.keys()].filter(t => sc.get(t) === mx);
  S.queue = []; S.choice = null; S.win = null; S.phase = 'over'; S.t1 = Date.now();
  if (top.length > 1) {
    const fin = top.map(t => alive().filter(q => teamOf(q) === t).sort((a, b) => b.cr - a.cr)[0].i);
    S.over = { tie: fin, mx }; log(`Hoà ${mx} thùng. Vào đua chung kết.`);
  } else {
    const w = alive().filter(q => teamOf(q) === top[0]).sort((a, b) => b.cr - a.cr)[0];
    S.over = { win: w.i, team: S.teams ? top[0] : null, mx }; log(S.teams ? `${teamName(top[0])} thắng với ${mx} thùng!` : `${w.name} thắng với ${mx} thùng!`);
  }
}
function startFinal() {
  const fin = S.over.tie;
  S.players.forEach(p => { p.pre = p.cr; p.cr = 0; if (!fin.includes(p.i)) { p.out = true; p.pos = -1; p.sh = false; } });
  S.st.forEach(s => { s.cr = 0; s.dead = false; });
  S.storm = shuffle(STALLS.map((_, i) => i)); const i = S.storm[0]; S.st[i].cr = 1; S.storm = [];
  S.final = true; S.over = null; S.teams = false; S.pl = {};
  let n = S.first; while (PL(n).out) n = (n + 1) % S.players.length; S.first = S.cur = n;
  log(`Đua chung kết! Thùng duy nhất nằm ở sạp ${STALLS[i][0]}. Ai lấy được trước thì thắng.`);
  startTurn();
  // việc bỏ bớt bài đang dở lúc ván kết thúc đã bị xoá: bắt bỏ lại cho đủ 6 lá
  S.players.forEach(p => { if (!p.out && p.hand.length > 6 && !S.queue.some(q => q.t === 'limit' && q.seat === p.i)) S.queue.push({ t: 'limit', seat: p.i }); });
  proceed();
}

// ---------- tạo ván ----------
const deck = () => shuffle(Object.entries(CARDS).flatMap(([k, v]) => Array(v.x).fill(k)));
// cfg: [{name, look, sk, bot, team}] ; teams: true/false
export function newGame(cfg, teams) {
  // chơi qua mạng không có chỗ ngồi thật: xáo thứ tự ngồi
  let order = shuffle(cfg.map((c, i) => ({ ...c, oi: i })));
  if (teams) { // xếp xen kẽ các đội
    const g = {}; order.forEach(c => (g[c.team] = g[c.team] || []).push(c));
    const ks = shuffle(Object.keys(g)); order = [];
    for (let r = 0; order.length < cfg.length; r++) ks.forEach(k => { if (g[k][r]) order.push(g[k][r]); });
  }
  const skillsLeft = shuffle(SK.filter(k => !order.some(c => c.sk === k)));
  S = {
    players: order.map((c, i) => ({ i, name: c.name, look: c.look, sk: c.sk || skillsLeft.pop(), skOn: true, bot: !!c.bot, team: c.team || 0, pos: START, sh: false, cr: 0, hand: [], stop: 0, skip: 0, ban: 0, noTake: 0, noMove: false, out: false, oi: c.oi })),
    st: STALLS.map(s => ({ cr: s[4], dead: false })), storm: shuffle(STALLS.map((_, i) => i)), item: deck(), disc: [], reveal: null,
    cur: 0, first: 0, round: 1, phase: 'roll', dice: [], steps: 0, bonus: 0, last: -1, tries: 0, choice: null, win: null, queue: [], pl: {}, pid: 0,
    log: [], final: false, over: null, teams: !!teams, t0: Date.now(), ctrl: -1, moved: 0, again: 0, lcan: 0, mv: { k: 0, who: -1, path: [] }, flash: { k: 0, ids: [] }, seq: 0 };
  FB = [];
  S.players.forEach(p => { for (let i = 0; i < 3; i++) p.hand.push(drawItem()); });
  // ai đổ cao nhất đi trước; hoà thì những người hoà đổ lại
  let cand = S.players.map(p => p.i); const parts = [];
  for (;;) {
    const rolls = cand.map(() => d6()), mx = Math.max(...rolls);
    parts.push(cand.map((i, j) => S.players[i].name + ' ' + rolls[j]).join(', '));
    cand = cand.filter((_, j) => rolls[j] === mx);
    if (cand.length === 1) break;
  }
  S.first = S.cur = cand[0];
  log(`Đổ chọn người đi đầu: ${parts.join('. Hoà, đổ lại: ')}. ${P().name} đi trước.`);
  const n = S.players.length, seq = S.players.map((_, k) => S.players[(S.first + k) % n].name);
  log(`Thứ tự lượt: ${seq.join(' → ')}.`);
  startTurn();
  { const w = waiter(); S.tdl = w >= 0 ? Date.now() + TURN_MS : 0; S.tseat = w; }
  return S;
}

// ---------- hành động ----------
function run(s, fn) {
  S = s; FB = [];
  const r = fn();
  if (FB.length) S.flash = { k: S.flash.k + 1, ids: FB };
  if (r) { S.seq++; const w = waiter(); S.tdl = w >= 0 ? Date.now() + TURN_MS : 0; S.tseat = w; }
  return r;
}
// người (không phải máy) đang phải quyết định, -1 nếu không ai
function waiter() {
  if (!S || S.over || S.win) return -1;
  if (S.choice) return PL(S.choice.seat).bot ? -1 : S.choice.seat;
  if (S.queue.length) return -1;
  if (S.hold && Date.now() < S.hold) return -1;
  const p = P(); if (!p || p.bot || p.out) return -1;
  return ['roll', 'move', 'after', 'shelter'].includes(S.phase) ? p.i : -1;
}
// hết giờ: làm thay bước đang chờ (không dùng bài hộ)
function autoStep() {
  const i = S.tseat, q = PL(i); if (!q || i !== waiter()) return false;
  log(`${q.name} hết giờ, máy làm thay.`);
  if (S.choice) { const ch = S.choice; if (ch.act === 'param' && ch.opts.some(o => o.v === 'x')) resolveChoice('x', i); else resolveChoice(botChoose(q, ch), i); return true; }
  if (S.phase === 'shelter') return doAct(i, { t: 'shroll' }), true;
  if (S.phase === 'roll') return doAct(i, { t: 'roll' }), true;
  if (S.phase === 'move' && S.ctrl < 0) { let bv = -1e9, bp = null; for (const [n, path] of reach(q.pos, S.steps)) { const v = val(q, n); if (v > bv) { bv = v; bp = path; } } if (bp) { moveTo(q, bp); return true; } }
  if (S.phase === 'after' || S.phase === 'move') { nextTurn(); return true; }
  return false;
}
export function act(s, seat, a) { return run(s, () => doAct(seat, a)); }
function doAct(seat, a) {
  if (S.over && a.t !== 'final') return false;
  const p = PL(seat); if (!p || p.out) return false;
  switch (a.t) {
    case 'pref': { // tuỳ chọn riêng: muteSk = không hỏi phản ứng bằng kỹ năng; auto = tự bỏ qua mọi phản ứng
      if (a.muteSk != null) p.muteSk = !!a.muteSk;
      if (a.auto != null) p.auto = !!a.auto;
      if (S.win && S.win.elig.includes(seat) && !S.win.passed.includes(seat) && (p.auto || !reactList(p, S.win, true).length)) {
        S.win.passed.push(seat); if (S.win.elig.every(i => S.win.passed.includes(i))) closeWin();
      }
      break;
    }
    case 'opt': {
      if (!S.choice || S.choice.seat !== seat) return false;
      const o = S.choice.opts.find(o => o.v === a.v); if (!o) return false;
      resolveChoice(o.v, seat); break;
    }
    case 'hpass': { // "cứ đi đi": không dùng bài trong lúc chờ
      if (!S.hold || !(S.holdW || []).includes(seat)) return false;
      S.holdW = S.holdW.filter(i => i !== seat); if (!S.holdW.length) S.hold = 0; break;
    }
    case 'pass': {
      if (!S.win || !S.win.elig.includes(seat) || S.win.passed.includes(seat)) return false;
      S.win.passed.push(seat); if (S.win.elig.every(i => S.win.passed.includes(i))) closeWin(); break;
    }
    case 'react': {
      if (!S.win || !S.win.elig.includes(seat) || S.win.passed.includes(seat)) return false;
      if (!usable(p, a.kind, a.kind === 'card' ? +a.ref : a.ref, S.win)) return false;
      respond(seat, a.kind, a.kind === 'card' ? +a.ref : a.ref); break;
    }
    case 'final': if (!S.over || !S.over.tie) return false; startFinal(); return true;
    case 'card': if (!usable(p, 'card', +a.i, null)) return false; startPlay(p, 'card', +a.i, null); break;
    case 'skill': if (!usable(p, 'skill', p.sk, null)) return false; startPlay(p, 'skill', p.sk, null); break;
    default: {
      if (seat !== S.cur || S.choice || S.win || S.queue.length) return false;
      if (a.t === 'roll') {
        if (S.phase !== 'roll' || p.noMove) return false;
        const d = d6(); S.dice = [d]; S.steps = d + S.bonus; S.phase = 'rolling'; bump(p, 'rolls'); bump(p, 'dsum', d); if (d === 6) bump(p, 'six');
        log(`${p.name} đổ ra ${d}${S.bonus ? ` (+${S.bonus})` : ''}.`);
        S.queue.push({ t: 'win', type: 'roll', data: { seat, sh: 0 } }, { t: 'afterRoll' });
      } else if (a.t === 'shroll') {
        if (S.phase !== 'shelter') return false;
        S.tries++; const d = d6(); S.dice = [d]; S.phase = 'shrolling'; bump(p, 'rolls'); bump(p, 'dsum', d); if (d === 6) bump(p, 'six');
        log(`${p.name} đổ để thoát Lều: ra ${d}.`);
        S.queue.push({ t: 'win', type: 'roll', data: { seat, sh: 1 } }, { t: 'shCheck' });
      } else if (a.t === 'move') {
        if (S.phase !== 'move' || S.ctrl >= 0 || (S.hold && Date.now() < S.hold)) return false;
        const path = reach(p.pos, S.steps).get(+a.n); if (!path) return false;
        moveTo(p, path);
      } else if (a.t === 'end') {
        if (S.phase !== 'after') return false;
        nextTurn(); return true;
      } else return false;
    }
  }
  proceed();
  return true;
}
export function tickTime(s, now) {
  return run(s, () => {
    if (S.win && now >= S.win.dl) { closeWin(); proceed(); return true; }
    if (S.hold && now >= S.hold) { S.hold = 0; S.holdW = []; return true; }
    if (S.tdl && now >= S.tdl && !S.win) { S.tdl = 0; if (autoStep()) { proceed(); return true; } return false; }
    return false;
  });
}

// ---------- quyền của từng người (cho giao diện) ----------
export function options(s, seat) {
  S = s;
  const p = PL(seat), o = { cards: [], skill: false, react: [], reach: [], roll: false, shroll: false, end: false, choice: false, inWin: false };
  if (!p || S.over) return o;
  o.cards = p.hand.map((_, i) => usable(p, 'card', i, null));
  o.skill = !!(p.sk && usable(p, 'skill', p.sk, null));
  if (S.choice && S.choice.seat === seat) o.choice = true;
  if (S.win && S.win.elig.includes(seat) && !S.win.passed.includes(seat)) { o.inWin = true; o.react = reactList(p, S.win, false); }
  const free = seat === S.cur && !S.choice && !S.win && !S.queue.length;
  if (free) {
    o.roll = S.phase === 'roll' && !p.noMove; o.shroll = S.phase === 'shelter'; o.end = S.phase === 'after';
    if (S.phase === 'move' && S.ctrl < 0 && !(S.hold && Date.now() < S.hold)) o.reach = [...reach(p.pos, S.steps).keys()];
  }
  return o;
}
// bản trạng thái gửi cho từng người: giấu bài người khác, thứ tự chồng bài
export function viewFor(s, seat, all) {
  S = s;
  const v = JSON.parse(JSON.stringify(s));
  if (!all) {
    v.players.forEach(q => { if (q.i !== seat) q.hand = q.hand.map(() => '?'); });
    if (v.choice && v.choice.seat !== seat) v.choice = { seat: v.choice.seat, act: 'wait', what: v.choice.act, prompt: '', opts: [] };
  }
  v.tdlLeft = s.tdl ? Math.max(0, s.tdl - Date.now()) : 0;
  // ô người đang tới lượt có thể đi tới: cho mọi người cùng xem
  // kể cả lúc vừa đổ xong, đang chờ người khác phản ứng (Đổi xí ngầu, Khoá Chân…): đánh dấu sẵn theo số hiện tại
  { const p = s.players[s.cur], rolling = s.phase === 'rolling' && s.steps > 0 && p && !p.noMove;
    v.peek = (s.phase === 'move' || rolling) && !s.over && p && !p.sh && !p.out ? [...reach(p.pos, s.steps).keys()] : [];
    v.peekSoon = rolling || (s.phase === 'move' && s.hold > Date.now()); }
  v.holdLeft = s.hold ? Math.max(0, s.hold - Date.now()) : 0;
  v.storm = v.storm.map(() => -1); v.item = v.item.length; v.queue = v.queue.length;
  return v;
}

// ---------- bot ----------
function val(p, n) {
  const nd = N[n]; let v = 0;
  const occ = others(p).filter(q => !q.sh && q.pos === n); if (occ.length) v += occ.some(q => q.cr > 0) ? 7 : 0.5;
  switch (nd.t) {
    case 'sap': { const s = S.st[nd.st]; if (!s.dead && s.cr > 0 && !p.noTake) v += 10 + s.cr * 0.3; break; }
    case 'cho': if (left() > 0 && !p.noTake) v += 9; break;
    case 'hoi': if (!p.skOn) v += 4; break;
    case 'them': if (p.hand.length < 6) v += 3; break;
    case 'pha': v += 1.5; break; case 'bot': v -= 2; break; case 'ngap': v -= 4; break;
    case 'mat': v -= p.cr ? 5 : 1; break; case 'loc': v -= 1.5; break; case 'cay': v -= 7; break;
  }
  return v;
}
const goodNode = n => { const nd = N[n]; return (nd.t === 'sap' && !S.st[nd.st].dead && S.st[nd.st].cr > 0) || (nd.t === 'cho' && left() > 0); };
const PRI = { gay: 9, ke: 8, dathang: 9, gianh: 9, aomua: 6, dike: 7, xivang: 7, thuyen: 6, giay: 5, tay: 6, voichuoi: 4, qua: 6, giayra: 5, khoachan: 4, dongcua: 4, rao: 4, coibao: 2, rure: 2, daubung: 5, muibanh: 3, coi: 3, bam: 3, ve: 3, ongnhom: 2, phatqua: 3 };
const pri = k => PRI[k] ?? 3;
const leader = p => others(p).sort((a, b) => b.cr - a.cr || b.hand.length - a.hand.length)[0];
function botParam(p, pl, need, opts) {
  const real = opts.filter(o => o.v !== 'x');
  const k = pl.k;
  if (need.kind === 'player') {
    const helpful = ['giayra', 'thongHanh', 'choGiup'].includes(k);
    if (helpful) { const me = real.find(o => o.v === p.i); if (me) return me.v; }
    if (['ruNgu', 'khoachan'].includes(k)) { const L = leader(p); if (L && real.some(o => o.v === L.i)) return L.i; }
    return real.reduce((a, b) => { const qa = PL(a.v), qb = PL(b.v); const sa = (qa.i === p.i ? -99 : qa.cr * 2 + qa.hand.length * 0.5), sb = (qb.i === p.i ? -99 : qb.cr * 2 + qb.hand.length * 0.5); return sb > sa ? b : a; }).v;
  }
  if (need.kind === 'stall') return real.reduce((a, b) => S.st[b.v].cr > S.st[a.v].cr ? b : a).v;
  if (need.kind === 'num') { const best = [1, 2, 3, 4, 5, 6].map(v => ({ v, s: Math.max(-99, ...[...reach(p.pos, v + S.bonus).keys()].map(n => val(p, n))) })); return best.reduce((a, b) => b.s > a.s ? b : a).v; }
  if (need.kind === 'hand') return real.reduce((a, b) => pri(p.hand[b.v]) < pri(p.hand[a.v]) ? b : a).v;
  if (need.kind === 'node') {
    if (k === 'dayManh') return real.reduce((a, b) => val(PL(pl.par.t), b.v) < val(PL(pl.par.t), a.v) ? b : a).v;
    return real.reduce((a, b) => dist(b.v, goodNode) < dist(a.v, goodNode) ? b : a).v;
  }
  return real[rnd(real.length)].v;
}
function botChoose(p, ch) {
  const o = ch.opts.filter(x => x.v !== 'x'), by = f => o.reduce((a, b) => f(b) > f(a) ? b : a).v;
  switch (ch.act) {
    case 'param': { const pl = S.pl[ch.data.pid]; const def = defOf(pl); const need = def.needs.find(n => n.key === ch.data.key); return botParam(p, pl, need, ch.opts); }
    case 'kick': { const q = PL(ch.data.v); if (S.teams && q.team === p.team) return -1; // không đá đồng đội
      return o.filter(x => x.v >= 0).reduce((a, b) => -val(q, b.v) > -val(q, a.v) ? b : a).v; }
    case 'cho': return by(x => S.st[x.v].cr);
    case 'pha': return by(x => -dist(x.v < 0 ? p.pos : x.v, goodNode) + (x.v < 0 ? 0.1 : 0));
    case 'discard': return by(x => -pri(p.hand[x.v]));
    case 'ongnhom': return pri(S.item[0]) >= 5 ? 0 : 1;
    case 'dest': { const mover = P(); return mover.i === p.i || (S.teams && mover.team === p.team) ? by(x => val(mover, x.v)) : by(x => -val(mover, x.v)); }
  }
  return o[rnd(o.length)].v;
}
function botReact(q) {
  const w = S.win, list = reactList(q, w, false), has = k => list.find(r => r.ref === k || (r.kind === 'skill' && r.ref === k));
  const pick = r => { respond(q.i, r.kind, r.ref); return true; };
  const ally = i => S.teams && PL(i).team === q.team;
  if (w.type === 'card') {
    const o = S.pl[w.data.pid];
    if (o && !ally(o.seat)) {
      const targeted = o.par.t === q.i || o.par.t2 === q.i;
      if (targeted && has('gay')) return pick(has('gay'));
      if (targeted && has('lacQuan')) return pick(has('lacQuan'));
      if ((targeted || ['dathang', 'gianh', 'ghienAn'].includes(o.k)) && has('ke') && Math.random() < 0.7) return pick(has('ke'));
      if (has('batChuoc') && pri(o.k) >= 5) return pick(has('batChuoc'));
      if (has('buaQuen') && o.kind === 'skill' && Math.random() < 0.5) return pick(has('buaQuen'));
    }
  } else if (w.type === 'take') {
    if (!ally(w.data.seat)) for (const k of ['huongKe', 'dike', 'thuHo']) if (has(k)) return pick(has(k));
    if (has('gianh') && !ally(w.data.seat) && Math.random() < 0.5) return pick(has('gianh'));
  } else if (w.type === 'land') {
    const bad = TT[N[w.data.node].t][4] === 'xau', lander = w.data.seat;
    if (bad && (lander === q.i || ally(lander))) { if (has('aomua')) return pick(has('aomua')); if (has('moiTra')) return pick(has('moiTra')); }
  } else if (w.type === 'roll' && !w.data.sh) {
    const r = PL(w.data.seat), L = leader(q);
    if (!ally(r.i) && L && r.i === L.i && Math.random() < 0.6) for (const k of ['rao', 'chanLoi', 'latNguoc']) if (has(k)) return pick(has(k));
  }
  S.win.passed.push(q.i); if (S.win.elig.every(i => S.win.passed.includes(i))) closeWin();
  return true;
}
function botTurn(p) {
  const opt = options(S, p.i);
  const useC = k => { const i = p.hand.findIndex((c, j) => c === k && opt.cards[j]); if (i >= 0) { startPlay(p, 'card', i, null); return true; } return false; };
  const useS = k => { if (p.sk === k && opt.skill) { startPlay(p, 'skill', k, null); return true; } return false; };
  if (S.phase === 'shelter') return useC('giayra') || useS('thongHanh') || (doAct(p.i, { t: 'shroll' }), true);
  if (S.phase === 'roll' || S.phase === 'after') {
    if (useC('dathang') || useS('ghienAn') || useC('gianh') || useS('tuThien')) return true;
    if (others(p).some(q => q.hand.length > 2) && (useC('tay') || useS('kheoMom'))) return true;
    if (p.hand.length <= 4 && (useC('qua') || useS('lumLat'))) return true;
  }
  if (S.phase === 'roll') {
    if (Math.random() < 0.5 && useS('quenDuong')) return true;
    return doAct(p.i, { t: 'roll' }), true;
  }
  if (S.phase === 'move') {
    const best = st => { let bv = -1e9, bp = null; for (const [n, path] of reach(p.pos, st)) { const v = val(p, n) + Math.random() * 0.3; if (v > bv) { bv = v; bp = path; } } return { bv, bp }; };
    const b = best(S.steps);
    if (b.bv < 9) {
      if (useC('xivang') || useS('tayVang')) return true;
      for (let v = 1; v <= 6; v++) if (best(v + S.bonus).bv > b.bv + 2 && useC('xi' + v)) return true;
      if (best(S.steps + 2).bv > b.bv + 2 && useC('giay')) return true;
      if (b.bv < 2 && useS('diHo')) return true;
    }
    moveTo(p, b.bp); return true;
  }
  if (S.phase === 'after') { if (useS('chayTiep')) return true; nextTurn(); return true; }
  return false;
}
export function pendingBot(s) {
  S = s;
  if (!S || S.over) return false;
  if (S.choice) return PL(S.choice.seat).bot;
  if (S.win) return S.win.elig.some(i => PL(i).bot && !S.win.passed.includes(i));
  return P().bot && !S.queue.length;
}
export function botStep(s) {
  return run(s, () => {
    if (S.over) return false;
    if (S.choice) { const q = PL(S.choice.seat); if (!q.bot) return false; resolveChoice(botChoose(q, S.choice), q.i); proceed(); return true; }
    if (S.win) { const i = S.win.elig.find(i => PL(i).bot && !S.win.passed.includes(i)); if (i === undefined) return false; botReact(PL(i)); proceed(); return true; }
    const p = P(); if (!p.bot || S.queue.length) return false;
    if (S.phase === 'move' && S.hold && Date.now() < S.hold) return false; // chờ người khác dùng bài
    const r = botTurn(p); proceed(); return r;
  });
}
