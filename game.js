// Chạy Bão — luật chơi dùng chung cho server và trình duyệt.
// Mọi hàm xuất ra nhận state s; bên trong dùng biến S tạm (JS đơn luồng nên an toàn).

export const C = 72, M = 48;
export const X = c => M + c * C + C / 2, Y = r => M + r * C + C / 2;
const rnd = n => Math.floor(Math.random() * n);
const d6 = () => 1 + rnd(6);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// mã phòng tự do: chữ (có dấu cũng được), số, - và _, tối đa 16 ký tự; dấu cách thành -
export const roomCode = x => String(x || '').normalize('NFC').trim().replace(/\s+/g, '-').toUpperCase().replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 16);
// Nhịp chơi (ms).
// turn: giờ để quyết định; whole: một đồng hồ cho cả lượt (không đặt lại sau mỗi thao tác); other: giờ cho người khác khi họ phải chọn
// win: giờ phản ứng mỗi lần; winAll: tổng giờ phản ứng của một lượt; hold: chờ người khác kịp dùng bài sau khi đổ
// act, quick, step: máy nghĩ trước mỗi việc, trước khi chọn/phản ứng, mỗi ô khi quân đi; kick: đá tối đa mấy người mỗi lần đi; near: ai cách quá bấy nhiêu ô thì không được hỏi
export const PACES = {
  nho: { turn: 30000, win: 9000, hold: 5000, act: 1600, quick: 1150, step: 300, kick: 99 },
  lon: { turn: 10000, whole: 1, other: 5000, win: 2500, winAll: 4500, hold: 0, act: 650, quick: 420, step: 160, kick: 2, near: 5, ask: 3 } };
export const paceOf = s => PACES[s && s.map] || PACES.nho;

// tên, màu, ô nhà, các lối vào, số thùng, sạp đồ ăn?
// Số lượng theo bộ gốc: 20 sạp, 32 thùng, 27 lối vào.
// 11 sạp đồ ăn 1 thùng (7 sạp 2 lối, 4 sạp 1 lối); 9 sạp đồ dùng 1 lối (6 sạp 2 thùng, 3 sạp 3 thùng).
const STALLS_NHO = [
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
const SPEC_NHO = {
  '0,0': 'start', '12,0': 'pha', '12,8': 'pha', '0,8': 'pha', '4,4': 'pha', '6,0': 'loc', '6,8': 'loc',
  '10,0': 'cay', '12,6': 'cay', '2,8': 'cay', '0,6': 'mat', '2,4': 'mat', '10,8': 'mat',
  '2,0': 'them', '8,2': 'them', '0,4': 'them', '10,4': 'them', '4,1': 'bot', '8,5': 'bot', '11,4': 'bot',
  '8,0': 'hoi', '5,4': 'hoi', '12,4': 'hoi', '0,2': 'ngap', '4,6': 'ngap', '7,4': 'ngap', '12,5': 'cua', '6,4': 'cho'};
// Chợ Lớn: 45 sạp (24 sạp đồ ăn 1 thùng, 14 sạp 2 thùng, 7 sạp 3 thùng), 59 lối vào, 138 ô
const STALLS_LON = [
  ['Nước Mắm', '#a2562b', [1,1], [[0, 1], [1, 0]], 1, 1],
  ['Dưa Hấu', '#cc3b4a', [1,11], [[0, 11], [1, 12]], 1, 1],
  ['Kem', '#e07a9a', [3,11], [[4, 11], [3, 12]], 1, 1],
  ['Phở', '#3f8f86', [5,5], [[5, 4], [4, 5]], 1, 1],
  ['Bắp Luộc', '#d1a512', [7,3], [[7, 4], [8, 3]], 1, 1],
  ['Kẹo Lạc', '#a07818', [9,11], [[8, 11], [9, 12]], 1, 1],
  ['Mía Đá', '#78a03c', [11,1], [[12, 1], [11, 0]], 1, 1],
  ['Dừa Tươi', '#5c940d', [13,7], [[13, 8], [12, 7]], 1, 1],
  ['Bánh Đa', '#c97a45', [15,1], [[15, 0], [16, 1]], 1, 1],
  ['Mứt Gừng', '#c98316', [15,7], [[16, 7], [15, 8]], 1, 1],
  ['Bánh Mì', '#c4852f', [17,11], [[16, 11], [17, 12]], 1, 1],
  ['Cá Khô', '#5a7f94', [19,3], [[20, 3], [19, 4]], 1, 1],
  ['Xôi Gấc', '#c2255c', [19,9], [[19, 8], [20, 9]], 1, 1],
  ['Cà Phê', '#6f4a30', [19,11], [[19, 12], [20, 11]], 1, 1],
  ['Sữa Đậu', '#8d7a5a', [1,9], [[1, 8]], 1, 1],
  ['Bánh Chưng', '#2f7d4a', [3,7], [[3, 8]], 1, 1],
  ['Chuối', '#c9a227', [5,3], [[4, 3]], 1, 1],
  ['Mực Nướng', '#d9480f', [5,11], [[5, 12]], 1, 1],
  ['Trà', '#4c8a3e', [7,9], [[8, 9]], 1, 1],
  ['Khoai Nướng', '#a63f6b', [9,9], [[9, 8]], 1, 1],
  ['Chè', '#b5579a', [11,9], [[12, 9]], 1, 1],
  ['Trứng Muối', '#7f8fa0', [13,11], [[12, 11]], 1, 1],
  ['Cốm', '#6d9b3a', [17,3], [[16, 3]], 1, 1],
  ['Muối Biển', '#4f8aa3', [19,1], [[19, 0]], 1, 1],
  ['Chiếu Cói', '#a8923f', [1,7], [[0, 7]], 2, 0],
  ['Nồi Đất', '#a34a2c', [3,3], [[3, 4]], 2, 0],
  ['Sách Cũ', '#5d6f8f', [3,9], [[4, 9]], 2, 0],
  ['Guốc Mộc', '#a5603a', [5,7], [[4, 7]], 2, 0],
  ['Gốm Sứ', '#3f55a8', [5,9], [[5, 8]], 2, 0],
  ['Diều Giấy', '#2f86c9', [7,7], [[7, 8]], 2, 0],
  ['Quạt Giấy', '#cf5a7c', [7,11], [[7, 12]], 2, 0],
  ['Nón Lá', '#7a8f2a', [9,7], [[8, 7]], 2, 0],
  ['Ngư Cụ', '#2b6cb0', [11,3], [[11, 4]], 2, 0],
  ['Dây Thừng', '#6d5bd0', [13,3], [[12, 3]], 2, 0],
  ['Áo Phao', '#0b7285', [15,3], [[15, 4]], 2, 0],
  ['Vải Lụa', '#a04fb0', [15,11], [[15, 12]], 2, 0],
  ['Mây Tre', '#957033', [17,5], [[17, 4]], 2, 0],
  ['Chổi Đót', '#8b7a34', [19,7], [[20, 7]], 2, 0],
  ['Nến', '#d9607a', [3,1], [[4, 1]], 3, 0],
  ['Chuông Gió', '#3a9a9a', [5,1], [[5, 0]], 3, 0],
  ['Đèn Dầu', '#b98a00', [7,5], [[8, 5]], 3, 0],
  ['Trống Da', '#b83a30', [9,1], [[9, 0]], 3, 0],
  ['Lồng Chim', '#7b6a4e', [11,7], [[11, 8]], 3, 0],
  ['Đèn Lồng', '#d64a2a', [15,9], [[16, 9]], 3, 0],
  ['Ô Dù', '#c8423b', [17,7], [[17, 8]], 3, 0]];
const SPEC_LON = {
    '4,0': 'start', '10,0': 'start', '16,0': 'start', '4,12': 'start', '10,12': 'start', '16,12': 'start', '0,0': 'pha', '20,0': 'pha', '20,12': 'pha',
    '0,12': 'pha', '8,4': 'pha', '12,8': 'pha', '12,2': 'pha', '8,10': 'pha', '10,4': 'cho', '2,4': 'cho', '16,5': 'cua', '16,6': 'cay',
    '12,5': 'loc', '13,12': 'them', '20,1': 'bot', '14,0': 'mat', '11,12': 'hoi', '20,8': 'them', '9,4': 'them', '4,4': 'cay', '0,2': 'them',
    '10,8': 'mat', '4,8': 'them', '16,2': 'them', '2,12': 'mat', '6,12': 'bot', '20,6': 'hoi', '20,10': 'ngap', '0,5': 'hoi', '8,0': 'ngap',
    '1,4': 'mat', '0,9': 'cay', '8,12': 'cay', '0,6': 'loc', '3,0': 'loc', '18,12': 'mat', '6,0': 'them', '12,12': 'ngap', '12,4': 'hoi',
    '0,10': 'them', '4,10': 'ngap', '12,0': 'them', '16,8': 'bot', '4,2': 'bot', '16,4': 'ngap', '20,4': 'loc', '17,0': 'hoi', '6,8': 'hoi',
    '8,2': 'mat', '8,6': 'bot', '14,12': 'loc', '18,0': 'cay', '7,0': 'hoi', '2,8': 'bot', '0,3': 'ngap'};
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
  rua: { n: 'Ông Rùa', c: '#169c98' }, cu: { n: 'Chị Cú', c: '#2e67d1' }, gau: { n: 'Anh Gấu', c: '#d6403a' },
  trau: { n: 'Chú Trâu', c: '#59606e' }, vit: { n: 'Cậu Vịt', c: '#c98a08' }, tho: { n: 'Nàng Thỏ', c: '#c95a80' }, heo: { n: 'Út Heo', c: '#d0606c' }, ech: { n: 'Thầy Ếch', c: '#4f8f2a' }, cao: { n: 'Dì Cáo', c: '#c9561c' },
  ga: { n: 'Cô Gà', c: '#b8402c' }, khi: { n: 'Tư Khỉ', c: '#7a4a2c' }, chuot: { n: 'Tèo Chuột', c: '#6b7484' }, ho: { n: 'Đại Hổ', c: '#c96f10' }, truc: { n: 'Bé Trúc', c: '#3f7f3a' }, haicau: { n: 'Hải Cẩu', c: '#4f6a88' },
  cua: { n: 'Ba Cua', c: '#c8332f' }, muc: { n: 'Cô Mực', c: '#9a45a0' }, rong: { n: 'Cậu Rồng', c: '#1f7f5e' }, nhim: { n: 'Bé Nhím', c: '#8a5a34' }, raica: { n: 'Chị Rái Cá', c: '#6f4a30' }, de: { n: 'Em Dê', c: '#6f5a9e' },
  cho: { n: 'Cún Con', c: '#a86a24' }, canhcut: { n: 'Cánh Cụt', c: '#2f3f68' }, voi: { n: 'Bác Voi', c: '#5f6f8f' }, bo: { n: 'Bò Sữa', c: '#3a6ea8' }, sutu: { n: 'Sư Tử', c: '#a8661a' }, doi: { n: 'Dơi Đêm', c: '#55467a' } };
export const LK = Object.keys(LOOKS);
// người chọn trúng nhân vật một máy đang dùng thì hai bên đổi cho nhau; trả về false nếu người khác đã chọn
export function pickLook(seats, s, k) {
  const o = seats.find(x => x !== s && x.look === k); if (o && !o.bot) return false;
  if (o) { if (/^Máy /.test(o.name) && !seats.some(x => x !== o && x.name === 'Máy ' + LOOKS[s.look].n)) o.name = 'Máy ' + LOOKS[s.look].n; o.look = s.look; } s.look = k; return true;
}
// biểu cảm nhanh trong ván
export const EMOS = { cuoi: 'Cười', khoc: 'Khóc', gian: 'Giận', hoang: 'Hoảng', tim: 'Thả tim', votay: 'Vỗ tay', nhanh: 'Nhanh lên!', camon: 'Cảm ơn!' };
// màu đội: c = màu cờ/nền, k = màu chữ trên nền sáng, fg = màu chữ trên nền c
export const TEAMS = { 1: { n: 'Đỏ', c: '#e0443a', k: '#a8231b', fg: '#fff' }, 2: { n: 'Xanh', c: '#2b6fd6', k: '#1a4b9c', fg: '#fff' }, 3: { n: 'Vàng', c: '#f2b51c', k: '#8a5a00', fg: '#3d2a00' },
  4: { n: 'Lục', c: '#2f9e57', k: '#1c6b38', fg: '#fff' }, 5: { n: 'Tím', c: '#8a4fd0', k: '#5f2ba0', fg: '#fff' }, 6: { n: 'Hồng', c: '#ff8fb0', k: '#a3315a', fg: '#3d1524' } };
export const teamName = t => 'Đội ' + (TEAMS[t] ? TEAMS[t].n : t);

// ---------- bản đồ ----------
// SAFE: vùng còn an toàn sau mỗi đợt bão của chế độ Sinh tồn, [cột đầu, hàng đầu, cột cuối, hàng cuối]; null = không còn chỗ nào
function buildMap(d) {
  const N = [], at = {}, { GW, GH, STALLS, SPEC } = d;
  const add = (c, r) => { const k = c + ',' + r; if (at[k] != null) return; at[k] = N.length; N.push({ id: N.length, c, r, t: SPEC[k] || 'trong', st: -1, k }); };
  for (let r = 0; r < GH; r += 4) for (let c = 0; c < GW; c++) add(c, r);
  for (let c = 0; c < GW; c += 4) for (let r = 1; r < GH - 1; r++) if (r % 4) add(c, r);
  const ENTRIES = STALLS.map((s, i) => s[3].map(e => { const n = N[at[e.join(',')]]; n.t = 'sap'; n.st = i; return n.id; }));
  N.forEach(n => n.adj = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => at[(n.c + a) + ',' + (n.r + b)]).filter(v => v != null));
  const ids = t => N.filter(n => n.t === t).map(n => n.id), STARTS = ids('start');
  const inR = (z, c, r) => !!z && c >= z[0] && c <= z[2] && r >= z[1] && r <= z[3];
  // far[k][n]: từ ô n tới chỗ an toàn của đợt k còn mấy bước
  const far = d.SAFE.map(z => { const f = N.map(n => inR(z, n.c, n.r) ? 0 : 99); if (z) for (let ch = true; ch;) { ch = false; N.forEach(n => n.adj.forEach(v => { if (f[v] + 1 < f[n.id]) { f[n.id] = f[v] + 1; ch = true; } })); } return f; });
  return { ...d, N, at, ENTRIES, FER: ids('pha'), STARTS, START: STARTS[0], CUA: ids('cua')[0], MARKET: d.MARKETS[0], VW: M * 2 + GW * C, VH: M * 2 + GH * C, inR, far };
}
export const MAPS = {
  nho: buildMap({ id: 'nho', n: 'Chợ Nhỏ', max: 6, GW: 13, GH: 9, STALLS: STALLS_NHO, SPEC: SPEC_NHO, MARKETS: [[6, 5]], TENT: [10, 5],
    FERRY: { '12,0': 'Mũi Đá', '12,8': 'Cầu Tre', '0,8': 'Bãi Cát', '4,4': 'Ngã Tư' },
    SAFE: [[0, 0, 12, 8], [0, 4, 12, 8], [4, 4, 12, 8], [4, 4, 8, 8], null], ZONES: ['', 'dãy sạp phía trên', 'khu bên trái', 'khu Lều', 'cả chợ'] }),
  lon: buildMap({ id: 'lon', n: 'Chợ Lớn', max: 30, GW: 21, GH: 13, STALLS: STALLS_LON, SPEC: SPEC_LON, MARKETS: [[10, 5], [2, 5]], TENT: [14, 5],
    FERRY: { '0,0': 'Mũi Đá', '20,0': 'Cồn Dừa', '20,12': 'Cầu Tre', '0,12': 'Bãi Cát', '8,4': 'Ngã Tư', '12,8': 'Gò Mây', '12,2': 'Rạch Sen', '8,10': 'Vàm Cá' },
    SAFE: [[0, 0, 20, 12], [4, 0, 16, 12], [4, 4, 16, 8], [8, 4, 12, 8], null], ZONES: ['', 'hai đầu chợ', 'hai mép trên và dưới', 'vòng quanh chợ chính', 'cả chợ'] }) };
// Bản đồ đang dùng. Nơi nào import các tên này đều thấy giá trị mới ngay sau setMap (live binding), nên đừng chép chúng ra biến riêng.
export let MAP, GW, GH, VW, VH, STALLS, SPEC, FERRY, MARKET, MARKETS, TENT, N, at, ENTRIES, START, STARTS, CUA, FER;
export function setMap(id) {
  const m = MAPS[id] || MAPS.nho; if (m === MAP) return m;
  MAP = m; ({ GW, GH, VW, VH, STALLS, SPEC, FERRY, MARKET, MARKETS, TENT, N, at, ENTRIES, START, STARTS, CUA, FER } = m); return m;
}
setMap('nho');
export const mapOf = s => MAPS[s && s.map] || MAPS.nho;
export const nodeName = n => { const d = N[n]; return d.t === 'sap' ? 'Trước sạp ' + STALLS[d.st][0] : d.t === 'pha' ? 'Bến ' + FERRY[d.k] : TT[d.t][0]; };

export function reach(start, k, sc) { // sc(đường): điểm của đường, để trong các đường cùng tới một ô thì lấy đường lợi nhất
  let cur = new Map([[start + '|-1', [start]]]);
  for (let s = 0; s < k; s++) {
    const nx = new Map();
    for (const [key, path] of cur) {
      const [u, pr] = key.split('|').map(Number);
      for (const v of N[u].adj) if (v !== pr) { const kk = v + '|' + u; if (!nx.has(kk)) nx.set(kk, path.concat(v)); else if (sc) { const a = path.concat(v); if (sc(a) > sc(nx.get(kk))) nx.set(kk, a); } }
    }
    cur = nx;
  }
  const res = new Map();
  for (const [key, path] of cur) { const n = +key.split('|')[0]; if (!res.has(n) || (sc && sc(path) > sc(res.get(n)))) res.set(n, path); }
  return res;
}
function dist(from, ok) {
  if (!N[from]) return 99; // đang ở trong Lều
  const seen = new Set([from]); let q = [from], d = 0;
  while (q.length) { if (q.some(ok)) return d; const nq = []; for (const u of q) for (const v of N[u].adj) if (!seen.has(v)) { seen.add(v); nq.push(v); } q = nq; d++; }
  return 99;
}

// ---------- chế độ ----------
export const WINS = { nhieu: { n: 'Nhiều thùng', d: 'Hết vòng hoặc hết hàng, ai giữ nhiều thùng nhất thì thắng.' }, sinhton: { n: 'Sinh tồn', d: 'Bão chiếm dần khu chợ. Đứng trong bão mất 1 thùng mỗi lượt, hết thùng thì bị loại. Người cuối cùng còn lại thắng.' } };
// Chợ Lớn đi hết lượt mọi người mất vài phút, nên đông thì ít vòng
export const roundsFor = n => n >= 25 ? 4 : n >= 17 ? 6 : n >= 10 ? 10 : 12;
// bao nhiêu vòng thì bão chiếm thêm một vùng (Sinh tồn)
export const stormEvery = n => n >= 17 ? 1 : n >= 9 ? 2 : 3;
// thời lượng ước tính (phút), theo tools/sim.mjs, tools/load.mjs và nhật ký ván thật. Chợ Lớn: người thật khoảng 15 giây mỗi lượt, máy 7 giây; ng: số người thật
export const estMin = (map, n, win, rounds, ng = n / 2) => {
  const tl = map === 'lon' ? (15 * ng + 7 * (n - ng)) / n : 11;
  if (win === 'sinhton') return Math.max(4, Math.round(n * (4 * stormEvery(n) + 3) * (map === 'lon' ? .01 * tl : .15)));
  return map === 'lon' ? Math.max(3, Math.round(n * (rounds || roundsFor(n)) * tl / 60)) : 15;
};
// ô n đã nằm trong bão / sắp nằm trong bão (Sinh tồn)
export const inStorm = (s, n) => !!(s && s.z) && mapOf(s).far[s.z.k][n] > 0;
export const stormSoon = (s, n) => !!(s && s.z) && s.z.warn > s.z.k && mapOf(s).far[s.z.warn][n] > 0;

// ---------- state helpers ----------
let S = null, FB = [];
const use = s => { S = s; setMap(s && s.map); }; // server chạy nhiều phòng cùng lúc, mỗi phòng một bản đồ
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
// số bước theo mặt xí ngầu: đang đi khập khiễng thì chỉ được nửa số (làm tròn lên)
const stepsOf = v => (P() && P().cham ? Math.ceil(v / 2) : v) + S.bonus;
function setDie(v) { S.dice = [v]; S.steps = stepsOf(v); }
// đồ nằm dưới đất: S.gr = [{ n: ô, k: 'thung' | 'sau', by: người đặt }]
const grAt = (n, k) => (S.gr || []).findIndex(g => g.n === n && (!k || g.k === k));
const trapFor = (p, n) => (S.gr || []).findIndex(g => g.n === n && g.k === 'sau' && g.by !== p.i);
function drop(n, k, by = -1) { (S.gr || (S.gr = [])).push({ n, k, by }); }
const grScore = p => S.gr && S.gr.length ? path => { let v = 0; for (let i = 1; i < path.length; i++) { if (trapFor(p, path[i]) >= 0) return v - 3; if (grAt(path[i], 'thung') >= 0) v += 2; } return v; } : null;
// các ô người p tới được với số bước hiện tại (Thong Thả: dừng sớm hơn cũng được)
function goTo(p, k = S.steps) {
  const sc = grScore(p); if (!S.free) return reach(p.pos, k, sc);
  const m = new Map(); for (let i = k; i >= 1; i--) for (const [n, path] of reach(p.pos, i, sc)) if (n !== p.pos && !m.has(n)) m.set(n, path);
  return m;
}
function pickUp(p, n) { let i; while ((i = grAt(n, 'thung')) >= 0) { S.gr.splice(i, 1); p.cr++; bump(p, 'found'); log(`${p.name} nhặt được 1 thùng rơi.`); } }
function stepTrap(p, n) {
  const i = trapFor(p, n); if (i < 0) return false; const g = S.gr[i]; S.gr.splice(i, 1);
  if (p.hand.length) S.disc.push(p.hand.splice(rnd(p.hand.length), 1)[0]);
  bump(p, 'trap'); if (S.players[g.by]) bump(S.players[g.by], 'trapped');
  log(`${p.name} giẫm phải sầu riêng${S.players[g.by] ? ` của ${S.players[g.by].name}` : ''}, đau quá đứng lại và rơi 1 lá.`); return true;
}
const near = (q, k) => { if (!N[q.pos]) return []; const m = steps(q.pos, k); return S.players.filter(o => o !== q && onB(o) && m.has(o.pos)); };
const rest = q => Object.assign(q, { stop: 0, skip: 0, ban: 0, noTake: 0, say: 0, cham: 0, lo: 0, yeu: null });
function dizzy(q) { q.say = 1; log(`${q.name} say sóng, lần đi tới sẽ loạng choạng.`); }
function charm(q, p) { q.yeu = p.i; log(`${q.name} mê ${p.name}, thùng lấy được kế tiếp sẽ đem tặng.`); }
function glue(a, b) { [a, b].forEach(x => { if (x.keo != null && S.players[x.keo]) S.players[x.keo].keo = null; }); a.keo = b.i; b.keo = a.i; log(`${a.name} và ${b.name} bị dính vào nhau.`); }
const swapHands = (a, b) => { const h = a.hand; a.hand = b.hand; b.hand = h; };
// hết lượt mà đang cầm pháo: có ai đứng cùng ô hay sát bên thì pháo nhảy sang họ, không thì nổ
function firework(p) {
  if (!p.phao) return; const c = near(p, 1).filter(q => !q.phao && !q.hide), k = p.phao; p.phao = 0;
  if (c.length && k < 5) { const q = c.sort((a, b) => b.cr - a.cr)[0]; q.phao = k + 1; log(`Pháo nhảy từ ${p.name} sang ${q.name}.`); return; }
  bump(p, 'boom'); log(`Pháo nổ trên tay ${p.name}!`);
  if (p.cr > 0) loseCrate(p, 'pháo nổ'); else if (p.hand.length) { S.disc.push(p.hand.splice(rnd(p.hand.length), 1)[0]); log(`${p.name} cháy mất 1 lá.`); }
}
// dịch chuyển tức thời; người trong Lều chỉ ra được bằng escapeTo
function teleport(q, n) {
  if (q.out || !N[n]) return false;
  if (q.sh) { log(`${q.name} đang ở trong Lều, không di chuyển được.`); return false; }
  q.pos = n; S.mv = { k: S.mv.k + 1, who: q.i, path: [n] }; return true;
}
function toShelter(q) { if (q.sh || q.out) return; if (S.noTent) { log(`Lều đã bị bão cuốn, ${q.name} đứng yên tại chỗ.`); return; } q.sh = true; q.pos = -1; bump(q, 'shelter'); log(`${q.name} bị đưa vào Lều Trú Ẩn.`); if (q.i === S.cur && ['roll', 'move', 'rolling'].includes(S.phase)) S.phase = 'after'; }
function escapeTo(q, n) { q.sh = false; q.pos = n; S.mv = { k: S.mv.k + 1, who: q.i, path: [n] }; log(`${q.name} ra khỏi Lều.`); if (q.i === S.cur && ['shelter', 'shrolling'].includes(S.phase)) S.phase = 'roll'; }
function freeze(q) {
  if (q.i === S.cur && !S.moved && ['roll', 'move', 'rolling', 'shelter', 'shrolling'].includes(S.phase)) { q.noMove = true; if (['roll', 'move', 'shelter'].includes(S.phase)) S.phase = 'after'; log(`${q.name} không được di chuyển lượt này.`); }
  else { q.stop = 1; log(`${q.name} sẽ không được di chuyển ở lượt tới.`); }
}
function loseCrate(q, why, to, n = 1) {
  if (q.cr <= 0) return false; n = Math.min(n, q.cr);
  q.cr -= n; bump(q, 'lost', n); if (to) { to.cr += n; bump(to, 'stole', n); log(`${to.name} lấy ${n} thùng của ${q.name}.`); } else log(`${q.name} mất ${n} thùng (${why}).`);
  return true;
}
function takeFrom(p, i, quiet) {
  const s = S.st[i];
  if (p.noTake) { log(`${p.name} đang bị Đóng Cửa, không lấy được thùng ở sạp.`); return; }
  if (s.dead || s.cr <= 0) { if (!quiet) log(`Sạp ${STALLS[i][0]} không còn hàng.`); return; }
  const had = s.cr, n = ev('vang') ? Math.min(2, had) : 1; s.cr -= n; p.cr += n; S.last = i; bump(p, 'take', n);
  log(`${p.name} lấy ${n} thùng ở sạp ${STALLS[i][0]}.`);
  if (p.yeu != null && !S.final) { const q = S.players[p.yeu]; p.yeu = null; if (q && !q.out) { log(`${p.name} đem thùng tặng ${q.name}.`); loseCrate(p, '', q); } }
  if (S.final) { S.over = { win: p.i, final: true }; S.phase = 'over'; S.t1 = Date.now(); S.queue = []; S.choice = null; S.win = null; log(`${p.name} lấy được thùng cuối và thắng chung kết!`); return; }
  S.queue.unshift({ t: 'win', type: 'take', data: { seat: p.i, stall: i, had, n } });
}
function stormDraw() {
  if (!S.storm.length) return;
  const i = S.storm.shift(), s = S.st[i], lost = s.cr; s.cr = 0; s.dead = true; FB.push(i); S.swept = (S.swept || 0) + lost;
  log(`Bão cuốn sạp ${STALLS[i][0]}${lost ? `, mất ${lost} thùng` : ''}.`);
  S.players.forEach(q => { if (!q.out && !q.sh && ENTRIES[i].includes(q.pos)) loseCrate(q, 'đứng trước sạp bị bão'); });
}

// ---------- sự kiện chợ: từ vòng 2, mỗi vòng một luật lạ, hết vòng thì thôi ----------
// S.evOn: ván có bật sự kiện; S.ev = { k: mã, r: vòng }; S.evb: các sự kiện chưa ra (không gửi cho ai)
export const EVENTS = {
  vang: { n: 'Giờ Vàng', d: 'Lấy 1 thùng ở sạp thì được 2.', ok: () => left() > 1 },
  gio: { n: 'Gió Xuôi', d: 'Ai cũng đi thêm 2 bước.' },
  tron: { n: 'Đường Trơn', d: 'Đi tới nơi còn trượt thẳng thêm 1 ô, trừ khi hết đường.' },
  dao: { n: 'Đường Vắng', d: 'Đổ ra bao nhiêu cũng được dừng sớm, thích ô nào thì đứng ô đó.' },
  toi: { n: 'Mất Điện', d: 'Tối om, không ai thấy số lá của người khác.' },
  soi: { n: 'Soi Bài', d: 'Bài của ai cả chợ cũng thấy. Bấm vào một người để xem.' },
  qua: { n: 'Khuyến Mãi', d: 'Đầu lượt được bốc 2 lá thay vì 1.' },
  tra: { n: 'Trà Miễn Phí', d: 'Đầu lượt kỹ năng tự hồi.' },
  trom: { n: 'Trộm Lộng Hành', d: 'Đá ai thì lấy được 2 thùng của họ.' },
  tuan: { n: 'Bảo Vệ Đi Tuần', d: 'Không ai đá được ai, đứng chung ô thoải mái.' },
  roi: { n: 'Xe Hàng Lật', d: 'Thùng văng khắp đường, đi ngang qua là nhặt được.', go() {
    const busy = new Set(S.players.filter(onB).map(q => q.pos)), free = shuffle(N.map((_, n) => n).filter(n => !busy.has(n) && !['sap', 'cho'].includes(N[n].t) && grAt(n) < 0 && !(S.z && MAP.far[S.z.k][n] > 0)));
    free.slice(0, alive().length > 6 ? Math.ceil(alive().length / 2) : Math.max(3, alive().length)).forEach(n => drop(n, 'thung'));
  } },
  chuyen: { n: 'Chuyền Bài', d: 'Cả chợ vừa đưa hết bài trên tay cho người kế tiếp.', go() { const a = alive(), h = a.map(q => q.hand); a.forEach((q, i) => { a[(i + 1) % a.length].hand = h[i]; }); } },
};
const ev = k => !!S.ev && S.ev.k === k;
function newEvent() {
  if (!S.evOn) return; const can = k => !EVENTS[k].ok || EVENTS[k].ok(); let b = (S.evb || []).filter(k => EVENTS[k]);
  if (!b.some(can)) b = b.concat(shuffle(Object.keys(EVENTS).filter(k => !ev(k) && !b.includes(k)))); // ra hết rồi thì xáo lại, không lặp liền
  const k = b.find(can); S.evb = b.filter(x => x !== k); S.ev = { k, r: S.round };
  log(`Sự kiện vòng ${S.round}: ${EVENTS[k].n}.`); if (EVENTS[k].go) EVENTS[k].go();
}
// Đường Trơn: ô sẽ trượt tới sau khi đi hết đường này, -1 nếu không trượt
function slip(p, path) {
  const L = path.length; if (!ev('tron') || L < 2 || trapFor(p, path[L - 1]) >= 0) return -1;
  const a = N[path[L - 2]], b = N[path[L - 1]], dc = Math.sign(b.c - a.c), dr = Math.sign(b.r - a.r);
  return b.adj.find(v => Math.sign(N[v].c - b.c) === dc && Math.sign(N[v].r - b.r) === dr) ?? -1;
}
const endOf = (p, path) => { const s = slip(p, path); return s >= 0 ? s : path[path.length - 1]; };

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
    ok: () => !S.noTent, eff: pl => { log('Còi báo động! Mọi người chạy vào Lều.'); alive().forEach(q => { if (!pl.imm.includes(q.i)) toShelter(q); }); } },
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
// ---- bộ lá vui (m: 1) ----
Object.assign(CARDS, {
  phao: { n: 'Pháo Chuyền Tay', x: 2, m: 1, atk: 1, time: 'turn', d: 'Nhét pháo đang cháy vào tay một người. Hết lượt của người cầm: pháo nhảy sang người đứng cùng ô hoặc sát bên; không có ai thì nổ, mất 1 thùng.',
    needs: [NP('t', 'Nhét pháo cho ai?', (p, q) => tOther(p, q) && !q.phao)], eff: pl => { const q = PL(pl.par.t); if (immune(pl, q)) return; q.phao = 1; log(`${q.name} đang cầm pháo cháy.`); } },
  oantuti: { n: 'Oẳn Tù Tì', x: 2, m: 1, atk: 1, time: 'turn', d: 'Thách một người oẳn tù tì. Người thua đưa người thắng 1 thùng; không có thùng thì đưa 1 lá.',
    needs: [NP('t', 'Thách ai?', (p, q) => tOther(p, q) && (q.cr > 0 || q.hand.length > 0))], eff: pl => { const q = PL(pl.par.t); if (immune(pl, q)) return; S.queue.unshift({ t: 'ott', a: pl.seat, b: q.i }); } },
  keo: { n: 'Keo Dính Chuột', x: 2, m: 1, atk: 1, time: 'turn', d: 'Dán hai người vào nhau. Ai đi trước thì kéo lê người kia theo, người bị kéo chịu hiệu ứng của ô đó.',
    needs: [NP('t', 'Dán ai?', (p, q) => tOther(p, q) && onB(q)), NP('t2', 'Dán với ai?', (p, q, par) => onB(q) && q.i !== par.t)],
    eff: pl => { const a = PL(pl.par.t), b = PL(pl.par.t2); if (immune(pl, a) || immune(pl, b)) return; if (a === b || !onB(a) || !onB(b)) { log('Keo khô mất rồi.'); return; } glue(a, b); } },
  saysong: { n: 'Say Sóng', x: 2, m: 1, atk: 1, time: 'turn', d: 'Lần đi kế tiếp của một người sẽ loạng choạng: đổ xong thì tới một ô ngẫu nhiên.',
    needs: [NP('t', 'Ai say sóng?', (p, q) => tOther(p, q) && !q.say)], eff: pl => { const q = PL(pl.par.t); if (!immune(pl, q)) dizzy(q); } },
  saurieng: { n: 'Sầu Riêng', x: 2, m: 1, time: 'turn', d: 'Đặt quả sầu riêng xuống ô bạn đang đứng. Người khác đi ngang hoặc dừng ở đó sẽ giẫm phải: đứng lại ngay và rơi 1 lá.', ok: p => onB(p) && grAt(p.pos) < 0,
    eff: pl => { const p = PL(pl.seat); if (!onB(p)) return; drop(p.pos, 'sau', p.i); log(`${p.name} đặt quả sầu riêng ở ${nodeName(p.pos)}.`); } },
  duahau: { n: 'Dưa Hấu Lăn', x: 2, m: 1, time: 'turn', d: 'Lăn quả dưa thẳng một hướng. Người đầu tiên bị trúng làm rơi 1 thùng xuống đất và lần đi tới chỉ được nửa số bước.', ok: p => onB(p),
    needs: [{ key: 'n', kind: 'node', prompt: 'Lăn về hướng nào?', f: p => N[p.pos].adj }],
    eff: pl => { const p = PL(pl.seat); if (!onB(p)) return; const dc = Math.sign(N[pl.par.n].c - N[p.pos].c), dr = Math.sign(N[pl.par.n].r - N[p.pos].r), way = [p.pos]; let n = pl.par.n, hit = null;
      while (n !== undefined && way.length < 12) { way.push(n); hit = others(p).filter(q => onB(q) && q.pos === n && !pl.imm.includes(q.i)).sort((a, b) => b.cr - a.cr)[0]; if (hit) break; n = N[n].adj.find(v => Math.sign(N[v].c - N[n].c) === dc && Math.sign(N[v].r - N[n].r) === dr); }
      S.roll = { k: ((S.roll || {}).k || 0) + 1, way }; if (!hit) { log('Dưa hấu lăn mất hút, không trúng ai.'); return; }
      hit.cham = 1; log(`Dưa hấu lăn trúng ${hit.name}, lần đi tới chỉ được nửa số bước.`); if (hit.cr > 0) { hit.cr--; bump(hit, 'lost'); drop(hit.pos, 'thung'); log(`${hit.name} làm rơi 1 thùng xuống đất.`); } } },
  pho: { n: 'Phở Đặc Biệt', x: 2, m: 1, time: 'turn', d: 'Trước khi đi: bạn to gấp đôi trong lượt này, đi ngang qua ai thì húc văng 1 lá của họ về tay mình.', ok: p => (S.phase === 'roll' || S.phase === 'move') && onB(p) && !p.noMove && !p.to,
    eff: pl => { const p = PL(pl.seat); p.to = 1; log(`${p.name} ăn phở, to gấp đôi trong lượt này.`); } },
  tanghinh: { n: 'Nón Tàng Hình', x: 2, m: 1, time: 'turn', d: 'Tới lượt sau của bạn, không ai nhắm lá, kỹ năng hay đá được bạn.', ok: p => !p.hide,
    eff: pl => { const p = PL(pl.seat); p.hide = 1; log(`${p.name} đội nón tàng hình.`); } },
  trao: { n: 'Tráo Tay', x: 1, m: 1, atk: 1, time: 'turn', d: 'Đổi toàn bộ bài trên tay với một người.',
    needs: [NP('t', 'Tráo bài với ai?', hasCards)], eff: pl => { const p = PL(pl.seat), q = PL(pl.par.t); if (immune(pl, q)) return; swapHands(p, q); log(`${p.name} và ${q.name} tráo hết bài cho nhau.`); } },
  quat: { n: 'Quạt Khổng Lồ', x: 1, m: 1, time: 'turn', d: 'Thổi bay mọi người trong vòng 2 ô ra xa bạn 2 ô.', ok: p => onB(p) && near(p, 2).some(q => !q.hide),
    eff: pl => { const p = PL(pl.seat); if (!onB(p)) return; const d = steps(p.pos, 6), g = near(p, 2).filter(q => !q.hide && !pl.imm.includes(q.i)); g.forEach(q => { const to = [...reach(q.pos, 2).keys()].sort((a, b) => (d.get(b) ?? 9) - (d.get(a) ?? 9))[0]; if (to !== undefined) q.pos = to; });
      if (g.length) S.mv = { k: S.mv.k + 1, who: g[0].i, path: [g[0].pos] }; log(`${p.name} bật quạt khổng lồ, thổi bay ${g.length} người.`); } },
  namcham: { n: 'Nam Châm', x: 1, m: 1, time: 'turn', d: 'Hút 1 lá từ mỗi người trong vòng 2 ô quanh bạn (tối đa 3 lá).', ok: p => onB(p) && near(p, 2).some(q => q.hand.length && !q.hide),
    eff: pl => { const p = PL(pl.seat); if (!onB(p)) return; const g = near(p, 2).filter(q => q.hand.length && !q.hide && !pl.imm.includes(q.i)).slice(0, 3); g.forEach(q => p.hand.push(q.hand.splice(rnd(q.hand.length), 1)[0])); log(`${p.name} giơ nam châm, hút được ${g.length} lá.`); if (p.hand.length > 6) S.queue.unshift({ t: 'limit', seat: p.i }); } },
  veso: { n: 'Vé Số Dạo', x: 2, m: 1, time: 'turn', d: 'Dò vé: 1 mất 1 lá, 2 đến 3 bốc 1 lá, 4 đến 5 bốc 2 lá, 6 trúng độc đắc được 1 thùng.',
    eff: pl => { const p = PL(pl.seat), d = d6(), t = `${p.name} dò vé số ra ${d}`; if (d === 1) { if (p.hand.length) S.disc.push(p.hand.splice(rnd(p.hand.length), 1)[0]); log(`${t}: trật lất, mất 1 lá.`); } else if (d < 6) { log(`${t}: trúng an ủi, bốc ${d < 4 ? 1 : 2} lá.`); give(p, d < 4 ? 1 : 2); } else { p.cr++; bump(p, 'jack'); log(`${t}: trúng độc đắc, được 1 thùng!`); } } },
  thadu: { n: 'Thả Dù', x: 2, m: 1, time: 'turn', d: '3 thùng cứu trợ rơi xuống 3 ô bất kỳ. Ai đi ngang qua trước thì nhặt được.',
    eff: () => { shuffle(N.map((_, i) => i).filter(n => grAt(n) < 0 && N[n].t !== 'cua' && !S.players.some(q => q.pos === n) && !(S.z && MAP.far[S.z.warn][n] > 0))).slice(0, 3).forEach(n => drop(n, 'thung')); log('3 thùng cứu trợ rơi xuống chợ.'); } },
  trada: { n: 'Trà Đá Vỉa Hè', x: 2, m: 1, time: 'turn', d: 'Bạn và một người nữa ngồi uống trà đá: cả hai hồi kỹ năng và hết mọi hiệu ứng xấu. Mỗi lượt chỉ dùng một lần.', ok: () => !S.tea,
    needs: [NP('t', 'Mời ai uống cùng?', tOther)], eff: pl => { const p = PL(pl.seat), q = PL(pl.par.t); S.tea = 1; [p, q].forEach(x => { rest(x); x.skOn = true; }); log(`${p.name} và ${q.name} uống trà đá, khoẻ re.`); } },
  loa: { n: 'Loa Phường', x: 1, m: 1, atk: 1, time: 'turn', d: 'Loa đọc to bài của một người: cả chợ thấy bài của họ tới hết lượt kế tiếp của họ.',
    needs: [NP('t', 'Đọc bài của ai?', hasCards)], eff: pl => { const q = PL(pl.par.t); if (immune(pl, q)) return; q.lo = 1; log(`Loa phường đọc bài của ${q.name} cho cả chợ nghe.`); } },
  buayeu: { n: 'Bùa Yêu', x: 1, m: 1, atk: 1, time: 'turn', d: 'Một người mê bạn: thùng kế tiếp họ lấy ở sạp trước khi hết lượt sẽ đem tặng bạn.',
    needs: [NP('t', 'Bỏ bùa ai?', tOther)], eff: pl => { const q = PL(pl.par.t); if (!immune(pl, q) && q.i !== pl.seat) charm(q, PL(pl.seat)); } },
  hoclom: { n: 'Học Lỏm', x: 1, m: 1, time: 'turn', d: 'Đổi kỹ năng của bạn thành kỹ năng của một người khác, dùng được ngay. Mỗi lượt chỉ dùng một lần.', ok: () => !S.tea,
    needs: [NP('t', 'Học của ai?', (p, q) => tOther(p, q) && q.sk && q.sk !== p.sk)], eff: pl => { const p = PL(pl.seat), q = PL(pl.par.t); S.tea = 1; p.sk = q.sk; p.skOn = true; log(`${p.name} học lỏm kỹ năng ${SKILLS[q.sk].n} của ${q.name}.`); } },
  voirong: { n: 'Vòi Rồng', x: 1, m: 1, all: 1, time: 'turn', d: 'Vòi rồng quét qua chợ: mọi người đang đứng ngoài đường bị xáo lung tung chỗ của nhau.', ok: () => alive().filter(onB).length > 1,
    eff: pl => { const g = alive().filter(q => onB(q) && !pl.imm.includes(q.i)), at = shuffle(g.map(q => q.pos)); g.forEach((q, i) => { q.pos = at[i]; }); if (g.length) S.mv = { k: S.mv.k + 1, who: g[0].i, path: [g[0].pos] }; log(`Vòi rồng cuốn ${g.length} người bay loạn xạ.`); } },
});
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
    ok: (p, w) => w.data.seat !== p.i && PL(w.data.seat).cr > 0, eff: pl => loseCrate(PL(pl.w.data.seat), '', PL(pl.seat), pl.w.data.n) },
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
    eff: pl => { S.phase = 'roll'; S.again = 1; S.moved = 0; if (S.free) S.free = 0; S.dice = []; S.steps = 0; S.bonus = 0; evTurn(); log(`${PL(pl.seat).name} được đi thêm lần nữa.`); } },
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
// ---- bộ kỹ năng vui (m: 1) ----
Object.assign(SKILLS, {
  thachDau: { n: 'Thách Đấu', m: 1, time: 'turn', d: 'Oẳn tù tì với một người: thắng thì lấy 1 thùng của họ (không có thì 1 lá), thua không mất gì.',
    needs: [NP('t', 'Thách ai?', (p, q) => tOther(p, q) && (q.cr > 0 || q.hand.length > 0))], eff: pl => S.queue.unshift({ t: 'ott', a: pl.seat, b: pl.par.t, free: 1 }) },
  anVa: { n: 'Ăn Vạ', m: 1, time: 'react', win: ['card'], d: 'Khi một lá nhắm vào bạn: lăn ra ăn vạ, lá đó bị huỷ và người dùng phải đền bạn 1 lá.',
    ok: (p, w) => { const o = winPlay(w); return o && o.kind === 'card' && o.seat !== p.i && !o.cancelled && (o.par.t === p.i || o.par.t2 === p.i); },
    eff: pl => { const o = onPlay(pl), p = PL(pl.seat); if (!o) return; o.cancelled = true; const q = PL(o.seat); if (q.hand.length) { p.hand.push(q.hand.splice(rnd(q.hand.length), 1)[0]); if (p.hand.length > 6) S.queue.unshift({ t: 'limit', seat: p.i }); } log(`${p.name} lăn ra ăn vạ, ${q.name} phải đền 1 lá.`); } },
  thanNgheo: { n: 'Than Nghèo', m: 1, time: 'turn', d: 'Kể khổ với một người hơn bạn từ 3 thùng trở lên: họ mủi lòng cho bạn 1 thùng.',
    needs: [NP('t', 'Kể khổ với ai?', (p, q) => tOther(p, q) && q.cr >= p.cr + 3)], eff: pl => { log(`${PL(pl.par.t).name} mủi lòng nghe kể khổ.`); loseCrate(PL(pl.par.t), '', PL(pl.seat)); } },
  moiRuou: { n: 'Mời Rượu', m: 1, time: 'react', win: ['roll'], d: 'Khi một người vừa đổ xí ngầu để đi: họ ngà ngà say, tới một ô ngẫu nhiên.',
    ok: (p, w) => !w.data.sh && w.data.seat !== p.i && !PL(w.data.seat).say, eff: pl => dizzy(PL(pl.w.data.seat)) },
  thongTha: { n: 'Thong Thả', m: 1, time: 'turn', d: 'Sau khi đổ: dừng ở ô nào trên đường cũng được, không cần đi hết số bước.', ok: () => S.phase === 'move' && !S.free && S.steps > 1,
    eff: pl => { S.free = 1; log(`${PL(pl.seat).name} đi thong thả, muốn dừng đâu thì dừng.`); } },
  datBay: { n: 'Rải Sầu Riêng', m: 1, time: 'turn', d: 'Đặt 1 quả sầu riêng xuống một ô trong vòng 5 bước quanh bạn.', ok: p => onB(p),
    needs: [{ key: 'n', kind: 'node', prompt: 'Đặt sầu riêng ở ô nào?', f: p => N[p.pos] ? [...steps(p.pos, 5).keys()].filter(n => n !== p.pos && grAt(n) < 0 && N[n].t !== 'cua' && !S.players.some(q => q.pos === n)) : [] }],
    eff: pl => { drop(pl.par.n, 'sau', pl.seat); log(`${PL(pl.seat).name} đặt quả sầu riêng ở ${nodeName(pl.par.n)}.`); } },
  phatLoc: { n: 'Phát Lộc', m: 1, time: 'turn', d: 'Tung 2 thùng lộc xuống 2 ô ngẫu nhiên cách bạn 2 đến 6 bước.', ok: p => onB(p),
    eff: pl => { const p = PL(pl.seat); if (!onB(p)) return; shuffle([...steps(p.pos, 6)].filter(([n, d]) => d >= 2 && grAt(n) < 0 && N[n].t !== 'cua' && !S.players.some(q => q.pos === n)).map(x => x[0])).slice(0, 2).forEach(n => drop(n, 'thung')); log(`${p.name} phát lộc, 2 thùng rơi quanh đó.`); } },
  thanTai: { n: 'Thần Tài', m: 1, time: 'turn', d: 'Đổ xí ngầu cầu may: 1 đến 3 thì bốc từng ấy lá, 4 đến 6 thì được 1 thùng ở sạp nhiều hàng nhất.',
    eff: pl => { const p = PL(pl.seat), d = d6(); if (d < 4) { log(`${p.name} cầu Thần Tài ra ${d}: bốc ${d} lá.`); give(p, d); return; } log(`${p.name} cầu Thần Tài ra ${d}: có lộc!`); const b = S.st.map((x, i) => i).filter(i => !S.st[i].dead && S.st[i].cr > 0).sort((x, y) => S.st[y].cr - S.st[x].cr)[0]; if (b !== undefined) takeFrom(p, b); } },
  dinhSam: { n: 'Dính Như Sam', m: 1, time: 'turn', d: 'Dính bạn với một người: ai đi trước thì kéo người kia theo. Bốc thêm 1 lá.', ok: p => onB(p),
    needs: [NP('t', 'Dính với ai?', (p, q) => tOther(p, q) && onB(q))], eff: pl => { const p = PL(pl.seat), q = PL(pl.par.t); if (onB(p) && onB(q)) glue(p, q); give(p, 1); } },
  doVat: { n: 'Đô Vật', m: 1, time: 'turn', d: 'Trước khi đi: lượt này to gấp đôi và đi thêm 1 bước, đi ngang qua ai thì húc văng 1 lá của họ về tay mình.', ok: p => (S.phase === 'roll' || S.phase === 'move') && onB(p) && !p.noMove && !p.to,
    eff: pl => { const p = PL(pl.seat); p.to = 1; S.bonus++; if (S.phase === 'move') S.steps++; log(`${p.name} gồng mình, to gấp đôi trong lượt này.`); } },
  ninja: { n: 'Ninja Chợ', m: 1, time: 'turn', d: 'Tàng hình tới lượt sau của bạn: không ai nhắm hay đá được. Bốc thêm 1 lá.', ok: p => !p.hide,
    eff: pl => { const p = PL(pl.seat); p.hide = 1; log(`${p.name} tung khói tàng hình.`); give(p, 1); } },
  matTinh: { n: 'Mắt Đưa Tình', m: 1, time: 'turn', d: 'Một người mê bạn: thùng kế tiếp họ lấy ở sạp trước khi hết lượt sẽ đem tặng bạn.',
    needs: [NP('t', 'Liếc ai?', tOther)], eff: pl => charm(PL(pl.par.t), PL(pl.seat)) },
});
export const SK = Object.keys(SKILLS);
const defOf = pl => pl.kind === 'card' ? CARDS[pl.k] : SKILLS[pl.k];

// ---------- dùng lá / kỹ năng ----------
function needOpts(need, p, par) {
  // pl / card: để giao diện vẽ lựa chọn thành thẻ người chơi / thẻ vật phẩm
  if (need.kind === 'player') return alive().filter(q => (!q.hide || q === p) && need.f(p, q, par)).map(q => ({ v: q.i, label: plabel(q), pl: q.i }));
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
  const pc = paceOf(S), now = Date.now();
  if (!pc.whole) { S.win = { type, data, elig, passed: [], dl: now + pc.win }; return; }
  // Chợ Lớn: chỉ hỏi người bị nhắm vào và vài người đứng gần chỗ xảy ra; máy quyết định ngay, không muốn đáp lại thì khỏi chờ
  const w = { type, data }, spot = (data.seat != null ? PL(data.seat) : PL(actor)).pos, dn = N[spot] ? steps(spot, pc.near) : new Map(), hit = elig.filter(i => aimed(PL(i)));
  const close = elig.filter(i => !hit.includes(i) && dn.has(PL(i).pos)).sort((a, b) => dn.get(PL(a).pos) - dn.get(PL(b).pos)).slice(0, pc.ask), plan = {};
  const ask = hit.concat(close).filter(i => { const q = PL(i); if (!q.bot) return true; const x = botPick(q, w); if (x) plan[i] = { kind: x.kind, ref: x.ref }; return !!x; });
  const men = ask.some(i => !PL(i).bot), mine = hit.some(i => !PL(i).bot), left = S.wleft ?? pc.winAll;
  if (!ask.length || (men && !mine && left < 900 && !ask.some(i => PL(i).bot))) return;
  S.win = { type, data, elig: ask, passed: men && !mine && left < 900 ? ask.filter(i => !PL(i).bot) : [], plan, at: now, dl: now + Math.min(pc.win, Math.max(left, mine ? 1800 : 900)) };
}
// các ô cách ô a tối đa k bước: ô -> số bước
function steps(a, k) { const m = new Map([[a, 0]]); let q = [a]; for (let d = 1; d <= k; d++) { const nq = []; for (const u of q) for (const v of N[u].adj) if (!m.has(v)) { m.set(v, d); nq.push(v); } q = nq; } return m; }
const spent = () => { if (S.win && S.win.at) S.wleft = Math.max(0, (S.wleft ?? paceOf(S).winAll) - (Date.now() - S.win.at)); };
function closeWin() {
  spent();
  if (S.win && S.win.type === 'roll' && !S.win.data.sh) S.rollAsked = S.win.elig.slice(); // đã được hỏi ngay sau khi đổ: khỏi chờ thêm
  S.win = null;
}
function respond(seat, kind, ref) {
  spent();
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
    const lay = `(rồi lấy ${ev('trom') && v.cr > 1 ? 2 : 1} thùng của họ)`;
    S.choice = { seat: by.i, act: 'kick', prompt: q.by != null ? `Bạn bị đá trúng chỗ ${v.name}: đá tiếp ${v.name} sang ô nào? ${lay}` : `Đá ${v.name} sang ô nào? ${lay}`, data: { v: q.v, by: by.i }, opts: N[q.node].adj.map(n => ({ v: n, label: nodeName(n), node: n })).concat([{ v: -1, label: 'Không đá' }]) };
  },
  land(q) { // q.seat: người dừng ở ô (mặc định người tới lượt); q.noTake: bị kéo tới nên không lấy thùng
    const t = N[q.node].t, p = q.seat != null ? PL(q.seat) : P();
    if (p.out || p.sh || p.pos !== q.node) return;
    if (S.gr && S.gr.length) { pickUp(p, q.node); stepTrap(p, q.node); }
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
  // oẳn tù tì: a ra trước (giấu trong S.pv, không gửi cho ai), rồi tới b; hoà thì ra lại một lần nữa
  ott(q) {
    const a = PL(q.a), b = PL(q.b); if (a.out || b.out) return; const w = q.two ? b : a, o = q.two ? a : b;
    S.choice = { seat: w.i, act: 'ott', prompt: `Oẳn tù tì với ${o.name}: bạn ra gì?`, data: { a: q.a, b: q.b, free: q.free || 0, two: q.two || 0, re: q.re || 0 }, opts: HANDS.map((label, v) => ({ v, label })) };
  },
  limit(q) {
    const p = PL(q.seat);
    if (p.hand.length > 6) { S.queue.unshift({ t: 'limit', seat: p.i }); S.choice = { seat: p.i, act: 'discard', prompt: `${p.name} đang giữ ${p.hand.length} lá, bỏ bớt 1 lá (tối đa 6).`, opts: p.hand.map((k, i) => ({ v: i, label: CARDS[k].n, card: k })) }; }
  },
  afterRoll() {
    const p = P();
    if (S.moved) return; // lần đổ này đã đi rồi (afterRoll thừa còn sót trong hàng đợi): không cho đi lại
    if (p.sh || p.noMove || S.phase === 'after') { S.phase = 'after'; S.ctrl = -1; return; }
    if (p.say) { p.say = 0; S.ctrl = -1; const g = [...goTo(p)], [n, path] = g[rnd(g.length)]; log(`${p.name} loạng choạng đi tới ${nodeName(endOf(p, path))}.`); moveTo(p, path); return; }
    if (S.ctrl >= 0 && S.ctrl !== p.i) {
      const r = goTo(p);
      S.choice = { seat: S.ctrl, act: 'dest', prompt: `Chọn ô ${p.name} sẽ đi tới (${S.steps} bước).`, opts: [...r.keys()].map(n => ({ v: n, label: nodeName(n), node: n })) };
      S.phase = 'move';
      return;
    }
    S.ctrl = -1; S.phase = 'move';
    S.holdW = holdWho(p).filter(i => !(S.rollAsked || []).includes(i)); S.rollAsked = []; S.hold = S.holdW.length && paceOf(S).hold ? Date.now() + paceOf(S).hold : 0;
  },
  shCheck() {
    const p = P();
    if (!p.sh) { S.phase = p.noMove ? 'after' : 'roll'; return; }
    if (p.noMove) { S.phase = 'after'; return; }
    if (S.dice[0] >= 5) { log(`${p.name} đổ ra ${S.dice[0]}, thoát khỏi Lều!`); escapeTo(p, CUA); }
    else { log(`${p.name} ra ${S.dice[0]}, vẫn kẹt trong Lều (lần ${S.tries}/2).`); S.phase = S.tries >= 2 ? 'after' : 'shelter'; }
  },
};
export const HANDS = ['Búa', 'Kéo', 'Bao'];
const RES = {
  ott(v, d) {
    if (!d.two) { S.pv = v; S.queue.unshift({ t: 'ott', ...d, two: 1 }); return; }
    const a = PL(d.a), b = PL(d.b), x = S.pv; S.pv = null; const w = x === v ? 0 : (v - x + 3) % 3 === 1 ? 1 : 2, W = w === 1 ? a : b, L = w === 1 ? b : a;
    S.ott = { k: ((S.ott || {}).k || 0) + 1, a: a.i, b: b.i, x, y: v, w: w ? W.i : -1 };
    log(`${a.name} ra ${HANDS[x]}, ${b.name} ra ${HANDS[v]}: ${w ? `${W.name} thắng` : d.re ? 'hoà, huề cả làng' : 'hoà, ra lại'}.`);
    if (!w) { if (!d.re) S.queue.unshift({ t: 'ott', a: d.a, b: d.b, free: d.free, re: 1 }); return; }
    bump(W, 'ott'); if (d.free && L === a) return;
    if (L.cr > 0) loseCrate(L, '', W); else if (L.hand.length) { W.hand.push(L.hand.splice(rnd(L.hand.length), 1)[0]); log(`${L.name} thua, đưa ${W.name} 1 lá.`); if (W.hand.length > 6) S.queue.unshift({ t: 'limit', seat: W.i }); }
  },
  param(v, d, seat) {
    const pl = S.pl[d.pid]; if (!pl) return;
    if (v === 'x') { delete S.pl[d.pid]; log(`${PL(seat).name} huỷ.`); return; }
    pl.par[d.key] = v; askNext(pl);
  },
  kick(v, d) {
    const p = d.by != null ? PL(d.by) : P(), q = PL(d.v); if (v < 0) { log(`${p.name} không đá ${q.name}.`); return; }
    q.pos = v; S.mv = { k: S.mv.k + 1, who: q.i, path: [v] }; bump(p, 'kick'); log(`${p.name} đá ${q.name} sang ô bên cạnh.`); loseCrate(q, '', p, ev('trom') ? 2 : 1);
    // đá dây chuyền: bị đá trúng chỗ người khác thì được đá tiếp họ (người đã dính trong chuỗi thì thôi, để không đá vòng tròn)
    const ch = S.kch || (S.kch = [p.i]); if (!ch.includes(q.i)) ch.push(q.i);
    let hit = S.players.filter(r => r !== q && !r.out && !r.sh && !r.hide && r.pos === v && !ch.includes(r.i));
    if (paceOf(S).whole) hit = ch.length > 4 ? [] : hit.sort((a, b) => b.cr - a.cr).slice(0, 1);
    hit.forEach(r => ch.push(r.i));
    const next = hit.map(r => ({ t: 'kick', v: r.i, node: v, by: q.i }));
    S.queue.unshift(...next, { t: 'land', node: v, seat: q.i, noTake: 1 });
  },
  cho(v) { takeFrom(P(), v); },
  pha(v, d, seat) { const q = PL(seat ?? S.cur); if (v >= 0) { if (teleport(q, v)) bump(q, 'ferry'), log(`${q.name} đi phà tới ${nodeName(v)}.`); } },
  discard(v, d, seat) { const p = PL(seat), k = p.hand.splice(v, 1)[0]; if (k) { S.disc.push(k); log(`${p.name} bỏ lá ${CARDS[k].n}.`); } },
  ongnhom(v) { if (v === 1 && S.item.length) { const k = S.item.shift(); S.disc.push(k); S.reveal = null; log(`Lá ${CARDS[k].n} bị bỏ đi.`); } },
  dest(v) { S.ctrl = -1; moveTo(P(), goTo(P()).get(v)); },
};
function resolveChoice(v, seat) { const ch = S.choice; S.choice = null; RES[ch.act](v, ch.data || {}, seat); }

// có người (không phải máy) đang cầm lá/kỹ năng "bất cứ lúc nào" dùng được ngay không
function holdWho(p) {
  return alive().filter(q => q !== p && !q.bot && (q.hand.some((k, i) => CARDS[k] && CARDS[k].time === 'any' && usable(q, 'card', i, null)) || (q.sk && SKILLS[q.sk].time === 'any' && usable(q, 'skill', q.sk, null)))).map(q => q.i);
}
function moveTo(p, path) {
  if (S.gr && S.gr.length) for (let i = 1; i < path.length; i++) if (trapFor(p, path[i]) >= 0) { path = path.slice(0, i + 1); break; } // giẫm sầu riêng thì đứng lại ngay
  const sl = slip(p, path); if (sl >= 0) { path = [...path, sl]; log(`${p.name} trượt thêm 1 ô.`); }
  const n = path[path.length - 1];
  p.pos = n; S.moved = 1; S.mv = { k: S.mv.k + 1, who: p.i, path }; bump(p, 'steps', path.length - 1);
  S.phase = 'resolving';
  if (S.gr && S.gr.length) { for (const v of path.slice(1)) pickUp(p, v); stepTrap(p, n); }
  if (p.to) for (const v of path.slice(1, -1)) S.players.filter(q => q !== p && onB(q) && !q.hide && q.pos === v && q.hand.length).slice(0, 2).forEach(q => { p.hand.push(q.hand.splice(rnd(q.hand.length), 1)[0]); bump(p, 'ram'); log(`${p.name} húc ${q.name}, văng 1 lá về tay mình.`); });
  if (p.to && p.hand.length > 6) S.queue.push({ t: 'limit', seat: p.i });
  if (p.keo != null) { const q = S.players[p.keo]; p.keo = null; if (q) { q.keo = null; if (onB(q)) { q.pos = path[Math.max(0, path.length - 2)]; log(`${q.name} bị ${p.name} kéo lê theo.`); S.queue.push({ t: 'land', node: q.pos, seat: q.i, noTake: 1 }); } } }
  const here = ev('tuan') ? [] : S.players.filter(q => q !== p && !q.out && !q.sh && !q.hide && q.pos === n);
  S.kch = [p.i, ...here.map(q => q.i)]; // những người đã dính trong chuỗi đá của lần đi này
  (here.length > paceOf(S).kick ? here.slice().sort((a, b) => b.cr - a.cr).slice(0, paceOf(S).kick) : here).forEach(q => S.queue.push({ t: 'kick', v: q.i, node: n }));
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
    else { const r = goTo(p); S.choice = { seat: S.ctrl, act: 'dest', prompt: `Chọn ô ${p.name} sẽ đi tới (${S.steps} bước).`, opts: [...r.keys()].map(n => ({ v: n, label: nodeName(n), node: n })) }; }
  }
  checkEnd();
}
const evTurn = () => { if (ev('gio')) S.bonus = 2; if (ev('dao')) S.free = 1; };
function startTurn() {
  const p = P();
  Object.assign(S, { kch: [], hold: 0, holdW: [], rollAsked: [], dice: [], steps: 0, bonus: 0, last: -1, tries: 0, choice: null, win: null, queue: [], ctrl: -1, moved: 0, again: 0, lcan: 0 });
  if (S.free) S.free = 0; evTurn(); if (S.tea) S.tea = 0; if (S.fn) S.fn = 0; if (p.hide) p.hide = 0;
  if (paceOf(S).whole) Object.assign(S, { tleft: paceOf(S).turn, wleft: paceOf(S).winAll, tdl: 0, late: 0, tk: (S.tk || 0) + 1 });
  p.noMove = !!p.stop; p.stop = 0;
  log(`Lượt của ${p.name}.`);
  give(p, ev('qua') ? 2 : 1);
  if (ev('tra') && !p.skOn) { p.skOn = true; log(`${p.name} được mời trà, kỹ năng đã hồi.`); }
  if (p.noMove) { S.phase = 'after'; log(`${p.name} lượt này không được di chuyển.`); }
  else S.phase = p.sh ? 'shelter' : 'roll';
  proceed();
}
function nextTurn() {
  const p = P();
  if (p.phao) firework(p);
  if (p.to) p.to = 0; if (p.lo) p.lo = 0; if (p.cham && S.moved) p.cham = 0; if (p.yeu != null) p.yeu = null;
  if (p.ban) p.ban--; if (p.noTake) p.noTake--; p.noMove = false;
  let n = S.cur, guard = 0, moved1 = false;
  for (;;) {
    do { n = (n + 1) % S.players.length; } while (PL(n).out);
    if (n === S.first && !S.final && !moved1) {
      if (S.rounds && S.round >= S.rounds) { log(`Đã hết ${S.rounds} vòng.`); finish(); return; }
      S.cur = n; S.round++; log(`Sang vòng ${S.round}.`); zoneTick(); newEvent();
    }
    S.cur = n; const q = PL(n);
    if (S.z) { const f = S.first; stormHit(q); if (S.over) return; if (q.out) { moved1 = moved1 || f !== S.first; continue; } }
    if (q.skip && guard++ < Math.max(12, S.players.length * 2)) { q.skip = 0; if (q.ban) q.ban--; if (q.noTake) q.noTake--; log(`${q.name} mất lượt này.`); continue; }
    break;
  }
  startTurn();
}
// ---------- Sinh tồn ----------
// S.z = { k: đợt bão đã chiếm, warn: đợt đang báo trước, every: mấy vòng một đợt }
function zoneTick() {
  const z = S.z; if (!z) return; const last = MAP.SAFE.length - 1;
  if (z.k === last) { z.more = (z.more || 0) + 1; log(`Bão mạnh thêm: từ giờ mỗi lượt mất ${z.more + 1} thùng.`); } // phủ kín rồi thì mỗi vòng mất thêm 1, để ván không kéo dài
  if (z.warn > z.k) {
    z.k = z.warn; let gone = 0, lost = 0;
    S.st.forEach((s, i) => { const [c, r] = STALLS[i][2]; if (!s.dead && !MAP.inR(MAP.SAFE[z.k], c, r)) { lost += s.cr; gone++; s.cr = 0; s.dead = true; FB.push(i); } });
    S.swept = (S.swept || 0) + lost; S.storm = S.storm.filter(i => !S.st[i].dead);
    log(z.k === last ? 'Bão phủ kín chợ. Từ giờ mỗi lượt ai cũng mất 1 thùng.' : `Bão tràn vào ${MAP.ZONES[z.k]}, cuốn ${gone} sạp${lost ? `, mất ${lost} thùng` : ''}.`);
    if (!S.noTent && !MAP.inR(MAP.SAFE[z.k], TENT[0], TENT[1])) {
      const f = MAP.far[z.k].map((v, i) => v ? 1e3 : Math.abs(N[i].c - TENT[0]) + Math.abs(N[i].r - TENT[1])), to = f.indexOf(Math.min(...f)), inn = S.players.filter(q => q.sh && !q.out);
      S.noTent = true; log('Lều Trú Ẩn bị bão cuốn.'); inn.forEach(q => { q.sh = false; q.pos = to; log(`${q.name} chạy khỏi Lều.`); });
      if (inn.length) S.mv = { k: S.mv.k + 1, who: inn[0].i, path: [to] };
    }
  }
  if (z.k < last && S.round % z.every === 0) { z.warn = z.k + 1; log(z.warn === last ? 'Vòng sau bão phủ kín chợ.' : `Vòng sau bão tràn vào ${MAP.ZONES[z.warn]}, chạy khỏi đó ngay.`); }
}
// đầu lượt mà đứng trong bão: mất 1 thùng, không còn thùng để mất thì bị loại
function stormHit(q) {
  if (q.sh || !(MAP.far[S.z.k][q.pos] > 0)) return;
  if (loseCrate(q, 'đứng trong bão')) { for (let i = 0; i < (S.z.more || 0); i++) loseCrate(q, 'đứng trong bão'); return; }
  q.out = true; q.pos = -1; q.sh = false; q.stop = q.skip = 0; q.phao = 0; if (q.keo != null) { S.players[q.keo].keo = null; q.keo = null; } S.disc.push(...q.hand); q.hand = []; (S.outs || (S.outs = [])).push(q.i);
  const live = alive(); log(`${q.name} hết thùng trong bão và bị loại, còn ${live.length} người.`);
  if (S.first === q.i && live.length) { let n = q.i; while (PL(n).out) n = (n + 1) % S.players.length; S.first = n; }
  if (new Set(live.map(teamOf)).size <= 1) {
    const w = live.slice().sort((a, b) => b.cr - a.cr)[0];
    S.queue = []; S.choice = null; S.win = null; S.phase = 'over'; S.t1 = Date.now(); S.over = { win: w.i, team: S.teams ? w.team : null, surv: true };
    log(S.teams ? `${teamName(w.team)} trụ lại cuối cùng và thắng!` : `${w.name} trụ lại cuối cùng và thắng!`);
  }
}
function teamOf(q) { return S.teams ? q.team : q.i; }
function checkEnd() {
  if (S.over || S.final || S.z) return;
  if (S.st.every(s => s.dead) || left() === 0) finish();
}
export function scores(s) {
  use(s);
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
  S.final = true; S.over = null; S.teams = false; S.pl = {}; if (S.ev) S.ev = null; if (S.gr) S.gr = []; S.players.forEach(p => { p.phao = p.to = p.hide = p.say = p.cham = p.lo = 0; p.keo = p.yeu = null; });
  let n = S.first; while (PL(n).out) n = (n + 1) % S.players.length; S.first = S.cur = n;
  log(`Đua chung kết! Thùng duy nhất nằm ở sạp ${STALLS[i][0]}. Ai lấy được trước thì thắng.`);
  startTurn();
  // việc bỏ bớt bài đang dở lúc ván kết thúc đã bị xoá: bắt bỏ lại cho đủ 6 lá
  S.players.forEach(p => { if (!p.out && p.hand.length > 6 && !S.queue.some(q => q.t === 'limit' && q.seat === p.i)) S.queue.push({ t: 'limit', seat: p.i }); });
  proceed();
}

// ---------- tạo ván ----------
const deck = (n, goc) => shuffle(Object.entries(CARDS).filter(([, v]) => !goc || !v.m).flatMap(([k, v]) => Array(v.x * n).fill(k))); // n bộ bài gộp lại, mỗi 6 người một bộ
// cfg: [{name, look, sk, bot, team}] ; teams: true/false
// o: { map: 'nho' | 'lon', win: 'nhieu' | 'sinhton', rounds: số vòng, 0 = tới khi hết thùng, ev: có sự kiện chợ mỗi vòng }
export function newGame(cfg, teams, o = {}) {
  setMap(o.map);
  // chơi qua mạng không có chỗ ngồi thật: xáo thứ tự ngồi
  let order = shuffle(cfg.map((c, i) => ({ ...c, oi: i })));
  if (teams) { // xếp xen kẽ các đội
    const g = {}; order.forEach(c => (g[c.team] = g[c.team] || []).push(c));
    const ks = shuffle(Object.keys(g)); order = [];
    for (let r = 0; order.length < cfg.length; r++) ks.forEach(k => { if (g[k][r]) order.push(g[k][r]); });
  }
  // Chợ Lớn đông hơn số kỹ năng: mỗi kỹ năng tối đa 2 người giữ
  const big = MAP.id === 'lon', n0 = order.length, surv = o.win === 'sinhton', usedSk = k => order.filter(c => c.sk === k).length;
  const SK0 = o.goc ? SK.filter(k => !SKILLS[k].m) : SK;
  const skillsLeft = big ? shuffle(SK0.filter(k => usedSk(k) < 2)).concat(shuffle(SK0.filter(k => usedSk(k) < 1))).reverse() : shuffle(SK0.filter(k => !order.some(c => c.sk === k)));
  S = {
    map: MAP.id, players: order.map((c, i) => ({ i, name: c.name, look: c.look, sk: c.sk || skillsLeft.pop(), skOn: true, bot: !!c.bot, team: c.team || 0, pos: STARTS[i % STARTS.length], sh: false, cr: surv ? 1 : 0, hand: [], stop: 0, skip: 0, ban: 0, noTake: 0, noMove: false, out: false, oi: c.oi })),
    st: STALLS.map(s => ({ cr: s[4], dead: false })), storm: shuffle(STALLS.map((_, i) => i)), item: deck(big ? Math.ceil(n0 / 6) : 1, o.goc), disc: [], reveal: null,
    cur: 0, first: 0, round: 1, phase: 'roll', dice: [], steps: 0, bonus: 0, last: -1, tries: 0, choice: null, win: null, queue: [], pl: {}, pid: 0,
    log: [], final: false, over: null, teams: !!teams, t0: Date.now(), ctrl: -1, moved: 0, again: 0, lcan: 0, mv: { k: 0, who: -1, path: [] }, flash: { k: 0, ids: [] }, seq: 0 };
  FB = [];
  if (o.ev) S.evOn = 1;
  if (o.goc) S.goc = 1; // chỉ dùng khi so giả lập với bản cũ
  if (big) { S.rounds = surv ? 0 : Math.max(2, Math.min(20, +o.rounds || roundsFor(n0))); let add = n0 * 3 - left(); while (add > 0) for (const i of shuffle(STALLS.map((_, i) => i))) if (add-- > 0) S.st[i].cr++; } // đông người thì thêm hàng, khoảng 3 thùng mỗi người
  if (surv) S.z = { k: 0, warn: 0, every: stormEvery(n0) };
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
  zoneTick();
  startTurn();
  clock();
  return S;
}

// ---------- hành động ----------
function run(s, fn) {
  use(s); FB = [];
  const r = fn();
  if (FB.length) S.flash = { k: S.flash.k + 1, ids: FB };
  if (r) { S.seq++; clock(); }
  return r;
}
// đặt giờ cho người đang phải quyết định
function clock() {
  const w = waiter(), now = Date.now(), pc = paceOf(S);
  if (!pc.whole) { S.tdl = w >= 0 ? now + pc.turn : 0; S.tseat = w; return; }
  // Chợ Lớn: một đồng hồ cho cả lượt; đứng lại khi hỏi phản ứng hoặc khi người khác phải chọn
  if (S.tdl && S.ttk === S.tk && S.tseat === S.cur) S.tleft = Math.max(0, S.tdl - now);
  const walk = S.mv.k !== S.mvk ? S.mv.path.length * pc.step : 0; S.mvk = S.mv.k; // lúc quân đang đi thì không tính giờ
  S.tdl = 0; S.tseat = w; S.ttk = S.tk; S.aend = 0; if (w < 0) return;
  const ch = S.choice, fresh = ch && !ch.f && !S.late; if (ch) ch.f = 1;
  if (w !== S.cur) { S.tdl = now + walk + pc.other; return; }
  let t = S.tleft + walk; if (fresh) t = Math.max(t, walk + 2500);
  if (S.phase === 'after' && !ch && !canPlay(P())) { t = Math.min(t, walk + 900); S.aend = 1; } // không còn gì để làm: tự hết lượt
  S.tdl = now + t;
}
const canPlay = p => p.hand.some((_, i) => usable(p, 'card', i, null)) || !!(p.sk && usable(p, 'skill', p.sk, null));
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
  if (S.aend) { S.aend = 0; nextTurn(); return true; }
  if (!S.late) log(`${q.name} hết giờ, máy làm thay.`);
  if (paceOf(S).whole) { // quên 2 lượt liền thì máy chơi thay, bấm gì cũng lấy lại được
    if (i === S.cur && !S.late) { S.late = 1; q.afk = (q.afk || 0) + 1; if (q.afk >= 2) { q.bot = true; q.away = true; log(`${q.name} vắng mặt, máy chơi thay.`); } }
  }
  if (S.choice) { const ch = S.choice; if (ch.act === 'param' && ch.opts.some(o => o.v === 'x')) resolveChoice('x', i); else resolveChoice(botChoose(q, ch), i); return true; }
  if (S.phase === 'shelter') return doAct(i, { t: 'shroll' }), true;
  if (S.phase === 'roll') return doAct(i, { t: 'roll' }), true;
  if (S.phase === 'move' && S.ctrl < 0) { let bv = -1e9, bp = null; for (const [, path] of goTo(q)) { const v = val(q, endOf(q, path)); if (v > bv) { bv = v; bp = path; } } if (bp) { moveTo(q, bp); return true; } }
  if (S.phase === 'after' || S.phase === 'move') { nextTurn(); return true; }
  return false;
}
export function act(s, seat, a) {
  return run(s, () => {
    const q = PL(seat); let back = false;
    if (q && a.t === 'away') { if (S.over || q.out || q.away || q.bot) return false; q.bot = q.away = true; log(`${q.name} nhờ máy chơi thay.`); return true; }
    if (q && a.t !== 'pref' && !S.over) { if (q.afk) q.afk = 0; if (q.away) { q.away = false; q.bot = false; back = true; log(`${q.name} đã quay lại.`); } }
    return doAct(seat, a) || back;
  });
}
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
        const d = d6(); S.dice = [d]; S.steps = stepsOf(d); S.phase = 'rolling'; bump(p, 'rolls'); bump(p, 'dsum', d); if (d === 6) bump(p, 'six');
        log(`${p.name} đổ ra ${d}${S.bonus ? ` (+${S.bonus})` : ''}${p.cham ? ', đi khập khiễng nên chỉ được nửa số' : ''}.`);
        S.queue.push({ t: 'win', type: 'roll', data: { seat, sh: 0 } }, { t: 'afterRoll' });
      } else if (a.t === 'shroll') {
        if (S.phase !== 'shelter') return false;
        S.tries++; const d = d6(); S.dice = [d]; S.phase = 'shrolling'; bump(p, 'rolls'); bump(p, 'dsum', d); if (d === 6) bump(p, 'six');
        log(`${p.name} đổ để thoát Lều: ra ${d}.`);
        S.queue.push({ t: 'win', type: 'roll', data: { seat, sh: 1 } }, { t: 'shCheck' });
      } else if (a.t === 'move') {
        if (S.phase !== 'move' || S.ctrl >= 0 || (S.hold && Date.now() < S.hold)) return false;
        const path = goTo(p).get(+a.n); if (!path) return false;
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
// server vừa đổi người/máy ở một ghế: đặt lại đồng hồ cho đúng người
export const poke = s => run(s, () => !s.over);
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
  use(s);
  const p = PL(seat), o = { cards: [], skill: false, react: [], reach: [], roll: false, shroll: false, end: false, choice: false, inWin: false };
  if (!p || S.over) return o;
  o.cards = p.hand.map((_, i) => usable(p, 'card', i, null));
  o.skill = !!(p.sk && usable(p, 'skill', p.sk, null));
  if (S.choice && S.choice.seat === seat) o.choice = true;
  if (S.win && S.win.elig.includes(seat) && !S.win.passed.includes(seat)) { o.inWin = true; o.react = reactList(p, S.win, false); }
  const free = seat === S.cur && !S.choice && !S.win && !S.queue.length;
  if (free) {
    o.roll = S.phase === 'roll' && !p.noMove; o.shroll = S.phase === 'shelter'; o.end = S.phase === 'after';
    if (S.phase === 'move' && S.ctrl < 0 && !(S.hold && Date.now() < S.hold)) o.reach = [...goTo(p).keys()];
  }
  return o;
}
// bản trạng thái gửi cho từng người: giấu bài người khác, thứ tự chồng bài
export function viewFor(s, seat, all) {
  use(s);
  const v = JSON.parse(JSON.stringify(s));
  if (!all) {
    // Soi Bài: ai cũng thấy hết; Mất Điện: giấu cả số lá (q.an)
    v.players.forEach(q => { if (q.i === seat || q.lo || ev('soi')) return; if (ev('toi')) { q.hand = []; q.an = 1; } else q.hand = q.hand.map(() => '?'); });
    if (v.choice && v.choice.seat !== seat) v.choice = { seat: v.choice.seat, act: 'wait', what: v.choice.act, prompt: '', opts: [] };
  }
  v.tdlLeft = s.tdl ? Math.max(0, s.tdl - Date.now()) : 0;
  // ô người đang tới lượt có thể đi tới: cho mọi người cùng xem
  // kể cả lúc vừa đổ xong, đang chờ người khác phản ứng (Đổi xí ngầu, Khoá Chân…): đánh dấu sẵn theo số hiện tại
  { const p = s.players[s.cur], rolling = s.phase === 'rolling' && s.steps > 0 && p && !p.noMove;
    v.peek = (s.phase === 'move' || rolling) && !s.over && p && !p.sh && !p.out ? [...goTo(p).keys()] : [];
    v.peekSoon = rolling || (s.phase === 'move' && s.hold > Date.now()); }
  v.holdLeft = s.hold ? Math.max(0, s.hold - Date.now()) : 0;
  if (v.win) delete v.win.plan; delete v.pv; delete v.evb;
  v.storm = v.storm.map(() => -1); v.item = v.item.length; v.queue = v.queue.length;
  return v;
}

// ---------- bot ----------
function val(p, n) {
  const nd = N[n]; let v = 0;
  if (S.z) { const z = S.z, a = MAP.far[z.k][n], b = MAP.far[z.warn][n]; if (a > 0 && a < 99) v -= 10 + a; if (z.warn > z.k && b > 0 && b < 99) v -= 5 + b * .8; }
  const occ = ev('tuan') ? [] : others(p).filter(q => !q.sh && q.pos === n); if (occ.length) v += occ.some(q => q.cr > 0) ? 7 + (ev('trom') && occ.some(q => q.cr > 1) ? 5 : 0) : 0.5;
  switch (nd.t) {
    case 'sap': { const s = S.st[nd.st]; if (!s.dead && s.cr > 0 && !p.noTake) v += 10 + s.cr * 0.3 + (ev('vang') && s.cr > 1 ? 5 : 0); break; }
    case 'cho': if (left() > 0 && !p.noTake) v += 9 + (ev('vang') ? 4 : 0); break;
    case 'hoi': if (!p.skOn) v += 4; break;
    case 'them': if (p.hand.length < 6) v += 3; break;
    case 'pha': v += 1.5; break; case 'bot': v -= 2; break; case 'ngap': v -= 4; break;
    case 'mat': v -= p.cr ? 5 : 1; break; case 'loc': v -= 1.5; break; case 'cay': v -= 7; break;
  }
  return v;
}
const goodNode = n => { const nd = N[n]; if (S.z && MAP.far[S.z.warn][n] > 0 && MAP.far[S.z.warn][n] < 99) return false; return (nd.t === 'sap' && !S.st[nd.st].dead && S.st[nd.st].cr > 0) || (nd.t === 'cho' && left() > 0); };
const PRI = { phao: 5, oantuti: 6, keo: 3, saysong: 4, saurieng: 3, duahau: 5, pho: 4, tanghinh: 4, trao: 3, quat: 3, namcham: 5, veso: 5, thadu: 5, trada: 4, loa: 2, buayeu: 5, hoclom: 3, voirong: 3, gay: 9, ke: 8, dathang: 9, gianh: 9, aomua: 6, dike: 7, xivang: 7, thuyen: 6, giay: 5, tay: 6, voichuoi: 4, qua: 6, giayra: 5, khoachan: 4, dongcua: 4, rao: 4, coibao: 2, rure: 2, daubung: 5, muibanh: 3, coi: 3, bam: 3, ve: 3, ongnhom: 2, phatqua: 3 };
const pri = k => PRI[k] ?? 3;
const leader = p => others(p).sort((a, b) => b.cr - a.cr || b.hand.length - a.hand.length)[0];
function botParam(p, pl, need, opts) {
  const real = opts.filter(o => o.v !== 'x');
  const k = pl.k;
  if (need.kind === 'player') {
    if (defOf(pl).m) { // lá và kỹ năng vui: né đồng đội khi hại người, rủ đồng đội khi giúp
      const ally = q => S.teams && q.team === p.team, kind = k === 'trada', f = real.filter(o => o.v !== p.i && ally(PL(o.v)) === kind), g = f.length ? f : real.filter(o => o.v !== p.i);
      if (g.length) return g.map(o => PL(o.v)).sort((a, b) => k === 'trao' ? b.hand.length - a.hand.length : kind ? a.cr - b.cr : b.cr - a.cr || b.hand.length - a.hand.length)[0].i;
    }
    const helpful = ['giayra', 'thongHanh', 'choGiup'].includes(k);
    if (helpful) { const me = real.find(o => o.v === p.i); if (me) return me.v; }
    if (['ruNgu', 'khoachan'].includes(k)) { const L = leader(p); if (L && real.some(o => o.v === L.i)) return L.i; }
    return real.reduce((a, b) => { const qa = PL(a.v), qb = PL(b.v); const sa = (qa.i === p.i ? -99 : qa.cr * 2 + qa.hand.length * 0.5), sb = (qb.i === p.i ? -99 : qb.cr * 2 + qb.hand.length * 0.5); return sb > sa ? b : a; }).v;
  }
  if (need.kind === 'stall') return real.reduce((a, b) => S.st[b.v].cr > S.st[a.v].cr ? b : a).v;
  if (need.kind === 'num') { const best = [1, 2, 3, 4, 5, 6].map(v => ({ v, s: Math.max(-99, ...[...reach(p.pos, v + S.bonus).keys()].map(n => val(p, n))) })); return best.reduce((a, b) => b.s > a.s ? b : a).v; }
  if (need.kind === 'hand') return real.reduce((a, b) => pri(p.hand[b.v]) < pri(p.hand[a.v]) ? b : a).v;
  if (need.kind === 'node') {
    if (k === 'duahau') return real.map(o => { const dc = Math.sign(N[o.v].c - N[p.pos].c), dr = Math.sign(N[o.v].r - N[p.pos].r); let n = o.v, g = 0, i = 0; while (n !== undefined && i++ < 11) { const h = others(p).filter(q => onB(q) && q.pos === n); if (h.length) { g = 1 + Math.max(...h.map(q => S.teams && q.team === p.team ? -5 : q.cr)); break; } n = N[n].adj.find(v => Math.sign(N[v].c - N[n].c) === dc && Math.sign(N[v].r - N[n].r) === dr); } return { v: o.v, g }; }).sort((a, b) => b.g - a.g)[0].v;
    if (k === 'datBay') { const d = steps(p.pos, 5); return real.filter(o => N[o.v].adj.length > 2 && d.get(o.v) > 1)[0]?.v ?? real[rnd(real.length)].v; }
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
    case 'dest': { const mover = P(), g = goTo(mover), at = x => val(mover, g.has(x.v) ? endOf(mover, g.get(x.v)) : x.v); return mover.i === p.i || (S.teams && mover.team === p.team) ? by(at) : by(x => -at(x)); }
  }
  return o[rnd(o.length)].v;
}
// máy muốn đáp lại bằng gì, null = bỏ qua
function botPick(q, w) {
  const list = reactList(q, w, false), has = k => list.find(r => r.kind === 'skill' ? r.ref === k : !S.goc && q.hand[r.ref] === k);
  const ally = i => S.teams && PL(i).team === q.team;
  if (w.type === 'card') {
    const o = S.pl[w.data.pid];
    if (o && !ally(o.seat)) {
      const targeted = o.par.t === q.i || o.par.t2 === q.i;
      if (targeted && has('gay')) return has('gay');
      if (targeted && has('anVa')) return has('anVa');
      if (targeted && has('lacQuan')) return has('lacQuan');
      if ((targeted || ['dathang', 'gianh', 'ghienAn'].includes(o.k)) && has('ke') && Math.random() < 0.7) return has('ke');
      if (has('batChuoc') && pri(o.k) >= 5) return has('batChuoc');
      if (has('buaQuen') && o.kind === 'skill' && Math.random() < 0.5) return has('buaQuen');
    }
  } else if (w.type === 'take') {
    if (!ally(w.data.seat)) for (const k of ['huongKe', 'dike', 'thuHo']) if (has(k)) return has(k);
    if (has('gianh') && !ally(w.data.seat) && Math.random() < 0.5) return has('gianh');
  } else if (w.type === 'land') {
    const bad = TT[N[w.data.node].t][4] === 'xau', lander = w.data.seat;
    if (bad && (lander === q.i ? S.goc || !(N[w.data.node].t === 'mat' && !q.cr) : ally(lander))) { if (has('aomua')) return has('aomua'); if (has('moiTra')) return has('moiTra'); }
  } else if (w.type === 'roll' && !w.data.sh) {
    const r = PL(w.data.seat), L = leader(q);
    if (!ally(r.i) && L && r.i === L.i && Math.random() < 0.6) for (const k of ['rao', 'chanLoi', 'latNguoc', 'moiRuou']) if (has(k)) return has(k);
  }
  return null;
}
function botReact(q) {
  const x = S.win.plan ? S.win.plan[q.i] : botPick(q, S.win);
  if (x && (!S.win.plan || usable(q, x.kind, x.ref, S.win))) { respond(q.i, x.kind, x.ref); return true; }
  S.win.passed.push(q.i); if (S.win.elig.every(i => S.win.passed.includes(i))) closeWin();
  return true;
}
// máy dùng lá và kỹ năng vui: mỗi lượt cùng lắm vài thứ, có lý do mới dùng
function botFun(p, useC, useS) {
  if (S.goc) return false;
  const L = leader(p), hurt = p.stop || p.ban || p.noTake || p.say || p.cham, foe = others(p).filter(q => !(S.teams && q.team === p.team)), rich = foe.some(q => q.cr > 0 && !q.hide), pre = S.phase === 'roll', aft = S.phase === 'after';
  if (useS('thanNgheo') || useS('thanTai') || (p.hand.length <= 4 && useC('veso')) || useC('thadu')) return true;
  if ((pre || p.pos < 0) && useS('phatLoc')) return true;
  if (rich && (useS('thachDau') || (L && p.cr <= L.cr && useC('oantuti')))) return true;
  if (rich && (useC('phao') || useC('buayeu') || useS('matTinh') || useC('saysong'))) return true;
  if (onB(p) && useCif(p, 'duahau', others(p).some(q => onB(q) && !(S.teams && q.team === p.team) && (N[q.pos].c === N[p.pos].c || N[q.pos].r === N[p.pos].r))) && useC('duahau')) return true;
  if (p.hand.length <= 4 && useC('namcham')) return true;
  if ((hurt || !p.skOn) && useC('trada')) return true;
  if (!p.skOn && useC('hoclom')) return true;
  if (p.hand.length <= 2 && others(p).some(q => q.hand.length >= 5) && useC('trao')) return true;
  if (aft && (p.cr >= 2 || p.phao) && (useC('tanghinh') || useS('ninja'))) return true;
  if (aft && (useC('saurieng') || useS('datBay') || useC('quat'))) return true;
  if (pre && near(p, 5).filter(q => q.hand.length).length > 1 && (useC('pho') || useS('doVat'))) return true;
  if (pre && foe.length > 1 && (useC('keo') || useS('dinhSam'))) return true;
  if (L && L.cr > p.cr + 1 && (useC('loa') || useC('voirong'))) return true;
  // lá và kỹ năng gốc mà trước đây máy không biết dùng
  if (rich && (useC('daubung') || useC('khoachan') || useC('dongcua') || useS('trautu') || useS('ruNgu'))) return true;
  if (foe.some(q => q.hand.length > 1) && (useC('voichuoi') || useS('congBang') || useS('dayManh'))) return true;
  if (p.hand.length <= 3 && (useC('phatqua') || useS('coQua'))) return true;
  if (pre && onB(p)) {
    const far = dist(p.pos, goodNode); if (left() > 0 && useC('thuyen')) return true;
    if (far > 4 && FER.some(f => dist(f, goodNode) <= 3) && (useC('ve') || useS('choGiup'))) return true;
  }
  if (p.sh && rich && useC('rure')) return true;
  if (aft && onB(p) && rich && Math.random() < .5 && (useC('muibanh') || useS('muiThom'))) return true;
  return false;
}
const useCif = (p, k, ok) => ok && p.hand.includes(k);
function botTurn(p) {
  const opt = options(S, p.i);
  const useC = k => { const i = p.hand.findIndex((c, j) => c === k && opt.cards[j]); if (i >= 0) { startPlay(p, 'card', i, null); return true; } return false; };
  const useS = k => { if (p.sk === k && opt.skill) { startPlay(p, 'skill', k, null); return true; } return false; };
  if (S.phase === 'shelter') return useC('giayra') || useS('thongHanh') || (doAct(p.i, { t: 'shroll' }), true);
  if (S.phase === 'roll' || S.phase === 'after') {
    if (useC('dathang') || useS('ghienAn') || useC('gianh') || useS('tuThien')) return true;
    if (others(p).some(q => q.hand.length > 2) && (useC('tay') || useS('kheoMom'))) return true;
    if (p.hand.length <= 4 && (useC('qua') || useS('lumLat'))) return true;
    if (!(S.fn >= (paceOf(S).whole ? 2 : 3)) && botFun(p, useC, useS)) { S.fn = (S.fn || 0) + 1; return true; }
  }
  if (S.phase === 'roll') {
    if (Math.random() < 0.5 && useS('quenDuong')) return true;
    return doAct(p.i, { t: 'roll' }), true;
  }
  if (S.phase === 'move') {
    const gs = grScore(p), best = st => { let bv = -1e9, bp = null; for (const [, path] of goTo(p, st)) { const v = val(p, endOf(p, path)) + (gs ? gs(path) * 4 : 0) + Math.random() * 0.3; if (v > bv) { bv = v; bp = path; } } return { bv, bp }; };
    const b = best(S.steps);
    if (b.bv < 9) {
      if (useC('xivang') || useS('tayVang')) return true;
      for (let v = 1; v <= 6; v++) if (best(v + S.bonus).bv > b.bv + 2 && useC('xi' + v)) return true;
      if (best(S.steps + 2).bv > b.bv + 2 && useC('giay')) return true;
      if (b.bv < 2 && useS('diHo')) return true;
      if (useS('thongTha')) return true;
    }
    moveTo(p, b.bp); return true;
  }
  if (S.phase === 'after') { if (useS('chayTiep')) return true; nextTurn(); return true; }
  return false;
}
export function pendingBot(s) {
  use(s);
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

// ---------- hỗ trợ người chơi ----------
// chuyện gì xảy ra nếu dừng ở ô n: { g: 1 lợi | 0 thường | -1 hại, k: hình, m: câu nói }
export function tell(s, seat, n) {
  use(s); const p = PL(seat); if (!p || !N[n]) return { g: 0, k: '', m: '' };
  // Đường Trơn: chọn ô này thì thật ra dừng ở ô kế
  const path = ev('tron') && S.phase === 'move' && S.cur === seat ? goTo(p).get(n) : null, to = path ? endOf(p, path) : n, slid = to !== n; n = to; const nd = N[n]; let hai = 0; // hai: ô này được 2 thùng
  const out = [], occ = S.players.filter(q => q !== p && onB(q) && !q.hide && q.pos === n), ally = q => S.teams && q.team === p.team;
  const add = (g, k, m) => out.push({ g, k, m });
  if (inStorm(s, n)) add(-1, 'storm', 'Đang trong bão: đầu lượt sau mất 1 thùng');
  else if (stormSoon(s, n)) add(-1, 'soon', 'Vòng sau bão tràn tới đây');
  if (slid) add(0, 'tron', `Trượt tới ${nodeName(n)}`);
  if (trapFor(p, n) >= 0) add(-1, 'sau', 'Có sầu riêng: rơi 1 lá');
  if (grAt(n, 'thung') >= 0) add(1, 'thung', 'Nhặt 1 thùng rơi');
  const rich = occ.filter(q => q.cr > 0 && !ally(q));
  if (occ.length && ev('tuan')) add(0, '', `Đứng chung với ${occ[0].name}`);
  else if (rich.length) { hai = ev('trom') && rich[0].cr > 1 ? 1 : 0; add(1, 'da', `Đá ${rich[0].name}, lấy ${hai + 1} thùng của họ`); } else if (occ.length) add(0, 'da', `Đá ${occ[0].name} sang ô bên cạnh`);
  switch (nd.t) {
    case 'sap': { const x = S.st[nd.st], nm = STALLS[nd.st][0]; if (x.dead) add(0, '', `Sạp ${nm} đã bị bão cuốn`); else if (!x.cr) add(0, '', `Sạp ${nm} hết hàng`); else if (p.noTake) add(-1, 'noTake', 'Bạn đang bị Đóng Cửa, không lấy được thùng'); else { hai = ev('vang') && x.cr > 1 ? 1 : 0; add(1, 'thung', `Lấy ${hai + 1} thùng ở sạp ${nm} (còn ${x.cr})`); } break; }
    case 'cho': hai = ev('vang') && left() > 1 && !p.noTake ? 1 : 0; add(left() > 0 && !p.noTake ? 1 : 0, 'thung', `Lấy ${hai + 1} thùng ở sạp bất kỳ`); break;
    case 'them': add(1, 'la', 'Bốc 1 lá'); break;
    case 'bot': add(p.hand.length ? -1 : 0, 'bola', 'Phải bỏ 1 lá'); break;
    case 'mat': add(p.cr ? -1 : 0, 'mat', p.cr ? 'Mất 1 thùng' : 'Rơi Hàng, nhưng bạn chưa có thùng'); break;
    case 'hoi': add(p.skOn ? 0 : 1, 'hoi', p.skOn ? 'Kỹ năng vẫn còn, không cần hồi' : 'Hồi kỹ năng'); break;
    case 'ngap': add(-1, 'stop', 'Lượt sau không được đi'); break;
    case 'loc': add(0, 'loc', 'Lốc Xoáy cuốn 1 đến 6 sạp'); break;
    case 'cay': add(S.noTent ? 0 : -1, 'leu', S.noTent ? 'Cây đổ, nhưng Lều đã bị cuốn' : 'Bị đưa vào Lều, phải đổ 5 hoặc 6 mới ra'); break;
    case 'pha': add(0, 'pha', 'Đi phà sang bến khác nếu muốn'); break;
  }
  if (!out.length) return { g: 0, k: '', m: 'Không có gì xảy ra' };
  const ve = { ...(slid && { to: n }), ...(hai && { x: 2 }) };
  const bad = out.find(x => x.g < 0), good = out.find(x => x.g > 0), top = good || bad || out[0];
  return { g: good && bad ? 0 : top.g, k: top.k, m: out.map(x => x.m).join('. '), ...ve };
}
// vì sao lá / kỹ năng này chưa bấm được ngay
const PRE = ['ve', 'coi', 'bam', 'thuyen', 'quenDuong', 'choGiup', 'pho', 'doVat', 'giay'], POST = ['xivang', 'tayVang', 'thongTha', 'xi1', 'xi2', 'xi3', 'xi4', 'xi5', 'xi6'];
const WHEN = { card: 'khi có người dùng lá nhắm vào bạn hoặc gần bạn', roll: 'khi có người vừa đổ xí ngầu', take: 'khi có người vừa lấy thùng ở sạp', land: 'khi có người dừng ở ô sự kiện' };
export function whyNot(s, seat, kind, k) {
  use(s); const p = PL(seat), d = kind === 'card' ? CARDS[k] : SKILLS[k]; if (!p || !d) return '';
  if (kind === 'skill' && !p.skOn) return 'Kỹ năng đã dùng. Dừng ở Quán Nước để hồi.';
  if (kind === 'card' && p.ban) return 'Bạn đang bị cấm dùng lá tới hết lượt này.';
  if (d.time === 'react') return `Lá này chờ sẵn trên tay: tự nhô lên ${WHEN[(d.win || [])[0]] || 'khi cần'}.`.replace('Lá này', kind === 'skill' ? 'Kỹ năng này' : 'Lá này');
  if (p.i !== S.cur && d.time !== 'any') return 'Chờ tới lượt bạn.';
  if (p.sh && (PRE.includes(k) || ['saurieng', 'duahau', 'quat', 'namcham', 'datBay', 'dinhSam', 'phatLoc'].includes(k))) return 'Bạn đang ở trong Lều.';
  if (PRE.includes(k) && S.phase !== 'roll') return 'Phải dùng trước khi đổ xí ngầu.';
  if (POST.includes(k) && S.phase !== 'move') return 'Dùng sau khi đổ, trước khi chọn ô.';
  if (k === 'chayTiep' && !S.moved) return 'Dùng sau khi đi xong.';
  if (['trada', 'hoclom'].includes(k) && S.tea) return 'Mỗi lượt chỉ hồi kỹ năng một lần.';
  if (k === 'rure' && !p.sh) return 'Chỉ dùng khi bạn đang ở trong Lều.';
  if (S.choice || S.win || S.queue.length) return 'Chờ xong việc đang diễn ra.';
  return 'Chưa có ai hoặc chỗ nào hợp để dùng.';
}

// các trạng thái đang có của một người, việc gấp đứng trước: { k: hình, n: tên, d: giải thích, g: -1 bất lợi | 0 | 1 có lợi }
export function marks(s, q) {
  const o = [], add = (k, n, d, g = -1) => o.push({ k, n, d, g }), nm = i => s.players[i] ? s.players[i].name : 'một người';
  if (q.out) { add('last', 'Đã bị loại', 'Hết thùng trong bão.'); return o; }
  if (q.phao) add('phao', 'Cầm pháo cháy', 'Hết lượt mà không có ai sát bên thì pháo nổ, mất 1 thùng.');
  if (!q.sh && inStorm(s, q.pos)) add('storm', 'Đứng trong bão', 'Đầu lượt tới mất 1 thùng, hết thùng thì bị loại.');
  else if (!q.sh && stormSoon(s, q.pos)) add('soon', 'Sắp dính bão', 'Vòng sau bão tràn tới chỗ này.');
  if (q.skip) add('skip', 'Đau bụng', 'Mất trọn lượt tới.');
  if (q.stop || q.noMove) add('stop', q.noMove ? 'Không được đi lượt này' : 'Lượt tới đứng yên', 'Vẫn dùng được lá và kỹ năng.');
  if (q.say) add('say', 'Say sóng', 'Lần đi tới sẽ tới một ô ngẫu nhiên.');
  if (q.cham) add('cham', 'Đi khập khiễng', 'Lần đi tới chỉ được nửa số bước.');
  if (q.ban) add('ban', 'Bị cấm dùng lá', 'Tới hết lượt kế tiếp.');
  if (q.noTake) add('noTake', 'Bị đóng cửa', 'Không lấy được thùng ở sạp tới hết lượt kế tiếp.');
  if (q.yeu != null) add('yeu', `Mê ${nm(q.yeu)}`, 'Thùng lấy được kế tiếp sẽ đem tặng.');
  if (q.keo != null) add('keo', `Dính với ${nm(q.keo)}`, 'Ai đi trước thì kéo người kia theo.', 0);
  if (q.lo) add('lo', 'Lộ bài', 'Ai cũng thấy bài trên tay.');
  if (q.sh) add('sh', 'Trong Lều', 'Đổ 5 hoặc 6 mới ra được.', 0);
  if (q.hide) add('hide', 'Tàng hình', 'Không ai nhắm hay đá được, tới lượt sau.', 1);
  if (q.to) add('to', 'To gấp đôi', 'Đi ngang qua ai thì lấy 1 lá của họ.', 1);
  if (q.away) add('away', 'Máy đang chơi thay', 'Người này đang vắng mặt.', 0);
  return o;
}
