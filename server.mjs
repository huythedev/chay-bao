// Server Chạy Bão: phục vụ trang + đồng bộ ván chơi giữa nhiều máy (LAN / Tailscale).
// Chạy: node server.mjs   (cổng mặc định 5231, đổi bằng biến PORT)
import http from 'node:http';
import fs from 'node:fs';
import zlib from 'node:zlib';
import os from 'node:os';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as G from './game.js';
import { makeAccounts } from './accounts.mjs';
import { diff } from './delta.js';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = +process.env.PORT || 5231;
// lỗi bất ngờ: ghi ra server-errors.log rồi chạy tiếp, để ván không bị cắt ngang
const ERRLOG = process.env.ERRLOG || path.join(DIR, 'server-errors.log');
const logErr = (kind, e) => { try { fs.appendFileSync(ERRLOG, `[${new Date().toISOString()}] ${kind}: ${e && e.stack || e}
`); } catch (x) {} console.error(kind, e); };
process.on('uncaughtException', e => logErr('uncaughtException', e));
process.on('unhandledRejection', e => logErr('unhandledRejection', e));
const rooms = new Map();
const ACC = makeAccounts(process.env.ACCOUNTS || path.join(DIR, 'accounts.json'), (process.env.ADMINS || 'elaina').split(',').map(x => x.trim().toLowerCase()));
const FILES = { '/': 'index.html', '/index.html': 'index.html', '/game.js': 'game.js', '/talk.js': 'talk.js', '/sound.js': 'sound.js', '/art.js': 'art.js', '/board.js': 'board.js', '/tin.js': 'tin.js', '/delta.js': 'delta.js', '/chung.js': 'chung.js', '/van.js': 'van.js', '/ket.js': 'ket.js', '/sanh.js': 'sanh.js', '/trang.js': 'trang.js', '/app.js': 'app.js', '/ui.css': 'ui.css' };
// máy chủ STUN/TURN cho voice chat (WebRTC). Đổi bằng biến ICE (JSON), vd: ICE='[{"urls":"turn:host:3478","username":"u","credential":"p"}]'
const ICE = (() => { try { return JSON.parse(process.env.ICE || ''); } catch (e) { return [{ urls: 'stun:stun.l.google.com:19302' }]; } })();
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mp3': 'audio/mpeg' };

// Tailscale Funnel: nếu đang mở công khai cổng của game thì đưa link https lên đầu danh sách mời
let funnelUrl = null;
const TS = process.platform === 'win32' && fs.existsSync('C:\\Program Files\\Tailscale\\tailscale.exe') ? 'C:\\Program Files\\Tailscale\\tailscale.exe' : 'tailscale';
function checkFunnel() {
  execFile(TS, ['serve', 'status', '--json'], { timeout: 5000, windowsHide: true }, (err, out) => {
    let url = null;
    try {
      const c = JSON.parse(out || '{}');
      for (const [hp, on] of Object.entries(c.AllowFunnel || {})) {
        if (!on) continue;
        const hs = Object.values((c.Web || {})[hp]?.Handlers || {});
        if (hs.some(h => new RegExp(`:${PORT}(/|$)`).test(h.Proxy || ''))) { const [h, p] = hp.split(':'); url = `https://${h}${p === '443' ? '' : ':' + p}`; }
      }
    } catch (e) {}
    url = err ? null : url;
    if (url !== funnelUrl) console.log(url ? `  Link công khai (Funnel):  ${url}` : '  Funnel đã tắt.');
    funnelUrl = url;
  });
}
checkFunnel(); setInterval(checkFunnel, 15000).unref();

function addrs() {
  const out = funnelUrl ? [{ name: 'funnel', url: funnelUrl, funnel: true }] : [];
  for (const [name, list] of Object.entries(os.networkInterfaces()))
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push({ name, url: `http://${a.address}:${PORT}`, ts: a.address.startsWith('100.') });
  const rank = a => a.funnel ? 2 : a.ts ? 1 : 0;
  return out.sort((a, b) => rank(b) - rank(a));
}
// lưu phòng ra đĩa để tắt/mở lại server (hoặc máy ngủ) vẫn chơi tiếp được
// cài đặt ván của phòng: mode 'nho' | 'lon', win 'nhieu' | 'sinhton', rounds 0 = theo số người, nt = số đội (0 = tự do), ev = có sự kiện chợ mỗi vòng
const SET = () => ({ mode: 'nho', win: 'nhieu', rounds: 0, nt: 0, ev: true });
const maxSeats = r => (G.MAPS[r.mode] || G.MAPS.nho).max;
const SAVE = process.env.SAVE || path.join(DIR, 'rooms.json');
let saveT = null;
function saveSoon() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const out = [...rooms.values()].filter(r => r.seats.length).map(r => ({ code: r.code, host: r.host, seats: r.seats, teams: r.teams, mode: r.mode, win: r.win, rounds: r.rounds, nt: r.nt, ev: r.ev, S: r.S, chat: (r.chat || []).slice(-CHAT_KEEP), pub: Object.fromEntries(r.pub || []), at: r.at || Date.now() }));
    fs.writeFile(SAVE + '.tmp', JSON.stringify(out), e => { if (!e) fs.rename(SAVE + '.tmp', SAVE, () => {}); });
  }, 800);
}
try {
  const week = Date.now() - 7 * 864e5;
  for (const x of JSON.parse(fs.readFileSync(SAVE, 'utf8'))) if ((x.at || 0) > week)
  { if (x.S && x.S.st?.length !== G.mapOf(x.S).STALLS.length) x.S = null; // ván của bản đồ cũ: về sảnh chờ
    if (x.S?.win) x.S.win.dl = Date.now() + G.paceOf(x.S).win; // cho mọi người đủ thời gian vào lại
    if (x.S?.tdl) x.S.tdl = Date.now() + G.paceOf(x.S).turn;
    rooms.set(x.code, { ...SET(), nt: x.teams ? Math.max(2, ...x.seats.map(q => q.team || 0)) : 0, ...x, chat: x.chat || [], pub: new Map(Object.entries(x.pub || {})), clients: new Map(), watch: new Map(), voice: new Map(), timer: null, lastMv: 0 }); }
  if (rooms.size) console.log(`Đã nạp lại ${rooms.size} phòng từ rooms.json.`);
} catch (e) { if (e.code !== 'ENOENT') console.error('Không đọc được rooms.json:', e.message); }

function getRoom(code) {
  let r = rooms.get(code);
  if (!r) { r = { code, host: null, seats: [], teams: false, ...SET(), S: null, chat: [], clients: new Map(), watch: new Map(), voice: new Map(), timer: null, lastMv: 0 }; rooms.set(code, r); }
  return r;
}
const rk = s => { const u = s && s.acc && ACC.get(s.acc); return u ? { acc: 1, rt: u.rating, gm: u.games } : {}; };
const banOf = (r, cid, ak, name) => { const now = Date.now(); r.ban = (r.ban || []).filter(b => b.until > now); return r.ban.find(b => b.cid === cid || (ak && b.acc === ak) || (!b.acc && b.name === ACC.key(name))); };
const online = (r, cid) => !!cid && (r.clients.get(cid)?.size > 0);
const seatOf = (r, cid) => r.seats.findIndex(s => s.cid === cid);
const playerOf = (r, si) => r.S ? r.S.players.findIndex(p => p.oi === si) : -1;
const watchers = r => [...r.watch].filter(([c]) => online(r, c) && seatOf(r, c) < 0).map(([, w]) => ({ name: w.name, wid: w.wid }));
const hostName = r => (r.seats.find(s => s.cid === r.host) || r.watch.get(r.host) || {}).name || '';
// ---------- chat + voice chat ----------
// chat: lưu trong phòng (r.chat), đẩy tới mọi máy qua SSE { chat: [tin] }; mới vào thì nhận { chatAll: [...] }
// voice: WebRTC nối thẳng giữa các máy (mesh); server chỉ chuyển tín hiệu { rtc: { from, data } }.
// mỗi người trong voice có vid riêng (công khai), không bao giờ lộ cid (cid là "chìa khoá" của ghế).
const CHAT_KEEP = 80, CHAT_LEN = 300;
const whoIn = (r, cid) => { const si = seatOf(r, cid); if (si >= 0) return { name: r.seats[si].name, look: r.seats[si].look, w: 0 }; const w = r.watch.get(cid); return w ? { name: w.name, look: null, w: 1 } : null; };
const pubId = (r, cid) => { r.pub ||= new Map(); let p = r.pub.get(cid); if (!p) { p = Math.random().toString(36).slice(2, 10); r.pub.set(cid, p); } return p; };
const voiceList = r => [...r.voice].filter(([c]) => whoIn(r, c)).map(([c, v]) => ({ vid: pubId(r, c), name: whoIn(r, c).name, muted: !!v.muted }));
const toCid = (r, cid, obj) => { for (const res of r.clients.get(cid) || []) send(res, obj); };
const toAll = (r, obj) => { for (const [c] of r.clients) toCid(r, c, obj); };
function canChat(r, cid) { // chống spam: tối đa 6 tin / 8 giây mỗi máy
  const now = Date.now(); r.rate ||= new Map();
  const ts = (r.rate.get(cid) || []).filter(t => now - t < 8000);
  if (ts.length >= 6) return false;
  ts.push(now); r.rate.set(cid, ts); return true;
}
// sảnh: phòng có người đang ở trong; ván dở mà mọi người rớt mạng thì hiện thêm 6 giờ để còn vào lại;
// phòng chờ (hoặc ván đã xong) không còn ai thì sau 2 phút thôi hiện, phòng vẫn giữ và vẫn vào được bằng mã hay link.
// thứ tự đứng yên giữa các lần tải để bấm không nhầm: phòng còn vào chơi được, rồi phòng chỉ xem được, rồi ván vắng người; trong mỗi nhóm phòng mới trước.
const CHO_AN = +process.env.CHO_AN || 120e3;
function roomList() {
  const now = Date.now(), nhom = x => !x.live ? 2 : x.playing || x.seats.length >= x.max ? 1 : 0;
  return [...rooms.values()].reverse()
    .filter(r => r.seats.length && ([...r.clients.keys()].some(c => online(r, c)) || now - (r.at || 0) < (r.S && !r.S.over ? 6 * 3600e3 : CHO_AN)))
    .map(r => ({ code: r.code, host: hostName(r), mode: r.mode, win: r.win, nt: r.nt, max: maxSeats(r), rounds: r.S?.rounds || 0, playing: !!(r.S && !r.S.over), over: !!r.S?.over, round: r.S?.round || 0,
      seats: r.seats.map(s => ({ name: s.name, look: s.look, bot: s.bot, online: s.bot || online(r, s.cid), ...rk(s) })),
      watching: watchers(r).length, live: [...r.clients.keys()].filter(c => online(r, c)).length, at: r.at || 0 }))
    .sort((a, b) => nhom(a) - nhom(b)).slice(0, 60);
}

// ---------- gửi trạng thái: mọi máy nhận chung phần của phòng và ván, cộng một phần riêng nhỏ (bài trên tay, quyền bấm) ----------
// máy mới nối vào nhận bản đầy đủ; sau đó chỉ nhận phần thay đổi (delta.js). q là số thứ tự gói, lạc nhịp thì máy tự nối lại.
const roomPart = r => ({ code: r.code, teams: r.teams, mode: r.mode, win: r.win, rounds: r.rounds, nt: r.nt, ev: r.ev, max: maxSeats(r), addrs: addrs(),
  seats: r.seats.map(s => ({ name: s.name, look: s.look, sk: s.sk, bot: s.bot, team: s.team, online: s.bot || online(r, s.cid), ...rk(s) })),
  watchers: watchers(r), hostName: hostName(r), voice: voiceList(r) });
function minePart(r, cid) {
  const si = seatOf(r, cid), pi = playerOf(r, si), S = r.S, p = S && S.players[pi];
  return { you: si, pi, host: r.host === cid, me: pubId(r, cid), inVoice: r.voice.has(cid), hand: p ? p.hand : null, ch: p && S.choice && S.choice.seat === pi ? S.choice : null, opt: p ? G.options(S, pi) : null, pref: p ? { auto: !!p.auto, muteSk: !!p.muteSk } : null };
}
const NET_SKIP = ['log', 'tdlLeft', 'holdLeft'];
function gamePart(r) { const v = G.viewFor(r.S, -1); v.players.forEach(p => { delete p.muteSk; delete p.auto; }); return v; }
function flush(r) { // gửi phần thay đổi cho các máy đang nối
  clearTimeout(r.ft); r.ft = null; r.fAt = Date.now();
  const n = r.net || (r.net = { q: 0, room: {}, S: null, s: {}, logN: 0, mine: new Map() }), out = { q: ++n.q, now: Date.now() };
  const a = diff(n.room, roomPart(r)); n.room = a.cur; if (a.f) out.r = a.f;
  if (!r.S) { if (n.S) out.s0 = 2; n.S = null; n.s = {}; }
  else {
    if (n.S !== r.S) { out.s0 = 1; n.S = r.S; n.s = {}; n.logN = 0; }
    const b = diff(n.s, gamePart(r), NET_SKIP); n.s = b.cur; if (b.f) out.s = b.f;
    const k = Math.min((r.S.logN || 0) - n.logN, r.S.log.length); if (k > 0) out.L = r.S.log.slice(0, k).reverse(); n.logN = r.S.logN || 0;
  }
  const head = JSON.stringify(out).slice(0, -1);
  for (const [cid, set] of r.clients) {
    if (!set.size) { n.mine.delete(cid); continue; }
    const m = diff(n.mine.get(cid) || {}, minePart(r, cid)); n.mine.set(cid, m.cur);
    const line = `data: ${head}${m.f ? ',"m":' + JSON.stringify(m.f) : ''}}\n\n`;
    for (const res of set) if (!res.fresh) { res.write(line); r.bytes = (r.bytes || 0) + line.length; }
  }
}
function sendFull(r, cid, res) { // bản đầy đủ cho một máy vừa nối
  const o = { full: 1, q: r.net.q, now: Date.now(), r: diff({}, roomPart(r)).f, m: diff({}, minePart(r, cid)).f };
  if (r.S) { o.s0 = 1; o.s = diff({}, gamePart(r), NET_SKIP).f; o.L = r.S.log.slice().reverse(); }
  res.fresh = false; send(res, o);
}
function send(res, obj) { res.write(`data: ${JSON.stringify(obj)}\n\n`); }
// hết ván: tính điểm rank cho các ghế có tài khoản (cần ít nhất 2 tài khoản khác nhau)
function rateGame(r) {
  const S = r.S; if (!S || !S.over || S.over.win == null || S.rated) return;
  const sc = G.scores(S), win = S.players[S.over.win];
  const rs = [];
  S.players.forEach(p => {
    const seat = r.seats[p.oi]; if (!seat || !seat.acc) return;
    let s;
    if (S.over.surv) { // Sinh tồn: ai trụ lâu hơn thì cao hơn; chơi đội thì tính theo người trụ lâu nhất đội
      const at = q => q.out ? S.outs.indexOf(q.i) : 1e6;
      s = S.teams ? Math.max(...S.players.filter(q => q.team === p.team).map(at)) : at(p);
    } else if (S.over.final) s = p.i === S.over.win ? 1e6 : p.out ? (p.pre || 0) : 1e5;
    else if (S.teams) s = p.out ? -1 : sc.get(p.team) ?? 0;
    else s = p.out ? -1 : p.cr;
    rs.push({ k: seat.acc, s, team: !S.over.final && S.teams ? p.team : 0 });
  });
  S.rated = ACC.rate(rs, r.code);
  if (S.rated.length) console.log(`Phòng ${r.code}: tính rank`, S.rated.map(x => `${x.name} ${x.old}→${x.nw}`).join(', '));
}
// nhật ký đầy đủ từng ván (S.log trong ván chỉ giữ 150 dòng): logs/<phòng>-<giờ bắt đầu>.txt, để tra lỗi sau ván
const LOGDIR = process.env.LOGDIR || path.join(DIR, 'logs');
function tapLog(r) {
  const S = r.S; if (!S || !S.log) return;
  try {
    if (r.logS !== S) { r.logS = S; r.logN = Math.max(0, (S.logN || 0) - S.log.length); fs.mkdirSync(LOGDIR, { recursive: true });
      r.logFile = path.join(LOGDIR, `${r.code}-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.txt`);
      fs.appendFileSync(r.logFile, `# Phòng ${r.code}, ${S.players.map(p => p.name + ' (' + (G.SKILLS[p.sk] || {}).n + ')').join(', ')}\n`); }
    const n = Math.min((S.logN || 0) - r.logN, S.log.length); if (n <= 0) return;
    const t = new Date().toTimeString().slice(0, 8);
    fs.appendFileSync(r.logFile, S.log.slice(0, n).reverse().map(l => `${t} [v${S.round}] ${l}\n`).join(''));
    r.logN = S.logN;
  } catch (e) { logErr('tapLog', e); }
}
// ---------- ghi lại từng ván để xem lại (history/<id>.ndjson, xong ván thì nén .gz) ----------
// dòng 1: thông tin ván; mỗi dòng sau: { t, d: các khoá của S đổi so với lần trước, x: khoá bị xoá, L: dòng nhật ký mới }
// mảng đổi ít phần tử thì chỉ ghi phần tử đổi: { $p: { chỉ số: giá trị }, n: độ dài mới }
const HISTDIR = path.resolve(DIR, process.env.HISTDIR || 'history');
const recPath = id => path.join(HISTDIR, id + '.ndjson');
let HIST = []; try { HIST = JSON.parse(fs.readFileSync(path.join(HISTDIR, 'index.json'), 'utf8')); } catch (e) {}
let histT = null;
function saveHist() {
  clearTimeout(histT);
  histT = setTimeout(() => { try { fs.mkdirSync(HISTDIR, { recursive: true }); const f = path.join(HISTDIR, 'index.json'); fs.writeFile(f + '.tmp', JSON.stringify(HIST.slice(0, 400)), e => { if (!e) fs.rename(f + '.tmp', f, () => {}); }); } catch (e) { logErr('saveHist', e); } }, 1000);
}
function histMeta(r, S, h) {
  Object.assign(h, { code: r.code, end: Date.now(), round: S.round, map: S.map || 'nho', win: S.z ? 'sinhton' : 'nhieu', teams: !!S.teams, frames: r.recF || h.frames || 0,
    players: S.players.map((p, i) => ({ name: p.name, look: p.look, sk: p.sk, cr: p.cr, team: p.team, bot: !!p.bot && !p.away, out: !!p.out, ...(S.outs && S.outs.includes(p.i) ? { ko: S.outs.indexOf(p.i) } : {}), acc: !!(r.seats[p.oi] || {}).acc })),
    over: S.over ? (S.over.win != null ? { win: S.over.win, team: S.over.team || null, final: !!S.over.final, ...(S.over.surv ? { surv: 1 } : {}) } : S.over.tie ? { tie: S.over.tie } : null) : null });
  return h;
}
function rec(r) {
  const S = r.S;
  if (r.recS && r.recS !== S) recFinish(r);
  if (!S) return;
  try {
    if (r.recS !== S) {
      r.recS = S; r.recPrev = {}; fs.mkdirSync(HISTDIR, { recursive: true });
      const resume = !!S.recId && fs.existsSync(recPath(S.recId));
      if (!resume) {
        S.recId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        fs.writeFileSync(recPath(S.recId), JSON.stringify({ v: 1, id: S.recId, code: r.code, start: Date.now() }) + '\n');
        HIST.unshift({ id: S.recId, start: Date.now() });
      }
      r.recN = resume ? (S.logN || 0) : Math.max(0, (S.logN || 0) - S.log.length);
      r.recF = (HIST.find(h => h.id === S.recId) || {}).frames || 0;
    }
    const { cur, f: ch } = diff(r.recPrev, S, ['log', 'logN']);
    const n = Math.min((S.logN || 0) - r.recN, S.log.length), L = n > 0 ? S.log.slice(0, n).reverse() : [];
    r.recPrev = cur;
    if (!ch && !L.length) return;
    r.recN = S.logN || 0; r.recF = (r.recF || 0) + 1;
    const f = { t: Date.now(), d: {}, ...ch }; if (L.length) f.L = L;
    fs.appendFileSync(recPath(S.recId), JSON.stringify(f) + '\n');
    const h = HIST.find(x => x.id === S.recId); if (h) { histMeta(r, S, h); saveHist(); }
  } catch (e) { logErr('rec', e); }
}
function recFinish(r) {
  const S = r.recS; r.recS = null; r.recPrev = null; if (!S || !S.recId) return;
  const id = S.recId, h = HIST.find(x => x.id === id), f = recPath(id);
  try {
    if (h && (r.recF || 0) < 15 && !h.over) { HIST = HIST.filter(x => x !== h); fs.rmSync(f, { force: true }); saveHist(); return; } // ván thử vài bước rồi bỏ: không giữ
    if (h) { h.done = true; h.end = Date.now(); saveHist(); }
    if (fs.existsSync(f)) fs.writeFile(f + '.gz', zlib.gzipSync(fs.readFileSync(f)), e => { if (!e) fs.rm(f, () => {}); });
  } catch (e) { logErr('recFinish', e); }
}
// đóng hẳn một phòng (tài khoản quản lý xoá bàn)
function closeRoom(r, msg) {
  clearTimeout(r.timer); r.timer = null;
  if (r.S) { rec(r); r.S = null; } recFinish(r);
  for (const [, set] of r.clients) for (const res of set) { try { send(res, { kicked: msg }); res.end(); } catch (e) {} }
  r.clients.clear(); rooms.delete(r.code); saveSoon();
}
// calm: chỉ có người nối vào / rớt mạng, ván không đổi, nên giữ nguyên đồng hồ đang chạy (nếu đặt lại thì mạng chập chờn làm máy không bao giờ kịp đi)
function broadcast(r, calm) {
  if (!rooms.has(r.code) || rooms.get(r.code) !== r) return;
  rec(r);
  tapLog(r);
  rateGame(r);
  if (Date.now() - (r.fAt || 0) >= 60) flush(r); else if (!r.ft) r.ft = setTimeout(() => flush(r), 60); // gộp các thay đổi sát nhau
  r.at = Date.now(); saveSoon();
  if (!calm || !r.timer) schedule(r);
}
function schedule(r) {
  clearTimeout(r.timer); r.timer = null;
  const S = r.S; if (!S || S.over) return;
  let delay = null, fn = null;
  if (S.win) { delay = Math.max(50, S.win.dl - Date.now() + 30); fn = () => G.tickTime(S, Date.now()); }
  const hl = S.hold ? Math.max(50, S.hold - Date.now() + 30) : 0; // chờ người khác dùng bài sau khi đổ
  if (S.tdl && !S.win) { const tl = Math.max(50, S.tdl - Date.now() + 30); if (delay === null || tl < delay) { delay = tl; fn = () => G.tickTime(S, Date.now()); } } // hết 30 giây: máy làm thay
  if (hl && (delay === null || hl < delay)) { delay = hl; fn = () => G.tickTime(S, Date.now()); }
  if (G.pendingBot(S) && !(hl && !S.choice && !S.win)) {
    const pc = G.paceOf(S); let d = S.choice || S.win ? pc.quick : pc.act;
    if (S.mv.k !== r.lastMv) { d += S.mv.path.length * pc.step; r.lastMv = S.mv.k; }
    if (delay === null || d < delay) { delay = d; fn = () => G.botStep(S); }
  }
  if (fn) r.timer = setTimeout(() => { r.timer = null; try { if (fn()) broadcast(r); else schedule(r); } catch (e) { logErr('timer ' + r.code, e); } }, delay);
}

const freeLook = r => G.LK.find(k => !r.seats.some(s => s.look === k)) || G.LK[r.seats.length % G.LK.length];
const smallTeam = r => { const n = r.nt || 2, c = Array.from({ length: n }, (_, i) => r.seats.filter(s => s.team === i + 1).length); return 1 + c.indexOf(Math.min(...c)); };
const unevenTeams = r => { const c = Array.from({ length: r.nt }, (_, i) => r.seats.filter(s => s.team === i + 1).length); return c.some(x => x !== c[0] || !x); };
const addBot = r => { const look = freeLook(r); let name = 'Máy ' + G.LOOKS[look].n, k = 2; while (r.seats.some(s => s.name === name)) name = `Máy ${G.LOOKS[look].n} ${k++}`; r.seats.push({ cid: null, name: name.slice(0, 20), look, sk: '', bot: true, team: smallTeam(r) }); };

function api(body) {
  const { op, cid } = body;
  if (op === 'rooms') return { ok: 1, rooms: roomList(), top: ACC.top(30) };
  if (op === 'register') return ACC.register(body.user, body.pass);
  if (op === 'login') return ACC.login(body.user, body.pass);
  if (op === 'logout') return ACC.logout(body.token);
  if (op === 'chpass') return ACC.chpass(body.token, body.old, body.pass);
  if (op === 'me') { const u = ACC.byToken(body.token); return u ? { ok: 1, me: ACC.pub(u) } : { err: 'Phiên đăng nhập đã hết, đăng nhập lại nhé.', relog: 1 }; }
  if (op === 'history') return { ok: 1, list: HIST.filter(h => h.over || h.done).slice(0, 150) };
  if (op === 'delRoom') { // tài khoản quản lý (mặc định: elaina) xoá bàn
    const u = ACC.byToken(body.token); if (!ACC.isAdmin(u)) return { err: 'Chỉ tài khoản quản lý mới xoá được bàn.' };
    const r = rooms.get(G.roomCode(body.code)); if (!r) return { err: 'Không thấy phòng này.' };
    closeRoom(r, `Phòng ${r.code} đã bị ${u.name} xoá.`); return { ok: 1 };
  }
  const code = G.roomCode(body.room);
  if (!code || !cid) return { err: 'Thiếu mã phòng.' };
  const r = getRoom(code);
  const si = seatOf(r, cid), isHost = r.host === cid;
  const cleanName = n => String(n || '').trim().slice(0, 16) || 'Người chơi';
  switch (op) {
    case 'hello': {
      const u = ACC.byToken(body.token), ak = u ? ACC.keyOf(u) : null;
      const name = u ? u.name : cleanName(body.name);
      const ban = banOf(r, cid, ak, name);
      if (ban) return { err: `Bạn đã bị chủ phòng mời ra khỏi phòng ${r.code}. Thử lại sau ${Math.ceil((ban.until - Date.now()) / 60000)} phút.`, banned: 1 };
      if (!u && ACC.taken(name) && !(si >= 0 && !r.seats[si].acc)) return { err: `Tên "${name}" đã có tài khoản. Đăng nhập, hoặc chọn tên khác.` };
      if (!r.host || !r.seats.some(s => s.cid === r.host)) r.host = cid;
      if (si >= 0) { // đã ngồi: gắn tài khoản nếu đúng tên
        const s = r.seats[si];
        if (u && !s.acc && ACC.key(s.name) === ak) s.acc = ak;
        r.watch.delete(cid); return { ok: 1 };
      }
      const watchAs = () => { const w = r.watch.get(cid); r.watch.set(cid, { name, acc: ak, wid: w?.wid || Math.random().toString(36).slice(2, 9) }); return { ok: 1, spectator: 1 }; };
      // có tài khoản: lấy lại đúng ghế của mình (kể cả đang mở ở máy khác)
      const mine = u ? r.seats.findIndex(s => s.acc === ak && (!s.bot || r.S)) : -1;
      if (mine >= 0) {
        const s = r.seats[mine]; if (r.host === s.cid) r.host = cid;
        s.cid = cid; r.watch.delete(cid);
        if (s.bot && r.S) { s.bot = false; s.left = 0; const p = r.S.players[playerOf(r, mine)]; if (p) { p.bot = false; r.S.log.unshift(`${s.name} vào chơi lại.`); } }
        if (!r.seats.some(x => x.cid === r.host)) r.host = cid;
        return { ok: 1 };
      }
      if (r.S) { // đang chơi: nhận lại ghế cùng tên đang offline (ghế có tài khoản thì phải đăng nhập)
        const j = r.seats.findIndex(s => (!s.bot || s.left) && ACC.key(s.name) === ACC.key(name) && !online(r, s.cid) && (!s.acc || s.acc === ak));
        if (j >= 0) {
          const s = r.seats[j]; s.cid = cid; if (u) s.acc = ak; r.watch.delete(cid);
          if (s.left) { s.left = 0; s.bot = false; const p = r.S.players[playerOf(r, j)]; if (p) { p.bot = false; r.S.log.unshift(`${s.name} vào chơi lại.`); } } if (!r.seats.some(s => s.cid === r.host)) r.host = cid; return { ok: 1 }; }
        return watchAs();
      }
      if (r.seats.length >= maxSeats(r)) return watchAs();
      const look = freeLook(r);
      let nm = name, k = 2; while (r.seats.some(x => ACC.key(x.name) === ACC.key(nm))) nm = name.slice(0, 13) + ' ' + k++;
      r.seats.push({ cid, name: nm, acc: ak, look, sk: '', bot: false, team: smallTeam(r) });
      return { ok: 1 };
    }
    case 'seat': {
      if (r.S || si < 0) return { err: 'Không đổi được lúc này.' };
      const s = r.seats[body.i != null && isHost ? +body.i : si]; if (!s) return { err: 'Không có ghế này.' };
      if (body.name != null && !s.acc) { const n = cleanName(body.name); if (ACC.taken(n)) return { err: 'Tên này đã có tài khoản.' }; s.name = n; }
      if (body.look && G.LOOKS[body.look]) { if (!G.pickLook(r.seats, s, body.look)) return { err: 'Nhân vật này đã có người chọn.' }; }
      if (body.sk != null) { if (body.sk && !G.SKILLS[body.sk]) return { err: 'Kỹ năng không hợp lệ.' }; if (body.sk && r.seats.filter(x => x !== s && x.sk === body.sk).length >= (r.mode === 'lon' ? 2 : 1)) return { err: 'Kỹ năng này đã có người chọn.' }; s.sk = body.sk; }
      if (body.team != null) s.team = Math.max(1, Math.min(r.nt || 1, +body.team || 1));
      return { ok: 1 };
    }
    case 'addbot': {
      if (!isHost || r.S) return { err: 'Chỉ chủ phòng thêm được máy.' };
      const mx = maxSeats(r); if (r.seats.length >= mx) return { err: `Phòng đã đủ ${mx} người.` };
      for (let k = Math.max(1, Math.min(mx, +body.n || 1)); k > 0 && r.seats.length < mx; k--) addBot(r);
      return { ok: 1 };
    }
    case 'set': { // chủ phòng đổi cài đặt ván: mode, win, rounds, nt, ev; even: thêm máy cho đều đội
      if (!isHost || r.S) return { err: 'Chỉ chủ phòng đổi được.' };
      if (body.mode && G.MAPS[body.mode] && body.mode !== r.mode) {
        const mx = G.MAPS[body.mode].max, men = r.seats.filter(s => !s.bot).length;
        if (men > mx) return { err: `${G.MAPS[body.mode].n} chỉ có ${mx} chỗ, phòng đang có ${men} người.` };
        for (let i = r.seats.length - 1; i >= 0 && r.seats.length > mx; i--) if (r.seats[i].bot) r.seats.splice(i, 1);
        r.mode = body.mode; r.rounds = 0;
        if (r.mode === 'nho') { const seen = new Set(); r.seats.forEach(s => { if (s.sk && seen.has(s.sk)) s.sk = ''; else if (s.sk) seen.add(s.sk); }); }
        if (r.nt > 3 && r.mode === 'nho') body.nt = 0;
      }
      if (body.win && G.WINS[body.win]) r.win = body.win;
      if (body.ev != null) r.ev = !!body.ev;
      if (body.rounds != null) r.rounds = +body.rounds ? Math.max(2, Math.min(20, Math.round(+body.rounds))) : 0;
      if (body.nt != null) { const nt = +body.nt; if (![0, 2, 3, 6].includes(nt) || (nt === 6 && r.mode !== 'lon')) return { err: 'Số đội không hợp lệ.' }; r.nt = nt; r.teams = nt > 0; if (nt) r.seats.forEach((s, i) => { s.team = 1 + i % nt; }); }
      if (body.even && r.nt) while (r.seats.length < maxSeats(r) && unevenTeams(r)) addBot(r);
      return { ok: 1 };
    }
    case 'remove': {
      if (!isHost || r.S) return { err: 'Chỉ chủ phòng xoá được ghế.' };
      const i = +body.i; if (!r.seats[i] || r.seats[i].cid === cid) return { err: 'Không xoá được.' };
      r.seats.splice(i, 1); return { ok: 1 };
    }
    case 'teams': { if (!isHost || r.S) return { err: 'Chỉ chủ phòng đổi được.' }; r.teams = !!body.on; r.nt = r.teams ? r.nt || 2 : 0; if (r.nt) r.seats.forEach(s => { if (!(s.team >= 1 && s.team <= r.nt)) s.team = smallTeam(r); }); return { ok: 1 }; }
    case 'start': {
      if (!isHost || r.S) return { err: 'Chỉ chủ phòng bắt đầu được.' };
      if (r.seats.length < 2) return { err: 'Cần ít nhất 2 người chơi.' };
      if (r.teams) { const t = {}; r.seats.forEach(s => t[s.team] = (t[s.team] || 0) + 1); const v = Object.values(t); if (v.length < 2 || v.some(x => x !== v[0])) return { err: 'Chơi đội: cần ít nhất 2 đội, số người mỗi đội bằng nhau.' }; }
      r.S = G.newGame(r.seats.map(s => ({ name: s.name, look: s.look, sk: s.sk, bot: s.bot, team: s.team })), r.teams, { map: r.mode, win: r.win, rounds: r.rounds, ev: r.ev });
      r.lastMv = 0; return { ok: 1 };
    }
    case 'act': {
      if (!r.S) return { err: 'Ván chưa bắt đầu.' };
      if (body.a?.t === 'final' && !isHost) return { err: 'Chủ phòng bắt đầu chung kết.' };
      const pi = playerOf(r, si); if (pi < 0) return { err: 'Bạn đang xem, không chơi trong ván này.' };
      return G.act(r.S, pi, body.a || {}) ? { ok: 1 } : { err: 'Chưa làm được việc này lúc này.' };
    }
    case 'botify': {
      if (!isHost || !r.S) return { err: 'Chỉ chủ phòng làm được.' };
      const s = r.seats[+body.i]; if (!s || s.cid === cid) return { err: 'Không có ghế này.' };
      s.bot = !s.bot; s.left = 0; const p = r.S.players[playerOf(r, +body.i)]; if (p) p.bot = s.bot;
      return { ok: 1 };
    }
    case 'giveSeat': { // chủ phòng cho một người đang xem vào thay ghế máy (hoặc ghế người đã rời)
      if (!isHost) return { err: 'Chỉ chủ phòng làm được.' };
      const s = r.seats[+body.i]; if (!s || s.cid === r.host) return { err: 'Không có ghế này.' };
      if (!s.bot && online(r, s.cid)) return { err: 'Ghế này đang có người chơi.' };
      const e = [...r.watch].find(([c, w]) => w.wid === body.wid && online(r, c)); if (!e) return { err: 'Người này đã rời phòng.' };
      const [wc, w] = e; let name = w.name, k = 2;
      while (r.seats.some(x => x !== s && x.name === name)) name = w.name + ' ' + k++;
      const old = s.name; Object.assign(s, { cid: wc, bot: false, left: 0, name, acc: w.acc || null }); r.watch.delete(wc);
      const p = r.S && r.S.players[playerOf(r, +body.i)];
      if (p) { p.bot = false; p.name = name; r.S.log.unshift(`${name} vào chơi thay ${old}.`); }
      return { ok: 1 };
    }
    case 'kick': { // chủ phòng mời một người (đang ngồi hoặc đang xem) ra khỏi phòng; 15 phút không vào lại được
      if (!isHost) return { err: 'Chỉ chủ phòng làm được.' };
      let kc = null, kname = '', kacc = null;
      if (body.wid) {
        const e = [...r.watch].find(([, w]) => w.wid === body.wid); if (!e) return { err: 'Người này đã rời phòng.' };
        [kc] = e; kname = e[1].name; kacc = e[1].acc || null; r.watch.delete(kc);
      } else {
        const i = +body.i, st = r.seats[i]; if (!st || st.bot || st.cid === cid) return { err: 'Không mời ra được ghế này.' };
        kc = st.cid; kname = st.name; kacc = st.acc || null;
        if (!r.S) r.seats.splice(i, 1);
        else { const p = r.S.players[playerOf(r, i)]; Object.assign(st, { bot: true, cid: null, left: 0 }); if (p) { p.bot = true; if (!r.S.over) r.S.log.unshift(`${st.name} bị chủ phòng mời ra, máy chơi thay.`); } }
      }
      (r.ban ||= []).push({ cid: kc, acc: kacc, name: ACC.key(kname), until: Date.now() + 15 * 60e3 });
      if (kc) r.voice.delete(kc);
      // báo cho máy của người đó rồi ngắt kết nối
      const set = kc && r.clients.get(kc);
      if (set) { for (const res of set) { try { send(res, { kicked: `Chủ phòng ${hostName(r)} đã mời bạn ra khỏi phòng ${r.code}.` }); res.end(); } catch (e) {} } r.clients.delete(kc); }
      return { ok: 1 };
    }
    case 'leave': { // rời phòng: ở phòng chờ thì bỏ ghế; đang chơi thì máy chơi thay
      r.watch.delete(cid); r.voice.delete(cid);
      if (si >= 0) {
        if (!r.S) { r.seats.splice(si, 1); if (!r.seats.some(s => !s.bot)) r.seats = []; } // phòng chờ chỉ còn máy thì dọn luôn
        else { const s = r.seats[si], p = r.S.players[playerOf(r, si)]; s.bot = true; s.left = 1; s.cid = null; if (p) { p.bot = true; if (!r.S.over) r.S.log.unshift(`${s.name} rời phòng, máy chơi thay.`); } }
      }
      if (isHost) { const nx = r.seats.find(s => !s.bot && s.cid && online(r, s.cid)) || r.seats.find(s => !s.bot && s.cid); r.host = nx ? nx.cid : null; }
      return { ok: 1 };
    }
    case 'lobby': { if (!isHost) return { err: 'Chỉ chủ phòng làm được.' }; r.S = null; return { ok: 1 }; }
    case 'emo': { // biểu cảm nhanh: hiện trên đầu nhân vật vài giây
      const pi = playerOf(r, si); if (pi < 0 || !G.EMOS[body.k]) return { err: 'Đang xem thì chưa gửi được biểu cảm.' };
      const now = Date.now(); r.emoAt ||= new Map(); if (now - (r.emoAt.get(cid) || 0) < 900) return { ok: 1 }; r.emoAt.set(cid, now);
      toAll(r, { emo: { p: pi, k: body.k } }); return { ok: 1 };
    }
    case 'chat': {
      const me = whoIn(r, cid); if (!me) return { err: 'Vào phòng rồi mới chat được.' };
      const t = String(body.text || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\s+\n/g, '\n').trim().slice(0, CHAT_LEN);
      if (!t) return { err: 'Tin nhắn trống.' };
      if (!canChat(r, cid)) return { err: 'Gửi chậm lại chút nhé.' };
      const m = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: Date.now(), p: pubId(r, cid), n: me.name, look: me.look, w: me.w, t };
      r.chat.push(m); if (r.chat.length > CHAT_KEEP * 2) r.chat = r.chat.slice(-CHAT_KEEP);
      toAll(r, { chat: [m] }); r.at = Date.now(); saveSoon();
      return { ok: 1 };
    }
    case 'voice': { // vào / rời / tắt mic voice chat
      if (!whoIn(r, cid)) return { err: 'Vào phòng rồi mới nói chuyện được.' };
      if (body.on === false) { r.voice.delete(cid); return { ok: 1 }; }
      const v = r.voice.get(cid) || { muted: false };
      if (body.muted != null) v.muted = !!body.muted;
      if (!r.voice.has(cid) && r.voice.size >= 10) return { err: 'Voice chat đã đủ 10 người.' };
      r.voice.set(cid, v);
      return { ok: 1, vid: pubId(r, cid), ice: ICE };
    }
    case 'rtc': { // chuyển offer/answer/ICE giữa 2 máy trong voice
      if (!r.voice.has(cid)) return { err: 'Bạn chưa vào voice.' };
      const to = [...r.voice.keys()].find(c => pubId(r, c) === body.to); if (!to) return { ok: 1, gone: 1 };
      toCid(r, to, { rtc: { from: pubId(r, cid), data: body.data } });
      return { ok: 1 };
    }
  }
  return { err: 'Lệnh không hợp lệ.' };
}

const NOCAST = new Set(['delRoom', 'chat', 'rtc', 'emo']); // các lệnh tự gửi tin riêng, không cần gửi lại cả bàn
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && FILES[url.pathname]) {
    const f = path.join(DIR, FILES[url.pathname]);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)], 'Cache-Control': 'no-cache' });
    return fs.createReadStream(f).pipe(res);
  }
  if (req.method === 'GET' && /^\/audio\/(sfx\/)?[a-z_-]+\.mp3$/.test(url.pathname)) { // nhạc nền + hiệu ứng (soạn bằng HAw)
    const f = path.join(DIR, url.pathname);
    return fs.stat(f, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES['.mp3'], 'Content-Length': st.size, 'Cache-Control': 'max-age=86400' });
      fs.createReadStream(f).pipe(res);
    });
  }
  if (req.method === 'GET' && url.pathname.startsWith('/history/')) { // xem lại ván đã xong
    const id = url.pathname.slice(9).replace(/[^a-z0-9]/g, ''), h = HIST.find(x => x.id === id);
    if (!h || !(h.over || h.done)) { res.writeHead(404); return res.end(); }
    const gz = recPath(id) + '.gz', gzOk = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (fs.existsSync(gz)) {
      res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'max-age=3600', ...(gzOk ? { 'Content-Encoding': 'gzip' } : {}) });
      return gzOk ? fs.createReadStream(gz).pipe(res) : fs.createReadStream(gz).pipe(zlib.createGunzip()).pipe(res);
    }
    if (!fs.existsSync(recPath(id))) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-cache' });
    return fs.createReadStream(recPath(id)).pipe(res);
  }
  if (req.method === 'GET' && url.pathname === '/events') {
    const code = G.roomCode(url.searchParams.get('room')), cid = url.searchParams.get('cid') || '';
    if (!rooms.has(code)) { res.writeHead(404); return res.end(); }
    const r = rooms.get(code);
    if (banOf(r, cid, null, '')) { res.writeHead(403); return res.end(); } // đã bị mời ra
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write('retry: 2000\n\n');
    if (!r.clients.has(cid)) r.clients.set(cid, new Set());
    res.fresh = true; r.clients.get(cid).add(res);
    if (r.chat.length) send(res, { chatAll: r.chat.slice(-CHAT_KEEP) });
    broadcast(r, true); flush(r); sendFull(r, cid, res);
    const hb = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => { clearInterval(hb); r.clients.get(cid)?.delete(res); broadcast(r, true);
      // mất kết nối hẳn 20 giây thì bỏ khỏi voice (rớt mạng ngắn thì giữ, cuộc gọi WebRTC vẫn chạy)
      if (r.voice.has(cid)) setTimeout(() => { if (!online(r, cid) && r.voice.delete(cid)) broadcast(r, true); }, 20000).unref(); });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/api') {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e5) req.destroy(); });
    req.on('end', () => {
      let out;
      try { const body = JSON.parse(data || '{}'); out = api(body); const r = rooms.get(G.roomCode(body.room)); if (r && out.ok && ['hello', 'botify', 'giveSeat', 'kick', 'leave'].includes(body.op) && r.S && !r.S.over && r.S.map === 'lon') G.poke(r.S); if (r && out.ok && !NOCAST.has(body.op)) broadcast(r); }
      catch (e) { logErr('api', e); out = { err: 'Lỗi server: ' + e.message }; }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(out));
    });
    return;
  }
  res.writeHead(404); res.end('Không có');
});
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Chạy Bão đang chạy ở cổng ${PORT}.`);
  console.log(`  Trên máy này:  http://localhost:${PORT}`);
  for (const a of addrs()) console.log(`  ${a.ts ? 'Tailscale' : 'Mạng LAN'} (${a.name}):  ${a.url}`);
});
