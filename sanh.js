// Chạy Bão — sảnh (cảnh nền là một ván thật do máy chơi) và phòng chờ trên cầu cảng. Dùng chung cho phòng qua mạng và ván chơi với máy.
import * as G from './game.js';
import * as A from './art.js';
import { Board } from './board.js';
import { $, $$, esc, set, BAT, NUT, store, toast, rkName, rankOf } from './chung.js';

const { SKILLS } = G, LK = G.LK, SK = G.SK;
const TEN = ['Tí', 'Cô Tư', 'Bảy Mập', 'Út Lan', 'Chú Ba', 'Dì Năm'];

export function Sanh(H) { // H: { board, vao(ten, ma), op(lenh, du lieu), lam(viec, du lieu), toi() }
  const board = H.board, bien = Board($('#cv2'), $('#hit2'), { sea: true });
  let man = null, S = null, LT = 0, mv = 0, V = null, phg = [], top = [], chonI = -1, xemKn = null, matToi = store.get('cb-mat') || 'soc';
  $('#ten').value = store.get('cb-name') || '';

  // ---------- cảnh nền của sảnh ----------
  const DU = ['meo', 'trau', 'vit', 'rua', 'heo', 'tho', 'cop', 'gau', 'rong', 'canhcut'].filter(k => LK.includes(k));
  function vanMau() { S = G.newGame(['soc', ...[...DU].sort(() => Math.random() - .5).slice(0, 5)].map((k, i) => ({ name: TEN[i], look: k, bot: true }))); let g = 0; while (S.round < 2 && g++ < 900) { S.hold = 0; if (!G.botStep(S)) G.tickTime(S, Date.now() + 1e6); } mv = S.mv.k; board.reset(); xem(); }
  function xem() { const t = G.mapOf(S).STALLS.reduce((a, s) => a + s[4], 0), l = S.st.reduce((a, s) => a + (s.dead ? 0 : s.cr), 0); board.view(S, { me: -1, weather: Math.min(1, Math.max(0, (1 - l / t) * 1.25 - .12)) }); }
  let nghi = 0; function chay() { clearTimeout(LT); if (man !== 'sanh') return; LT = setTimeout(() => { if (!document.hidden) { if (S.over) vanMau(); else { S.hold = 0; if (!G.botStep(S)) G.tickTime(S, Date.now() + 1e6); xem(); nghi = S.mv.k !== mv ? S.mv.path.length * 280 : 0; mv = S.mv.k; } } chay(); }, 950 + nghi); nghi = 0; }

  // ---------- sảnh ----------
  function sanh() {
    const me = H.toi(); set($('#sanh .ten button'), A.avatar(matToi, 66));
    const t = $('#ten'); if (me) t.value = me.name; t.disabled = !!me; $('#ten').parentElement.classList.toggle('dn', !!me);
    set($('#tkh'), me ? `<b>${rkName(me.name, { acc: 1, rt: me.rating, gm: me.games })}</b><small>${me.games ? `${rankOf(me.rating)[2]}, ${me.rating} điểm` : `${me.rating} điểm, chưa chơi ván xếp hạng nào`}</small>` : '');
    veDs(me);
    set($('#phu'), `${[['xh', 'Xếp hạng'], ['ls', 'Lịch sử'], ['st', 'Sổ tay lá'], ['luat', 'Luật chơi'], ['tk', me ? 'Tài khoản' : 'Đăng nhập']].map(([k, t]) => `<button data-a="${k}">${t}</button>`).join('')}`);
    $('#tieptuc').hidden = !H.coVanCu();
  }

  // danh sách phòng: khung giữ nguyên, mỗi phòng một hàng và chỉ vẽ lại hàng có đổi, nên đang cuộn hay đang bấm không bị giật mất
  function veDs(me) {
    if (!$('#dsl')) $('#dsp').innerHTML = BAT('#1f8f83', 'phg') + '<div class="bang phg" id="dsl"></div>';
    const L = $('#dsl'), cu = new Map([...L.children].map(x => [x.dataset.ma, x])); let truoc = null;
    const dat = (ma, lop, h) => { let x = cu.get(ma); cu.delete(ma); if (!x) { x = document.createElement(lop ? 'div' : 'p'); x.className = lop; x.dataset.ma = ma; } set(x, h); const sau = truoc ? truoc.nextSibling : L.firstChild; if (x !== sau) L.insertBefore(x, sau); truoc = x; };
    for (const r of phg) {
      const h = r.seats[0] || {}, m = r.max || 6, xem = r.playing || r.seats.length >= m;
      dat(r.code, 'hp', `<button data-a="phg" data-ma="${esc(r.code)}"><span class="mat">${A.avatar((r.seats.find(s => s.name === r.host) || h).look || 'soc', 42)}</span><span class="t"><b>${esc(r.code)}</b><small>${r.playing ? `Đang chơi vòng ${r.round}` : r.over ? 'Vừa chơi xong' : `${G.MAPS[r.mode] ? G.MAPS[r.mode].n : 'Chợ Nhỏ'}, ${(G.WINS[r.win] || G.WINS.nhieu).n.toLowerCase()}`}${r.host ? `, chủ phòng ${esc(r.host)}` : ''}</small></span><em>${r.seats.length}/${m}<small>${xem ? 'Xem' : 'Vào'}</small></em></button>${me && me.admin ? `<button class="nut nho" data-a="xoaban" data-ma="${esc(r.code)}">Xoá</button>` : ''}`);
    }
    if (!phg.length) dat('', '', H.mang() == null ? 'Đang tìm phòng…' : H.mang() ? 'Chưa có phòng nào đang mở. Tạo phòng rồi gửi link cho bạn bè.' : 'Không nối được server, chỉ chơi với máy được.');
    cu.forEach(x => x.remove());
    const n = $('#dsnut'); n.hidden = !phg.length; set(n, `${phg.length} phòng`); if (!phg.length) moDs(false);
  }
  const moDs = v => { $('#sanh').classList.toggle('mods', v); $('#dsnut').setAttribute('aria-expanded', v); }; // điện thoại ngang: danh sách mở ra bên phải
  let dangVao = false; const vaoPhong = async ma => { const t = ten(); if (!t || dangVao) return; dangVao = true; try { await H.vao(t, ma, matToi); } finally { dangVao = false; } }; // bấm liền tay không tạo ra nhiều phòng

  // ---------- phòng chờ ----------
  const may = s => s.bot, seat = () => V && V.you >= 0 ? V.seats[V.you] : null;
  function phong() {
    if (!V || man !== 'phong') return; const n = V.seats.length, M = V.max, lon = V.mode === 'lon', chu = V.host, doc = innerWidth < 900 && innerHeight > innerWidth, ngang = innerHeight <= 520 && !doc, toi = seat(), dong = M > 6;
    document.body.classList.toggle('dong', dong);
    set($('#tp'), BAT('#d8402f', 'tp') + `<div class="bang"><div><span>${V.tai ? 'Trên máy này' : 'Phòng'}</span><b class="big${V.code && V.code.length > 9 ? ' dai' : ''}">${V.tai ? 'Chơi với máy' : esc(V.code)}</b></div>${V.tai ? (chu && n < M ? '<button class="nut" data-a="themng">Thêm người</button>' : '') : '<button class="nut" data-a="moi">Mời bạn</button>'}</div>`);
    const seg = (k, l, v) => `<div class="seg">${l.map(([x, t]) => `<button class="${v === x ? 'on' : ''}" data-a="dat" data-k="${k}" data-v="${x}" aria-pressed="${v === x}" ${chu ? '' : 'disabled'}>${t}</button>`).join('')}</div>`;
    const dem = {}; if (V.nt) V.seats.forEach(s => dem[s.team] = (dem[s.team] || 0) + 1); const vs = Object.values(dem), lech = V.nt && (vs.length < 2 || vs.some(x => x !== vs[0])), du = n >= 2 && !lech, ph = G.estMin(V.mode, n, V.win, V.rounds, V.seats.filter(s => !s.bot).length), vg = V.rounds || G.roundsFor(n), nho = V.tai ? 'Chơi' : 'Phòng';
    set($('#duoi'), `<button class="gon" data-a="mo"><span>${G.MAPS[V.mode].n}, ${G.WINS[V.win].n.toLowerCase()}${V.nt ? `, ${V.nt} đội` : ''}<small>${n} người, khoảng ${ph} phút</small></span>${chu ? '<u>Đổi</u>' : ''}</button>
      ${toi ? `<button class="minh" data-a="mat" data-i="${V.you}"><span class="f">${A.avatar(toi.look, 88)}</span><span class="k"><span class="big o">${esc(toi.name)}</span><span class="nut knn">${toi.sk ? esc(SKILLS[toi.sk].n) : 'Kỹ năng ngẫu nhiên'}</span></span></button>` : `<div class="minh"><span class="k"><span class="big o">Đang xem</span></span></div>`}
      <div class="dat"><div><label>Khu chợ, tới ${M} người</label>${seg('mode', [['nho', 'Chợ Nhỏ'], ['lon', 'Chợ Lớn']], V.mode)}</div><div><label>Cách thắng</label>${seg('win', [['nhieu', 'Nhiều thùng'], ['sinhton', 'Sinh tồn']], V.win)}</div><div><label>Đội</label>${seg('nt', (lon ? [0, 2, 3, 6] : [0, 2, 3]).map(v => [v, v ? v + ' đội' : 'Tự do']), V.nt || 0)}</div>
        <div><label>${lon && V.win === 'nhieu' ? 'Số vòng' : 'Thêm máy'}, khoảng ${ph} phút</label><div class="buoc">${lon && V.win === 'nhieu' ? `<button data-a="vong" data-v="${Math.max(2, vg - 1)}" aria-label="Bớt vòng" ${chu ? '' : 'disabled'}>−</button><b>${vg}</b><button data-a="vong" data-v="${Math.min(20, vg + 1)}" aria-label="Thêm vòng" ${chu ? '' : 'disabled'}>+</button>` : ''}${lech && chu && n < M ? '<button class="chu2" data-a="deu">Cho đều đội</button>' : `<button class="chu2" data-a="day" ${chu && n < M ? '' : 'disabled'}>Đủ ${M}</button>`}</div></div>
        <p class="mota">${esc(G.WINS[V.win].d)}${V.ev === false ? '' : ' Từ vòng 2, mỗi vòng chợ có thêm một luật lạ.'}</p><div class="skc">${A.evIcon('chuong', 24)}<label>Sự kiện chợ</label>${seg('ev', [[1, 'Có'], [0, 'Không']], V.ev === false ? 0 : 1)}</div><button class="nut cam xongd" data-a="mo">Xong</button></div>
      <button class="bd" data-a="bd" ${chu && du ? '' : 'disabled'}>${chu ? 'Bắt đầu' : 'Đợi chủ phòng'}<small>${lech ? 'đội chưa đều' : n < 2 ? 'cần 2 người' : n + ' người'}</small></button>`);
    const w = V.watchers || []; set($('#xemds'), w.length ? `<button class="nut nho" data-a="nguoixem">${w.length} người đang xem</button>` : V.you < 0 ? '<span class="nut nho">Phòng đã đủ chỗ, bạn đang xem</span>' : '');
    // bến chợ: mỗi người một chỗ đứng; đông thì đứng nhiều hàng và nhỏ lại cho vừa
    const c = doc ? (dong ? 6 : 3) : dong ? (ngang ? 15 : 10) : 6, hg = Math.ceil(M / c), W = Math.min(innerWidth - (doc ? 12 : ngang ? 80 : 52), 1340), Hh = $('#duoi').getBoundingClientRect().top - $('#tp').getBoundingClientRect().bottom - (ngang ? 34 : doc ? dong ? 62 : 80 : dong ? 96 : 150), wd = Math.floor(Math.max(24, Math.min(W / c - (dong ? 4 : 10), (Hh / hg - (dong ? ngang ? 16 : 26 : ngang ? 36 : 58)) / 1.19, dong ? 104 : 200)));
    const o = []; for (let i = 0; i < M; i++) {
      const p = V.seats[i], d = p && V.nt ? G.TEAMS[p.team] : null, la = i === V.you, sua = p && (la || (chu && (may(p) || V.tai)) || (chu && V.nt));
      o.push(p ? `<div class="ng${la ? ' toi' : ''}${may(p) ? ' may' : ''}${d ? ' d' : ''}${!p.online ? ' mat' : ''}" style="--d:${-(i * .37 % 2.6).toFixed(2)}s;${d ? `--dc:${d.c};--df:${d.fg}` : ''}">${!V.tai && p.name === V.hostName && !may(p) ? '<span class="chu">Chủ phòng</span>' : ''}<button class="th" ${sua ? `data-a="mat" data-i="${i}" aria-label="Đổi nhân vật của ${esc(p.name)}"` : 'tabindex="-1"'}>${A.full(p.look)}</button><span class="tn"><span>${d || may(p) ? esc(dong && may(p) ? p.name.replace(/^Máy /, '') : p.name) : rkName(p.name, p)}</span>${!p.online ? '<small>Mất kết nối</small>' : may(p) || p.sk ? `<small>${p.sk ? esc(SKILLS[p.sk].n) : 'Máy'}</small>` : ''}</span>${chu && !la ? `<button class="x" data-a="bo" data-i="${i}" aria-label="${may(p) ? 'Bỏ' : 'Mời'} ${esc(p.name)} ra">${NUT.x}</button>` : ''}</div>`
        : chu ? `<button class="ng trong" data-a="them" aria-label="Thêm máy"><span class="th"><i>+</i></span><small>Thêm máy</small></button>` : '<div class="ng trong"><span class="th"></span><small>Trống</small></div>');
    }
    set($('#cau'), `${canh()}<div class="san">${VAN}<div class="hang" style="--c:${c};--w:${wd}px;--g:${dong ? (ngang ? 1 : 4) : doc ? 10 : 6}px">${o.join('')}</div></div><div class="mat2"></div><div class="coc">${'<i></i>'.repeat(doc ? 3 : 7)}</div>${thuyen(doc, ngang || dong && innerHeight < 860)}`);
    if (!$('#chon').hidden) chon();
  }
  // sàn gỗ nằm: ván ngang, càng gần càng dày
  const VAN = (() => { let h = ''; for (let i = 1; i < 8; i++) h += `<path d="M0 ${(100 * (i / 8) ** 1.22).toFixed(1)}H100" stroke-width="2.6"/>`; for (let i = 0; i < 8; i++) { const y = 100 * (i / 8) ** 1.22, y1 = 100 * ((i + 1) / 8) ** 1.22; for (let k = 0; k < 5; k++) h += `<path d="M${(k * 20 + (i * 37 % 19) + 3).toFixed(1)} ${y.toFixed(1)}V${y1.toFixed(1)}" stroke-width="2.2"/>`; } return `<svg class="van" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g stroke="#7a5030" opacity=".62" fill="none">${h.replace(/\/>/g, ' vector-effect="non-scaling-stroke"/>')}</g></svg>`; })();
  let canhK = '', canhH = '';
  function canh() { // bờ chợ: hai lớp sạp, dừa, đèn; kích thước theo --nho
    const W = innerWidth, z = parseFloat(getComputedStyle($('#cau')).getPropertyValue('--nho')) || 1, k0 = W + '|' + z; if (k0 === canhK) return canhH; canhK = k0;
    const o = [], at = (vb, inner, x, b, k, f) => o.push([b, `<svg viewBox="${vb.join(' ')}" style="left:${(x + vb[0] * k * z).toFixed(0)}px;bottom:${(b * z - (vb[1] + vb[3]) * k * z).toFixed(0)}px;width:${(vb[2] * k * z).toFixed(0)}px;height:${(vb[3] * k * z).toFixed(0)}px${f ? ';transform:scaleX(-1)' : ''}" aria-hidden="true">${inner}</svg>`]), L = G.MAPS.nho.STALLS, b = 132 * z, n = Math.ceil(W / b) + 1, x0 = (W - (n - 1) * b) / 2;
    const ten = t => `<text x="0" y="-1.6" text-anchor="middle" font-family="Lalezar" font-size="14.6" fill="#4a2416"${t.length > 8 ? ' textLength="64" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(t)}</text>`;
    for (let i = 0; i < n; i++) {
      const s = L[(i * 7 + 2) % L.length], q = L[(i * 3 + 7) % L.length]; at(A.STALL_VB, A.stall(s[0], s[1], { cr: i % 3 + 1, dead: false }, i % 2) + ten(s[0]), x0 + i * b, 17, 1.05); at(A.STALL_VB, A.stall(q[0], q[1], { cr: 2, dead: false }, (i + 1) % 2) + ten(q[0]), x0 + i * b + b / 2, 124, .95);
      at(A.PALM_VB, A.palm(), x0 + i * b + b / 2, 40 + (i % 3) * 5, .92 + (i % 2) * .14, i % 2); if (i % 2) at(A.LAMP_VB, A.lamp(), x0 + i * b + b * .5 + 30 * z, 12, .9); else at(A.BUSH_VB, A.bush(), x0 + i * b + b * .5 - 24 * z, 24, .9); at(A.PALM_VB, A.palm(), x0 + i * b, 150, .95, (i + 1) % 2); at(A.BUSH_VB, A.bush('#4f9a62', '#ff9aa8'), x0 + i * b + 22 * z, 215, 1);
    }
    o.sort((a, b) => b[0] - a[0]); return canhH = `<div class="bo"><svg class="loi" viewBox="0 0 1200 58" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14Q60 2 130 10T300 8T470 12T640 6T820 13T1000 7T1200 12V58H0Z" fill="#ecd29a"/><path d="M0 14Q60 2 130 10T300 8T470 12T640 6T820 13T1000 7T1200 12" fill="none" stroke="#8fae50" stroke-width="5" vector-effect="non-scaling-stroke"/></svg>${o.map(x => x[1]).join('')}</div>`;
  }
  function thuyen(doc, ngang) { const g = (x, w, f, k) => `<span class="thuyen" style="left:${x};width:${w}px;margin-left:${-w / 2}px${f ? ';transform:scaleX(-1)' : ''}"><svg viewBox="${(k ? A.THUNG_VB : A.GHE_VB).join(' ')}" aria-hidden="true">${k ? A.thung() : A.ghe()}</svg></span>`; return ngang || doc ? '' : g('17%', 178, 0, 0) + g('38%', 92, 1, 1) + g('66%', 92, 0, 1) + g('84%', 178, 1, 0); }

  // ---------- chọn nhân vật, kỹ năng, đội ----------
  function chon() {
    const p = man === 'phong', t = p ? V.seats[chonI] : { look: matToi, sk: '' }; if (!t) return dongChon(); const la = !p || chonI === V.you, khac = p ? V.seats.filter(s => s !== t) : [], dl = new Set(khac.filter(s => !may(s)).map(s => s.look)), dk = k => khac.filter(s => s.sk === k).length >= (V && V.mode === 'lon' ? 2 : 1), k = xemKn ?? t.sk, sua = !p || la || t.bot || V.tai;
    $('#chon').hidden = false; const y = ($('#chon .kn') || {}).scrollTop || 0, y2 = ($('#chon .nv') || {}).scrollTop || 0;
    set($('#chon'), BAT('#1f8f83', 'chon') + `<button class="dongx" data-a="dong">Xong</button><div class="bang"><h2>${la ? 'Nhân vật' : esc(t.name)}</h2>
      ${p && la && !V.tai && !t.acc || p && V.tai && !t.bot ? `<input class="o1" id="doiten" maxlength="16" value="${esc(t.name)}" aria-label="Đổi tên">` : ''}
      ${p && V.tai && !la ? `<div class="seg"><button class="${t.bot ? '' : 'on'}" data-a="ngmay" data-v="0">Người</button><button class="${t.bot ? 'on' : ''}" data-a="ngmay" data-v="1">Máy</button></div>` : ''}
      ${p && V.nt ? `<div class="seg dois">${Array.from({ length: V.nt }, (_, i) => i + 1).map(d => `<button class="${t.team === d ? 'on' : ''}" data-a="doi" data-v="${d}" style="--dc:${G.TEAMS[d].c}"><i></i>${G.TEAMS[d].n}</button>`).join('')}</div>` : ''}
      ${sua ? `<div class="nv">${LK.map(l => `<button class="${l === t.look ? 'on' : ''}" data-a="look" data-v="${l}" ${dl.has(l) ? 'disabled' : ''} aria-label="${esc(G.LOOKS[l].n)}" title="${esc(G.LOOKS[l].n)}">${A.avatar(l, 62)}</button>`).join('')}</div>` : ''}
      ${p && sua ? `<h2 class="k2">Kỹ năng</h2><div class="kn"><button class="${t.sk ? '' : 'on'}" data-a="sk" data-v="">Ngẫu nhiên</button>${SK.map(s => `<button class="${s === t.sk ? 'on' : ''}" data-a="sk" data-v="${s}" ${s !== t.sk && dk(s) ? 'disabled' : ''}>${esc(SKILLS[s].n)}</button>`).join('')}</div><p>${k ? esc(SKILLS[k].d) : 'Vào ván mới biết mình có kỹ năng gì.'}</p>` : ''}</div>`);
    const e = $('#chon .kn'), f = $('#chon .nv'); if (e) e.scrollTop = y; if (f) f.scrollTop = y2;
  }
  const dongChon = () => { luuTen(); $('#chon').hidden = true; $('#chon')._h = ''; chonI = -1; xemKn = null; };
  const luuTen = () => { const e = $('#doiten'); if (!e || man !== 'phong') return; const t = V.seats[chonI], v = e.value.trim(); if (t && v && v !== t.name) sua({ name: v }); };
  const sua = b => H.op('seat', { ...b, ...(chonI === V.you ? {} : { i: chonI }) });

  // ---------- chuyển màn, bố cục ----------
  function hien(k) { // 'sanh' | 'phong' | ''
    if (k === man) return; man = k; $('#sanh').hidden = k !== 'sanh'; $('#phong').hidden = k !== 'phong'; $('#cv').hidden = $('#hit').hidden = k === 'phong'; $('#cv2').hidden = k !== 'phong'; dongChon(); moDs(false); $('#duoi').classList.remove('mo'); $('#hit').style.pointerEvents = k ? 'none' : '';
    if (k === 'phong') { board.stop(); bien.start(); } else { bien.stop(); board.start(); } if (k !== 'phong') { V = null; document.body.classList.remove('dong'); } if (k === 'sanh') { vanMau(); chay(); } else { clearTimeout(LT); S = null; } layout();
  }
  function layout() {
    const w = innerWidth, h = innerHeight, doc = w < 900 && h > w;
    if (man === 'sanh') { $('#ma').placeholder = h <= 520 && !doc ? 'Mã phòng' : 'Có mã phòng? Nhập ở đây'; sanh(); const c = $('#sanh .d').getBoundingClientRect(), t = $('#sanh h1').getBoundingClientRect(); board.resize(doc ? { t: t.bottom + 14, b: h - c.top + 8, l: 0, r: 0 } : { t: 16, b: 26, l: c.right + (h <= 520 ? 10 : 26), r: h <= 520 ? 0 : 18 }, doc); }
    else if (man === 'phong') { bien.setWeather(.22); bien.resize({ t: 0, b: 0, l: 0, r: 0 }); phong(); }
  }
  const ten = () => { const t = $('#ten').value.trim(); if (!t) { toast('Nhập tên của bạn trước đã.'); $('#ten').focus(); return ''; } store.set('cb-name', t); return t; };
  document.addEventListener('click', e => {
    if (!man) return; const b = e.target.closest('[data-a]'); if (!b) { if (!$('#chon').hidden && !e.target.closest('#chon')) dongChon(); if (!e.target.closest('.dat')) $('#duoi').classList.remove('mo'); if (!e.target.closest('#dsp')) moDs(false); return; }
    if (b.closest('#tam,#ket')) return; const d = b.dataset, chu = V && V.host;
    switch (d.a) {
      case 'tao': { const AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let c = ''; for (let k = 0; k < 5; k++) c += AB[Math.floor(Math.random() * AB.length)]; return vaoPhong(c); }
      case 'vao': { const m = G.roomCode($('#ma').value); if (!m) { toast('Nhập mã phòng trước đã.'); return $('#ma').focus(); } return vaoPhong(m); }
      case 'phg': return vaoPhong(d.ma);
      case 'mods': return moDs(!$('#sanh').classList.contains('mods'));
      case 'mat': { const i = man === 'phong' ? +(d.i ?? V.you) : 0; if (!$('#chon').hidden && chonI === i) return dongChon(); luuTen(); chonI = i; xemKn = null; return chon(); }
      case 'dong': return dongChon();
      case 'look': if (man === 'sanh') { matToi = d.v; store.set('cb-mat', d.v); sanh(); return chon(); } if (chonI === V.you) { matToi = d.v; store.set('cb-mat', d.v); } return sua({ look: d.v });
      case 'sk': xemKn = null; return sua({ sk: d.v });
      case 'doi': return sua({ team: +d.v });
      case 'ngmay': return sua({ bot: d.v === '1' });
      case 'them': return H.op('addbot');
      case 'day': return H.op('addbot', { n: V.max });
      case 'deu': return H.op('set', { even: 1 });
      case 'themng': return H.op('themng');
      case 'bo': { const s = V.seats[+d.i]; if (!s) return; if (s.bot || V.tai) return H.op('remove', { i: +d.i }); return H.lam('moira', { i: d.i, n: s.name }); }
      case 'dat': return H.op('set', { [d.k]: d.k === 'nt' || d.k === 'ev' ? +d.v : d.v });
      case 'vong': return H.op('set', { rounds: +d.v });
      case 'mo': if (chu) $('#duoi').classList.toggle('mo'); return;
      case 'bd': return H.op('start');
      default: return H.lam(d.a, d);
    }
  });
  $('#chon').addEventListener('pointerover', e => { const b = e.target.closest('[data-a="sk"]'), p = $('#chon p'); if (b && p && e.pointerType === 'mouse') p.textContent = b.dataset.v ? SKILLS[b.dataset.v].d : 'Vào ván mới biết mình có kỹ năng gì.'; });
  document.addEventListener('keydown', e => { if (!man) return; if (e.key === 'Escape') { dongChon(); moDs(false); $('#duoi').classList.remove('mo'); } if (e.key === 'Enter') { if (e.target.id === 'ma') $('[data-a="vao"]').click(); if (e.target.id === 'doiten') { luuTen(); e.target.blur(); } } });
  $('#ten').addEventListener('change', e => store.set('cb-name', e.target.value.trim()));

  return { hien, layout, dsPhong(r, t) { phg = r; top = t; if (man === 'sanh') { const y = $('#sanh .d').offsetTop; sanh(); if (Math.abs($('#sanh .d').offsetTop - y) > 3) layout(); } }, get top() { return top; }, get man() { return man; }, get matToi() { return matToi; }, phong(v) { V = v; if (man !== 'phong') { hien('phong'); } else phong(); }, sanh: () => man === 'sanh' && (sanh(), layout()) };
}
