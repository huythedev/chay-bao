// Chạy Bão — những thứ mọi màn hình dùng chung: chọn phần tử, kho lưu, tuỳ chọn, tấm bảng, câu báo, bậc rank.
export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const set = (e, h) => { if (e && e._h !== h) { e.innerHTML = h; e._h = h; } };
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } },
};
// tuỳ chọn trên máy này: tudo = tự đổ xí ngầu, tuhet = tự hết lượt khi không còn gì để làm, dh = mức đồ hoạ (-1: tự chọn)
export const TD = { tudo: false, tuhet: true, rung: true, dh: -1, ...(() => { try { return JSON.parse(store.get('cb-td') || '{}'); } catch (e) { return {}; } })() };
export const luuTD = (k, v) => { TD[k] = v; store.set('cb-td', JSON.stringify(TD)); };

// mái bạt sọc phía trên mỗi tấm bảng
export const BAT = (c, id) => `<svg class="bat" aria-hidden="true"><defs><pattern id="bat-${id}" width="56" height="24" patternUnits="userSpaceOnUse"><path d="M1 -3H28V14A13.5 9 0 0 1 1 14Z" fill="${c}" stroke="#33241c" stroke-width="2.6"/><path d="M29 -3H56V14A13.5 9 0 0 1 29 14Z" fill="#fffdf6" stroke="#33241c" stroke-width="2.6"/></pattern></defs><rect width="100%" height="24" fill="url(#bat-${id})"/></svg>`;
export const SAO = '<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M0 -17L5.1 -6L17 -4.7L8.1 3.4L10.6 15L0 9L-10.6 15L-8.1 3.4L-17 -4.7L-5.1 -6Z" fill="#ffd040" stroke="#3a2a20" stroke-width="2.6" stroke-linejoin="round"/></svg>';
const net = (d, f = 'none', w = 2.6) => `<svg viewBox="0 0 24 24" fill="${f}" stroke="#1f2a30" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const NUT = {
  menu: net('<path d="M5 7h14M5 12h14M5 17h14"/>', 'none', 3), ve: net('<path d="M14 5L7 12L14 19"/>', 'none', 3.2), x: net('<path d="M6 6l12 12M18 6L6 18"/>', 'none', 3.2),
  bang: net('<path d="M4 5h16v14H4z" fill="#7fd6c8"/><path d="M4 10h16M10 10v9"/>'), rang: net('<path d="M12 3l2 3 3.6-.6.6 3.6 3 2-3 2-.6 3.6L14 16l-2 3-2-3-3.6.6L5.8 13l-3-2 3-2 .6-3.6L10 6z" fill="#7fd6c8" transform="translate(0 1)"/><circle cx="12" cy="12" r="2.6" fill="#fffdf6"/>', 'none', 2.2),
  cuoi: net('<circle cx="12" cy="12" r="8.6" fill="#ffd35a"/><path d="M9 10h.01M15 10h.01M8.4 14q3.6 3.6 7.2 0"/>'),
};

export function toast(t, ms = 2600) { const e = $('#bao'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, ms); }

// tấm bảng giữa màn hình: { k: khoá, t: tiêu đề, h: nội dung, rong: rộng, dong: hàm gọi khi đóng }
let dang = null;
export function tam(o) {
  const cu = dang; dang = o; const e = $('#tam'), giu = cu && cu.k === o.k ? e.querySelector('.tnd').scrollTop : 0;
  e.hidden = false; e.className = (o.rong ? 'rong' : '') + (o.gon ? ' hep' : ''); if (!cu || cu.k !== o.k) tam.ve = document.activeElement;
  e.innerHTML = `<div class="tamn" role="dialog" aria-modal="true" aria-label="${esc(o.t)}">${BAT(o.mau || '#1f8f83', 'tam')}<div class="bang"><div class="tdau"><h2 class="big">${esc(o.t)}</h2><button class="nut tron2" data-tam="dong" aria-label="Đóng">${NUT.x}</button></div><div class="tnd">${o.h}</div></div></div>`;
  e.querySelector('.tnd').scrollTop = giu; if (!cu || cu.k !== o.k) e.querySelector('[data-tam]').focus({ preventScroll: true });
}
export const tamDang = () => dang && dang.k;
export const tamND = h => { const e = $('#tam .tnd'); if (dang && e && e._h !== h) { const y = e.scrollTop; e.innerHTML = h; e._h = h; e.scrollTop = y; } };
export function dongTam() { if (!dang) return false; const o = dang; dang = null; $('#tam').hidden = true; $('#tam').innerHTML = ''; if (o.dong) o.dong(); if (tam.ve && tam.ve.isConnected) tam.ve.focus({ preventScroll: true }); return true; }
export function hoiLai(t, co = 'Đồng ý', khong = 'Thôi') { // hỏi lại trước việc không quay lại được
  return new Promise(ok => {
    const e = $('#hoi'); e.hidden = false; e.innerHTML = `<div class="bang" role="alertdialog" aria-modal="true"><p>${esc(t)}</p><div class="hang2"><button class="nut" data-h="0">${esc(khong)}</button><button class="nut cam" data-h="1">${esc(co)}</button></div></div>`;
    e.querySelector('[data-h="0"]').focus(); e.onclick = v => { const b = v.target.closest('[data-h]'); if (!b && v.target !== e) return; e.hidden = true; e.innerHTML = ''; ok(!!b && b.dataset.h === '1'); };
  });
}
// thẻ nhỏ bật lên cạnh chỗ vừa bấm
export const closePop = () => { const e = $('#pop'); e.hidden = true; e._k = ''; };
export function pop(k, h, at, cls = '') {
  const e = $('#pop'); if (e._k === k) return closePop(); e.className = 'pop ' + cls; e.innerHTML = h; e._k = k; e.hidden = false; datPop(e, at.getBoundingClientRect());
}
export function datPop(e, r) { const w = e.offsetWidth, h = e.offsetHeight, tren = r.top > innerHeight / 2; e.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)) + 'px'; e.style.top = Math.min(innerHeight - h - 8, Math.max(8, tren ? r.top - h - 12 : r.bottom + 12)) + 'px'; }

export const rung = p => { if (TD.rung && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(p); } catch (e) { } };

export const RANKS = [[2400, '#e0201b', 'Thần Bão'], [2100, '#c25e00', 'Trưởng Chợ'], [1900, '#a21caf', 'Đầu Mối'], [1600, '#2547e0', 'Chủ Sạp'], [1400, '#0a7f79', 'Tiểu Thương'], [1200, '#1f7a29', 'Bán Rong'], [0, '#666', 'Người Đi Chợ']];
export const rankOf = rt => RANKS.find(r => rt >= r[0]);
// tên tô màu theo rank; i = { acc, rt, gm } (ghế có tài khoản)
export const rkName = (n, i) => !i || !i.acc ? esc(n) : !i.gm ? `<b title="Chưa chơi ván xếp hạng nào">${esc(n)}</b>` : `<b style="color:${rankOf(i.rt)[1]}" title="${rankOf(i.rt)[2]}, ${i.rt} điểm, ${i.gm} ván">${esc(n)}</b>`;
