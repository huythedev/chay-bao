// Thử tải: mở server tạm (cổng và thư mục riêng, không đụng dữ liệu thật), cho nhiều máy nối vào một phòng và bấm như người thật.
// node tools/load.mjs [số người=30] [số máy=0] [lon|nho] [nhieu|sinhton] [số giây=45] [số đội=0] [cổng=0 tự chọn]
// Đo: giây mỗi lượt, KB gửi mỗi máy mỗi lần cập nhật. Kiểm tra: trạng thái ghép từ các gói thay đổi phải giống hệt bản đầy đủ.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { Net } from '../delta.js';
const [HUM = 30, BOT = 0, MODE = 'lon', WIN = 'nhieu', SEC = 45, NT = 0, P0 = 0] = process.argv.slice(2).map(x => isNaN(+x) ? x : +x);
const PORT = P0 || 20000 + Math.floor(Math.random() * 20000), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chaybao-'));
const sv = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], { env: { ...process.env, PORT, SAVE: dir + '/rooms.json', ACCOUNTS: dir + '/acc.json', HISTDIR: dir + '/history', LOGDIR: dir + '/logs', ERRLOG: dir + '/err.log' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(ok => sv.stdout.once('data', ok));
const sleep = ms => new Promise(r => setTimeout(r, ms)), pick = a => a[Math.floor(Math.random() * a.length)], ROOM = 'THUTAI';
const agent = new http.Agent({ keepAlive: true, maxSockets: 100 });
const api = b => new Promise((ok, no) => { const q = http.request({ port: PORT, path: '/api', method: 'POST', agent }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => ok(JSON.parse(d))); }); q.on('error', no); q.end(JSON.stringify({ room: ROOM, ...b })); });
const sse = (cid, on) => new Promise(ok => { const q = http.get({ port: PORT, path: `/events?room=${ROOM}&cid=${cid}` }, r => { let b = ''; r.setEncoding('utf8'); r.on('data', c => { b += c; let i; while ((i = b.indexOf('\n\n')) >= 0) { const m = b.slice(0, i); b = b.slice(i + 2); if (m.startsWith('data: ')) on(JSON.parse(m.slice(6)), m.length); } }); ok(q); }); q.on('error', () => {}); });
let bad = 0, lost = 0, checks = 0, packs = 0, bytes = 0, fullB = 0, rejected = 0, acts = 0; const turns = [], big = []; let tCur = null, tAt = 0, stop = false;
const strip = v => { v = JSON.parse(JSON.stringify(v)); delete v.now; if (v.S) { delete v.S.tdlLeft; delete v.S.holdLeft; } return v; };
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const C = [];
for (let i = 0; i < HUM; i++) {
  const c = { i, cid: 'may' + i, feed: Net(), V: null, q: 0, busy: 0 }; C.push(c);
  const h = await api({ op: 'hello', cid: c.cid, name: 'Người ' + i }); if (!h.ok) throw new Error(h.err);
  if (i === 0) { const s = await api({ op: 'set', cid: c.cid, mode: MODE, win: WIN, nt: NT }); if (!s.ok) throw new Error(s.err); }
  await sse(c.cid, (p, len) => {
    if (p.q == null) return; if (!p.full) { packs++; bytes += len; big.push(len); } else fullB = Math.max(fullB, len);
    const V = c.feed(p); if (!V) { lost++; return; } c.V = V; c.q = p.q;
    if (i === 0 && V.S && !V.S.over) { if (V.S.cur !== tCur) { if (tCur != null) turns.push(Date.now() - tAt); tCur = V.S.cur; tAt = Date.now(); } }
    think(c);
  });
}
function think(c) { // nghĩ 0,9–4 giây rồi bấm một việc hợp lệ
  const o = c.V.opt; if (c.busy || stop || !o || !(o.choice || o.inWin || o.roll || o.shroll || o.end || o.reach.length)) return;
  c.busy = 1; setTimeout(async () => {
    c.busy = 0; const V = c.V, o = V.opt, S = V.S; if (stop || !o || !S || S.over) return; const a = [];
    if (o.choice) (V.S.choice.opts || []).forEach(x => a.push({ t: 'opt', v: x.v })); else if (o.inWin) { a.push({ t: 'pass' }, { t: 'pass' }); o.react.forEach(r => a.push({ t: 'react', kind: r.kind, ref: r.ref })); }
    else { if (o.roll) a.push({ t: 'roll' }, { t: 'roll' }); if (o.shroll) a.push({ t: 'shroll' }); if (o.end) a.push({ t: 'end' }, { t: 'end' }); o.reach.forEach(n => a.push({ t: 'move', n })); if (o.roll || o.end) { o.cards.forEach((u, i) => u && a.push({ t: 'card', i })); if (o.skill) a.push({ t: 'skill' }); } }
    if (!a.length) return; acts++; const r = await api({ op: 'act', cid: c.cid, a: pick(a) }); if (!r.ok) { rejected++; setTimeout(() => think(c), 200); }
  }, 900 + Math.random() * 3100);
}
if (BOT) await api({ op: 'addbot', cid: 'may0', n: BOT });
const st = await api({ op: 'start', cid: 'may0' }); if (!st.ok) throw new Error(st.err);
const t0 = Date.now(), b0 = bytes, p0 = packs;
while (Date.now() - t0 < SEC * 1000 && !C[0].V?.S?.over) {
  await sleep(700); // nối thêm một đường cho cùng máy: nó nhận bản đầy đủ, so với bản ghép dần
  const c = pick(C); let full = null; const q = await sse(c.cid, p => { if (p.full && !full) full = p; });
  await sleep(15); if (full) { const a = JSON.stringify(canon(strip(Net()(full)))), b = JSON.stringify(canon(strip(c.V))); if (c.q === full.q) { checks++; if (a !== b) { bad++; if (bad === 1) { let k = 0; while (a[k] === b[k]) k++; console.log('LỆCH\n đủ :', a.slice(k - 80, k + 120), '\n ghép:', b.slice(k - 80, k + 120)); } } } } q.destroy();
}
stop = true; const S = C[0].V.S, el = (Date.now() - t0) / 1000, Q = (a, k) => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length * k)] : 0;
const cpu = (() => { try { const f = fs.readFileSync(`/proc/${sv.pid}/stat`, 'utf8').split(' '); return ((+f[13] + +f[14]) / 100 / el * 100).toFixed(0) + '%'; } catch (e) { return '?'; } })();
console.log(JSON.stringify({ cài: `${HUM} người + ${BOT} máy, ${MODE} ${WIN}${NT ? ', ' + NT + ' đội' : ''}`, giây: Math.round(el), vòng: S.round, 'hết ván': !!S.over, lượt: turns.length, 'giây/lượt giữa': +(Q(turns, .5) / 1e3).toFixed(1), '90%': +(Q(turns, .9) / 1e3).toFixed(1), 'TB': +(turns.reduce((a, b) => a + b, 0) / (turns.length || 1) / 1e3).toFixed(1), 'KB/gói TB': +((bytes - b0) / (packs - p0) / 1024).toFixed(2), 'KB/gói 95%': +(Q(big, .95) / 1024).toFixed(1), 'KB bản đầy đủ': +(fullB / 1024).toFixed(1), 'KB/giây/máy': +((bytes - b0) / HUM / el / 1024).toFixed(2), CPU: cpu, 'so khớp': checks, lệch: bad, 'lạc nhịp': lost, bấm: acts, 'bị từ chối': rejected, 'vắng': S.players.filter(p => p.away).length, 'lỗi server': fs.existsSync(dir + '/err.log') ? fs.readFileSync(dir + '/err.log', 'utf8').slice(0, 600) : 0 }));
sv.kill(); fs.rmSync(dir, { recursive: true, force: true }); process.exit(bad || lost ? 1 : 0);
