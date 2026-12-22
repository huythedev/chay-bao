// Chạy Bão — nối mọi thứ lại: phòng qua mạng, ván trên máy này, ván tập, xem lại ván, tài khoản, âm thanh, chat.
import * as G from './game.js';
import { Talk } from './talk.js';
import { Sound } from './sound.js';
import { Net, patch } from './delta.js';
import { Van } from './van.js';
import { Sanh } from './sanh.js';
import * as TR from './trang.js';
import { $, esc, store, toast, tam, dongTam, tamDang, pop, closePop, hoiLai, TD, luuTD } from './chung.js';

const LUU = 'chay-bao-v4', ses = { get(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v) { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch (e) { } } };
let MODE = null, V = null, LS = null, LT = 0, botMv = -1, cuoi = -1, RP = null, ME = null, TOK = store.get('cb-tok') || '', LR = null, coServer = null;
const NET = { room: '', cid: ses.get('cb-cid') || Math.random().toString(36).slice(2, 10), es: null, feed: null, rt: 0 }; ses.set('cb-cid', NET.cid);

const SND = Sound(store);
const TALK = Talk({ api: (op, x) => api(op, x), toast, esc, looks: G.LOOKS, onMsg: () => SND.play('chat') });
const VAN = Van({ send, emo: (k, i) => MODE === 'net' ? api('emo', { k }) : VAN.emo(i, k), snd: SND, menu, lam, host: () => MODE === 'local' || MODE === 'replay' || !!(V && V.host), toi: () => ME, tieuDe: t => { document.title = t ? t + ' | Chạy Bão' : 'Chạy Bão'; } });
const SANH = Sanh({ board: VAN.board, vao, op, lam, toi: () => ME, mang: () => coServer, coVanCu: () => !!store.get(LUU) });
TR.noiTrang(VAN, () => ME);

// ---------- một toàn cảnh mới: từ mạng, ván trên máy hoặc xem lại ----------
function nhan(v, o) {
  const cu = V; v.mode0 = MODE; V = v; TALK.view(v, MODE === 'net' && !!NET.room);
  if (v.S) { SANH.hien(''); VAN.hien(true); VAN.update(v, o); } else { VAN.hien(false); SANH.phong(v); }
  document.body.classList.toggle('xemlai', MODE === 'replay'); if (MODE === 'net' && cu && cu.seats && cu.code === v.code) baoNguoi(cu, v);
}
function veSanh(loi) { // về sảnh, bỏ mọi thứ của ván cũ
  clearTimeout(LT); clearTimeout(NET.rt); if (NET.es) { NET.es.close(); NET.es = null; } if (RP) { clearTimeout(RP.t); RP = null; } NET.room = ''; MODE = null; V = null; LS = null; LR = null; ses.set('cb-room', ''); try { history.replaceState(null, '', location.pathname); } catch (e) { }
  TALK.view(null, false); $('#rbar').hidden = true; document.body.classList.remove('xemlai'); closePop(); dongTam(); VAN.hien(false); SANH.hien('sanh'); taiPhong(1); if (loi) toast(loi, 6000);
}

// ---------- phòng qua mạng ----------
async function goi(b) { const r = await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); return r.json(); }
async function api(op, x = {}, im) { try { const j = await goi({ op, room: NET.room, cid: NET.cid, token: TOK, ...x }); if (j.err && !im) toast(j.err); return j; } catch (e) { if (!im) toast('Không kết nối được server.'); return { err: 1 }; } }
async function vao(ten, ma, mat) {
  ma = G.roomCode(ma); if (!ma) return toast('Nhập mã phòng bằng chữ, số, - hoặc _.'); NET.room = ma; const j = await api('hello', { name: ten }); if (j.err) { NET.room = ''; return veSanh(typeof j.err === 'string' ? j.err : ''); }
  ses.set('cb-room', ma); ses.set('cb-me', ten); MODE = 'net'; clearTimeout(LT); LS = null; try { history.replaceState(null, '', '#' + ma); } catch (e) { }
  if (mat && !j.spectator && mat !== vao.mat) { vao.mat = mat; goi({ op: 'seat', room: ma, cid: NET.cid, token: TOK, look: mat }).catch(() => { }); } // giữ nhân vật đã chọn ở sảnh nếu chưa ai lấy
  if (NET.es) NET.es.close(); TALK.reset(); NET.feed = Net();
  const es = NET.es = new EventSource(`/events?room=${encodeURIComponent(ma)}&cid=${encodeURIComponent(NET.cid)}`);
  es.onmessage = e => { if (NET.es !== es) return; const d = JSON.parse(e.data); if (d.kicked) return veSanh(d.kicked); if (d.emo) return VAN.mo && VAN.emo(d.emo.p, d.emo.k); if (TALK.event(d)) return; const v = NET.feed(d); if (!v) { es.close(); return vaoLai(ten, ma, 100); } nhan(v); }; // v rỗng: lạc nhịp, nối lại để lấy bản đầy đủ
  es.onerror = () => { if (NET.es === es && es.readyState === 2) vaoLai(ten, ma, 2000); };
  if (j.spectator) toast('Ván đang chơi hoặc phòng đã đủ người, bạn vào xem.');
}
function vaoLai(ten, ma, cho) { clearTimeout(NET.rt); NET.rt = setTimeout(async () => { if (MODE !== 'net' || NET.room !== ma) return; try { const j = await goi({ op: 'hello', room: ma, cid: NET.cid, name: ten, token: TOK }); if (MODE !== 'net' || NET.room !== ma) return; if (j.ok) return vao(ten, ma); if (j.banned) return veSanh(j.err); } catch (e) { } vaoLai(ten, ma, 2000); }, cho); }
const mat = {};
function baoNguoi(a, b) { // ai vừa vào, rời phòng, mất kết nối
  const m = [], wa = new Map((a.watchers || []).map(w => [w.wid, w.name])), wb = new Map((b.watchers || []).map(w => [w.wid, w.name])), ghe = new Set(b.seats.map(s => s.name));
  wb.forEach((n, k) => { if (!wa.has(k)) m.push(`${n} vừa vào xem`); }); wa.forEach((n, k) => { if (!wb.has(k) && !ghe.has(n)) m.push(`${n} đã rời phòng`); });
  b.seats.forEach((s, i) => { const o = a.seats[i]; if (i === b.you || s.bot) return; if (!o) { m.push(`${s.name} vừa vào phòng`); return; } if (o.bot) m.push(`${s.name} vào chơi thay ${o.name}`); else if (o.online && !s.online) { mat[s.name] = 1; m.push(`${s.name} mất kết nối`); } else if (!o.online && s.online && mat[s.name]) { delete mat[s.name]; m.push(`${s.name} đã vào lại`); } });
  if (m.length) toast(m.slice(0, 3).join('. ') + '.', 4000);
}
async function taiPhong(ep) { if (SANH.man !== 'sanh' || (document.hidden && ep !== 1)) return; try { const j = await goi({ op: 'rooms' }); coServer = !!j.ok; SANH.dsPhong(j.rooms || [], j.top || []); } catch (e) { coServer = false; SANH.dsPhong([], []); } }
setInterval(taiPhong, 3000);

// ---------- phòng chờ của ván trên máy này: cùng màn hình, cùng lệnh với phòng qua mạng ----------
const soGhe = () => G.MAPS[LR.mode].max, it = n => { const c = Array.from({ length: LR.nt }, (_, i) => LR.seats.filter(s => s.team === i + 1).length); return LR.nt ? 1 + c.indexOf(Math.min(...c)) : 0; };
function themMay(ten) { const look = G.LK.find(k => !LR.seats.some(s => s.look === k)) || G.LK[0]; LR.seats.push({ name: ten || 'Máy ' + G.LOOKS[look].n, look, sk: '', bot: !ten, team: it() }); }
function moTai() { // sắp xếp ván chơi với máy
  if (!LR) { try { LR = JSON.parse(store.get('cb-tai') || 'null'); } catch (e) { } const t = $('#ten').value.trim() || 'Bạn'; if (!LR || !LR.seats || !LR.seats.length) { LR = { mode: 'nho', win: 'nhieu', rounds: 0, nt: 0, ev: true, seats: [{ name: t, look: SANH.matToi, sk: '', bot: false, team: 0 }] }; themMay(); themMay(); themMay(); } else LR.seats[0].name = t; }
  MODE = 'local'; LS = null; phongTai();
}
const phongTai = () => { store.set('cb-tai', JSON.stringify(LR)); nhan({ tai: 1, code: '', mode: LR.mode, win: LR.win, rounds: LR.rounds, nt: LR.nt, ev: LR.ev !== false, teams: LR.nt > 0, max: soGhe(), seats: LR.seats.map(s => ({ ...s, online: true })), you: 0, host: true, hostName: LR.seats[0].name, watchers: [], S: null }); };
function op(l, b = {}) {
  if (MODE === 'net') return api(l, b); if (!LR) return; const s = LR.seats[b.i ?? 0];
  if (l === 'addbot') for (let k = b.n || 1; k > 0 && LR.seats.length < soGhe(); k--) themMay();
  else if (l === 'themng') { if (LR.seats.length < soGhe()) themMay('Người ' + (LR.seats.filter(x => !x.bot).length + 1)); toast('Mọi người dùng chung máy này và lần lượt bấm.'); }
  else if (l === 'remove') { if (+b.i) LR.seats.splice(+b.i, 1); }
  else if (l === 'seat' && s) { if (b.name) s.name = b.name.slice(0, 16); if (b.look) G.pickLook(LR.seats, s, b.look); if (b.sk != null) s.sk = b.sk; if (b.team) s.team = b.team; if (b.bot != null) { s.bot = b.bot; if (!s.bot && /^Máy /.test(s.name)) s.name = 'Người ' + LR.seats.filter(x => !x.bot).length; } }
  else if (l === 'set') {
    if (b.mode && b.mode !== LR.mode) { LR.mode = b.mode; LR.rounds = 0; LR.seats.length = Math.min(LR.seats.length, soGhe()); if (b.mode === 'nho') { const c = new Set(); LR.seats.forEach(x => { if (x.sk && c.has(x.sk)) x.sk = ''; else c.add(x.sk); }); if (LR.nt > 3) b.nt = 0; } }
    if (b.win) LR.win = b.win; if (b.ev != null) LR.ev = !!b.ev; if (b.rounds != null) LR.rounds = b.rounds; if (b.nt != null) { LR.nt = b.nt; LR.seats.forEach((x, i) => x.team = b.nt ? 1 + i % b.nt : 0); }
    if (b.even && LR.nt) { const lech = () => { const c = Array.from({ length: LR.nt }, (_, i) => LR.seats.filter(x => x.team === i + 1).length); return c.some(x => x !== c[0] || !x); }; while (LR.seats.length < soGhe() && lech()) themMay(); }
  } else if (l === 'start') { const ten = new Set(); LR.seats.forEach(x => { let n = x.name, k = 2; while (ten.has(n)) n = x.name.slice(0, 13) + ' ' + k++; x.name = n; ten.add(n); }); return choi(LR.seats, LR.nt > 0, { map: LR.mode, win: LR.win, rounds: LR.rounds, ev: LR.ev !== false }); }
  phongTai();
}

// ---------- ván trên máy này ----------
function choi(ghe, doi, o, tap) { LS = G.newGame(ghe.map(s => ({ name: s.name, look: s.look, sk: s.sk, bot: s.bot, team: s.team || 0 })), doi, o); if (tap) LS.tap = 1; MODE = 'local'; botMv = cuoi = -1; doiTai(); }
function aiBam() { // người đang phải bấm; chỉ có một người thật thì luôn là họ
  const S = LS, ng = S.players.filter(q => !q.bot || q.away), that = i => i != null && S.players[i] && !S.players[i].bot; if (ng.length === 1) return ng[0].i;
  if (S.choice && that(S.choice.seat)) return S.choice.seat; if (S.win) { const i = S.win.elig.find(i => that(i) && !S.win.passed.includes(i)); if (i != null) return i; } if (that(S.cur)) return S.cur; return cuoi >= 0 && that(cuoi) ? cuoi : ng.length ? ng[0].i : -1;
}
function doiTai() {
  if (!LS) return; if (LS.tap) { LS.tdl = 0; if (LS.win && LS.win.elig.some(i => !LS.players[i].bot && !LS.win.passed.includes(i))) LS.win.dl = Date.now() + 3e6; }
  store.set(LUU, JSON.stringify(LS)); const pi = cuoi = aiBam(), q = LS.players[pi];
  nhan({ S: G.viewFor(LS, pi, false), opt: pi >= 0 ? G.options(LS, pi) : null, pi, host: true, tap: !!LS.tap, chung: LS.players.filter(x => !x.bot || x.away).length > 1, pref: q ? { auto: !!q.auto, muteSk: !!q.muteSk } : null }); nhip();
}
function nhip() { // cùng nhịp với server
  clearTimeout(LT); if (!LS || LS.over || MODE !== 'local') return; const S = LS, n = Date.now(), c = [], P = G.paceOf(S); if (S.win) c.push([Math.max(50, S.win.dl - n + 30), () => G.tickTime(S, Date.now())]);
  const hl = S.hold ? Math.max(50, S.hold - n + 30) : 0; if (hl) c.push([hl, () => G.tickTime(S, Date.now())]); if (S.tdl && !S.win) c.push([Math.max(50, S.tdl - n + 30), () => G.tickTime(S, Date.now())]);
  if (G.pendingBot(S) && !(hl && !S.choice && !S.win)) { let d = (S.choice || S.win ? P.quick : P.act) + (VAN.board.busy() ? 300 : 0); if (S.mv.k !== botMv) { d += S.mv.path.length * P.step; botMv = S.mv.k; } c.push([d, () => G.botStep(S)]); }
  if (!c.length) return; const [d, f] = c.sort((a, b) => a[0] - b[0])[0]; LT = setTimeout(() => { if (LS !== S) return; if (f()) doiTai(); else nhip(); }, d);
}
function send(a, i) { if (MODE === 'net') return api('act', { a }); if (!LS || MODE !== 'local') return; if (!G.act(LS, a.t === 'final' ? LS.over.tie[0] : i, a)) toast('Chưa làm được việc này lúc này.'); doiTai(); }
function vanTap() { VAN.tapLai(); store.del('cb-nhac'); const t = $('#ten').value.trim() || 'Bạn', L = [SANH.matToi, ...G.LK.filter(k => k !== SANH.matToi)].slice(0, 3); LR = null; choi(L.map((k, i) => ({ name: i ? 'Máy ' + G.LOOKS[k].n : t, look: k, bot: !!i, sk: i ? '' : 'quenDuong' })), false, { map: 'nho' }, true); }

// ---------- xem lại một ván ----------
async function xemLai(id) {
  toast('Đang tải ván…', 1500); let t; try { const r = await fetch('/history/' + encodeURIComponent(id)); if (!r.ok) throw 0; t = await r.text(); } catch (e) { return toast('Không tải được ván này.'); }
  const rows = t.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean), st = [], ll = [], tt = [], lg = []; rows.shift(); let cur = {};
  for (const f of rows) { cur = patch(cur, f); if (f.L) lg.push(...f.L); if (!cur.players || !cur.st) continue; st.push(cur); ll.push(lg.length); tt.push(f.t); }
  if (!st.length) return toast('Ván này chưa có dữ liệu để xem lại.');
  dongTam(); clearTimeout(LT); LS = null; RP = { st, ll, tt, lg, i: 0, chay: false, td: +(store.get('cb-rpspeed') || 1) || 1 }; MODE = 'replay';
  $('#rbar').innerHTML = `<button class="nut nho" data-a="rp" data-k="dau" aria-label="Về đầu ván"><svg viewBox="0 0 24 24" fill="#1f2a30" stroke="#1f2a30" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6 5v14M19 5.5L9.5 12L19 18.5Z"/></svg></button><button class="nut nho" data-a="rp" data-k="luottruoc" aria-label="Lượt trước"><svg viewBox="0 0 24 24" fill="#1f2a30" stroke="#1f2a30" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 6L4.5 12L12 18ZM20 6L12.5 12L20 18Z"/></svg></button><button class="nut nho cam" data-a="rp" data-k="chay" id="rpc">Phát</button><button class="nut nho" data-a="rp" data-k="luotsau" aria-label="Lượt sau"><svg viewBox="0 0 24 24" fill="#1f2a30" stroke="#1f2a30" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 6L11.5 12L4 18ZM12 6L19.5 12L12 18Z"/></svg></button><input type="range" id="rps" min="0" max="${st.length - 1}" value="0" aria-label="Tua ván"><span id="rpi"></span><select id="rpt" aria-label="Tốc độ">${[.5, 1, 2, 4, 8].map(x => `<option value="${x}"${x === RP.td ? ' selected' : ''}>${String(x).replace('.', ',')}×</option>`).join('')}</select><button class="nut nho" data-a="thoat">Thoát</button>`;
  $('#rbar').hidden = false; rpXem(0, 1); rpLenh('chay');
}
function rpXem(i, nhay) { if (!RP) return; RP.i = Math.max(0, Math.min(RP.st.length - 1, i)); const s = RP.st[RP.i], n = RP.ll[RP.i], S = { ...s, log: RP.lg.slice(Math.max(0, n - 150), n).reverse(), logN: n, tdl: 0, hold: 0 }; nhan({ S: G.viewFor(S, -1, true), pi: -1, opt: null, host: false }, { nhay: nhay ? (rpXem.co === RP ? 2 : 1) : 0 }); rpXem.co = RP; rpNut(); }
const cungLuot = (a, b) => RP.st[a].cur === RP.st[b].cur && RP.st[a].round === RP.st[b].round, rpDau = i => { let j = i; while (j > 0 && cungLuot(j - 1, i)) j--; return j; };
function rpLenh(k) {
  if (!RP) return; const n = RP.st.length;
  if (k === 'chay') { if (RP.chay) { RP.chay = false; clearTimeout(RP.t); } else { if (RP.i >= n - 1) rpXem(0, 1); RP.chay = true; rpVong(); } return rpNut(); } RP.chay = false; clearTimeout(RP.t);
  if (k === 'dau') rpXem(0, 1); else if (k === 'truoc') rpXem(RP.i - 1, 1); else if (k === 'sau') rpXem(RP.i + 1); else if (k === 'luottruoc') { let j = rpDau(RP.i); if (j === RP.i && j > 0) j = rpDau(j - 1); rpXem(j, 1); } else if (k === 'luotsau') { let j = RP.i; while (j < n - 1 && cungLuot(j, RP.i)) j++; rpXem(j, 1); } rpNut();
}
function rpVong() { clearTimeout(RP.t); if (!RP || !RP.chay) return; if (RP.i >= RP.st.length - 1) { RP.chay = false; return rpNut(); } const i = RP.i, a = RP.tt[i], b = RP.tt[i + 1] || a, A1 = RP.st[i], B1 = RP.st[i + 1], di = B1.mv && A1.mv && B1.mv.k !== A1.mv.k ? B1.mv.path.length : 0; RP.t = setTimeout(() => { if (!RP || !RP.chay) return; rpXem(RP.i + 1); rpVong(); }, i === 0 ? 600 : Math.max(Math.min(b - a, 2200), 260, di * 280) / RP.td); }
function rpNut() { if (!RP) return; const S = RP.st[RP.i], e = $('#rps'); $('#rpc').textContent = RP.chay ? 'Dừng' : 'Phát'; if (document.activeElement !== e) e.value = RP.i; $('#rpi').textContent = `Vòng ${S.round}${S.over && S.over.win != null ? `, ${S.players[S.over.win].name} thắng` : ''}`; }
document.addEventListener('input', e => { if (e.target.id === 'rps' && RP) { RP.chay = false; clearTimeout(RP.t); rpXem(+e.target.value, 1); } if (e.target.dataset.am) SND.chinh(e.target.dataset.am, +e.target.value); });
document.addEventListener('change', e => { if (e.target.id === 'rpt' && RP) { RP.td = +e.target.value; store.set('cb-rpspeed', RP.td); if (RP.chay) rpVong(); } const k = e.target.dataset.cd, v = e.target.checked; if (!k) return;
  if (k.startsWith('a:')) return SND.chinh(k.slice(2), v); if (k === 'p:auto') return send({ t: 'pref', auto: v }, V.pi); if (k === 'p:hoikn') return send({ t: 'pref', muteSk: !v }, V.pi); luuTD(k, v); });

// ---------- menu trong ván và các việc chung ----------
function menu(at) {
  const S = V.S, p = V.pi >= 0 ? S.players[V.pi] : null, rp = MODE === 'replay', L = [
    ['st', 'Sổ tay lá và kỹ năng'], ['luat', 'Luật chơi'], ['bangng', `${S.players.length} người chơi`], ['nk', 'Nhật ký ván'], ['caidat', 'Cài đặt, âm thanh'],
    MODE === 'net' && ['moi', 'Mời bạn'], MODE === 'net' && (V.watchers || []).length && ['nguoixem', `${V.watchers.length} người đang xem`], p && !p.away && !p.out && !S.over && !V.tap && ['nhomay', 'Để máy chơi thay'], MODE === 'net' && V.host && ['again', 'Kết thúc ván, về phòng chờ'], [rp ? 'thoat' : MODE === 'net' ? 'roi' : 'ngung', rp ? 'Thoát xem lại' : MODE === 'net' ? 'Rời phòng' : 'Về sảnh']];
  pop('menu', `<div class="mn">${L.filter(Boolean).map(([k, t]) => `<button data-act="${k}">${t}</button>`).join('')}</div>`, at, 'mnp');
}
async function lam(k, d = {}) {
  closePop();
  switch (k) {
    case 'st': return TR.sotay(); case 'luat': return TR.luat(); case 'cd': case 'caidat': return TR.caidat(SND, V && V.S && V.pi >= 0 ? V.pref : null);
    case 'bangng': return void setTimeout(() => $('#seq').dispatchEvent(new CustomEvent('bang')), 0);
    case 'nk': { const S = V.S, q = V.pi >= 0 ? S.players[V.pi].name : ''; return TR.nhatky(S, q, RP ? RP.lg.slice(0, RP.ll[RP.i]).reverse() : null); }
    case 'moi': return TR.moi(V); case 'nguoixem': return TR.nguoixem(V);
    case 'chep': try { await navigator.clipboard.writeText(d.t); toast('Đã chép link mời.'); } catch (e) { toast('Máy không cho chép tự động, giữ vào link để chép.'); } return;
    case 'nhomay': return send({ t: 'away' }, V.pi);
    case 'final': return send({ t: 'final' }, V.pi);
    case 'again': if (MODE === 'net') { if (V.S && !V.S.over && !await hoiLai('Kết thúc ván đang chơi và đưa mọi người về phòng chờ?', 'Kết thúc ván')) return; return api('lobby'); } if (MODE === 'local') { store.del(LUU); return LR ? (LS = null, phongTai()) : moTai(); } return;
    case 'roi': if (V && V.S && !V.S.over && V.pi >= 0 && !await hoiLai('Rời phòng? Máy sẽ chơi thay bạn tới hết ván.', 'Rời phòng')) return; await api('leave'); return veSanh();
    case 've': if (MODE === 'net') { await api('leave'); } return veSanh();
    case 'ngung': return veSanh(); case 'thoat': return veSanh(); case 'rp': return rpLenh(d.k);
    case 'botify': return api('botify', { i: +d.i });
    case 'moira': if (await hoiLai(`Mời ${d.n} ra khỏi phòng? Họ không vào lại được trong 15 phút.`, 'Mời ra')) api('kick', { i: +d.i }); return;
    case 'moixem': if (await hoiLai(`Mời ${d.n} ra khỏi phòng? Họ không vào lại được trong 15 phút.`, 'Mời ra')) { await api('kick', { wid: d.wid }); dongTam(); } return;
    case 'nhuongghe': await api('giveSeat', { i: +d.i, wid: d.wid }); return dongTam();
    case 'may': return moTai(); case 'tap': return vanTap();
    case 'tieptuc': try { LS = JSON.parse(store.get(LUU)); MODE = 'local'; botMv = cuoi = -1; if (!LS || !LS.players) throw 0; doiTai(); } catch (e) { LS = null; MODE = null; store.del(LUU); toast('Không mở được ván cũ.'); SANH.sanh(); } return;
    case 'xh': return TR.xephang(SANH.top, ME); case 'tk': return TR.taikhoan(ME);
    case 'ls': TR.lichsu(ME); try { TR.LSU.ds = (await goi({ op: 'history' })).list || []; } catch (e) { TR.LSU.ds = []; } if (tamDang() === 'ls') TR.lichsu(ME); return;
    case 'xemlai': return xemLai(d.id);
    case 'nhaclai': VAN.tapLai(); store.del('cb-nhac'); dongTam(); return toast('Các lời nhắc sẽ hiện lại trong ván kế tiếp.');
    case 'dangxuat': goi({ op: 'logout', token: TOK }).catch(() => { }); TOK = ''; store.del('cb-tok'); ME = null; dongTam(); SANH.sanh(); return toast('Đã đăng xuất.');
    case 'dangky': return dangNhap('register');
    case 'xoaban': if (!await hoiLai(`Xoá bàn ${d.ma}? Mọi người trong phòng bị đưa về sảnh, ván đang chơi dừng lại.`, 'Xoá bàn')) return; { const j = await goi({ op: 'delRoom', code: d.ma, token: TOK }).catch(() => ({ err: 'Không kết nối được server.' })); toast(j.err || `Đã xoá bàn ${d.ma}.`); } return taiPhong();
  }
}
async function dangNhap(l) {
  const u = $('#tku').value.trim(), m = $('#tkp').value; if (!u || !m) { $('#tkl').textContent = 'Nhập tên tài khoản và mật khẩu.'; return; } let j; try { j = await goi({ op: l, user: u, pass: m }); } catch (e) { j = { err: 'Không kết nối được server.' }; }
  if (j.err) { if ($('#tkl')) $('#tkl').textContent = j.err; return; } TOK = j.token; store.set('cb-tok', TOK); ME = j.me; dongTam(); SANH.sanh(); toast(l === 'register' ? `Đã tạo tài khoản ${ME.name}.` : `Chào ${ME.name}!`);
}
document.addEventListener('submit', e => { if (e.target.id === 'tkf') { e.preventDefault(); dangNhap('login'); } });
document.addEventListener('click', e => { // nút trong tấm bảng, thanh xem lại, sảnh
  const x = e.target.closest('[data-tam]'); if (x || e.target.id === 'tam') return dongTam(); const b = e.target.closest('#tam [data-a],#rbar [data-a]'); if (b) lam(b.dataset.a, b.dataset);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#hoi').hidden) return $('#hoi [data-h="0"]').click(); if (e.key === 'Escape' && dongTam()) return e.stopImmediatePropagation(); if (!RP || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === ' ') { e.preventDefault(); rpLenh('chay'); } else if (e.key === 'ArrowRight') { e.preventDefault(); rpLenh(e.shiftKey ? 'luotsau' : 'sau'); } else if (e.key === 'ArrowLeft') { e.preventDefault(); rpLenh(e.shiftKey ? 'luottruoc' : 'truoc'); }
}, true);
let rsT = 0; addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { VAN.layout(); SANH.layout(); }, 60); });

// ---------- khởi động ----------
(async () => {
  VAN.layout(); let ma = ''; try { ma = G.roomCode(decodeURIComponent((location.hash || '').slice(1))); } catch (e) { } const phCu = ses.get('cb-room'), tenCu = ses.get('cb-me'); if (tenCu) $('#ten').value = tenCu; if (ma) $('#ma').value = ma;
  if (TOK) try { const j = await goi({ op: 'me', token: TOK }); if (j.ok) ME = j.me; else if (j.relog) { TOK = ''; store.del('cb-tok'); } } catch (e) { }
  if (phCu && tenCu && (!ma || ma === phCu)) { await vao(tenCu, phCu); if (MODE === 'net') return; } // tải lại trang: vào lại đúng phòng
  SANH.hien('sanh'); taiPhong(1); document.fonts.ready.then(() => SANH.layout()); document.fonts.load('400 14px Lalezar', 'Chợ Đầu Mối').catch(() => { });
})();
window.CB = { G, VAN, SANH, SND, get V() { return V; }, get LS() { return LS; }, get RP() { return RP; } }; // để kiểm tra từ console
