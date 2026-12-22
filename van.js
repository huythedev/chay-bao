// Chạy Bão — màn trong ván: dải lượt, biển báo, tay bài, nút hành động. Nhận toàn cảnh V, gửi hành động qua H.
import * as G from './game.js';
import * as A from './art.js';
import { Board } from './board.js';
import { Tin, hieuUng } from './tin.js';
import { sfxFromLog } from './sound.js';
import { $, $$, esc, set, TD, NUT, SAO, pop, closePop, datPop, tam, tamDang, dongTam, rung, rkName, rankOf } from './chung.js';
import { ketHTML } from './ket.js';

const { CARDS, SKILLS } = G, TRONG = { cards: [], skill: false, react: [], reach: [], roll: false, shroll: false, end: false, choice: false, inWin: false };
const isPass = x => x.v === 'x' || x.v === -1;
const NEN = { turn: '#ffd166', any: '#7fd6c8', react: '#f7a1a8' }, OK = { loc: '#5b3f99', cay: '#6b4226', mat: '#f0a59c', ngap: '#9e2a52', sap: '#fff3d6' };
const HINH = { card: A.cardArt, skill: () => SAO, o: k => `<svg viewBox="-20 -17 40 32">${A.TILE[k] || ''}</svg>`, so: v => `<svg viewBox="-24 -24 50 46">${A.die(v)}</svg>`, st: k => A.stIcon(k, 60), ev: k => A.evIcon(k, 60) };
const BATN = '<svg class="bat" aria-hidden="true"><defs><pattern id="bs" width="52" height="21" patternUnits="userSpaceOnUse"><path d="M1 -3H26V12A12.5 8 0 0 1 1 12Z" fill="var(--t)" stroke="#33241c" stroke-width="2.4"/><path d="M27 -3H52V12A12.5 8 0 0 1 27 12Z" fill="#fffdf6" stroke="#33241c" stroke-width="2.4"/></pattern></defs><rect width="100%" height="21" fill="url(#bs)"/></svg>';
const LUC = { turn: 'Trong lượt mình', any: 'Bất cứ lúc nào', react: 'Đáp lại người khác' };

export function Van(H) {
  let V = null, S = null, me = -1, p = null, O = TRONG, CH = null, goAct = null, off = 0, dau = 0, mo = false;
  let up = -1, hov = -1, co = -1, evR = -1, tin = Tin(), seen = 0, snap = null, ma = '', drawn = '', gui0 = 0, curCu = -1, xaCu = -1, overCu = '', ketMo = false;
  let tuT = 0, nCho = 0;

  // ---------- đồng hồ ----------
  const T = { win: ['', 1], hold: ['', 1], tdl: ['', 1] }, gio = () => Date.now() + off;
  function ghiGio() { // nhớ độ dài của từng đồng hồ từ lúc nó bắt đầu, để vòng quanh nút chạy đúng tỉ lệ
    const n = gio(), g = (k, key, d) => { if (!d || d <= n) return; if (T[k][0] !== key) T[k] = [key, 1]; T[k][1] = Math.max(T[k][1], d - n); };
    g('win', S.win && S.win.dl, S.win && S.win.dl); g('hold', S.hold, S.hold); g('tdl', [S.round, S.cur, S.tseat].join(), S.tdl);
  }
  const clock = () => { if (!S || S.over) return 1; const n = gio(), [d, t] = S.win ? [S.win.dl, T.win[1]] : S.hold > n ? [S.hold, T.hold[1]] : [S.tdl, T.tdl[1]]; return d ? Math.min(1, Math.max(0, (d - n) / t)) : 1; };
  const board = Board($('#cv'), $('#hit'), { clock, mini: $('#mini'), onStep: () => H.snd.play('step') });
  board.quality(TD.dh < 0 ? 2 : TD.dh, TD.dh < 0);

  const ten = i => i === me ? 'bạn' : S.players[i].name, Ten = i => i === me ? 'Bạn' : S.players[i].name;
  const luotNua = i => { const n = S.players.length; if (i === S.cur) return 0; let d = 0; for (let k = 1; k < n; k++) { const q = S.players[(S.cur + k) % n]; if (q.out) continue; d++; if (q.i === i) return d; } return -1; };
  let nK = '';
  const gui = a => { if (nK) hieu(nK); closePop(); up = -1; gui0 = performance.now(); H.send(a, me); render(); };

  // ---------- nhận toàn cảnh mới ----------
  function update(v, { nhay } = {}) {
    V = v; off = v.now ? v.now - Date.now() : 0; S = v.S; const m = S.t0 + '|' + S.map + '|' + v.mode0;
    if (m !== ma || nhay) { ma = m; board.reset(); tin = Tin(); seen = S.logN; snap = null; bien = []; treo = hoi = null; $('#tin').classList.remove('ra'); up = hov = co = evR = -1; dau = S.first; curCu = xaCu = -1; ketMo = false; overCu = ''; $('#ket').hidden = true; if (nhay !== 2) layout(true); }
    if (me !== v.pi) { up = hov = co = -1; }
    me = v.pi; p = me >= 0 ? S.players[me] : null; ghiGio(); render(); news(); tuLam(); if (nK) nhac();
  }

  // ---------- vẽ ----------
  function render() {
    if (!S || !mo) return;
    O = V.opt || TRONG; CH = O.choice ? S.choice : null; if (p && p.away) CH = null;
    const real = CH ? CH.opts.filter(x => !isPass(x)) : [], pass = CH ? CH.opts.find(isPass) : null, n = S.players.length, ott = CH && CH.act === 'ott';
    const nodes = CH ? real.filter(x => x.node != null).map(x => x.node) : p && p.away ? [] : O.reach, stalls = real.filter(x => x.stall != null).map(x => x.stall), pls = real.filter(x => x.pl != null).map(x => x.pl);
    const di = CH ? CH.act === 'dest' || (CH.act === 'param' && nodes.length) || CH.act === 'pha' : true, tags = new Map(); if (me >= 0 && di && nodes.length) nodes.forEach(k => tags.set(k, G.tell(S, me, k)));
    const total = G.mapOf(S).STALLS.reduce((a, s) => a + s[4], 0) + (S.rounds ? Math.max(0, n * 3 - G.mapOf(S).STALLS.reduce((a, s) => a + s[4], 0)) : 0), left = S.st.reduce((a, s) => a + (s.dead ? 0 : s.cr), 0);
    const troi = S.z ? Math.min(1, .2 + S.z.k * .24 + (S.z.warn > S.z.k ? .1 : 0)) : S.rounds ? Math.min(1, Math.max((S.round - 1) / S.rounds, (1 - left / total) * 1.1 - .1)) : Math.min(1, Math.max(0, (1 - left / total) * 1.25 - .12));
    board.view(S, { me, chung: V.chung, reach: nodes, stalls, pick: pls, peek: CH || nodes.length ? [] : S.peek, weather: troi, tags, dem: !S.over && !!S.ev && S.ev.k === 'toi' });
    // góc trái: vòng, hàng còn lại hoặc số người còn sống, điểm đội
    const song = S.players.filter(q => !q.out).length;
    let tl = S.z ? `<span class="big o">Còn ${song} người</span><div class="o">${A.stIcon(S.z.warn > S.z.k ? 'soon' : 'storm', 24)}<span>${S.z.warn > S.z.k ? 'vòng sau bão tới' : 'vòng ' + S.round}</span></div>` : `<span class="big o">Vòng ${S.round}${S.rounds ? '/' + S.rounds : ''}</span><div class="o">${A.ICO.crate}<span>còn ${left}</span></div>`;
    if (S.ev && !S.over && G.EVENTS[S.ev.k]) tl += `<button class="skv" data-act="suk" aria-label="Sự kiện vòng này: ${esc(G.EVENTS[S.ev.k].n)}. ${esc(G.EVENTS[S.ev.k].d)}">${A.evIcon(S.ev.k, 26)}<span>${esc(G.EVENTS[S.ev.k].n)}</span></button>`;
    if (S.teams) { const sc = [...G.scores(S)].sort((a, b) => b[1] - a[1]), mt = p && p.team; tl += `<div class="dd">${sc.map(([t, c]) => `<b class="${t === mt ? 'ta' : ''}" style="background:${G.TEAMS[t].c};color:${G.TEAMS[t].fg}" title="${G.teamName(t)}">${c}</b>`).join('')}</div>`; }
    set($('#tl'), tl); veLuot(pls); veMinh();
    // tay bài: lá nào dùng được thì sáng, lá đáp lại được thì tự nhô lên
    const tay = p && !p.out ? p.hand : [], L = tay.length, hc = real.length && real.every(x => x.card) ? real.map(x => x.v) : null, may = !p || p.away; if (up >= L) up = -1;
    const hot = i => may ? false : hc ? hc.includes(i) : S.win ? O.react.some(r => r.kind === 'card' && +r.ref === i) : false, ok = i => hot(i) || (!may && !CH && !S.win && !!O.cards[i]);
    const dua = co >= 0 && evR >= 0 && S.ev && S.ev.k === 'chuyen' && evR !== S.ev.r; evR = S.ev ? S.ev.r : 0; // Chuyền Bài: cả tay bài là bài mới
    const hEl = $('#hand'), cuH = hEl._h; set(hEl, tay.map((k, i) => { const d = CARDS[k]; if (!d) return ''; return `<button class="cd ${d.time}${hot(i) ? ' hot' : ok(i) ? '' : ' no'}${dua ? ' moi dua' : co >= 0 && i >= co ? ' moi' : ''}" data-act="cd" data-i="${i}" aria-label="${esc(d.n)}. ${esc(d.d)}"><b class="${d.n.length > 14 ? 'long' : ''}">${esc(d.n)}</b><span class="art">${A.cardArt(k)}</span></button>`; }).join('')); co = L;
    if (hEl._h !== cuH) { const cu = [...viTri]; $$('.cd').forEach((e, i) => { const j = cu.findIndex(q => q && q[0] === tay[i]); if (j >= 0) { e.style.cssText = cu[j][1]; cu[j] = null; } else e.style.cssText = ''; }); moiVe = true; } // lá cũ giữ chỗ rồi trượt sang, lá mới trồi lên
    const chon = up >= 0 && ok(up); xep();
    // nút hành động
    const go = $('#go'), cur = S.players[S.cur], mine = S.cur === me; let lb = '', hot2 = false, small = false; goAct = null;
    const cho = S.hold > gio() && (S.holdW || []).includes(me);
    if (p && p.away && !S.over) { lb = 'Tự chơi'; hot2 = true; goAct = () => gui({ t: 'back' }); }
    else if (chon) { lb = hc ? 'Chọn' : 'Dùng'; hot2 = true; goAct = () => use(up); }
    else if (S.over) { lb = 'Kết quả'; hot2 = true; goAct = () => moKet(true); }
    else if (pass) { lb = pass.v === 'x' ? 'Huỷ' : pass.label; hot2 = true; small = lb.length > 8; goAct = () => gui({ t: 'opt', v: pass.v }); }
    else if (CH) lb = 'Chọn';
    else if (O.inWin) { lb = 'Bỏ qua'; hot2 = true; goAct = () => gui({ t: 'pass' }); }
    else if (O.roll) { lb = 'Đổ'; hot2 = true; goAct = () => gui({ t: 'roll' }); }
    else if (O.shroll) { lb = 'Thoát lều'; hot2 = true; goAct = () => gui({ t: 'shroll' }); }
    else if (O.end) { lb = 'Xong'; hot2 = true; goAct = () => gui({ t: 'end' }); }
    else if (cho) { lb = 'Cho đi'; hot2 = true; goAct = () => gui({ t: 'hpass' }); }
    else if (mine && S.phase === 'move') lb = S.free && S.steps > 1 ? 'Tối đa ' + S.steps : S.steps + ' bước';
    else { lb = mine ? 'Chờ…' : cur.name; small = !mine; }
    const cg = go.querySelector('.cong'), them = mine && !chon && !CH && !S.over && ['roll', 'rolling', 'move'].includes(S.phase) ? S.bonus : 0; cg.hidden = !(them > 0); cg.textContent = '+' + them; // bước cộng thêm (Gió Xuôi, Giày Gió, Đô Vật)
    const kh = !mine && !hot2 && !S.over && !CH; go.classList.toggle('nguoi', kh); go.classList.toggle('dung', chon && hot2 && !(p && p.away)); go.classList.toggle('co', kh && S.dice.length > 0); if (kh) set(go.querySelector('.mat'), A.avatar(cur.look, 70)); if (chon) set(go.querySelector('.cho'), A.cardArt(tay[up])); if (S.dice.length) set(go.querySelector('.so'), A.die(S.dice[0], 0, 0, 1));
    go.classList.toggle('chu', hot2 && !go.classList.contains('dung') && lb !== 'Đổ' && lb !== 'Thoát lều'); go.classList.toggle('hot', hot2); go.setAttribute('aria-label', lb); const l = go.querySelector('.lb'); if (go.classList.contains('chu') && lb.length > 6) small = true; l.textContent = lb; l.className = 'lb ' + (small ? 's' : 'big');
    const dv = S.dice.length ? S.dice[0] : 0, key = dv ? [S.round, S.cur, dv, S.again, S.tries].join('.') : ''; set(go.querySelector('.die'), A.die(dv || (6 - (S.seq % 2 ? 1 : 0)), 0, 0, 1)); if (key && key !== drawn) { go.classList.remove('roll'); void go.offsetWidth; go.classList.add('roll'); } drawn = key;
    // chọn số hoặc ra tay oẳn tù tì: xoè cạnh nút
    const num = CH && real.length === 6 && real.every(x => x.v >= 1 && x.v <= 6 && x.node == null && x.card == null && x.stall == null && x.pl == null), N$ = $('#num');
    N$.hidden = !num && !ott; N$.className = 'hud' + (ott ? ' tay' : ''); if (num) set(N$, real.map(x => `<button data-act="opt" data-v="${x.v}" aria-label="Số ${x.v}"><svg viewBox="-18 -20 38 39">${A.die(x.v)}</svg></button>`).join('')); if (ott) set(N$, real.map(x => `<button data-act="opt" data-v="${x.v}">${A.handIcon(x.v, 54)}<span class="big">${esc(x.label)}</span></button>`).join(''));
    // một dòng nhắc phía trên bàn
    let ask = ''; const pl = CH && CH.act === 'param' ? S.pl[CH.data.pid] : null;
    if (p && p.away && !S.over) ask = '<p>Máy đang chơi thay bạn</p><button data-act="tuchoi">Tự chơi lại</button>';
    else if (CH) { ask = `<p>${V.chung && p ? esc(p.name) + ': ' : ''}${esc(pl ? CH.prompt : CH.prompt.replace(/^[^:?]{1,24}: /, ''))}</p>`; const nut = real.filter(x => x.node == null && x.stall == null && x.pl == null && !x.card); if (nut.length && !num && !ott) ask += nut.map(x => `<button data-act="opt" data-v="${esc(x.v)}">${esc(x.label)}</button>`).join(''); if (pls.length && n > 6) ask += '<button data-act="bang">Xem danh sách</button>'; }
    else if (V.chung && p && (O.roll || O.reach.length || O.end || O.shroll)) ask = `<p>Lượt của ${esc(p.name)}</p>`;
    $('#ask').hidden = !ask; set($('#ask'), ask);
    hoi = null; if (O.inWin && !(p && p.away)) {
      const w = S.win, o = w.type === 'card' ? S.pl[w.data.pid] : null, q = S.players[o ? o.seat : w.data.seat], t = o ? o.par.t : null, ai = V.chung ? p.name + ' m' : 'M';
      hoi = { who: q.i, to: t != null && t >= 0 && t !== q.i ? t : -1, art: o ? [o.kind, o.k] : w.type === 'roll' ? ['so', S.dice[0]] : w.type === 'take' ? ['o', 'sap'] : ['o', G.N[w.data.node].t], tone: 'hoi' + (o && (o.par.t === me || o.par.t2 === me) ? ' xau' : ''),
        h: o ? `${Ten(q.i)} dùng ${(o.kind === 'card' ? CARDS : SKILLS)[o.k].n}${t != null && t >= 0 && t !== q.i ? ' với ' + ten(t) : ''}` : w.type === 'roll' ? `${Ten(q.i)} đổ ra ${S.dice[0]}` : w.type === 'take' ? `${Ten(q.i)} lấy thùng ở sạp ${G.STALLS[w.data.stall][0]}` : `${Ten(q.i)} dừng ở ô ${G.nodeName(w.data.node)}`,
        sub: ai + (O.react.some(r => r.kind === 'card') ? 'uốn đáp lại thì chọn lá đang nhô lên, không thì bấm Bỏ qua.' : 'uốn đáp lại thì bấm kỹ năng đang sáng, không thì bấm Bỏ qua.') };
    }
    treoBien(); if (tamDang() === 'bang') bangDS(); nhac(); if (!$('#ket').hidden) set($('#ket'), ketHTML(V, H.toi(), H.host()));
  }
  // dải lượt: ván nhỏ thì đủ người, thứ tự cố định; Chợ Lớn thì các lượt kế tiếp, luôn có mình
  function veLuot(pls) {
    const n = S.players.length, m = document.body.classList; let ds, xa = -1, con = 0;
    if (n <= 6) ds = S.players.map((_, k) => S.players[(dau + k) % n]);
    else {
      const K = m.contains('pc') ? Math.max(5, Math.min(9, Math.floor((innerWidth - 420) / (parseFloat(getComputedStyle(document.body).getPropertyValue('--av')) + 36)))) : 5, song = []; for (let k = 0; k < n; k++) { const q = S.players[(S.cur + k) % n]; if (!q.out) song.push(q); }
      ds = song.slice(0, K); con = n - ds.length; if (p && !p.out && !ds.includes(p)) { ds[K - 1] = p; xa = luotNua(me); }
    }
    set($('#seq'), ds.map(q => { const mk = G.marks(S, q).filter(x => x.k !== 'last'), sl = mk.slice(0, 2); return `<button class="pl${q.i === S.cur && !S.over ? ' cur' : ''}${q.i === me ? ' me' : ''}${pls.includes(q.i) ? ' pick' : ''}${q.out ? ' out' : ''}${mk.some(x => x.g < 0) ? ' xau' : ''}" data-act="pl" data-i="${q.i}" aria-label="${esc(q.name)}, ${q.cr} thùng, ${soLa(q)} lá${mk.length ? ', ' + mk.map(x => x.n).join(', ') : ''}">${S.teams ? `<i class="co" style="background:${G.TEAMS[q.team].c}"></i>` : ''}<span class="av">${A.avatar(q.look, 46)}</span>${sl.length ? `<span class="tth">${sl.map(x => A.stIcon(x.k, 20)).join('')}</span>` : ''}${xa > 0 && q.i === me ? `<span class="xa">còn ${xa}</span>` : ''}<span class="nb o"><span>${A.ICO.crate}${q.cr}</span><span>${A.ICO.card}${soLa(q)}</span></span></button>`; }).join('') + (con > 0 ? `<button class="pl them" data-act="bang" aria-label="Xem đủ ${n} người chơi"><span class="av big o">+${con}</span><span class="nb o">xem hết</span></button>` : ''));
  }
  const soLa = q => q.an && q.i !== me ? '?' : q.hand.length; // Mất Điện: không biết người khác còn mấy lá
  function veMinh() {
    if (!p) return set($('#me'), `<div class="xem big o">${V.mode0 === 'replay' ? 'Xem lại ván' : 'Đang xem'}</div>`);
    const mk = G.marks(S, p), d = luotNua(me), sk = O.skill || (S.win && O.react.some(r => r.kind === 'skill'));
    set($('#me'), `<button class="face" data-act="mat" aria-label="Biểu cảm và trạng thái của bạn">${A.avatar(p.look, 104)}<i class="cuoi">${NUT.cuoi}</i></button><div class="r">${mk.length ? `<button class="mk" data-act="mat" aria-label="${esc(mk.map(x => x.n).join(', '))}">${mk.slice(0, 5).map(x => A.stIcon(x.k, 26)).join('')}</button>` : ''}${p.out ? '<span class="cl o">Bạn đã bị loại, đang xem tiếp</span>' : `<div class="cr big o">${A.ICO.crate}<span>${p.cr}</span>${S.players.length > 6 && d > 0 && !S.over ? `<small class="o">còn ${d} lượt</small>` : ''}</div><button class="sk${sk ? ' on' : ''}${p.skOn ? '' : ' off'}" data-act="sk">${esc((SKILLS[p.sk] || { n: 'Kỹ năng' }).n)}</button>`}</div>`);
  }

  // ---------- xếp bài ----------
  let viTri = [], moiVe = false; // chỗ đứng gần nhất của từng lá: [mã lá, css]
  function xep() { // lá đang nhấc hoặc đang rê chuột thì hở trọn mặt, các lá khác dồn lại
    const E = $$('.cd'), n = E.length, B = document.body, m = B.classList.contains('pc') ? 'pc' : B.classList.contains('ngang') ? 'ngang' : 'doc', c = getComputedStyle(B), Vr = k => parseFloat(c.getPropertyValue(k)), w = Vr('--cw'), W = innerWidth, go = $('#go').getBoundingClientRect(), mi = $('#me').getBoundingClientRect(), b = $('#big');
    if (!n) { b.hidden = true; viTri = []; return; }
    const L = m === 'doc' ? 6 : mi.right + (m === 'pc' ? 22 : 10), R = m === 'doc' ? W - 6 : go.left - (m === 'pc' ? 18 : 8), de = m === 'doc' ? 0 : m === 'pc' ? Math.min(320, (R - L) * .42) : (R - L) * .4; // de: phần để dành cho mô tả
    const v = Math.min(w * (m === 'doc' ? .86 : .7), (R - L - de - w) / Math.max(1, n - 1)), rong = v * (n - 1) + w, x0 = m === 'doc' ? (W - rong) / 2 : Math.max(L, Math.min((W - rong) / 2, R - de - rong)), f = up >= 0 ? up : hov < n ? hov : -1, ho = f >= 0 && f < n - 1 ? w + 2 : v, kh = f >= 0 && f < n - 1 && n > 2 ? (v * (n - 1) - ho) / (n - 2) : v, cong = m === 'ngang' ? 0 : 1;
    const css = []; if (moiVe) { let q = x0; E.forEach((e, i) => { if (!e.style.cssText) e.style.cssText = `--x:${q.toFixed(1)}px;--y:170px;z-index:${i + 1}`; q += i === f ? ho : kh; }); void E[0].offsetWidth; E.forEach(e => getComputedStyle(e).transform); moiVe = false; }
    let x = x0; E.forEach((e, i) => { const d = i - (n - 1) / 2, nh = i === up ? Vr('--nang') : i === hov ? Vr('--nang') * .6 : e.classList.contains('hot') ? Vr('--nang') * .5 : 0; e.classList.toggle('up', i === up); e.style.cssText = `--x:${x.toFixed(1)}px;--y:${(d * d * .9 * cong - nh).toFixed(1)}px;--r:${i === f ? 0 : (d * 1.5 * cong).toFixed(2)}deg;--lo:${Math.min(w - 4, v).toFixed(1)}px;z-index:${i + 1}`; css.push([p.hand[i], e.style.cssText]); x += i === f ? ho : kh; }); viTri = css;
    B.style.setProperty('--hl', x0 + rong + 8 + 'px');
    const k = f >= 0 ? p.hand[f] : null, d = k && CARDS[k]; b.hidden = !d || !$('#num').hidden; if (!d) return; // mô tả lá đang xem
    set(b, `<b>${esc(d.n)}</b><p>${esc(d.d)}</p>${E[f].classList.contains('no') ? `<i>${esc(G.whyNot(S, me, 'card', k))}</i>` : ''}`);
    if (m === 'doc') b.style.cssText = `left:6px;right:${W - go.left + 6}px;bottom:${innerHeight - go.bottom}px;min-height:${go.height}px`;
    else { const l = x0 + rong + (m === 'pc' ? 20 : 8); b.style.cssText = `left:${l}px;width:${Math.min(m === 'pc' ? 340 : 420, R - l)}px;bottom:${m === 'pc' ? 14 : 4}px;${m === 'pc' ? 'min-height:86px' : 'height:' + (Vr('--ch') + 2) + 'px'}`; }
  }
  function use(i) {
    if (!p || p.away) return;
    if (CH) { const x = CH.opts.find(x => x.card && x.v === i); if (x) gui({ t: 'opt', v: i }); return; }
    if (S.win) { if (O.react.some(r => r.kind === 'card' && +r.ref === i)) gui({ t: 'react', kind: 'card', ref: i }); return; }
    if (O.cards[i]) gui({ t: 'card', i });
  }

  // ---------- biển báo ----------
  // bien: các biển đang chờ; treo: biển đang treo; hoi: đang được hỏi có đáp lại không (treo tới khi trả lời xong)
  let bien = [], treo = null, hoi = null, tTreo = 0, tHet = 0;
  function veBien(b) {
    const e = $('#tin'), f = i => i >= 0 && S.players[i] ? `<span class="ai">${A.avatar(S.players[i].look, 68)}</span>` : '', [k, v] = b.art || [], mau = k === 'card' ? NEN[CARDS[v].time] : k === 'o' ? OK[v] || (G.TT[v] && G.TT[v][2]) || '#fff' : k === 'skill' ? '#cfe3ff' : '#fff';
    set(e, `${BATN}<div class="m"><span class="tr">${f(b.who)}${b.art ? `<span class="la" style="--k:${mau}">${HINH[k](v)}</span>` : ''}</span><span><b${b.h.length > 30 ? ' class="dai"' : ''}>${esc(b.h)}</b>${b.sub ? `<p>${esc(b.sub)}</p>` : ''}</span>${f(b.to)}${b.tone.startsWith('hoi') ? '<span class="gio"><i></i></span>' : ''}</div>`);
    e.className = 'hud ra ' + b.tone + (b.xong ? ' xong' : '');
  }
  function treoBien() { // gọi mỗi 1/10 giây và sau mỗi thay đổi
    const n = performance.now(), e = $('#tin'); if (!S) return;
    if (hoi) { if (!treo || treo.hoi !== hoi.h) { treo = { hoi: hoi.h }; veBien(hoi); bien = bien.filter(b => b.tone === 'bao'); if (document.hidden || S.players.length > 6) H.snd.play('chat'); rung(40); } const g = e.querySelector('.gio i'); if (g) g.style.transform = `scaleX(${clock()})`; return; }
    if (treo && treo.hoi) { treo = null; e.classList.remove('ra'); }
    if (CH && treo && (treo.tone === 'toi' || n - tTreo > 700)) tHet = 0; // đang phải chọn thì nhường chỗ cho lời nhắc và dải lượt
    if (treo && (n > tHet || (bien.length && n - tTreo > (treo.tone === 'suk' ? 2600 : S.players.length > 6 ? 950 : 1300)))) { treo = null; if (!bien.length) e.classList.remove('ra'); }
    if (!treo && bien.length && (!board.busy() || n - bien[0].luc > 2600)) { treo = bien.shift(); tTreo = n; tHet = n + (treo.tone === 'suk' ? 4600 : Math.min(4600, 1700 + (treo.h.length + treo.sub.length) * 24)); veBien(treo); if (/xau|toi/.test(treo.tone)) rung(treo.tone === 'xau' ? [60, 50, 60] : 70); }
  }
  function news() { // có gì mới từ lần vẽ trước: biển báo cho việc lớn, chữ nổi trên đầu cho việc nhỏ, và tiếng
    const k = Math.min(S.logN - seen, S.log.length), moi = k > 0 ? S.log.slice(0, k) : [], L = [...moi].reverse(); seen = S.logN;
    for (const b of tin(L, S, me)) { b.luc = performance.now(); if (treo && treo.key === b.key) { treo = b; tHet = Math.max(tHet, performance.now() + 2300); veBien(b); } else { const j = bien.findIndex(x => x.key === b.key); if (j >= 0) bien[j] = b; else bien.push(b); } }
    const giuB = b => ['sk', 'vung', 'canh'].includes(b.kind); // biển đầu vòng thì luôn được hiện
    while (bien.length > (S.players.length > 6 ? 1 : 2) + bien.filter(giuB).length && bien.length > bien.filter(giuB).length) { const uu = b => giuB(b) || b.tone === 'bao' || b.tone === 'xau' || b.tone === 'toi' || b.who === me || b.to === me, j = bien.findIndex(b => !uu(b)); bien.splice(j < 0 ? bien.findIndex(b => !giuB(b)) : j, 1); }
    const TT = S.players.map(q => [q.cr, soLa(q)]), doiSk = L.some(t => /^Sự kiện vòng/.test(t)); if (snap && snap.length === TT.length) {
      S.players.forEach((q, i) => { const c = q.cr - snap[i][0], h = doiSk || TT[i][1] === '?' || snap[i][1] === '?' ? 0 : q.hand.length - snap[i][1] + L.filter(t => t.startsWith(q.name + ' dùng lá')).length; if (c) board.pop(i, (c > 0 ? '+' : '−') + Math.abs(c), c > 0 ? '#ffe27a' : '#ff9a86', 'crate', 2200); if (h && (S.players.length <= 6 || i === me || i === S.cur)) board.pop(i, (h > 0 ? '+' : '−') + Math.abs(h), h > 0 ? '#ffe27a' : '#ff9a86', 'card'); });
      for (const t of L) { const { fx, pop: q } = hieuUng(t, S); if (fx) board.fx(...fx); if (q && q[0] != null) board.pop(q[0], q[1], q[2] > 0 ? '#9df0d2' : '#ff9a86'); }
      if (S.over && !overCu) { if (S.over.tie) H.snd.play('storm'); else { H.snd.play('win'); H.snd.duckMusic(4500); } } else sfxFromLog(moi).forEach((t, i) => H.snd.play(t, { delay: i * .12 }));
    } snap = TT;
    // báo tới lượt: ngay lúc tới, và từ lúc còn 2 lượt ở ván đông
    const d = p && !p.out && !S.over ? luotNua(me) : -1;
    if (d === 0 && curCu !== S.cur + '.' + S.round) H.snd.play('turn', { delay: .25 });
    if (d === 2 && xaCu !== 2 && S.players.length > 6 && !V.chung) { bien.push({ key: 'sap', kind: 'sap', who: me, to: -1, h: 'Còn 2 lượt nữa tới bạn', sub: 'Xem trước bài trên tay để đi cho kịp.', tone: 'bai', luc: performance.now() }); H.snd.play('chat'); rung(50); }
    curCu = S.cur + '.' + S.round; xaCu = d; H.tieuDe(d === 0 ? 'Tới lượt bạn!' : hoi ? 'Có người cần bạn đáp lại' : d > 0 && d <= 2 && S.players.length > 6 ? `Còn ${d} lượt nữa` : '');
    const ov = S.over ? JSON.stringify(S.over) : ''; if (ov !== overCu) { overCu = ov; if (ov) { clearTimeout(moKet.t); moKet.t = setTimeout(() => S && S.over && moKet(), 1700); } else { ketMo = false; $('#ket').hidden = true; } }
    treoBien();
  }
  setInterval(() => mo && S && treoBien(), 100);
  function moKet(bam) { if (V.mode0 === 'replay' && !bam) return; ketMo = true; closePop(); if (tamDang()) dongTam(); const e = $('#ket'); e._h = ''; e.hidden = false; set(e, ketHTML(V, H.toi(), H.host())); }

  // ---------- tự làm ----------
  function tuLam() {
    clearTimeout(tuT); if (!p || p.away || p.bot || S.over || V.tap) return;
    if (TD.tudo && (O.roll || O.shroll)) tuT = setTimeout(() => { if (up < 0 && !CH && (O.roll || O.shroll)) gui({ t: O.roll ? 'roll' : 'shroll' }); }, 1500);
    else if (TD.tuhet && O.end && !O.skill && !O.cards.some(Boolean)) tuT = setTimeout(() => { if (O.end) gui({ t: 'end' }); }, 900);
  }

  // ---------- thẻ và bảng người chơi ----------
  const DUNG = q => q.skOn ? '' : ' <em>đã dùng</em>';
  function theNguoi(i) {
    const q = S.players[i], sk = SKILLS[q.sk], mk = G.marks(S, q), st = V.seats && V.seats[q.oi], d = luotNua(i), lb = q.hand.filter(k => CARDS[k]);
    return `<div class="tn1"><span class="mat">${A.avatar(q.look, 58)}</span><span><b class="big">${rkName(q.name, st)}</b><small>${[S.teams ? G.teamName(q.team) : '', q.bot && !q.away ? 'Máy' : '', st && st.acc && st.gm ? rankOf(st.rt)[2] : '', q.out ? 'Đã bị loại' : d === 0 ? 'Đang tới lượt' : `Còn ${d} lượt`].filter(Boolean).join(', ')}</small></span></div>
      <div class="so2"><span>${A.ICO.crate}<b>${q.cr}</b> thùng</span><span>${A.ICO.card}<b>${soLa(q)}</b> lá</span></div>
      ${mk.map(x => `<p class="tth2 ${x.g < 0 ? 'xau' : ''}">${A.stIcon(x.k, 26)}<span><b>${esc(x.n)}</b> ${esc(x.d)}</span></p>`).join('')}
      ${sk ? `<p><b>${esc(sk.n)}</b>${DUNG(q)}<br>${esc(sk.d)}</p>` : ''}${i !== me && lb.length ? `<p><b>Bài đang lộ:</b> ${lb.map(k => esc(CARDS[k].n)).join(', ')}</p>` : ''}
      ${H.host() && V.mode0 === 'net' && i !== me && st ? `<div class="hang2">${st.bot && /^Máy /.test(q.name) ? '' : `<button class="nut nho" data-act="botify" data-i="${q.oi}">${st.bot ? 'Trả lại người chơi' : 'Cho máy chơi thay'}</button>`}${st.bot ? '' : `<button class="nut nho" data-act="moira" data-i="${q.oi}" data-n="${esc(q.name)}">Mời ra</button>`}</div>` : ''}`;
  }
  const info = (i, at) => pop('p' + i, theNguoi(i), at, 'the');
  let bxep = 'hang', btim = '';
  function gan() { const D = new Map(), Q = []; if (!p || p.out) return D; D.set(p.pos, 0); Q.push(p.pos); while (Q.length) { const n = Q.shift(); for (const v of G.N[n].adj) if (!D.has(v)) { D.set(v, D.get(n) + 1); Q.push(v); } } return D; }
  function bang() { bxep = bxep || 'hang'; btim = ''; tam({ k: 'bang', t: `${S.players.length} người chơi`, rong: true, h: `<div class="bloc"><div class="seg" id="bseg"></div><input class="o1" id="btim" placeholder="Tìm tên" aria-label="Tìm tên" autocomplete="off"></div><div class="bds" id="bds"></div>` }); bangDS(); }
  function bangDS() {
    const e = $('#bds'); if (!e || !S) return; const D = gan(), pls = CH ? CH.opts.filter(x => x.pl != null).map(x => x.pl) : [], hang = [...S.players].sort((a, b) => a.out - b.out || (a.out ? (S.outs || []).indexOf(b.i) - (S.outs || []).indexOf(a.i) : b.cr - a.cr) || b.hand.length - a.hand.length), thu = new Map(hang.map((q, i) => [q.i, i + 1]));
    set($('#bseg'), [['hang', 'Xếp hạng'], ['luot', 'Lượt đi'], ...(p && !p.out ? [['gan', 'Gần bạn']] : []), ...(S.teams ? [['doi', 'Theo đội']] : [])].map(([k, t]) => `<button class="${bxep === k ? 'on' : ''}" data-act="bxep" data-k="${k}">${t}</button>`).join(''));
    let ds = [...hang]; if (bxep === 'luot') ds = S.players.map((_, k) => S.players[(S.cur + k) % S.players.length]); if (bxep === 'gan') ds.sort((a, b) => (D.get(a.pos) ?? 99) + (a.out ? 99 : 0) - (D.get(b.pos) ?? 99) - (b.out ? 99 : 0)); if (bxep === 'doi') ds.sort((a, b) => a.team - b.team || b.cr - a.cr);
    const t = btim.toLowerCase(); ds = ds.filter(q => !t || q.name.toLowerCase().includes(t));
    set(e, ds.map(q => `<button class="bn${q.i === me ? ' me' : ''}${q.i === S.cur ? ' cur' : ''}${q.out ? ' out' : ''}${pls.includes(q.i) ? ' pick' : ''}" data-act="bn" data-i="${q.i}" style="${S.teams ? `--dc:${G.TEAMS[q.team].c}` : ''}"><em class="big">${thu.get(q.i)}</em><span class="mat">${A.avatar(q.look, 40)}</span><span class="t"><b>${esc(q.i === me ? q.name + ' (bạn)' : q.name)}</b><small>${q.out ? 'Đã bị loại' : bxep === 'gan' && q.i !== me ? `Cách ${D.get(q.pos) ?? '?'} ô` : esc((SKILLS[q.sk] || {}).n || '') + (q.skOn ? '' : ', đã dùng')}</small></span><span class="mk">${G.marks(S, q).slice(0, 4).map(x => A.stIcon(x.k, 22)).join('')}</span><span class="s">${A.ICO.crate}<b>${q.cr}</b></span><span class="s">${A.ICO.card}<b>${soLa(q)}</b></span></button>`).join('') || '<p>Không có ai tên như vậy.</p>');
  }
  $('#seq').addEventListener('bang', () => S && bang());
  document.addEventListener('input', e => { if (e.target.id === 'btim') { btim = e.target.value.trim(); bangDS(); } });
  const matEmo = at => { const mk = p ? G.marks(S, p) : []; pop('mat', `<div class="emo">${Object.entries(G.EMOS).map(([k, t]) => `<button data-act="emo" data-k="${k}" aria-label="${esc(t)}" title="${esc(t)}">${A.emoIcon(k, 44)}</button>`).join('')}</div>${mk.map(x => `<p class="tth2 ${x.g < 0 ? 'xau' : ''}">${A.stIcon(x.k, 26)}<span><b>${esc(x.n)}</b> ${esc(x.d)}</span></p>`).join('')}`, at, 'the'); };

  // ---------- lời nhắc ván đầu ----------
  const NHAC = [
    ['do', () => O.roll, () => $('#go'), 'Tới lượt bạn. Bấm viên xí ngầu để đổ.'],
    ['o', () => O.reach.length > 0, () => oDich(), 'Ô viền cam là chỗ đi tới được, chạm vào để đi. Dấu + xanh là có lợi, dấu − đỏ là bất lợi.'],
    ['dap', () => O.inWin, () => $('.cd.hot') || $('.sk.on') || $('#go'), 'Có người vừa ra tay. Chỗ đang sáng là thứ bạn đáp lại được, không muốn thì bấm Bỏ qua.'],
    ['la', () => !CH && !S.win && (O.roll || O.end || O.reach.length) && O.cards.some(Boolean), () => $('.cd:not(.no)') || $('#hand'), 'Lá sáng là lá dùng được ngay. Chạm vào lá để đọc, rồi bấm nút lớn để dùng.'],
    ['xong', () => O.end, () => $('#go'), 'Xong việc thì bấm Xong để tới người kế tiếp.'],
    ['sk', () => O.skill && S.cur === me && !S.win && !CH, () => $('.sk'), 'Đây là kỹ năng riêng của bạn, dùng được một lần. Dừng ở Quán Nước thì dùng lại được.'],
    ['chon', () => CH && CH.opts.some(x => x.pl != null), () => $('#seq'), 'Người chọn được đang sáng lên. Bấm vào họ trên bàn hoặc trên dải này.'],
    ['bao', () => !O.reach.length && S.log.slice(0, 6).some(t => /^Bão cuốn sạp/.test(t)), () => $('#tl'), 'Bão vừa cuốn mất sạp. Hết hàng trên chợ thì ván kết thúc, ai nhiều thùng nhất thì thắng.'],
    ['sukien', () => S.ev && !O.reach.length && !CH && !S.win, () => $('#tl .skv'), 'Từ vòng 2, mỗi vòng chợ có một luật lạ. Tên luật nằm ở đây, chạm vào để đọc lại.'],
    ['menu', () => S.round >= 2, () => $('#menu'), 'Sổ tay các lá, luật chơi và âm thanh đều nằm trong menu này.'],
  ];
  const oDich = () => { // chỗ đặt lời nhắc mà không che ô nào đi tới được
    const L = O.reach.map(k => { const n = G.N[k]; return board.toScreen(48 + (n.c + .5) * 72, 40 + (n.r + .5) * 52); }).sort((a, b) => a[1] - b[1]), H2 = innerHeight / 2, cao = L[0], thap = L[L.length - 1];
    return thap[1] < H2 - 30 ? thap : cao[1] > H2 + 30 ? cao : $('#go');
  };
  let daXem = (() => { try { return new Set(JSON.parse(localStorage.getItem('cb-nhac') || '[]')); } catch (e) { return new Set(); } })();
  function nhac() {
    const e = $('#nhac'); if (!p || p.away || S.over || V.chung || (treo && treo.tone === 'toi' && !treo.hoi) || tamDang()) { e.hidden = true; nK = ''; return; }
    const x = performance.now() < nCho ? null : NHAC.find(([k, khi]) => !daXem.has(k) && khi()), at = x && x[2](); if (!at) { e.hidden = true; nK = ''; return; }
    const r = Array.isArray(at) ? { left: at[0] - 20, top: at[1] - 30, width: 40, height: 56, bottom: at[1] + 26 } : at.getBoundingClientRect();
    set(e, `<p>${esc(x[3])}</p><button data-act="hieu" data-k="${x[0]}">Đã hiểu</button>`); e.hidden = false; nK = x[0]; datPop(e, r); const b = e.getBoundingClientRect(); e.classList.toggle('duoi', b.top > r.top); e.style.setProperty('--mx', Math.max(18, Math.min(b.width - 18, r.left + r.width / 2 - b.left)) + 'px');
  }
  setInterval(() => mo && S && nhac(), 700);
  const hieu = k => { daXem.add(k); try { localStorage.setItem('cb-nhac', JSON.stringify([...daXem])); } catch (e) { } nCho = performance.now() + 900; nhac(); }; // bấm là ẩn ngay, lời nhắc kế tiếp (nếu có) hiện sau một nhịp

  // ---------- bấm, chạm, phím ----------
  const chonO = (f, v) => { const x = CH && CH.opts.find(x => x[f] === v); if (x) gui({ t: 'opt', v: x.v }); return !!x; };
  let giu = 0, giuT = 0;
  function xemO(h, x, y) { // nhãn nhỏ cạnh ô, sạp: cho biết dừng ở đó thì sao
    const e = $('#tip'), d = h && h.dataset; if (!d) { e.hidden = true; return; } let a = '', b = '', g = 0;
    if (d.p != null) { const q = S.players[+d.p], mk = G.marks(S, q); a = Ten(q.i); b = `${q.cr} thùng, ${soLa(q)} lá. ${mk.map(m => m.n).join(', ')}`; }
    else { [a, b] = (d.tip || '|').split('|'); if (d.n != null && me >= 0 && !S.over) { const t = G.tell(S, me, +d.n); if (t.m) { b = t.m; g = t.g; } } }
    e.innerHTML = `<b>${esc(a)}</b><span>${esc(b)}</span>`; e.className = g > 0 ? 'tot' : g < 0 ? 'xau' : ''; e.hidden = false; const w = e.offsetWidth, q = e.offsetHeight; e.style.left = Math.min(innerWidth - w - 8, Math.max(8, x - w / 2)) + 'px'; e.style.top = (y - q - 26 < 8 ? y + 30 : y - q - 26) + 'px';
  }
  const hit = $('#hit');
  hit.addEventListener('pointermove', e => { if (!mo || !S || e.pointerType !== 'mouse') return; const h = e.target.closest('[data-n],[data-s],[data-p]'); if (h !== xemO.h) { xemO.h = h; clearTimeout(giuT); if (h) giuT = setTimeout(() => xemO(h, e.clientX, e.clientY), $('#tip').hidden ? 260 : 40); else xemO(null); } });
  hit.addEventListener('pointerleave', () => { xemO.h = null; clearTimeout(giuT); xemO(null); });
  hit.addEventListener('pointerdown', e => { if (!mo || !S || e.pointerType === 'mouse') return; giu = 0; const h = e.target.closest('[data-n],[data-s],[data-p]'); clearTimeout(giuT); if (h) giuT = setTimeout(() => { giu = 1; rung(15); xemO(h, e.clientX, e.clientY - 10); }, 330); xemO.x = e.clientX; xemO.y = e.clientY; });
  hit.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && Math.hypot(e.clientX - xemO.x, e.clientY - xemO.y) > 9) clearTimeout(giuT); });
  for (const k of ['pointerup', 'pointercancel']) hit.addEventListener(k, e => { if (e.pointerType === 'mouse') return; clearTimeout(giuT); if (giu) setTimeout(() => $('#tip').hidden = true, 1500); });
  document.addEventListener('click', e => {
    if (!mo || !S) return; if (e.target.closest('#ket,#hoi,#talk,.tamn') && !e.target.closest('[data-act]')) return;
    const h = e.target.closest('#hit [data-n],#hit [data-s],#hit [data-p]');
    if (h) {
      if (giu) { giu = 0; return; } if (performance.now() - gui0 < 250) return; $('#tip').hidden = true; const d = h.dataset; if (d.p != null && chonO('pl', +d.p)) return; if (d.s != null && chonO('stall', +d.s)) return;
      const id = d.n != null ? +d.n : d.p != null ? S.players[+d.p].pos : -1; if (id >= 0) { if (chonO('node', id)) return; if (O.reach.includes(id) && !(p && p.away)) return gui({ t: 'move', n: id }); }
      if (d.p != null) return info(+d.p, h); if (d.tip) xemO(h, e.clientX, e.clientY); clearTimeout(xemO.t); xemO.t = setTimeout(() => $('#tip').hidden = true, 2600); return;
    }
    const b = e.target.closest('[data-act],#go,#tin'); if (b && b.id === 'tin') { if (!hoi) tHet = 0; return; } if (!b) { if (!e.target.closest('.pop,#big')) { up = -1; closePop(); render(); } return; }
    if (b.id === 'go') { if (goAct && performance.now() - gui0 > 250) goAct(); return; }
    const i = +b.dataset.i;
    switch (b.dataset.act) {
      case 'mep': return board.shift(i);
      case 'opt': { const v = b.dataset.v; return gui({ t: 'opt', v: v === 'x' ? v : +v }); }
      case 'pl': if (!chonO('pl', i)) info(i, b); return;
      case 'bn': if (chonO('pl', i)) dongTam(); else info(i, b); return;
      case 'bang': closePop(); return bang();
      case 'bxep': bxep = b.dataset.k; return bangDS();
      case 'suk': { const d = S.ev && G.EVENTS[S.ev.k]; return d && pop('suk', `<div class="big">${esc(d.n)}</div><p>${esc(d.d)}</p><p class="nho2">Hết vòng ${S.ev.r} thì sang luật khác.</p>`, b); }
      case 'mat': return matEmo(b);
      case 'emo': closePop(); return H.emo(b.dataset.k, me);
      case 'tuchoi': return gui({ t: 'back' });
      case 'hieu': return hieu(b.dataset.k);
      case 'sk': { const r = S.win && O.react.find(r => r.kind === 'skill'); if (r) return gui({ t: 'react', kind: 'skill', ref: r.ref }); if (O.skill) return gui({ t: 'skill' }); const d = SKILLS[p.sk]; return d && pop('sk', `<div class="big">${esc(d.n)}</div><p>${esc(d.d)}</p><p class="vs">${esc(G.whyNot(S, me, 'skill', p.sk))}</p>`, b); }
      case 'cd': up = up === i ? -1 : i; closePop(); return render();
      case 'menu': return H.menu(b);
      case 'dongket': $('#ket').hidden = true; return;
      default: H.lam(b.dataset.act, b.dataset);
    }
  });
  hit.addEventListener('dblclick', e => { if (!mo) return; const r = board.rect(); board.zoom(r.s > r.fit * 1.05 ? .1 : 1.8, e.clientX, e.clientY); });
  hit.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  $('#hand').addEventListener('pointerover', e => { const b = e.target.closest('.cd'), i = b ? +b.dataset.i : -1; if (e.pointerType === 'mouse' && i !== hov) { hov = i; xep(); } });
  $('#hand').addEventListener('pointerleave', () => { if (hov >= 0) { hov = -1; if (S) xep(); } });
  $('#hand').addEventListener('dblclick', e => { const b = e.target.closest('.cd'); if (b && matchMedia('(hover:hover)').matches) use(+b.dataset.i); });
  document.addEventListener('keydown', e => {
    if (!mo || !S || V.mode0 === 'replay' || tamDang() || !$('#hoi').hidden || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (up >= 0) { up = -1; render(); } closePop(); }
    else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button')) { e.preventDefault(); if (goAct && $('#ket').hidden) goAct(); }
    else if (/^[1-9]$/.test(e.key) && p && +e.key <= p.hand.length) { up = up === +e.key - 1 ? -1 : +e.key - 1; render(); }
  });

  // ---------- bố cục ----------
  function layout(moi) { // chọn bố cục theo màn hình, rồi để camera chừa đúng phần các cụm chiếm
    const w = innerWidth, h = innerHeight, m = h <= 520 && w > h ? 'ngang' : w < 900 ? 'doc' : 'pc', b = document.body, lon = !!S && S.players.length > 6;
    for (const k of ['pc', 'doc', 'ngang']) b.classList.toggle(k, k === m); b.classList.toggle('thap', m === 'doc' && h < 760); b.classList.toggle('lonv', lon); if (!mo || !S) return;
    const c = getComputedStyle(b), px = n => { const e = document.createElement('i'); e.style.cssText = 'position:fixed;height:' + n; b.append(e); const v = e.getBoundingClientRect().height; e.remove(); return v; }, Vr = n => parseFloat(c.getPropertyValue(n)), lo = Vr('--lh') - Vr('--an'), sf = { t: px('var(--st)'), b: px('var(--sb)'), l: px('var(--sl)'), r: px('var(--sr)') };
    const ch = Vr('--ch'), go = Vr('--go'), du = Vr('--duoi'), xem = V.mode0 === 'replay', I = m === 'pc' ? { t: Vr('--av') + 22, b: xem ? 76 : lo + Vr('--nang') + 4, l: 0, r: 0 } : m === 'doc' ? { t: h < 760 ? 102 : 122, b: xem ? 128 : ch + du + go + (h < 760 ? 12 : 20), l: 0, r: 0 } : { t: 2, b: xem ? 56 : ch + du + 6, l: 66, r: go + 12 };
    board.resize({ t: I.t + sf.t, b: I.b + sf.b, l: I.l + sf.l, r: I.r + sf.r }, m === 'doc' || (m === 'ngang' && S.map === 'lon')); if (!moi) { render(); xep(); }
  }
  const tri = d => `<svg viewBox="0 0 14 20"><path d="${d < 0 ? 'M12 2L3 10L12 18' : 'M2 2L11 10L2 18'}" fill="none" stroke="#1f2a30" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  setInterval(() => { if (!mo || !S) return; const o = board.off(); $('#mt').hidden = !o.l; $('#mp').hidden = !o.r; if (o.l) set($('#mt'), tri(-1) + o.l); if (o.r) set($('#mp'), o.r + tri(1)); }, 120);
  const ring = $('#clk'); setInterval(() => { if (!mo || !S) return; const c = clock(); ring.setAttribute('stroke-dasharray', `${Math.max(0, c * 100).toFixed(1)} 100`); $('#go').classList.toggle('gap', c < .3 && $('#go').classList.contains('hot') && !S.over); }, 100);

  return {
    board, update, layout, render,
    hien(x) { if (x === mo) return; mo = x; $('#van').hidden = !x; document.body.classList.toggle('trongvan', x); if (!x) { S = V = p = null; me = -1; ma = ''; bien = []; treo = hoi = null; $('#ket').hidden = $('#nhac').hidden = $('#tip').hidden = true; closePop(); H.tieuDe(''); document.body.classList.remove('lonv'); } },
    emo: (i, k) => { board.emo(i, k); H.snd.play('chat', { vol: .5 }); },
    tapLai() { daXem = new Set(); }, get S() { return S; }, get mo() { return mo; }, get treo() { return treo; }, moKet,
  };
}
