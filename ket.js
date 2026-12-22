// Chạy Bão — màn kết ván: bục ba người đứng đầu với chồng thùng thật, danh hiệu, điểm rank, bảng thống kê.
import * as G from './game.js';
import * as A from './art.js';
import { esc, BAT, rkName, rankOf } from './chung.js';

const ROWS = [['take', 'Thùng lấy ở sạp'], ['stole', 'Thùng cướp được'], ['found', 'Thùng nhặt được'], ['lost', 'Thùng bị mất'], ['top', 'Nhiều thùng nhất'], ['kick', 'Lần đá người'], ['cards', 'Lá đã dùng'], ['skills', 'Kỹ năng đã dùng'], ['drawn', 'Lá bốc được'], ['steps', 'Ô đã đi'], ['rolls', 'Lần đổ xí ngầu'], ['avg', 'Xí ngầu trung bình'], ['six', 'Lần ra 6'], ['shelter', 'Lần vào Lều'], ['loc', 'Lần vào Lốc Xoáy'], ['ferry', 'Lần đi phà'], ['trap', 'Người giẫm sầu riêng của mình'], ['trapped', 'Lần giẫm sầu riêng'], ['boom', 'Lần pháo nổ trên tay'], ['ram', 'Lần húc người'], ['ott', 'Lần thắng oẳn tù tì']];
const HIEU = [['take', 'Vua gom hàng', 'crate'], ['stole', 'Tay cướp hàng', 'stole'], ['jack', 'Trúng độc đắc', 'veso'], ['ott', 'Thánh oẳn tù tì', 'oantuti'], ['trap', 'Trùm đặt bẫy', 'saurieng'], ['ram', 'Xe ủi', 'pho'], ['boom', 'Ôm pháo', 'phao'], ['kick', 'Chân đá cừ', 'giay'], ['avg', 'Hên nhất', 'xivang'], ['steps', 'Chạy nhiều nhất', 'bam'], ['trapped', 'Mắt để trên trời', 'voichuoi'], ['shelter', 'Khách quen của Lều', 'giayra'], ['cards', 'Mê bài', 'qua'], ['lost', 'Xui tận mạng', 'voirong']];
const stv = (q, k) => { const t = q.ss || {}; return k === 'avg' ? (t.rolls ? t.dsum / t.rolls : 0) : t[k] || 0; }, fmt = (k, v) => k === 'avg' ? (v ? v.toFixed(1).replace('.', ',') : '–') : v;

const thung = (S, q) => S.over && S.over.final ? q.pre || 0 : q.cr; // vào chung kết thì tính theo số thùng gom được trước đó
export function xepHang(S) { // người thắng, rồi theo thùng; Sinh tồn thì theo thứ tự trụ được
  const w = S.over ? S.over.win : -1, surv = S.z || (S.over && S.over.surv), at = q => q.out ? S.outs ? S.outs.indexOf(q.i) : -1 : 1e6;
  return [...S.players].sort((a, b) => (b.i === w) - (a.i === w) || (S.teams && S.over && S.over.team ? (b.team === S.over.team) - (a.team === S.over.team) : 0) || (surv ? at(b) - at(a) : 0) || thung(S, b) - thung(S, a) || stv(b, 'take') - stv(a, 'take'));
}
function danhHieu(ps) { // mỗi người tối đa một danh hiệu, việc nổi bật nhất trước
  const co = new Set(), o = [];
  for (const [k, t, h] of HIEU) {
    const pool = (k === 'avg' ? ps.filter(q => stv(q, 'rolls') >= 3) : ps), mx = Math.max(0, ...pool.map(q => stv(q, k))); if (!mx || (k === 'avg' && pool.length < 2)) continue;
    const q = pool.filter(q => stv(q, k) === mx).find(q => !co.has(q.i)); if (!q) continue; co.add(q.i); o.push([q, t, h, fmt(k, mx), (ROWS.find(r => r[0] === k) || [0, 'Lần trúng độc đắc'])[1]]); if (o.length >= Math.min(6, ps.length)) break;
  }
  return o;
}
const chong = n => { const k = Math.min(n, 6); let s = ''; for (let i = 0; i < k; i++) s += A.crate(i % 2 ? 1.2 : -.6, -i * 13, 1); return `<svg class="chong" viewBox="-14 ${-20 - Math.max(0, k - 1) * 13} 28 ${24 + Math.max(0, k - 1) * 13}" style="height:${(24 + Math.max(0, k - 1) * 13) * 1.15}px" aria-hidden="true">${s}</svg>`; };

export function ketHTML(V, ME, chu) {
  const S = V.S; if (!S || !S.over) return ''; const o = S.over, ps = xepHang(S), info = q => V.seats && V.seats[q.oi], me = V.pi, mode = V.mode0, w = S.players[o.win];
  const nut = `<div class="hang2">${chu && o.tie ? '<button class="nut cam" data-act="final">Đua chung kết</button>' : ''}${chu && !o.tie && mode !== 'replay' ? `<button class="nut cam" data-act="again">${mode === 'net' ? 'Về phòng chờ' : 'Ván mới'}</button>` : ''}${chu && o.tie && mode !== 'replay' ? `<button class="nut" data-act="again">${mode === 'net' ? 'Về phòng chờ' : 'Ván mới'}</button>` : ''}<button class="nut" data-act="dongket">Xem lại bàn</button></div>${!chu ? '<p class="nho2">Chờ chủ phòng chọn bước tiếp theo.</p>' : ''}`;
  if (o.tie) return `<div class="kn1">${BAT('#e0a21a', 'ket')}<div class="bang"><h2 class="big">Hoà ${o.mx || ''} thùng</h2><div class="hoa">${o.tie.map(i => `<span>${A.full(S.players[i].look)}<b>${esc(S.players[i].name)}</b></span>`).join('')}</div><p>Bàn chỉ còn đúng 1 thùng. Ai lấy được trước thì thắng ngay.</p>${nut}</div></div>`;
  const td = o.team ? `${G.teamName(o.team)} thắng!` : `${esc(w.name)} thắng!`, phu = o.surv ? 'Trụ lại tới cuối cùng giữa cơn bão.' : o.final ? 'Lấy được thùng cuối cùng ở vòng chung kết.' : o.team ? `Cả đội gom được ${o.mx} thùng.` : S.rounds && S.st.some(s => !s.dead && s.cr > 0) ? `Gom được ${w.cr} thùng sau ${S.round} vòng.` : `Gom được ${w.cr} thùng trước khi bão cuốn sạch chợ.`;
  const buc = [ps[1], ps[0], ps[2]].map((q, i) => q ? `<div class="buc b${[2, 1, 3][i]}"><div class="nv1">${chong(thung(S, q))}<span class="th">${A.full(q.look)}</span></div><b>${rkName(q.name, info(q))}</b><i class="big">${[2, 1, 3][i]}</i></div>` : '').join('');
  const mn = S.t0 && S.t1 ? Math.max(1, Math.round((S.t1 - S.t0) / 60000)) : 0, meta = [`${S.round} vòng`, mn ? (mn >= 60 ? `${Math.floor(mn / 60)} giờ ${mn % 60} phút` : `${mn} phút`) : '', S.swept ? `bão cuốn mất ${S.swept} thùng` : ''].filter(Boolean).join(', ');
  const dh = ps.some(q => q.ss) ? danhHieu(ps) : [];
  const hang = ps.map((q, i) => `<div class="kh${q.i === me ? ' me' : ''}"${S.teams ? ` style="--dc:${G.TEAMS[q.team].c}"` : ''}><em class="big">${i + 1}</em><span class="mat">${A.avatar(q.look, 34)}</span><span class="t">${rkName(q.name, info(q))}</span><span class="s">${S.z && q.out ? `<small>bị loại thứ ${S.outs.indexOf(q.i) + 1}</small>` : `${A.ICO.crate}<b>${thung(S, q)}</b>`}</span></div>`).join('');
  let rk = ''; if (S.rated && S.rated.length) rk = `<h3>Điểm rank</h3><div class="rk">${S.rated.map(x => { const d = x.nw - x.old, a = rankOf(x.old), b = rankOf(x.nw); return `<div><span>${rkName(x.name, { acc: 1, rt: x.nw, gm: x.games })}${x.games > 1 && a !== b ? ` <small>${d > 0 ? 'lên' : 'xuống'} ${b[2]}</small>` : ''}</span><span>${x.old} → <b>${x.nw}</b> <b class="${d >= 0 ? 'tang' : 'giam'}">${d >= 0 ? '+' : '−'}${Math.abs(d)}</b></span></div>`; }).join('')}</div>`; else if (mode === 'net') rk = '<p class="nho2">Ván này không tính rank, vì cần ít nhất 2 người chơi đã đăng nhập.</p>';
  const cot = ps.slice(0, 30), rows = ROWS.filter(([k]) => cot.some(q => stv(q, k) > 0));
  const bang = rows.length ? `<details class="tk"><summary>Bảng thống kê đầy đủ</summary><div class="cuon"><table><thead><tr><th></th>${cot.map(q => `<th scope="col">${A.avatar(q.look, 30)}<span>${esc(q.name)}</span></th>`).join('')}</tr></thead><tbody>${rows.map(([k, t]) => { const mx = Math.max(...cot.map(q => stv(q, k))); return `<tr><th scope="row">${t}</th>${cot.map(q => { const v = stv(q, k); return `<td class="${v && v === mx ? 'nhat' : ''}">${fmt(k, v)}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div></details>` : '';
  return `<div class="kn1">${BAT(o.team ? G.TEAMS[o.team].c : '#e0a21a', 'ket')}<div class="bang"><h2 class="big">${td}</h2><p>${phu} <small>${meta}.</small></p><div class="bucs">${buc}</div>
    ${nut}${dh.length ? `<h3>Danh hiệu</h3><div class="dh">${dh.map(([q, t, h, v, d]) => `<div title="${esc(d)}: ${v}"><span class="hh">${h === 'crate' ? `<svg viewBox="-13 -19 26 23">${A.crate()}</svg>` : h === 'stole' ? A.cardArt('gianh') : A.cardArt(h)}</span><span><b class="big">${t}</b><small>${esc(q.name)}, ${v}</small></span></div>`).join('')}</div>` : ''}
    <h3>Xếp hạng</h3><div class="khs">${hang}</div>${rk}${bang}</div></div>`;
}
