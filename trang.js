// Chạy Bão — các trang phụ mở trong tấm bảng: luật chơi, sổ tay lá, xếp hạng, lịch sử, tài khoản, cài đặt, mời bạn, nhật ký.
import * as G from './game.js';
import * as A from './art.js';
import { $, esc, set, tam, tamDang, tamND, TD, luuTD, RANKS, rankOf, rkName, SAO } from './chung.js';
const { CARDS, SKILLS, SK, TT } = G, LUC = { turn: 'Trong lượt mình', any: 'Bất cứ lúc nào', react: 'Đáp lại người khác' };

// ---------- luật chơi ----------
export function luat() {
  const o = k => `<span class="oo" style="background:${k === 'sap' ? '#fff3d9' : TT[k][2]}"><svg viewBox="-20 -17 40 32">${A.TILE[k] || ''}</svg></span>`, L = ['loc', 'cay', 'mat', 'them', 'bot', 'hoi', 'ngap', 'pha', 'cho', 'cua'];
  tam({ k: 'luat', t: 'Luật chơi', rong: true, h: `<div class="van2">
    <p class="mo1">Bão sắp vào chợ ven biển. Chạy khắp chợ gom thùng hàng trước khi sạp bị cuốn sạch, ai giữ nhiều thùng nhất thì thắng.</p>
    <h3>Một lượt</h3><ol><li>Bốc 1 lá. Giữ tối đa 6 lá.</li><li>Đổ xí ngầu rồi đi đúng số bước, chọn hướng tuỳ ý ở mỗi ngã tư, không quay đầu giữa chừng.</li><li>Dừng trước sạp còn hàng thì lấy 1 thùng. Dừng trước Chợ Đầu Mối thì lấy 1 thùng của sạp bất kỳ.</li><li>Dừng đúng ô có người thì được đá họ sang ô bên cạnh và lấy 1 thùng của họ.</li><li>Dùng thêm lá hoặc kỹ năng nếu muốn, rồi bấm Xong.</li></ol>
    <h3>Các ô</h3><div class="os">${L.map(k => `<div>${o(k)}<span><b>${TT[k][0]}</b><small>${TT[k][1]}</small></span></div>`).join('')}</div>
    <h3>Bão</h3><p>Ai dừng ở Lốc Xoáy thì đổ xí ngầu và bốc bấy nhiêu lá Bão. Sạp ghi trên lá mất hết hàng, ai đứng trước sạp đó mất 1 thùng.</p>
    <h3>Lều Trú Ẩn</h3><p>Bị đưa vào Lều thì mỗi lượt được đổ 2 lần, ra 5 hoặc 6 thì thoát ra Cửa Lều và đi tiếp. Có lá và kỹ năng giúp ra ngay.</p>
    <h3>Đáp lại</h3><p>Có lá dùng được cả trong lượt người khác. Khi có dịp, lá đó tự nhô lên trên tay bạn kèm đồng hồ, không muốn dùng thì bấm Bỏ qua. Ở Chợ Lớn chỉ người bị nhắm tới và vài người đứng gần được hỏi.</p>
    <h3>Sự kiện chợ</h3><p>Từ vòng 2, mỗi vòng có một luật lạ, hết vòng thì thôi. Chủ phòng tắt được ở phòng chờ.</p><div class="os">${Object.entries(G.EVENTS).map(([k, d]) => `<div><span class="oo ev">${A.evIcon(k, 38)}</span><span><b>${d.n}</b><small>${d.d}</small></span></div>`).join('')}</div>
    <h3>Hai cách thắng</h3><p><b>${G.WINS.nhieu.n}.</b> ${G.WINS.nhieu.d}</p><p><b>${G.WINS.sinhton.n}.</b> ${G.WINS.sinhton.d} Vùng viền cam trên bàn là chỗ bão tới ở vòng sau.</p>
    <h3>Hoà</h3><p>Bằng thùng thì đua chung kết: bàn chỉ còn 1 thùng ở một sạp ngẫu nhiên, ai lấy được trước thì thắng.</p>
    <h3>Hai khu chợ</h3><p><b>${G.MAPS.nho.n}</b> cho 2 đến 6 người, khoảng 15 phút. <b>${G.MAPS.lon.n}</b> cho tới 30 người, mỗi lượt 10 giây, số vòng do chủ phòng đặt.</p>
    <div class="hang2"><button class="nut" data-a="st">Xem sổ tay lá và kỹ năng</button></div></div>` });
}

// ---------- sổ tay ----------
let stK = 'la', stT = '';
export function sotay() { stT = ''; tam({ k: 'st', t: 'Sổ tay', rong: true, h: '<div class="bloc"><div class="seg" id="stseg"></div><input class="o1" id="sttim" placeholder="Tìm lá, kỹ năng" aria-label="Tìm" autocomplete="off"></div><div class="stds" id="stds"></div>' }); stVe(); }
function stVe() {
  const t = stT.toLowerCase(), hop = d => !t || (d.n + ' ' + d.d).toLowerCase().includes(t), la = stK === 'la', L = Object.entries(la ? CARDS : SKILLS).filter(([, d]) => hop(d)); if (!$('#stds')) return;
  set($('#stseg'), [['la', `${Object.keys(CARDS).length} lá`], ['kn', `${SK.length} kỹ năng`]].map(([k, x]) => `<button class="${stK === k ? 'on' : ''}" data-tr="stk" data-k="${k}">${x}</button>`).join(''));
  set($('#stds'), ['turn', 'any', 'react'].map(k => { const l = L.filter(([, d]) => d.time === k); return l.length ? `<h3>${LUC[k]}</h3><div class="luoi">${l.map(([i, d]) => `<div class="stl ${k}"><span class="hh">${la ? A.cardArt(i) : SAO}</span><span><b class="big">${esc(d.n)}</b>${d.m ? '<i>Mới</i>' : ''}<small>${esc(d.d)}</small></span></div>`).join('')}</div>` : ''; }).join('') || '<p>Không tìm thấy lá nào như vậy.</p>');
}

// ---------- xếp hạng, lịch sử ----------
export function xephang(top, ME) {
  tam({ k: 'xh', t: 'Xếp hạng', h: `${top.length ? `<div class="khs">${top.map((u, i) => `<div class="kh${ME && u.name === ME.name ? ' me' : ''}"><em class="big">${i + 1}</em><span class="t">${rkName(u.name, { acc: 1, rt: u.rating, gm: u.games })}<small>${rankOf(u.rating)[2]}, ${u.games} ván</small></span><span class="s"><b>${u.rating}</b></span></div>`).join('')}</div>` : '<p>Chưa ai chơi ván xếp hạng.</p>'}
    <p class="nho2">Một ván được tính rank khi có ít nhất 2 người chơi đã đăng nhập. Mỗi ván được cộng 8 điểm tham gia, thua chỉ bị trừ một nửa.</p><h3>Các bậc</h3><div class="bacs">${RANKS.map(r => `<span><b style="color:${r[1]}">${r[2]}</b><small>${r[0] ? 'từ ' + r[0] : 'mới chơi'}</small></span>`).join('')}</div>` });
}
export const LSU = { ds: null, n: 12, minh: false };
export function lichsu(ME) {
  const fmt = t => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }, L0 = LSU.ds, L = L0 && LSU.minh && ME ? L0.filter(h => (h.players || []).some(p => p.name.toLowerCase() === ME.name.toLowerCase())) : L0;
  tam({ k: 'ls', t: 'Lịch sử ván', rong: true, h: `${ME ? `<label class="cong"><input type="checkbox" data-tr="lsminh" ${LSU.minh ? 'checked' : ''}><i></i><span>Chỉ ván có mình</span></label>` : ''}${!L ? '<p>Đang tải…</p>' : !L.length ? `<p>${LSU.minh ? 'Chưa có ván nào có bạn.' : 'Chưa có ván nào được lưu. Ván chơi xong sẽ hiện ở đây để xem lại.'}</p>` : L.slice(0, LSU.n).map(h => {
    const w = h.over && h.over.win != null ? h.over.win : -1, wt = h.over && h.over.team, ps = (h.players || []).map((p, i) => ({ ...p, i })).sort((a, b) => (b.i === w) - (a.i === w) || (h.win === 'sinhton' ? (b.ko ?? 1e6) - (a.ko ?? 1e6) : b.cr - a.cr)), res = h.over ? h.over.tie ? ', hoà' : '' : ', bỏ dở';
    return `<div class="lsd"><div><b>${fmt(h.start)}</b><small>phòng ${esc(h.code)}, ${G.MAPS[h.map] ? G.MAPS[h.map].n : 'Chợ Nhỏ'}${h.win === 'sinhton' ? ', sinh tồn' : ''}, ${h.round || 0} vòng${res}</small><div class="lsn">${ps.slice(0, 8).map(p => `<span class="${(wt ? p.team === wt : p.i === w) ? 'w' : ''}">${A.avatar(A.CH[p.look] ? p.look : 'soc', 28)}${esc(p.name)} <b>${p.cr}</b></span>`).join('')}${ps.length > 8 ? `<span>và ${ps.length - 8} người nữa</span>` : ''}</div></div><button class="nut nho" data-a="xemlai" data-id="${esc(h.id)}">Xem lại</button></div>`;
  }).join('') + (L.length > LSU.n ? '<div class="hang2"><button class="nut" data-tr="lsthem">Xem thêm</button></div>' : '')}` });
}

// ---------- tài khoản ----------
export function taikhoan(ME, loi = '') {
  tam({ k: 'tk', t: ME ? 'Tài khoản' : 'Đăng nhập', gon: true, h: ME ? `<p class="mo1">${rkName(ME.name, { acc: 1, rt: ME.rating, gm: ME.games })}</p><p>${ME.games ? `${rankOf(ME.rating)[2]}, ${ME.rating} điểm. Đã chơi ${ME.games} ván, thắng ${ME.wins}.` : `${ME.rating} điểm, chưa chơi ván xếp hạng nào.`}</p><div class="hang2"><button class="nut" data-a="dangxuat">Đăng xuất</button></div>`
    : `<p>Đăng nhập để được tính rank và tên có màu. Không bắt buộc.</p><form id="tkf"><input class="o1" id="tku" maxlength="16" placeholder="Tên tài khoản" aria-label="Tên tài khoản" autocomplete="username"><input class="o1" id="tkp" type="password" maxlength="200" placeholder="Mật khẩu, ít nhất 6 ký tự" aria-label="Mật khẩu" autocomplete="current-password"><p class="loi" id="tkl" role="alert">${esc(loi)}</p><div class="hang2"><button class="nut" type="button" data-a="dangky">Đăng ký</button><button class="nut cam">Đăng nhập</button></div></form>` });
}

// ---------- cài đặt ----------
export function caidat(SND, pref) {
  const c = (k, t, d, v) => `<label class="cong"><input type="checkbox" data-cd="${k}" ${v ? 'checked' : ''}><i></i><span>${t}${d ? `<small>${d}</small>` : ''}</span></label>`, r = (k, t, v) => `<label class="keo"><span>${t}</span><input type="range" min="0" max="1" step=".05" data-am="${k}" value="${v}"></label>`;
  tam({ k: 'cd', t: 'Cài đặt', h: `<h3>Giúp chơi dễ hơn</h3>${c('tuhet', 'Tự hết lượt', 'Khi không còn lá hay kỹ năng nào dùng được.', TD.tuhet)}${c('tudo', 'Tự đổ xí ngầu', 'Đổ luôn sau 1,5 giây nếu bạn chưa chọn lá.', TD.tudo)}
    ${pref ? `${c('p:hoikn', 'Hỏi khi kỹ năng đáp lại được', '', !pref.muteSk)}${c('p:auto', 'Bỏ qua mọi lần đáp lại', 'Không hỏi bạn khi người khác ra tay.', pref.auto)}` : ''}
    <h3>Âm thanh</h3>${c('a:music', 'Nhạc nền', '', SND.chinh('music'))}${r('mv', 'To nhỏ', SND.chinh('mv'))}${c('a:sfx', 'Tiếng trong ván', '', SND.chinh('sfx'))}${r('sv', 'To nhỏ', SND.chinh('sv'))}${navigator.vibrate ? c('rung', 'Rung khi tới lượt hoặc bị nhắm tới', '', TD.rung) : ''}
    <h3>Hình ảnh</h3><div class="seg">${[[-1, 'Tự chọn'], [2, 'Cao'], [1, 'Vừa'], [0, 'Nhẹ']].map(([v, t]) => `<button class="${TD.dh === v ? 'on' : ''}" data-tr="dh" data-v="${v}">${t}</button>`).join('')}</div><p class="nho2">Máy nóng hoặc giật thì chọn Nhẹ.</p>
    <div class="hang2"><button class="nut nho" data-a="nhaclai">Xem lại các lời nhắc ván đầu</button></div>` });
}

// ---------- mời bạn, người xem, nhật ký ----------
export function moi(V) {
  const L = V.addrs || [];
  tam({ k: 'moi', t: 'Mời bạn vào phòng', h: `<p class="mp big">${esc(V.code)}</p>${L.map(a => `<div class="lk"><span><b>${a.funnel ? 'Gửi được cho mọi người' : a.ts ? 'Cho máy có Tailscale' : 'Cho máy cùng wifi'}</b><code>${esc(a.url)}/#${esc(V.code)}</code></span><button class="nut nho${a.funnel ? ' cam' : ''}" data-a="chep" data-t="${esc(a.url)}/#${esc(V.code)}">Chép link</button></div>`).join('') || '<p>Không tìm thấy địa chỉ mạng của máy này.</p>'}
    <p class="nho2">Bạn bè mở link, nhập tên rồi vào phòng. Vào giữa ván thì được xem. Mất kết nối thì vào lại đúng tên cũ để lấy lại chỗ.</p>` });
}
export function nguoixem(V) {
  const w = V.watchers || [], ghe = (V.seats || []).map((s, i) => ({ s, i })).filter(({ s, i }) => i !== V.you && (s.bot || !s.online)).slice(0, 12);
  tam({ k: 'nx', t: `${w.length} người đang xem`, h: w.map(x => `<div class="nx"><div class="hang3"><b>${esc(x.name)}</b>${V.host ? `<button class="nut nho" data-a="moixem" data-wid="${esc(x.wid)}" data-n="${esc(x.name)}">Mời ra</button>` : ''}</div>${V.host && ghe.length ? `<div class="gh"><small>Cho ${esc(x.name)} vào thay:</small>${ghe.map(({ s, i }) => `<button class="nut nho" data-a="nhuongghe" data-i="${i}" data-wid="${esc(x.wid)}">${esc(s.name)}</button>`).join('')}</div>` : ''}</div>`).join('') + (V.host && !ghe.length ? '<p class="nho2">Không còn ghế máy nào để nhường. Thêm máy trước khi bắt đầu ván sau.</p>' : '') || '<p>Không có ai đang xem.</p>' });
}
export function nhatky(S, ten, day) {
  const L = day || S.log;
  tam({ k: 'nk', t: 'Nhật ký ván', rong: true, h: `<ul class="nk">${L.map(m => `<li class="${/^Sang vòng/.test(m) ? 'vg' : /^Lượt của/.test(m) ? 'lt' : ''}${ten && m.includes(ten) ? ' me' : ''}">${esc(m)}</li>`).join('')}</ul>` });
}

export function noiTrang(VAN, ME) { // các nút chỉ đổi chính tấm bảng đang mở
  document.addEventListener('click', e => { const b = e.target.closest('[data-tr]'); if (!b || b.tagName === 'INPUT') return; const d = b.dataset; if (d.tr === 'stk') { stK = d.k; stVe(); } if (d.tr === 'lsthem') { LSU.n += 20; lichsu(ME()); } if (d.tr === 'dh') { luuTD('dh', +d.v); VAN.board.quality(+d.v < 0 ? 2 : +d.v, +d.v < 0); b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); } });
  document.addEventListener('change', e => { if (e.target.dataset.tr === 'lsminh') { LSU.minh = e.target.checked; lichsu(ME()); } });
  document.addEventListener('input', e => { if (e.target.id === 'sttim') { stT = e.target.value.trim(); stVe(); } });
}
