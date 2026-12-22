// Chạy Bão — hình vẽ. Mọi hình là mã SVG (không có file ảnh); board.js nướng sẵn thành bitmap để vẽ lên canvas,
// giao diện thì nhúng thẳng SVG. Gốc toạ độ của nhân vật và đồ vật là ĐIỂM CHẠM ĐẤT (0,0), y âm là lên cao.

export const INK = '#3a2a20';
const S = (w = 1.7, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const hex = c => (c.length === 4 ? [1, 2, 3].map(i => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const dk = (c, t = .25) => mix(c, '#2a1b33', t), lt = (c, t = .35) => mix(c, '#fff8ea', t);

// ---------- nhân vật ----------
// fur: lông/da, sub: bụng + mõm, cloth: áo; ear / face / hat / tail / wear: kiểu từng phần
export const CH = {
  gio: { fur: '#6cc283', sub: '#dff5cf', cloth: '#fdf6e4', trim: '#2f9e57', ear: 'none', face: 'smile', hat: 'mam', tail: '', wear: 'baba' },
  soc: { fur: '#ee9433', sub: '#ffe3bd', cloth: '#3f7f5a', trim: '#f7d774', ear: 'tuft', face: 'nut', hat: '', tail: 'soc', wear: 'yem' },
  meo: { fur: '#a97fd8', sub: '#f1e6ff', cloth: '#f2b84b', trim: '#8a4fd0', ear: 'tri', face: 'cat', hat: 'no', tail: 'cat', wear: 'baba' },
  rua: { fur: '#5cc0ae', sub: '#e4f7ea', cloth: '#0f7f7b', trim: '#d9b45b', ear: 'none', face: 'glass', hat: 'taibeo', tail: 'mai', wear: 'soc' },
  cu: { fur: '#4d7fdc', sub: '#dbe6ff', cloth: '#274b9b', trim: '#f2a516', ear: 'owl', face: 'owl', hat: '', tail: '', wear: 'khoac' },
  gau: { fur: '#c9604a', sub: '#f6cfae', cloth: '#3d4f63', trim: '#f0e2c4', ear: 'round', face: 'snout', hat: 'ran', tail: '', wear: 'yem' },
  trau: { fur: '#6f7684', sub: '#b9bdc6', cloth: '#7a4f32', trim: '#e9d7a8', ear: 'horn', face: 'big', hat: 'non', tail: 'cat', wear: 'baba' },
  vit: { fur: '#fff3cf', sub: '#ffffff', cloth: '#ffc531', trim: '#d98c00', ear: 'none', face: 'duck', hat: 'mua', tail: '', wear: 'mua' },
  heo: { fur: '#f7a9b0', sub: '#ffd3d3', cloth: '#4a8fc4', trim: '#fff', ear: 'flop', face: 'pig', hat: '', tail: '', wear: 'soc' },
  ech: { fur: '#8cbf3f', sub: '#eef6c8', cloth: '#e2703a', trim: '#fff3d0', ear: 'frog', face: 'wide', hat: '', tail: '', wear: 'phao' },
  cao: { fur: '#e8703a', sub: '#fff1df', cloth: '#5a3a63', trim: '#f4c95d', ear: 'tri', face: 'fox', hat: 'ran', tail: 'fox', wear: 'khoac' },
  tho: { fur: '#f3ebe4', sub: '#ffffff', cloth: '#dd5f7c', trim: '#fff', ear: 'long', face: 'nut', hat: '', tail: '', wear: 'yem' },
  ga: { fur: '#fff2dc', sub: '#ffe0b0', cloth: '#c8432f', trim: '#ffd35a', ear: 'none', face: 'beak', hat: 'mao', tail: 'ga', wear: 'baba' },
  khi: { fur: '#8a5a3c', sub: '#f3cfa4', cloth: '#ffc531', trim: '#c8432f', ear: 'side', face: 'monkey', hat: '', tail: 'cat', wear: 'phao' },
  chuot: { fur: '#a9b0bd', sub: '#eceff4', cloth: '#e0607e', trim: '#fff0c8', ear: 'disc', face: 'mouse', hat: '', tail: 'day', wear: 'yem' },
  ho: { fur: '#f2952e', sub: '#fff3dc', cloth: '#2f4858', trim: '#ffd35a', ear: 'round', face: 'tiger', hat: '', tail: 'cat', wear: 'khoac' },
  truc: { fur: '#fbfaf4', sub: '#ffffff', cloth: '#4f8f4a', trim: '#e9f5c8', ear: 'ink', face: 'panda', hat: '', tail: '', wear: 'baba' },
  haicau: { fur: '#7f93ab', sub: '#e6edf4', cloth: '#e2553a', trim: '#ffffff', ear: 'none', face: 'seal', hat: 'thuythu', tail: '', wear: 'soc' },
  cua: { fur: '#e6503a', sub: '#ffc9a8', cloth: '#2f7fa8', trim: '#ffe6a8', ear: 'stalk', face: 'crab', hat: '', tail: '', wear: 'phao' },
  muc: { fur: '#c06fc4', sub: '#f6d9f4', cloth: '#5a3f99', trim: '#ffd35a', ear: 'fin', face: 'smile', hat: '', tail: '', wear: 'mua' },
  rong: { fur: '#2f9f7a', sub: '#ffe9a8', cloth: '#c8332f', trim: '#ffd040', ear: 'antler', face: 'dragon', hat: '', tail: 'rong', wear: 'khoac' },
  nhim: { fur: '#e3b98c', sub: '#fff0da', cloth: '#6b8f3a', trim: '#fff6da', ear: 'spike', face: 'mouse', hat: '', tail: '', wear: 'yem' },
  raica: { fur: '#8d6547', sub: '#f0d9b8', cloth: '#1f8f83', trim: '#ffe0a0', ear: 'round', face: 'seal', hat: '', tail: 'day', wear: 'soc' },
  de: { fur: '#efe6d4', sub: '#ffffff', cloth: '#6f5a9e', trim: '#ffd9e4', ear: 'goat', face: 'goat', hat: '', tail: '', wear: 'baba' },
  cho: { fur: '#d99a54', sub: '#fff3df', cloth: '#d8402f', trim: '#ffe9b0', ear: 'flop', face: 'dog', hat: '', tail: 'cat', wear: 'yem' },
  canhcut: { fur: '#35456b', sub: '#ffffff', cloth: '#f2b134', trim: '#c8432f', ear: 'none', face: 'penguin', hat: 'len', tail: '', wear: 'khoac' },
  voi: { fur: '#9aa7bf', sub: '#d9e0ec', cloth: '#c2496b', trim: '#ffd35a', ear: 'big', face: 'trunk', hat: '', tail: '', wear: 'baba' },
  bo: { fur: '#fdfbf5', sub: '#f8c7bd', cloth: '#3f7fc4', trim: '#fff3d0', ear: 'horn', face: 'cow', hat: '', tail: 'day', wear: 'yem' },
  sutu: { fur: '#f3b85a', sub: '#fff0d0', cloth: '#7a3f8f', trim: '#ffd35a', ear: 'mane', face: 'snout', hat: '', tail: 'day', wear: 'khoac' },
  doi: { fur: '#6a5a8a', sub: '#d9cdf0', cloth: '#2a2f4a', trim: '#ff7a3d', ear: 'bat', face: 'bat', hat: '', tail: '', wear: 'mua' },
};
const chOf = k => CH[k] || CH.gio;
const both = f => f(-1) + f(1);

export function head(k) {
  const L = chOf(k), f = L.fur, fs = dk(f, .2);
  let back = '', face = '', top = '';
  const side = (s, inner) => `<g transform="scale(${s},1)">${inner}</g>`;
  switch (L.ear) {
    case 'tri': back = both(s => side(s, `<path d="M4 -11.5Q10 -21 16.2 -24.5Q19.5 -13 16 -3.5Z" fill="${f}" ${S()}/><path d="M9 -12Q12.5 -18 15 -20Q16.6 -13 14.6 -7.5Z" fill="#ffb7ae"/>`)); break;
    case 'tuft': back = both(s => side(s, `<path d="M6 -12Q9 -22 14.5 -27Q18 -16 15.5 -5Z" fill="${f}" ${S()}/><path d="M9.6 -13Q11.6 -19 14 -22Q15.6 -14 14 -8.5Z" fill="${L.sub}"/>`)); break;
    case 'round': back = both(s => `<circle cx="${s * 12.6}" cy="-12.4" r="6.6" fill="${f}" ${S()}/><circle cx="${s * 12.6}" cy="-12.4" r="3.3" fill="${L.sub}"/>`); break;
    case 'owl': back = both(s => side(s, `<path d="M3 -13Q11 -16 16.5 -24.5Q19.5 -13 15.5 -4Z" fill="${dk(f, .12)}" ${S()}/>`)); break;
    case 'long': back = both(s => side(s, `<path d="M3.2 -12C1.5 -24 4 -36 9 -36C14 -36 15 -23 12 -10Z" fill="${f}" ${S()}/><path d="M6 -14C5 -24 6.6 -31 9 -31C11.4 -31 11.8 -22 10 -13Z" fill="#ffb7c0"/>`)); break;
    case 'flop': back = both(s => side(s, `<path d="M5 -13Q12 -23 17.5 -18.5Q20 -12 13 -5Z" fill="${dk(f, .1)}" ${S()}/>`)); break;
    case 'horn': back = both(s => side(s, `<path d="M9 -9C17 -9 24 -13 24.5 -21C17 -19.5 11 -18 6 -13.5Z" fill="#efe3c6" ${S()}/><path d="M13 -4Q22 -7 23.5 -2Q19 3 13 1.5Z" fill="${fs}" ${S()}/>`)); break;
    case 'side': back = both(s => `<circle cx="${s * 18}" cy="-1" r="6" fill="${f}" ${S()}/><circle cx="${s * 18}" cy="-1" r="3.2" fill="${L.sub}"/>`); break;
    case 'disc': back = both(s => `<circle cx="${s * 14}" cy="-14" r="9.6" fill="${f}" ${S()}/><circle cx="${s * 14}" cy="-13.6" r="5.8" fill="#ffb7c0"/>`); break;
    case 'ink': back = both(s => `<circle cx="${s * 12.6}" cy="-13" r="6.8" fill="#3b3640" ${S()}/>`); break;
    case 'stalk': back = both(s => `<path d="M${s * 7} -13V-22" ${S(4.6)}/><path d="M${s * 7} -13V-22" ${S(2.2, f)}/>`) + both(s => side(s, `<path d="M17 2Q26 -2 27 -11Q31 -5 29 1Q32 -4 34 -7Q36 6 24 9Q19 10 16 7Z" fill="${f}" ${S()}/>`)); break;
    case 'fin': back = `<path d="M0 -36Q15 -26 15 -8H-15Q-15 -26 0 -36Z" fill="${dk(f, .1)}" ${S()}/>` + both(s => side(s, `<path d="M12 -18Q22 -22 24 -13Q19 -10 13 -10Z" fill="${f}" ${S()}/>`)); break;
    case 'antler': back = both(s => side(s, `<path d="M7 -12L12 -27M10 -21L17 -25M11.4 -25L8 -31" fill="none" ${S(5)}/><path d="M7 -12L12 -27M10 -21L17 -25M11.4 -25L8 -31" fill="none" ${S(2.4, '#f4d58a')}/><path d="M14 -6L25 -11L22 -4L27 0L18 3Z" fill="#ffd040" ${S(1.4)}/>`)); break;
    case 'spike': back = `<path d="M-20 9L-27 5L-21 0L-28 -7L-19.6 -9L-23 -18L-13.6 -16.6L-13 -26L-5 -20.6L0 -29L5 -20.6L13 -26L13.6 -16.6L23 -18L19.6 -9L28 -7L21 0L27 5L20 9Z" fill="#6b4a38" ${S()}/>` + both(s => `<circle cx="${s * 12}" cy="-10.6" r="4" fill="${f}" ${S(1.4)}/>`); break;
    case 'goat': back = both(s => side(s, `<path d="M5 -13C6 -24 14 -28 20 -25C15 -23 13 -18 12.4 -11Z" fill="#cdb98a" ${S()}/><path d="M8 -17l5 -1.6M10 -21l4.6 .2" ${S(1.1)}/><path d="M14 -5Q23 -7 25.4 -1Q20 3 14 1Z" fill="${fs}" ${S()}/>`)); break;
    case 'big': back = both(s => side(s, `<path d="M11 -13Q29 -22 31 -5Q31 10 20 11Q14 9 13 2Z" fill="${dk(f, .08)}" ${S()}/><path d="M16 -9Q26 -13 27 -3Q26 6 19.6 6.6Z" fill="#f3b9c4" opacity=".85"/>`)); break;
    case 'mane': back = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * Math.PI * 2; return `<circle cx="${(Math.cos(a) * 18.6).toFixed(1)}" cy="${(Math.sin(a) * 15.6 - 1).toFixed(1)}" r="7.4" fill="#a85a26" ${S()}/>`; }).join('') + both(s => `<circle cx="${s * 11.6}" cy="-13.4" r="4.8" fill="${f}" ${S(1.5)}/>`); break;
    case 'bat': back = both(s => side(s, `<path d="M3.4 -12Q6 -26 17 -33Q22 -18 16.4 -4Z" fill="${f}" ${S()}/><path d="M8 -13Q10 -22 15.6 -26Q18 -16 14.6 -8Z" fill="#e59ab4"/>`)); break;
    case 'frog': back = both(s => `<circle cx="${s * 8.2}" cy="-13.4" r="6.6" fill="${f}" ${S()}/>`); break;
  }
  // khối đầu + bóng + ánh sáng
  const base = `<path d="M0 -15.6C10.6 -15.6 18 -8.6 18 .8C18 10 10.8 14.6 0 14.6C-10.8 14.6 -18 10 -18 .8C-18 -8.6 -10.6 -15.6 0 -15.6Z" fill="${f}" ${S()}/>
<path d="M17.1 -2.5C17.6 9.6 10.6 13.7 0 13.7C-6.5 13.7 -11.6 12 -14.6 8.6C-3 13 12.6 10.5 14 -8Q16.6 -5.6 17.1 -2.5Z" fill="#40203a" opacity=".13"/>
<path d="M-12.4 -6.4Q-9.2 -11.7 -2.8 -12.8" stroke="#fff" stroke-opacity=".6" stroke-width="2.7" fill="none" stroke-linecap="round"/>`;
  const eye = (x, y, rx = 2.7, ry = 3.6) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#2a1c22"/><circle cx="${x - .9}" cy="${y - 1.4}" r="1.15" fill="#fff"/><circle cx="${x + .9}" cy="${y + 1.3}" r=".6" fill="#fff" opacity=".75"/>`;
  const eyes = both(s => eye(s * 6.5, .4));
  const cheek = both(s => `<ellipse cx="${s * 11.4}" cy="6.3" rx="2.9" ry="1.8" fill="#ff6f6f" opacity=".42"/>`);
  const mouth = (y, w = 3) => `<path d="M${-w} ${y}Q0 ${y + 3.4} ${w} ${y}" fill="none" ${S(1.5)}/>`;
  switch (L.face) {
    case 'smile': face = eyes + cheek + mouth(6.6, 3.4); break;
    case 'nut': face = `<ellipse cx="0" cy="7.4" rx="7.6" ry="5.4" fill="${L.sub}"/>` + eyes + cheek + `<path d="M-2 4.4h4l-2 2.3Z" fill="#7a3b34" ${S(1)}/><path d="M0 6.6v1.2M-3 8.4Q-1.4 9.8 0 7.8Q1.4 9.8 3 8.4" fill="none" ${S(1.3)}/><path d="M-1.6 9.2h3.2v2.6h-3.2Z" fill="#fff" ${S(.9)}/>`; break;
    case 'cat': face = `<ellipse cx="0" cy="7.2" rx="6.8" ry="4.6" fill="${L.sub}"/>` + eyes + cheek + `<path d="M-1.9 4.6h3.8l-1.9 2.1Z" fill="#e8668a"/><path d="M-3.4 8.2Q-1.6 9.8 0 7.4Q1.6 9.8 3.4 8.2" fill="none" ${S(1.3)}/><path d="M-13.4 3.8l-6.4 -1.6M-13.4 6.4l-6.6 .8M13.4 3.8l6.4 -1.6M13.4 6.4l6.6 .8" ${S(1)}/><path d="M-3.4 -14.6v4M0 -15v5M3.4 -14.6v4" ${S(1.5, dk(f, .35))}/>`; break;
    case 'glass': face = `<ellipse cx="0" cy="8" rx="7" ry="4.6" fill="${L.sub}"/>` + both(s => eye(s * 6.5, .6, 2.2, 2.8)) + cheek + both(s => `<circle cx="${s * 6.5}" cy=".6" r="5.4" fill="#fff" fill-opacity=".28" ${S(1.6)}/>`) + `<path d="M-1.2 .2h2.4" ${S(1.6)}/>` + mouth(7.6, 2.8); break;
    case 'owl': face = both(s => `<circle cx="${s * 6.6}" cy="-.6" r="7.3" fill="${L.sub}" ${S(1.3)}/>`) + both(s => eye(s * 6.2, -.4, 3.3, 4)) + `<path d="M-3 4.4Q0 2.4 3 4.4Q2 9 0 10.4Q-2 9 -3 4.4Z" fill="#f5a623" ${S(1.3)}/>`; break;
    case 'snout': face = `<ellipse cx="0" cy="7.4" rx="8.2" ry="6" fill="${L.sub}"/>` + eyes + cheek + `<ellipse cx="0" cy="4.7" rx="3.2" ry="2.2" fill="#35201f"/><path d="M0 6.8v1.6" ${S(1.4)}/>` + mouth(8.4, 2.8); break;
    case 'big': face = `<ellipse cx="0" cy="8.6" rx="11.4" ry="6.6" fill="${L.sub}" ${S(1.4)}/>` + both(s => eye(s * 7, -2)) + both(s => `<ellipse cx="${s * 4.4}" cy="7.2" rx="1.6" ry="2.1" fill="#4a3f48"/>`) + `<path d="M-3 12.2Q0 13.6 3 12.2" fill="none" ${S(1.4)}/>`; break;
    case 'duck': face = both(s => eye(s * 7, -.8)) + cheek + `<path d="M-8.4 5.2Q0 .8 8.4 5.2Q9.6 9 5 10.2Q0 11.4 -5 10.2Q-9.6 9 -8.4 5.2Z" fill="#f79a1f" ${S(1.5)}/><path d="M-7 7Q0 9 7 7" fill="none" ${S(1.2)}/>`; break;
    case 'pig': face = eyes + cheek + `<ellipse cx="0" cy="6.4" rx="6" ry="4.4" fill="#ef8790" ${S(1.4)}/>` + both(s => `<ellipse cx="${s * 2.1}" cy="6.4" rx="1.1" ry="1.7" fill="#8c3d49"/>`); break;
    case 'wide': face = `<path d="M-15 5Q0 17.5 15 5Q11 14 0 14Q-11 14 -15 5Z" fill="${L.sub}"/>` + both(s => `<circle cx="${s * 8.2}" cy="-13" r="4.3" fill="#fff"/>` + eye(s * 7.9, -12.8, 2.6, 3.1)) + cheek + `<path d="M-9.5 4.6Q0 11.6 9.5 4.6" fill="none" ${S(1.6)}/>`; break;
    case 'beak': face = both(s => eye(s * 7, -.8)) + cheek + `<path d="M-5 4.4L0 1.6L5 4.4L0 9.6Z" fill="#f79a1f" ${S(1.5)}/><path d="M-5 4.4H5" ${S(1.1)}/><path d="M-3 9.4Q-4.6 14.6 -1.6 14.6Q0 14 0 10.6Q0 14 1.6 14.6Q4.6 14.6 3 9.4Z" fill="#e2442f" ${S(1.2)}/>`; break;
    case 'monkey': face = `<path d="M0 -4Q4 -10.6 10 -9.6Q15.6 -7 13.4 0Q15 11.6 0 12.6Q-15 11.6 -13.4 0Q-15.6 -7 -10 -9.6Q-4 -10.6 0 -4Z" fill="${L.sub}"/>` + eyes + cheek + `<path d="M-1.4 4.6h.1M1.4 4.6h.1" ${S(1.8)}/>` + mouth(7.4, 4); break;
    case 'mouse': face = `<ellipse cx="0" cy="8" rx="7" ry="4.6" fill="${L.sub}"/>` + eyes + cheek + `<ellipse cx="0" cy="5" rx="2.5" ry="2" fill="#e8668a" ${S(1.1)}/><path d="M-12 5.6l-6.6 -.8M-12 8l-6 1.8M12 5.6l6.6 -.8M12 8l6 1.8" ${S(1)}/><path d="M-1.7 8.4h3.4v2.8h-3.4Z" fill="#fff" ${S(.9)}/>`; break;
    case 'tiger': face = `<ellipse cx="0" cy="7.6" rx="8.4" ry="5.6" fill="${L.sub}"/>` + eyes + cheek + `<path d="M-2.2 4.6h4.4l-2.2 2.4Z" fill="#e8668a" ${S(1)}/><path d="M-3.6 8.6Q-1.6 10.2 0 7.8Q1.6 10.2 3.6 8.6" fill="none" ${S(1.3)}/><path d="M-5 -14.6L-3 -9M0 -15.4V-8.6M5 -14.6L3 -9M-17.4 -2.6L-12 -1.4M-17.6 3L-13 3M17.4 -2.6L12 -1.4M17.6 3L13 3" ${S(2.6, '#4a2a1a')}/>`; break;
    case 'panda': face = both(s => `<ellipse cx="${s * 7.4}" cy="1" rx="5.6" ry="6.6" transform="rotate(${s * 24} ${s * 7.4} 1)" fill="#3b3640"/>` + `<circle cx="${s * 6.8}" cy=".6" r="2.7" fill="#fff"/><circle cx="${s * 6.6}" cy=".9" r="1.7" fill="#1d1418"/>`) + cheek + `<ellipse cx="0" cy="6.6" rx="2.6" ry="1.9" fill="#3b3640"/>` + mouth(9, 2.6); break;
    case 'seal': face = `<ellipse cx="${-4.2}" cy="7.4" rx="5.4" ry="4.4" fill="${L.sub}" ${S(1.2)}/><ellipse cx="4.2" cy="7.4" rx="5.4" ry="4.4" fill="${L.sub}" ${S(1.2)}/>` + both(s => eye(s * 7, -1.4, 3.2, 4)) + `<ellipse cx="0" cy="4.4" rx="3" ry="2.1" fill="#2c2230"/><path d="M-9 7.4l-7.6 -1M-9 9.2l-7 2M9 7.4l7.6 -1M9 9.2l7 2" ${S(1)}/>`; break;
    case 'crab': face = both(s => `<circle cx="${s * 7}" cy="-23.4" r="5" fill="#fff" ${S(1.6)}/><circle cx="${s * 6.6}" cy="-23" r="2.5" fill="#2a1c22"/>`) + cheek + `<path d="M-7 3.4Q0 10.6 7 3.4Z" fill="#7a2420" ${S(1.5)}/><path d="M-3.6 6.6Q0 5 3.6 6.6Q0 9 -3.6 6.6Z" fill="#ff9a86"/><path d="M-10 -8h.1M-5 -11h.1M9 -8h.1M4 -11h.1" ${S(2.4, '#ffb79a')}/>`; break;
    case 'dragon': face = `<ellipse cx="0" cy="8" rx="9.6" ry="6" fill="${L.sub}" ${S(1.3)}/>` + eyes + both(s => `<path d="M${s * 3.4} -5.4L${s * 10} -7.6" ${S(2.4, '#ffd040')}/><ellipse cx="${s * 3.4}" cy="5.6" rx="1.2" ry="1.6" fill="#35201f"/><path d="M${s * 8.6} 6.4Q${s * 16} 4 ${s * 20} 9" fill="none" ${S(1.6, '#ffd040')}/>`) + `<path d="M-4 10.4Q0 12.6 4 10.4" fill="none" ${S(1.4)}/>`; break;
    case 'goat': face = eyes + cheek + `<ellipse cx="0" cy="6.6" rx="5.4" ry="4" fill="${L.sub}" ${S(1.1)}/><path d="M-2 5h4l-2 2Z" fill="#7a5a50"/><path d="M0 7v1.4" ${S(1.2)}/><path d="M-4.6 12.6Q0 24 4.6 12.6Q0 15.4 -4.6 12.6Z" fill="#fff" ${S(1.4)}/>`; break;
    case 'dog': face = `<path d="M-4 -15Q0 -4 -8 6Q-2 14.4 0 14.4Q2 14.4 8 6Q0 -4 4 -15Q0 -16 -4 -15Z" fill="${L.sub}"/>` + eyes + cheek + `<ellipse cx="0" cy="5" rx="3.4" ry="2.4" fill="#35201f"/><path d="M-4 9Q0 11 4 9" fill="none" ${S(1.4)}/><path d="M-1.6 10Q0 15.4 2.6 10Z" fill="#ff7f8f" ${S(1.1)}/>`; break;
    case 'penguin': face = `<path d="M0 -6Q4 -11.6 10 -9Q16 -4 12.6 6Q8 13.6 0 13.6Q-8 13.6 -12.6 6Q-16 -4 -10 -9Q-4 -11.6 0 -6Z" fill="${L.sub}"/>` + eyes + cheek + `<path d="M-5 4.8Q0 2 5 4.8Q3 8.8 0 9.4Q-3 8.8 -5 4.8Z" fill="#f79a1f" ${S(1.4)}/>`; break;
    case 'trunk': face = both(s => eye(s * 7.4, -1)) + cheek + `<path d="M-4.6 1.6Q-5 14 -1 18.6Q4 22.4 8.6 18Q9.6 14.6 6.4 14.4Q4 16.4 4.2 12Q4.6 6 4.6 1.6Q0 -1.4 -4.6 1.6Z" fill="${f}" ${S(1.6)}/><path d="M-4 6.4H4M-3.6 10.4H3.6" ${S(1.1, fs)}/>` + both(s => `<path d="M${s * 7} 7.6Q${s * 8} 13 ${s * 12} 12.6Q${s * 11} 9 ${s * 10} 7Z" fill="#fffbee" ${S(1.2)}/>`); break;
    case 'cow': face = `<path d="M-17.6 -3Q-16 -13 -5 -15Q-2 -6 -8 1Q-14 3 -17.6 -3Z" fill="#4a3d3a"/><ellipse cx="0" cy="8.4" rx="10.6" ry="6.4" fill="${L.sub}" ${S(1.4)}/>` + both(s => eye(s * 7, -2)) + both(s => `<ellipse cx="${s * 4}" cy="7.2" rx="1.5" ry="2" fill="#8c4a4a"/>`) + `<path d="M-3 12Q0 13.4 3 12" fill="none" ${S(1.4)}/>`; break;
    case 'bat': face = eyes + cheek + `<path d="M-2 4.4h4l-2 2.2Z" fill="#3a2a44"/><path d="M-5 7.6Q0 11.4 5 7.6" fill="none" ${S(1.4)}/><path d="M-3.4 8.6l.9 3 1.1 -2.4ZM3.4 8.6l-.9 3 -1.1 -2.4Z" fill="#fff" ${S(.8)}/>`; break;
    case 'fox': face = `<path d="M-18 1.5Q-9 0 -4.6 6.5Q0 3 4.6 6.5Q9 0 18 1.5Q17 13.6 0 14Q-17 13.6 -18 1.5Z" fill="${L.sub}"/>` + eyes + `<ellipse cx="0" cy="6.8" rx="2.6" ry="1.9" fill="#35201f"/>` + mouth(9.4, 2.4); break;
  }
  switch (L.hat) {
    case 'mam': top = `<path d="M0 -15Q-.6 -20 .6 -23" fill="none" ${S(2, '#3f8a45')}/><path d="M.4 -22Q4 -31 14 -29.5Q12 -20.5 .4 -22Z" fill="#a5de63" ${S(1.5)}/><path d="M0 -20.5Q-3.6 -27.5 -11 -26Q-9.6 -19 0 -20.5Z" fill="#86cc52" ${S(1.5)}/>`; break;
    case 'no': top = `<g transform="translate(-9.5,-14) rotate(-24)"><path d="M0 0L-7 -4.4V4.4ZM0 0L7 -4.4V4.4Z" fill="#ef5a6f" ${S(1.4)}/><circle r="2.1" fill="#ffb3bf" ${S(1.2)}/></g>`; break;
    case 'taibeo': top = `<path d="M-19.5 -8.2Q-14 -11.6 -11.4 -19Q0 -24 11.4 -19Q14 -11.6 19.5 -8.2Q0 -14.6 -19.5 -8.2Z" fill="#8c9a4e" ${S()}/><path d="M-13.2 -14.4Q0 -18.8 13.2 -14.4" fill="none" ${S(2.4, '#5f6c30')}/>`; break;
    case 'ran': top = `<path d="M-17.3 -5.4Q-14 -15.8 0 -15.8Q14 -15.8 17.3 -5.4Q0 -11.6 -17.3 -5.4Z" fill="#f6f1e7" ${S()}/><path d="M-12.5 -7.6L-9 -14.2M-6 -9.4L-3.6 -15.6M1 -9.8L2.4 -15.8M8 -8.8L8.4 -14.6M-14.6 -9.6Q0 -14.8 14.6 -9.6" ${S(1.5, '#2f3b52')} fill="none"/><path d="M16 -7.4q7 -1.6 8 3.6q-5 1.8 -8.4 -1Z" fill="#f6f1e7" ${S(1.5)}/>`; break;
    case 'non': top = `<path d="M-24 -7.6Q-8 -14.5 0 -29.5Q8 -14.5 24 -7.6Q0 -2.6 -24 -7.6Z" fill="#f3dfa4" ${S()}/><path d="M-15.4 -11Q0 -7.4 15.4 -11M-9.4 -16Q0 -13.4 9.4 -16M-4.8 -22Q0 -20.6 4.8 -22" fill="none" ${S(1.1, '#b8924a')}/><path d="M2 -26Q8 -14 21 -8.4Q12 -5.6 5 -5.4Q8 -14 2 -26Z" fill="#7a4d10" opacity=".14"/>`; break;
    case 'mao': top = `<path d="M-6 -14.4Q-9 -22 -4 -23.6Q-3.4 -29 1.6 -27.4Q7 -28.4 6.6 -22.6Q10 -20 6 -14.4Q0 -17 -6 -14.4Z" fill="#e2442f" ${S(1.6)}/>`; break;
    case 'thuythu': top = `<path d="M-13 -11.6Q-15 -19.6 -7 -20.6Q0 -24 9 -20.4Q15 -18.6 13 -11.6Q0 -15.6 -13 -11.6Z" fill="#fff" ${S(1.6)}/><path d="M-13.4 -12Q0 -17 13.4 -12" fill="none" ${S(3.6, '#2f5f9e')}/><path d="M3 -22q6 -5 7 1" fill="none" ${S(1.6, '#2f5f9e')}/>`; break;
    case 'len': top = `<path d="M-17 -5Q-17 -19.6 0 -19.6Q17 -19.6 17 -5Q0 -11 -17 -5Z" fill="#e2553a" ${S()}/><path d="M-17.4 -4.4Q0 -12 17.4 -4.4L16.4 -9Q0 -16 -16.4 -9Z" fill="#fff3d0" ${S(1.4)}/><circle cy="-21.6" r="4.6" fill="#fff3d0" ${S(1.5)}/>`; break;
    case 'mua': top = `<path d="M-19.4 6C-22 -12 -12.6 -21 0 -21C12.6 -21 22 -12 19.4 6Q17 -11.4 0 -11.6Q-17 -11.4 -19.4 6Z" fill="${L.cloth}" ${S()}/><path d="M-13 -13.4Q-8 -18 -1 -18.2" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" fill="none" stroke-linecap="round"/>`; break;
  }
  return back + base + face + top;
}

// các bộ phận rời để làm chuyển động (chung một hệ toạ độ: gốc là điểm chạm đất)
export const PIV = { arm: [9.2, -21.5], leg: [4.8, -8.5], head: [0, -24] };
export function parts(k) {
  const L = chOf(k), f = L.fur, c = L.cloth, tr = L.trim;
  let tail = '', body = `<path d="M-8.6 -23.6Q0 -27.4 8.6 -23.6Q12.6 -14 11 -7.2Q0 -3.6 -11 -7.2Q-12.6 -14 -8.6 -23.6Z" fill="${c}" ${S()}/>`;
  switch (L.tail) {
    case 'soc': tail = `<path d="M6 -8C22 -4 31 -20 24 -34C21 -41 11 -40 11.5 -33C16 -34 17 -28 13 -23C9 -18 4 -15 6 -8Z" fill="${dk(f, .12)}" ${S()}/><path d="M12 -11C21 -13 24 -24 20 -33" fill="none" stroke="${L.sub}" stroke-width="3.4" stroke-linecap="round" opacity=".7"/>`; break;
    case 'cat': tail = `<path d="M7 -9C17 -6 21 -13 18 -21C17 -25 21 -27 22.5 -23" fill="none" ${S(6.4)}/><path d="M7 -9C17 -6 21 -13 18 -21C17 -25 21 -27 22.5 -23" fill="none" ${S(3.4, f)}/>`; break;
    case 'fox': tail = `<path d="M6 -9C18 -3 30 -9 27 -26C22 -22 12 -22 6 -9Z" fill="${f}" ${S()}/><path d="M27 -26C28.4 -19 26.8 -14 23.4 -11Q21 -17 20.6 -21.8Q24 -23.4 27 -26Z" fill="${L.sub}" ${S(1.3)}/>`; break;
    case 'ga': tail = `<path d="M6 -10Q22 -10 24 -30Q17 -29 14 -22Q15 -31 9 -34Q5 -22 6 -10Z" fill="#2f7f6a" ${S()}/><path d="M9 -13Q17 -16 20 -25" fill="none" ${S(2.2, '#e2442f')}/>`; break;
    case 'day': tail = `<path d="M7 -9Q20 -5 21 -15Q21 -22 26 -22" fill="none" ${S(4.6)}/><path d="M7 -9Q20 -5 21 -15Q21 -22 26 -22" fill="none" ${S(2, dk(f, .1))}/>`; break;
    case 'rong': tail = `<path d="M6 -9C18 -2 28 -8 25 -24L30 -29L21 -32L18 -24C18 -16 12 -16 6 -9Z" fill="${f}" ${S()}/><path d="M12 -8l1 -5 4 3M18 -8l0 -5 4.6 1" fill="#ffd040" ${S(1.1)}/>`; break;
    case 'mai': tail = `<ellipse cx="0" cy="-17" rx="16.4" ry="14" fill="#8a6a35" ${S()}/><path d="M-11 -24l5.4 4h11.2L11 -24M-5.6 -20l-3.4 7M5.6 -20l3.4 7" fill="none" ${S(1.5, '#5e4620')}/>`; break;
  }
  switch (L.wear) {
    case 'baba': body += `<path d="M0 -25.6V-5.6" ${S(1.3, dk(c, .4))}/><path d="M-4.6 -25Q0 -20.6 4.6 -25" fill="none" ${S(2, tr)}/>${[-19, -14.4, -9.8].map(y => `<circle cx="0" cy="${y}" r="1.05" fill="${tr}"/>`).join('')}`; break;
    case 'yem': body += `<path d="M-6.4 -19.5H6.4L8.4 -6.6Q0 -4.4 -8.4 -6.6Z" fill="${tr}" ${S(1.3)}/><path d="M-6.4 -19.5L-7.6 -24M6.4 -19.5L7.6 -24" ${S(1.6)}/><path d="M-3.8 -13h7.6v3.6h-7.6Z" fill="none" ${S(1.1)}/>`; break;
    case 'soc': body += `<path d="M-10 -20Q0 -23 10 -20M-11.2 -15.6Q0 -18.8 11.2 -15.6M-11.6 -11.2Q0 -14.2 11.6 -11.2" fill="none" stroke="${tr}" stroke-width="2.2"/>`; break;
    case 'khoac': body += `<path d="M-4 -25.6L0 -17L4 -25.6L3 -5.4H-3Z" fill="${L.sub}" ${S(1.2)}/><path d="M-6.6 -25L-1.4 -15.6M6.6 -25L1.4 -15.6" ${S(1.6, tr)}/>`; break;
    case 'mua': body += `<path d="M0 -25.6V-5.6" ${S(1.4, dk(c, .35))}/><circle cx="3" cy="-19" r="1.2" fill="${tr}"/><circle cx="3" cy="-13" r="1.2" fill="${tr}"/><path d="M-11.2 -9Q0 -5.6 11.2 -9" fill="none" ${S(1.4, tr)}/>`; break;
    case 'phao': body += `<path d="M-2.6 -25.8V-5.4M2.6 -25.8V-5.4" ${S(1.3)}/><path d="M-11.4 -17.4H-2.6M2.6 -17.4H11.4M-11.4 -11.4H-2.6M2.6 -11.4H11.4" stroke="${tr}" stroke-width="2.5"/>`; break;
  }
  body += `<path d="M8.6 -23.6Q12.6 -14 11 -7.2Q5 -5 -2 -5.2Q8 -9 6.6 -24.4Z" fill="#40203a" opacity=".12"/>`;
  const sleeve = L.wear === 'yem' ? f : c;
  // tay buông xuống quanh vai phải (tay trái = lật ngang); chân phải tương tự
  const arm = `<path d="M8 -22.6Q13 -23.4 14 -18.4L14.6 -12.4Q12 -10.6 9.8 -12L8.4 -17Z" fill="${sleeve}" ${S(1.6)}/><circle cx="12.4" cy="-10.6" r="3.1" fill="${f}" ${S(1.5)}/>`;
  const leg = `<path d="M2 -9.6H7.6V-3.6Q11.6 -3 11 .4H2Z" fill="${L.wear === 'mua' ? '#d65a3a' : dk(L.face === 'duck' ? '#f79a1f' : c, L.face === 'duck' ? 0 : .38)}" ${S(1.6)}/>`;
  return { tail, body, arm, leg, head: `<g transform="translate(0,-37.5)">${head(k)}</g>` };
}
// cả người, đứng yên: dùng ở phòng chờ và bục thắng
export const full = k => { const p = parts(k), m = x => `<g transform="scale(-1,1)">${x || ''}</g>`; return `<svg viewBox="-37 -78 74 84" aria-hidden="true">${p.tail || ''}${m(p.leg)}${p.leg || ''}${m(p.arm)}${p.body}${p.arm || ''}${p.head}</svg>`; };
export const avatar = (k, sz = 44) => `<svg viewBox="-28 -35 56 53" width="${sz}" height="${sz}" aria-hidden="true">${head(k)}</svg>`;

// ---------- thùng hàng ----------
export const crate = (x = 0, y = 0, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-8.4 -12L-6 -15.4H10.4L8.4 -12Z" fill="#f6d392" ${S(1.3)}/><path d="M8.4 -12L10.4 -15.4V-3.2L8.4 0Z" fill="#8f5829" ${S(1.3)}/><rect x="-8.4" y="-12" width="16.8" height="12" rx=".9" fill="#b9762f"/><path d="M-6.4 -7.9H6.4M-6.4 -4.1H6.4" ${S(.9, '#7d4a1c')}/><path d="M-6 -9.8L6 -2.2" ${S(3.4, '#7d4a1c')}/><path d="M-6 -9.8L6 -2.2" ${S(2.2, '#edb869')}/><rect x="-7.1" y="-10.7" width="14.2" height="9.4" fill="none" ${S(2.3, '#edb869')}/><rect x="-5.7" y="-9.3" width="11.4" height="6.6" fill="none" ${S(.7, '#7d4a1c')}/><rect x="-8.4" y="-12" width="16.8" height="12" rx=".9" fill="none" ${S(1.4)}/></g>`;

// ---------- sạp ----------
// hàng bày trên quầy: mỗi sạp một kiểu, vẽ trong khung rộng ~62 (−31..31), chân quầy ở y=0
const rep = (xs, f) => xs.map(f).join('');
const cone = (x, c, w = 7, h = 9) => `<path d="M${x - w} 0Q${x - w * .45} ${-h * .55} ${x} ${-h}Q${x + w * .45} ${-h * .55} ${x + w} 0Z" fill="${c}" ${S(1.2)}/>`;
const jar = (x, c, h = 11) => `<rect x="${x - 4}" y="${-h}" width="8" height="${h}" rx="2" fill="${c}" ${S(1.2)}/><rect x="${x - 3.4}" y="${-h - 2.6}" width="6.8" height="3" rx="1" fill="#f0e2c4" ${S(1.1)}/><path d="M${x - 2} ${-h + 2.6}v${h - 5}" stroke="#fff" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/>`;
const bowl = (x, c, d) => `<path d="M${x - 7} -5H${x + 7}Q${x + 6} 0 ${x} 0Q${x - 6} 0 ${x - 7} -5Z" fill="${c}" ${S(1.2)}/><path d="M${x - 6.4} -5.2Q${x} -10.6 ${x + 6.4} -5.2Z" fill="${d}" ${S(1.1)}/>`;
const GOODS = {
  'Muối Biển': () => cone(-20, '#fff') + cone(-4, '#f4fbff', 8, 11) + cone(13, '#fff') + `<path d="M22 0v-9h7v9Z" fill="#bcd7e0" ${S(1.2)}/>`,
  'Trà': () => `<path d="M-26 0Q-28 -10 -18 -10Q-8 -10 -10 0Z" fill="#7a4a2a" ${S(1.3)}/><path d="M-10 -6q6 -2 5 -6M-26 -7q-5 1 -3 5" fill="none" ${S(1.8)}/><circle cx="-18" cy="-11" r="1.6" fill="#7a4a2a" ${S(1.1)}/>` + rep([2, 13, 24], x => `<path d="M${x - 4} -6h8l-1 6h-6Z" fill="#fff" ${S(1.2)}/><ellipse cx="${x}" cy="-6" rx="4" ry="1.4" fill="#8fbf5a" ${S(.9)}/>`),
  'Mứt Gừng': () => rep([-22, -9, 4], x => jar(x, '#e9a83a')) + bowl(20, '#c56a3a', '#f3cf6b'),
  'Nước Mắm': () => rep([-23, -13, -3, 7], x => `<path d="M${x - 3} 0v-8q0 -2 1.6 -3v-3h2.8v3q1.6 1 1.6 3v8Z" fill="#9c4a1c" ${S(1.2)}/><rect x="${x - 3}" y="-6" width="6" height="3.6" fill="#ffe7b0"/>`) + `<ellipse cx="22" cy="-5.6" rx="7" ry="6" fill="#7a4a2a" ${S(1.3)}/><ellipse cx="22" cy="-11" rx="4.6" ry="1.6" fill="#5a341c" ${S(1.1)}/>`,
  'Mực Nướng': () => `<rect x="-28" y="-5" width="36" height="5" rx="1" fill="#4a4a52" ${S(1.3)}/><path d="M-26 -5h32" stroke="#ff8a3a" stroke-width="2"/>` + rep([-20, -10, 0], x => `<path d="M${x - 3.6} -7Q${x} -17 ${x + 3.6} -7Z" fill="#f2a58c" ${S(1.2)}/><path d="M${x - 2.6} -7v2.6M${x} -7v3M${x + 2.6} -7v2.6" ${S(1.3, '#c9715a')}/>`) + jar(20, '#d9402f', 8),
  'Bánh Đa': () => rep([-19, -4, 11], x => `<circle cx="${x}" cy="-8" r="8" fill="#eebf73" ${S(1.2)}/><path d="M${x - 3} -10h.1M${x + 2} -11h.1M${x + 3} -6h.1M${x - 2} -5h.1M${x} -8h.1" ${S(1.8, '#6b3f1a')}/>`) + `<path d="M20 0v-6h9v6Z" fill="#c98a4a" ${S(1.2)}/>`,
  'Chè': () => rep([[-20, '#c85a8a', '#ffd0df'], [-3, '#6aa84f', '#e4f2c8'], [14, '#8a5fc0', '#eadcff']], ([x, c, d]) => `<path d="M${x - 5.4} -11h10.8l-2 11h-6.8Z" fill="${c}" ${S(1.2)}/><path d="M${x - 5.8} -11q5.8 -6 11.6 0Z" fill="${d}" ${S(1.1)}/>`) + `<path d="M25 0v-10M28 0v-8" ${S(1.6, '#8a8f98')}/>`,
  'Xôi Gấc': () => bowl(-19, '#5b8f4a', '#e2442f') + bowl(-1, '#5b8f4a', '#ec5a34') + bowl(17, '#5b8f4a', '#e2442f'),
  'Kẹo Lạc': () => rep([-20, -4, 12], (x, i) => `<path d="M${x - 7} -5L${x - 4} -9H${x + 8}L${x + 6} -5V0H${x - 7}Z" fill="${['#d99a3a', '#e8b04c', '#cf8a2c'][i]}" ${S(1.2)}/><path d="M${x - 4} -3h.1M${x} -2h.1M${x + 3} -3.4h.1" ${S(1.9, '#fff0c4')}/>`),
  'Dừa Tươi': () => rep([-21, -6, 9], x => `<circle cx="${x}" cy="-6.6" r="6.8" fill="#6fae3c" ${S(1.3)}/><path d="M${x - 3.6} -11.6h7.2l-1 2.4h-5.2Z" fill="#fff6dd" ${S(1)}/><path d="M${x + .6} -11.6l2.4 -6" ${S(1.5, '#e2442f')}/>`) + `<circle cx="22" cy="-5" r="5.2" fill="#8a5a34" ${S(1.2)}/>`,
  'Sữa Đậu': () => rep([-22, -11, 0], x => `<path d="M${x - 3.4} 0v-9l1.4 -3v-2h4v2l1.4 3v9Z" fill="#fff8e6" ${S(1.2)}/><path d="M${x - 2} -14.6h4" ${S(2, '#3f8a5a')}/>`) + bowl(18, '#d6c39a', '#f3e6bd'),
  'Ngư Cụ': () => `<path d="M-28 0Q-24 -13 -12 -12Q-2 -11 0 0Z" fill="#8fb7c9" fill-opacity=".6" ${S(1.3)}/><path d="M-24 -4H-2M-22 -8H-5M-19 0V-11M-12 0V-12M-6 0V-10" ${S(.9, '#2d5b74')}/><path d="M10 0L26 -20" ${S(2, '#9a6a34')}/><path d="M26 -20Q30 -12 26 -5" fill="none" ${S(.9)}/><circle cx="26" cy="-4" r="2.2" fill="#e2442f" ${S(1)}/>`,
  'Gốm Sứ': () => rep([[-20, 1], [-2, 1.25], [16, 1]], ([x, s]) => `<g transform="translate(${x},0) scale(${s})"><path d="M-3 -13h6q-1 2 2.6 4.4Q7 -4 3.4 0h-6.8Q-7 -4 -5.6 -8.6Q-2 -11 -3 -13Z" fill="#fdfbf5" ${S(1.2)}/><path d="M-5 -6.6Q0 -3.6 5 -6.6" fill="none" ${S(1.6, '#3558b8')}/></g>`),
  'Dây Thừng': () => rep([-18, 0, 18], x => `<ellipse cx="${x}" cy="-3.4" rx="8" ry="3.6" fill="#d7b06a" ${S(1.2)}/><ellipse cx="${x}" cy="-6.4" rx="8" ry="3.6" fill="#e3c07e" ${S(1.2)}/><ellipse cx="${x}" cy="-6.6" rx="3.4" ry="1.4" fill="#8a6428" ${S(1)}/>`),
  'Mây Tre': () => rep([-19, 0, 19], x => `<path d="M${x - 8} -8H${x + 8}L${x + 5.6} 0H${x - 5.6}Z" fill="#dcb466" ${S(1.2)}/><path d="M${x - 7} -5H${x + 7}M${x - 6} -2.4H${x + 6}M${x - 3} -8v8M${x + 3} -8v8" ${S(.9, '#8a6428')}/><path d="M${x - 6} -8Q${x} -18 ${x + 6} -8" fill="none" ${S(1.5, '#a87c36')}/>`),
  'Nón Lá': () => rep([-18, 1, 20], x => `<path d="M${x - 10} 0Q${x - 3} -5 ${x} -13Q${x + 3} -5 ${x + 10} 0Z" fill="#f3dfa4" ${S(1.2)}/><path d="M${x - 5.6} -3.6H${x + 5.6}M${x - 2.6} -8H${x + 2.6}" ${S(.9, '#b8924a')}/>`),
  'Áo Phao': () => rep([-18, 1, 20], x => `<path d="M${x - 6} -13h3.4l2.6 3 2.6 -3h3.4l1.6 4 -1 9h-13.2l-1 -9Z" fill="#ff7a2e" ${S(1.2)}/><path d="M${x - 6.4} -5.4h12.8" stroke="#fff3d0" stroke-width="2.2"/><path d="M${x} -10V0" ${S(1)}/>`),
  'Đèn Dầu': () => rep([-20, -2, 16], x => `<path d="M${x - 5} 0h10l-1.6 -4h-6.8Z" fill="#b5803a" ${S(1.2)}/><path d="M${x - 3.4} -4Q${x - 6} -9 ${x - 2} -14.6h4Q${x + 6} -9 ${x + 3.4} -4Z" fill="#fff0b8" ${S(1.2)}/><path d="M${x} -5q-2.4 -3 0 -6.4q2.4 3.4 0 6.4Z" fill="#ff9a2a"/>`),
  'Ô Dù': () => rep([[-18, '#e2442f'], [1, '#f2b84b'], [20, '#3f87c4']], ([x, c]) => `<path d="M${x} -9V0" ${S(1.6)}/><path d="M${x - 9.4} -7.4Q${x - 7} -16.4 ${x} -16.4Q${x + 7} -16.4 ${x + 9.4} -7.4Q${x + 6} -9.6 ${x + 3.2} -7.4Q${x} -9.6 ${x - 3.2} -7.4Q${x - 6} -9.6 ${x - 9.4} -7.4Z" fill="${c}" ${S(1.2)}/>`),
  'Nến': () => rep([[-24, 8], [-14, 12], [-4, 9], [6, 13], [16, 8], [25, 11]], ([x, h], i) => `<rect x="${x - 2.6}" y="${-h}" width="5.2" height="${h}" rx="1.2" fill="${i % 2 ? '#fff4dc' : '#ef7f93'}" ${S(1.1)}/><path d="M${x} ${-h - .6}q-1.9 -2.6 0 -5.4q1.9 2.8 0 5.4Z" fill="#ffb02e" ${S(.8)}/>`),
  'Bánh Mì': () => rep([-20, -4, 12], x => `<path d="M${x - 9} -2Q${x - 8} -9 ${x} -9Q${x + 9} -9 ${x + 9} -2Q${x} 1 ${x - 9} -2Z" fill="#dd9a45" ${S(1.2)}/><path d="M${x - 5} -7l3 4M${x} -8l3 4" ${S(1.3, '#fbe0a8')}/>`) + jar(25, '#e2442f', 8),
  'Cà Phê': () => rep([-20, -5, 10], x => `<path d="M${x - 5} -8h10l-1 8h-8Z" fill="#fff" ${S(1.2)}/><path d="M${x + 5} -6q4 0 3 3.4q-1 1.4 -3.6 1" fill="none" ${S(1.2)}/><ellipse cx="${x}" cy="-8" rx="5" ry="1.7" fill="#5a3320" ${S(1)}/>`) + `<path d="M19 0h10v-9q-5 -4 -10 0Z" fill="#a9733a" ${S(1.2)}/>`,
  'Khoai Nướng': () => `<rect x="-29" y="-4" width="58" height="4" rx="1" fill="#4a4a52" ${S(1.2)}/><path d="M-27 -4h54" stroke="#ff8a3a" stroke-width="2"/>` + rep([-20, -6, 8, 21], (x, i) => `<path d="M${x - 7} -7Q${x - 3} -13 ${x + 3} -11Q${x + 9} -9 ${x + 6} -5Q${x} -3 ${x - 7} -7Z" fill="${i % 2 ? '#a34d72' : '#8f3f62'}" ${S(1.2)}/>`),
  'Bắp Luộc': () => rep([-20, -5, 10, 24], x => `<path d="M${x - 4} 0Q${x - 6} -10 ${x} -16Q${x + 6} -10 ${x + 4} 0Z" fill="#ffd23f" ${S(1.2)}/><path d="M${x} -14V-1M${x - 3.4} -6h6.8M${x - 3} -10h6" ${S(.8, '#c99412')}/><path d="M${x - 5} 0Q${x - 7} -6 ${x - 3} -8L${x} 0L${x + 3} -8Q${x + 7} -6 ${x + 5} 0Z" fill="#7fb24a" ${S(1.1)}/>`),
  'Cốm': () => rep([-19, 0, 19], x => `<path d="M${x - 8} 0L${x - 6} -6H${x + 6}L${x + 8} 0Z" fill="#4f8f3f" ${S(1.2)}/><path d="M${x - 6} -6Q${x} -14 ${x + 6} -6Z" fill="#b8d468" ${S(1.2)}/>`),
  'Bánh Chưng': () => rep([-20, -1, 18], x => `<rect x="${x - 7.6}" y="-13" width="15.2" height="13" rx="1.6" fill="#3f8f4a" ${S(1.3)}/><path d="M${x - 2.6} -13V0M${x + 2.6} -13V0M${x - 7.6} -8.6h15.2M${x - 7.6} -4.4h15.2" ${S(1.2, '#f3dfa4')}/>`),
  'Trứng Muối': () => `<path d="M-28 -5H28L25 0H-25Z" fill="#c98f4e" ${S(1.2)}/>` + rep([-21, -12, -3, 6, 15, 23], (x, i) => `<ellipse cx="${x}" cy="-8" rx="4.4" ry="5.4" fill="${i % 2 ? '#dfeaf0' : '#cfdde6'}" ${S(1.1)}/>`),
  'Cá Khô': () => `<path d="M-29 -17H29" ${S(1.4, '#8a6a34')}/>` + rep([-22, -9, 4, 17], x => `<path d="M${x} -17v3M${x - 3.6} -13Q${x} -16 ${x + 3.6} -13Q${x + 5} -6 ${x} -3Q${x - 5} -6 ${x - 3.6} -13Z" fill="#b9a27a" ${S(1.1)}/><path d="M${x} -3l-3 3h6Z" fill="#9c8660" ${S(1)}/><circle cx="${x - 1}" cy="-11.4" r=".8" fill="#2a1c22"/>`),
  'Dưa Hấu': () => `<ellipse cx="-19" cy="-7" rx="9.4" ry="7" fill="#3f8f3f" ${S(1.2)}/><path d="M-24 -11q3 4 0 8M-19 -14q3 7 0 14M-14 -11q3 4 0 8" fill="none" ${S(1.6, '#1f5f2f')}/>` + rep([2, 19], x => `<path d="M${x - 9} -9H${x + 9}Q${x + 7} 0 ${x} 0Q${x - 7} 0 ${x - 9} -9Z" fill="#3f8f3f" ${S(1.2)}/><path d="M${x - 7} -9H${x + 7}Q${x + 5} -2.6 ${x} -2.6Q${x - 5} -2.6 ${x - 7} -9Z" fill="#f0525a"/><path d="M${x - 3} -6h.1M${x + 2} -5h.1M${x + 4} -7h.1" ${S(1.6)}/>`),
  'Chuối': () => rep([-20, 0, 20], x => `<path d="M${x - 8} -9Q${x - 6} 0 ${x + 4} -1Q${x} -4 ${x - 2} -12Z" fill="#ffd440" ${S(1.2)}/><path d="M${x - 2} -12Q${x - 1} -3 ${x + 9} -5Q${x + 4} -7 ${x + 2} -14Z" fill="#ffc22a" ${S(1.2)}/><path d="M${x - 3} -14h6v3h-6Z" fill="#7a5310" ${S(1)}/>`),
  'Kem': () => rep([[-21, '#ff9ab4'], [-7, '#fff2cf'], [7, '#9ad7c4'], [21, '#c9a0ea']], ([x, c]) => `<path d="M${x - 4} -8H${x + 4}L${x} 0Z" fill="#e0a552" ${S(1.2)}/><circle cx="${x}" cy="-11" r="5" fill="${c}" ${S(1.2)}/><circle cx="${x + 1}" cy="-16.6" r="1.5" fill="#e2442f" ${S(.8)}/>`),
  'Phở': () => rep([-18, 2, 22], x => bowl(x, '#fdfbf5', '#f0d9a0') + `<path d="M${x - 4} -7q2 -2 4 0t4 0" fill="none" ${S(1.3, '#fff')}/><path d="M${x + 1} -8.6h3" ${S(1.8, '#4f9a3f')}/>`) + `<path d="M-19 -13q-2 -3 0 -6M1 -13q-2 -3 0 -6M21 -13q-2 -3 0 -6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  'Mía Đá': () => `<path d="M-28 0L-22 -20M-23 0L-17 -20M-18 0L-12 -20" ${S(5)}/><path d="M-28 0L-22 -20M-23 0L-17 -20M-18 0L-12 -20" ${S(2.8, '#9dbf4a')}/>` + rep([0, 13, 25], x => `<path d="M${x - 5} -12h10l-1.4 12h-7.2Z" fill="#d9e58a" ${S(1.2)}/><path d="M${x} -12l3 -6" ${S(1.6, '#e2442f')}/><rect x="${x - 3}" y="-10" width="3.4" height="3.4" fill="#fff" opacity=".8"/>`),
  'Chiếu Cói': () => rep([[-22, '#e2b84f'], [-8, '#cf6a4a'], [6, '#7fb06a'], [20, '#e2b84f']], ([x, c]) => `<rect x="${x - 5.4}" y="-19" width="10.8" height="19" rx="4" fill="${c}" ${S(1.2)}/><path d="M${x - 5} -14h10M${x - 5} -5h10" ${S(1.6, '#fff0c8')}/><ellipse cx="${x}" cy="-18" rx="4.4" ry="1.8" fill="${dk(c, .2)}" ${S(1)}/>`),
  'Vải Lụa': () => rep([[-20, '#d8508a', '#8a4fd0'], [0, '#2fa0a8', '#f2b134'], [20, '#e2553a', '#5a7fd8']], ([x, c, d]) => `<rect x="${x - 8}" y="-6" width="16" height="6" rx="2.6" fill="${c}" ${S(1.2)}/><rect x="${x - 8}" y="-12" width="16" height="6" rx="2.6" fill="${d}" ${S(1.2)}/><path d="M${x - 5} -9h9M${x - 5} -3h9" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>`),
  'Guốc Mộc': () => rep([-20, 0, 20], x => `<path d="M${x - 9} -4Q${x} -9 ${x + 9} -5V0H${x + 4}V-2H${x - 4}V0H${x - 9}Z" fill="#b5763a" ${S(1.2)}/><path d="M${x} -7Q${x + 4} -12 ${x + 8} -5.4" fill="none" ${S(2.8, '#e2442f')}/>`),
  'Chổi Đót': () => rep([-20, -5, 10, 24], x => `<path d="M${x} -9V-22" ${S(3.6)}/><path d="M${x} -9V-22" ${S(1.6, '#c98f4e')}/><path d="M${x - 2} -10h4L${x + 6} 0H${x - 6}Z" fill="#dcb466" ${S(1.2)}/><path d="M${x - 2} -7L${x - 3.4} -1M${x} -7V-1M${x + 2} -7L${x + 3.4} -1" ${S(.8, '#8a6428')}/>`),
  'Nồi Đất': () => rep([-19, 1, 21], x => `<path d="M${x - 5} -10h10q4.6 3 4 6.6q-1 3.4 -4 3.4h-10q-3 0 -4 -3.4q-.6 -3.6 4 -6.6Z" fill="#b5532e" ${S(1.3)}/><path d="M${x - 6} -11.6h12" ${S(3.2, '#8f3d20')}/><path d="M${x - 1.6} -14h3.2" ${S(2.2)}/>`),
  'Diều Giấy': () => rep([[-20, '#e2442f', '#ffd35a'], [1, '#2f86c9', '#fff'], [22, '#8a4fd0', '#ffb7c8']], ([x, c, d]) => `<path d="M${x} -20L${x + 8} -11L${x} 0L${x - 8} -11Z" fill="${c}" ${S(1.2)}/><path d="M${x} -20L${x + 8} -11H${x}Z" fill="${d}"/><path d="M${x} -20V0M${x - 8} -11H${x + 8}" ${S(1)}/>`),
  'Quạt Giấy': () => rep([[-19, '#ff8fa8'], [1, '#ffd98a'], [21, '#8fc9e0']], ([x, c]) => `<path d="M${x} 0L${x - 10} -10Q${x} -19 ${x + 10} -10Z" fill="${c}" ${S(1.2)}/><path d="M${x} 0L${x - 5} -13M${x} 0V-14.4M${x} 0L${x + 5} -13" ${S(1, '#7a4a2a')}/>`),
  'Sách Cũ': () => rep([[-26, '#a83a28', 13], [-20, '#2f6f8f', 16], [-14, '#c9a23a', 12], [-8, '#5d7f4a', 15]], ([x, c, h]) => `<rect x="${x - 2.8}" y="${-h}" width="5.6" height="${h}" fill="${c}" ${S(1.1)}/><path d="M${x - 1.6} ${-h + 3}h3.2" ${S(1.1, '#fff0c8')}/>`) + `<rect x="2" y="-5" width="24" height="5" rx="1" fill="#8f5a8a" ${S(1.1)}/><rect x="4" y="-10" width="22" height="5" rx="1" fill="#d98a3a" ${S(1.1)}/><path d="M6 -14Q10 -17 15 -14Q20 -17 24 -14V-10H6Z" fill="#fff8e6" ${S(1.1)}/>`,
  'Trống Da': () => rep([[-18, 1], [3, 1.2], [23, .9]], ([x, k]) => `<g transform="translate(${x},0) scale(${k})"><path d="M-7 -12Q-9.6 -6 -7 0H7Q9.6 -6 7 -12Z" fill="#c8332f" ${S(1.3)}/><ellipse cy="-12" rx="7" ry="2.6" fill="#f6e6c0" ${S(1.2)}/><path d="M-8.2 -8.4H8.2M-8.2 -3.4H8.2" ${S(1.2, '#ffd35a')}/></g>`),
  'Đèn Lồng': () => `<path d="M-30 -21H30" ${S(1.6, '#8a6a34')}/>` + rep([[-21, '#e2332f'], [-7, '#ff9a2e'], [7, '#e2332f'], [21, '#f2c531']], ([x, c]) => `<path d="M${x} -21v3" ${S(1.2)}/><ellipse cx="${x}" cy="-11" rx="6" ry="7" fill="${c}" ${S(1.2)}/><path d="M${x} -18V-4M${x - 3.6} -16.4Q${x - 5} -11 ${x - 3.6} -5.6M${x + 3.6} -16.4Q${x + 5} -11 ${x + 3.6} -5.6" fill="none" ${S(.8, dk(c, .3))}/><path d="M${x} -4V1" ${S(1.6, '#ffd35a')}/>`),
  'Lồng Chim': () => rep([-18, 3, 23], (x, i) => `<path d="M${x - 7} 0V-9Q${x - 7} -17 ${x} -17Q${x + 7} -17 ${x + 7} -9V0Z" fill="#fff6da" fill-opacity=".5" ${S(1.3, '#8a6428')}/><path d="M${x - 3.4} 0V-15.6M${x} 0V-17M${x + 3.4} 0V-15.6M${x - 7} -7h14" ${S(.9, '#8a6428')}/><path d="M${x} -17v-3" ${S(1.6)}/><circle cx="${x}" cy="-4" r="3" fill="${['#ffd23f', '#4aa8ff', '#6fc26a'][i]}" ${S(1)}/>`),
  'Chuông Gió': () => `<path d="M-30 -21H30" ${S(1.6, '#8a6a34')}/>` + rep([[-20, '#7fd0c8'], [0, '#ff9ab0'], [20, '#a8b8f0']], ([x, c]) => `<path d="M${x} -21v3" ${S(1)}/><path d="M${x - 6} -10Q${x - 6} -18 ${x} -18Q${x + 6} -18 ${x + 6} -10Z" fill="${c}" ${S(1.2)}/><path d="M${x} -10V-4" ${S(1)}/><rect x="${x - 2.6}" y="-5" width="5.2" height="6" fill="#fff8e6" ${S(1)}/>`),
};
// bạt sọc: mặt trên (nghiêng) + diềm lượn phía trước
function awning(c, x0, x1, back, front, yb, yf, n) {
  let h = '';
  const p = (t, y) => { const k = (y - yb) / (yf - yb); return (x0 + back) * (1 - k) + (x0 - front) * k + t * ((x1 - back) - (x0 + back)) * (1 - k) + t * ((x1 + front) - (x0 - front)) * k; };
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, col = i % 2 ? '#fff6e6' : c; h += `<path d="M${p(a, yb).toFixed(1)} ${yb}L${p(b, yb).toFixed(1)} ${yb}L${p(b, yf).toFixed(1)} ${yf}L${p(a, yf).toFixed(1)} ${yf}Z" fill="${col}"/>`; }
  h += `<path d="M${p(0, yb)} ${yb}L${p(1, yb)} ${yb}L${p(1, yf)} ${yf}L${p(0, yf)} ${yf}Z" fill="none" ${S(1.8)}/>`;
  for (let i = 0; i < n; i++) { const a = p(i / n, yf), b = p((i + 1) / n, yf), col = i % 2 ? '#e9dcc6' : dk(c, .18); h += `<path d="M${a.toFixed(1)} ${yf}H${b.toFixed(1)}V${yf + 3.4}Q${((a + b) / 2).toFixed(1)} ${yf + 8.4} ${a.toFixed(1)} ${yf + 3.4}Z" fill="${col}" ${S(1.2)}/>`; }
  h += `<path d="M${p(.03, yb + 2.6)} ${yb + 2.6}L${p(.97, yb + 2.6)} ${yb + 2.6}" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`;
  return h;
}
// khung nhìn khi nướng: [x, y, rộng, cao]; ô chữ tên sạp nằm ở mặt trước quầy
export const STALL_VB = [-54, -70, 108, 84], SIGN = { x: 0, y: -8.2, w: 68 };
export function stall(name, col, st, flip) {
  const dead = st.dead, sx = flip ? -1 : 1;
  let h = `<ellipse cx="4" cy="1" rx="46" ry="8" fill="#2a1b33" opacity=".22"/>`;
  if (dead) return h + `<path d="M-34 0L-30 -22M30 0L22 -26M-8 0L-4 -12" ${S(4, '#6f5a48')}/><path d="M-40 -3Q-26 -22 -4 -17Q14 -30 36 -12Q42 -4 34 1Q14 -8 -6 1Q-26 -6 -40 -3Z" fill="#8d8f98" ${S()}/><path d="M-30 -8Q-22 -16 -12 -14M6 -14Q16 -20 26 -12" fill="none" stroke="#c9ccd4" stroke-width="3" stroke-linecap="round"/><path d="M-22 3l12 -3 9 4M12 4l14 -4" ${S(3, '#8a6a4a')}/>`;
  h += `<rect x="-33" y="-46" width="66" height="34" fill="#5a3b2a" ${S()}/><path d="M-33 -30H33" ${S(1.4, '#7a5438')}/>`; // lòng sạp
  h += `<path d="M-35 -46V0M35 -46V0" ${S(5.4)}/><path d="M-35 -46V0M35 -46V0" ${S(2.6, '#b5804a')}/>`;
  h += `<path d="M-37 -17L-33 -22H33L37 -17Z" fill="#e0b071" ${S(1.6)}/>`; // mặt quầy
  h += `<g transform="translate(0,-19) scale(1.02)">${st.cr > 0 && GOODS[name] ? GOODS[name]() : ''}</g>`;
  h += `<rect x="-37" y="-17" width="74" height="17" rx="1.6" fill="${st.cr > 0 ? '#fff4dc' : '#d8cfbf'}" ${S()}/><rect x="-37" y="-17" width="74" height="3" fill="${st.cr > 0 ? col : '#a79f92'}"/><path d="M-37 -.9H37" stroke="#2a1b33" stroke-opacity=".18" stroke-width="2.4"/>`;
  h += awning(st.cr > 0 ? col : mix(col, '#a9a398', .62), -36, 36, 3, 6, -62, -44, 9);
  // thùng còn lại xếp cạnh sạp: nhìn là biết còn mấy
  const n = Math.min(st.cr, 4); for (let i = 0; i < n; i++) h += crate(sx * 44.5, 4 - i * 11.4, .98);
  return h;
}

export const MARKET_VB = [-86, -104, 172, 126];
export function market() {
  let h = `<ellipse cx="4" cy="3" rx="78" ry="12" fill="#2a1b33" opacity=".22"/>`;
  h += `<rect x="-60" y="-52" width="120" height="44" fill="#6a4532" ${S()}/><path d="M-60 -30H60" ${S(1.4, '#87604a')}/>`;
  h += [-62, -21, 21, 62].map(x => `<path d="M${x} -54V2" ${S(8.4)}/><path d="M${x} -54V2" ${S(5, '#e8d3ac')}/>`).join('');
  h += crate(-46, -3, 1.25) + crate(-32, -1, 1.1) + crate(-40, -17, 1.1) + crate(-4, -2, 1.3) + crate(10, -3, 1.05) + crate(38, -2, 1.2) + crate(50, -1, 1) + crate(43, -16, 1.05);
  // mái ngói hai tầng
  h += `<path d="M-52 -94Q0 -101 52 -94L84 -54Q0 -47 -84 -54Z" fill="#cf4a34" ${S(2)}/>`;
  for (let r = 0; r < 4; r++) { const y = -88 + r * 9.4, w = 54 + r * 8.4; let d = ''; for (let x = -w; x < w - 1; x += 9) d += `M${x.toFixed(1)} ${y}q4.5 6 9 0`; h += `<path d="${d}" fill="none" ${S(1.3, '#9a2f22')}/>`; }
  h += `<path d="M-54 -94Q0 -103 54 -94" fill="none" ${S(6.4)}/><path d="M-54 -94Q0 -103 54 -94" fill="none" ${S(3.4, '#e88a5a')}/>`;
  h += `<path d="M-84 -54Q0 -47 84 -54L82 -49Q0 -42 -82 -49Z" fill="#a83a28" ${S(1.6)}/>`;
  h += `<rect x="-48" y="-49" width="96" height="19" rx="3" fill="#1f6f78" ${S(2)}/><rect x="-45" y="-46.2" width="90" height="13.4" rx="2" fill="none" stroke="#f5c95a" stroke-width="1.3"/>`;
  return h;
}
export const TENT_VB = [-66, -86, 132, 104];
export const tentBack = () => `<ellipse cx="4" cy="3" rx="60" ry="11" fill="#2a1b33" opacity=".22"/><path d="M0 -76Q-14 -40 -54 -2Q0 8 54 -2Q14 -40 0 -76Z" fill="#c9a86a" ${S(2)}/><path d="M0 -76Q14 -40 54 -2Q34 3 16 3.4Q14 -40 0 -76Z" fill="#7d5c2e" opacity=".34"/><path d="M-8 -57L8 -57M-22 -34L-9 -36M22 -34L9 -36" ${S(1.4, '#8a6a35')}/><path d="M-20 4Q-9 -30 0 -52Q9 -30 20 4Q0 7 -20 4Z" fill="#3c2a26" ${S(1.7)}/><path d="M0 -76V-84" ${S(2.4)}/><path d="M0 -84Q8 -88 15 -83Q8 -80 0 -77Z" fill="#e2442f" ${S(1.4)}/>`;
export const tentFront = () => `<path d="M0 -52Q-11 -28 -30 3Q-24 5 -19 4Q-6 -18 0 -52Z" fill="#e0c284" ${S(1.6)}/><path d="M0 -52Q11 -28 30 3Q24 5 19 4Q6 -18 0 -52Z" fill="#d2b06c" ${S(1.6)}/><path d="M-54 -2L-63 5M54 -2L63 5" ${S(1.6)}/>`;

// ---------- cảnh vật ----------
export const PALM_VB = [-42, -88, 84, 96];
export const palm = () => `<ellipse cx="6" cy="0" rx="20" ry="5" fill="#2a1b33" opacity=".22"/><path d="M-4 0Q-1 -30 5 -60L10 -59Q7 -28 5 0Z" fill="#b98650" ${S(1.7)}/><path d="M-2.4 -10L5.2 -9M-1 -21L6 -20M.8 -32L7.2 -31M2.6 -43L8.4 -42" ${S(1.2, '#7a5028')}/>` + [[-150, 34, '#3f9455'], [-28, 34, '#3f9455'], [172, 32, '#4fa860'], [8, 32, '#4fa860'], [-112, 26, '#5cb86a'], [-66, 26, '#5cb86a']].map(([a, l, c]) => `<g transform="translate(7.5,-60) rotate(${a})"><path d="M0 0Q${l * .5} -11 ${l} 3Q${l * .52} 1.5 0 2.6Z" fill="${c}" ${S(1.5)}/><path d="M3 .4Q${l * .5} -5 ${l - 5} 1.6" fill="none" ${S(1, dk(c, .3))}/></g>`).join('') + `<circle cx="4" cy="-56" r="3.6" fill="#8a5a34" ${S(1.3)}/><circle cx="11" cy="-55" r="3.6" fill="#9b6a3e" ${S(1.3)}/>`;
export const BUSH_VB = [-24, -26, 48, 32];
export const bush = (c = '#6aa84f', dots = '#ffd35a') => `<ellipse cx="3" cy="0" rx="19" ry="4.6" fill="#2a1b33" opacity=".2"/><path d="M-18 0Q-23 -9 -14 -12.6Q-11 -21 -1 -19Q9 -23 13 -13Q22 -10 18 0Q0 3 -18 0Z" fill="${c}" ${S(1.6)}/><path d="M-13 -7Q-9 -12 -4 -11M3 -13Q8 -15 11 -10" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2.2" stroke-linecap="round"/>${[[-9, -5], [2, -7], [10, -4], [-2, -13]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${dots}" ${S(.8)}/>`).join('')}`;
export const BARREL_VB = [-22, -26, 44, 32];
export const barrels = () => `<ellipse cx="3" cy="0" rx="19" ry="4.4" fill="#2a1b33" opacity=".2"/>` + [[-8, 0, '#a86a3a'], [8, 1, '#8f5630']].map(([x, y, c]) => `<g transform="translate(${x},${y})"><path d="M-6.4 -17Q-9 -9 -6.4 0Q0 2.6 6.4 0Q9 -9 6.4 -17Z" fill="${c}" ${S(1.5)}/><path d="M-7.6 -12.6Q0 -10.4 7.6 -12.6M-7.6 -4.8Q0 -2.6 7.6 -4.8" fill="none" ${S(1.7, '#4b4f58')}/><ellipse cy="-17" rx="6.4" ry="2.3" fill="${lt(c, .4)}" ${S(1.3)}/></g>`).join('');
export const LAMP_VB = [-14, -58, 28, 62];
export const lamp = () => `<ellipse cx="2" cy="0" rx="8" ry="2.6" fill="#2a1b33" opacity=".22"/><path d="M0 0V-46Q0 -50 5 -50" fill="none" ${S(4.4)}/><path d="M0 0V-46Q0 -50 5 -50" fill="none" ${S(1.9, '#8a6a4a')}/><path d="M2 -46Q6 -50 10 -46L8.6 -37H3.4Z" fill="#ffdf7a" ${S(1.4)}/><path d="M1.4 -46h9.2" ${S(1.8)}/>`;
// thuyền thúng (đan tre, tròn) và ghe cá
export const THUNG_VB = [-30, -26, 60, 42];
export const thung = () => `<ellipse cx="0" cy="6" rx="26" ry="8.4" fill="#0b2a3a" opacity=".3"/><path d="M-23 -4Q-21 10 0 11Q21 10 23 -4Z" fill="#a9763c" ${S(1.7)}/><path d="M-21 1Q0 9 21 1M-17 6Q0 12.6 17 6M-12 -1L-9 9M0 1V11M12 -1L9 9" fill="none" ${S(1, '#6b4620')}/><ellipse cy="-4" rx="23" ry="7.4" fill="#e0b468" ${S(1.7)}/><ellipse cy="-3.4" rx="18" ry="5" fill="#6b4526" ${S(1.2)}/><path d="M-10 -4L16 -20" ${S(2.2, '#c98f4e')}/><path d="M14 -22q6 -3 8 1q-3 4 -7 2Z" fill="#c98f4e" ${S(1.3)}/>`;
export const GHE_VB = [-56, -72, 112, 92];
export const ghe = () => `<ellipse cx="0" cy="9" rx="50" ry="8" fill="#0b2a3a" opacity=".28"/><path d="M-52 -14Q-44 9 -30 10H28Q44 8 53 -18Q30 -9 0 -9Q-30 -9 -52 -14Z" fill="#2f7fa8" ${S(2)}/><path d="M-49 -6Q-20 0 0 0Q30 0 49 -8" fill="none" stroke="#fff6e6" stroke-width="3.6"/><path d="M-45 1Q0 7 45 0" fill="none" ${S(1.6, '#e2442f')}/><circle cx="37" cy="-7" r="3.4" fill="#fff" ${S(1.3)}/><circle cx="38" cy="-7" r="1.4" fill="#1d1d1d"/><path d="M-22 -9V-27H2V-9Z" fill="#fff3da" ${S(1.7)}/><path d="M-27 -27H7L4 -33H-24Z" fill="#e2442f" ${S(1.7)}/><rect x="-17" y="-23" width="6" height="7" fill="#7fc4d6" ${S(1.2)}/><rect x="-8" y="-23" width="6" height="7" fill="#7fc4d6" ${S(1.2)}/><path d="M16 -9V-62" ${S(3.4)}/><path d="M16 -9V-62" ${S(1.4, '#b5804a')}/><path d="M17 -61Q28 -66 39 -60Q28 -56 17 -50Z" fill="#e2442f" ${S(1.5)}/><path d="M26.6 -61.4l1 2.4h2.6l-2 1.6 .8 2.5 -2.4 -1.5 -2.3 1.5 .8 -2.5 -2 -1.6h2.6Z" fill="#ffd84a"/>`;

// ---------- hình trên ô (đặt nằm trên mặt ô, tâm 0,0, cỡ ~26×20) ----------
const W = (w = 2.6) => `fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
export const TILE = {
  start: `<path d="M-7 9V-10" ${S(2.6)}/><path d="M-6 -10Q3 -14 12 -9Q5 -5 12 -1Q3 -4 -6 0Z" fill="#e2442f" ${S(1.6)}/>`,
  loc: `<path d="M-11 -8H11M-8 -3.4H9M-5 1.2H7M-1.6 5.8H5M1 10H3" ${W(3)}/>`,
  cay: `<path d="M-13 8L0 -10L13 8Z" fill="#e9cf96" ${S(1.6)}/><path d="M-4.6 8L0 -3L4.6 8Z" fill="#5a3a2a" ${S(1.2)}/>`,
  mat: crate(-3, 8, 1.15) + `<circle cx="9" cy="-5" r="6" fill="#fff" ${S(1.4)}/><path d="M6 -5H12" ${S(2.6, '#c62f2f')}/>`,
  them: `<rect x="-9" y="-10" width="14" height="19" rx="2.4" fill="#fff8e6" ${S(1.5)} transform="rotate(-8)"/><circle cx="7" cy="4" r="6" fill="#fff" ${S(1.4)}/><path d="M4 4H10M7 1V7" ${S(2.4, '#23864f')}/>`,
  bot: `<rect x="-9" y="-10" width="14" height="19" rx="2.4" fill="#fff8e6" ${S(1.5)} transform="rotate(-8)"/><circle cx="7" cy="4" r="6" fill="#fff" ${S(1.4)}/><path d="M4 4H10" ${S(2.4, '#d06420')}/>`,
  hoi: `<path d="M-9 -2H6Q6 9 -1.5 9Q-9 9 -9 -2Z" fill="#fff8e6" ${S(1.6)}/><path d="M6 0Q12 0 11 4Q9 7 5 6" fill="none" ${S(1.8)}/><path d="M-5 -6q-2 -3 0 -5M0 -6q-2 -3 0 -5" ${W(2)}/>`,
  ngap: `<path d="M-13 -5q4.3 -5 8.6 0t8.6 0t8.6 0M-13 2q4.3 -5 8.6 0t8.6 0t8.6 0M-13 9q4.3 -5 8.6 0t8.6 0t8.6 0" ${W(2.8)}/>`,
  pha: `<path d="M-13 2H13Q11 10 6 10H-6Q-11 10 -13 2Z" fill="#fff8e6" ${S(1.6)}/><path d="M-1 1V-11" ${S(1.8)}/><path d="M0 -11Q9 -8 10 -1H0Z" fill="#ffd35a" ${S(1.5)}/>`,
  cua: `<path d="M-7 9V-9Q0 -13 7 -9V9Z" fill="#e0b071" ${S(1.6)}/><circle cx="3.4" cy="1" r="1.3" fill="${INK}"/>`,
  cho: `<path d="M-12 -2H12L8 9H-8Z" fill="#f3cf6b" ${S(1.6)}/><path d="M-8 -2Q0 -16 8 -2" fill="none" ${S(1.8)}/><path d="M-9.6 3H9.6M-3 -2V9M3 -2V9" ${S(1, '#9a6a24')}/>`,
  sap: crate(0, 8, 1.25),
};

// ---------- đồ lăn lóc trên đường và bàn tay oẳn tù tì ----------
// gốc (0,0) là điểm chạm đất
export const GR_VB = [-18, -34, 36, 40];
export const durian = () => `<ellipse cx="1" cy="1" rx="13" ry="3.6" fill="#2a1b33" opacity=".26"/><path d="M-1 -22Q-1 -27 3 -29" fill="none" ${S(3.6, '#7a5310')}/><path d="M0 -23L3 -20.6 6.6 -21.6 7.6 -18 11.4 -17 10.8 -13.4 14 -11 11.6 -8 13 -4.4 9.4 -3.6 8.4 0 4.6 -1 1.8 1.4 -1.2 -.8 -4.8 .6 -6.4 -2.8 -10.2 -3 -9.8 -6.8 -13 -9 -10.6 -12 -11.6 -15.8 -8 -16.6 -7 -20.2 -3.4 -19.6Z" fill="#a8b83c" ${S(1.7)}/><path d="M-5 -15l1.4 -2.6 1.4 2.6M2 -16l1.4 -2.6 1.4 2.6M-7 -8l1.4 -2.6 1.4 2.6M0 -9l1.4 -2.6 1.4 2.6M6 -8l1.4 -2.6 1.4 2.6M-3 -3l1.4 -2.4 1.4 2.4" fill="none" ${S(1.2, '#5f6c1e')}/>`;
export const melon = () => `<circle r="14" fill="#4f9f45" ${S(2)}/><path d="M-9 -10Q-3 0 -9 10M0 -14Q5 0 0 14M9 -10Q14 0 9 10" fill="none" ${S(2.6, '#24602f')}/><path d="M-9 -5Q-7 -10 -2 -11" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>`;
const firecracker = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k}) rotate(16)"><rect x="-5" y="-9" width="10" height="20" rx="2" fill="#e2332f" ${S(1.5)}/><path d="M-5 -5H5M-5 7H5" ${S(1.6, '#ffd35a')}/><path d="M0 -9Q-1 -14 4 -16" fill="none" ${S(1.6)}/><path d="M4 -21l1.4 3.2 3.4 .4 -2.6 2.3 .8 3.4 -3 -1.8 -3 1.8 .8 -3.4 -2.6 -2.3 3.4 -.4Z" fill="#ffc531" ${S(1.1)}/></g>`;
// tâm (0,0), khung ~34×34
export const HAND = {
  bua: `<path d="M-12 -4Q-13 -11 -7 -11Q-5 -14 -1 -12Q2 -15 6 -12Q11 -13 12 -7Q15 1 11 8Q8 13 0 13Q-9 13 -11 7Z" fill="#ffd0a8" ${S(2)}/><path d="M-5 -11V-3M1 -12V-3M7 -11V-3M-12 -2Q-4 -5 2 0Q4 4 -1 5H-7" fill="none" ${S(1.6)}/>`,
  keo: `<path d="M-8 2L-13 -13Q-12 -17 -8 -15L-2 -3L3 -16Q7 -18 8 -14L5 0Q12 1 11 7Q9 13 1 13Q-8 13 -10 7Z" fill="#ffbf90" ${S(2)}/><path d="M5 0Q1 -3 -3 1M8 5Q3 2 -1 6" fill="none" ${S(1.6)}/>`,
  bao: `<path d="M-9 3L-14 -7Q-13 -11 -10 -9L-6 -3V-14Q-4 -17 -2 -14V-4V-16Q0 -19 2 -16V-4L4 -14Q6 -17 8 -13L7 -2L10 -8Q13 -10 14 -6L10 7Q7 13 0 13Q-6 13 -9 3Z" fill="#ffd0a8" ${S(2)}/>`,
};
export const HANDK = ['bua', 'keo', 'bao'];
export const handIcon = (v, sz = 40) => `<svg viewBox="-17 -20 34 36" width="${sz}" height="${sz}" aria-hidden="true">${HAND[HANDK[v]]}</svg>`;

// ---------- lá vật phẩm: hình minh hoạ, khung 80×60, tâm (0,0) ----------
const die = (n, x = 0, y = 0, s = 1, c = '#fff') => { const p = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n]; return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-15 -11L-9 -18H19L15 -11Z" fill="${lt(c, .5)}" ${S(1.8)}/><path d="M15 -11L19 -18V10L15 17Z" fill="${dk(c, .22)}" ${S(1.8)}/><rect x="-15" y="-11" width="30" height="28" rx="4" fill="${c}" ${S(2)}/>${p.map(([a, b]) => `<circle cx="${a * 8}" cy="${3 + b * 7.6}" r="2.9" fill="${n === 1 ? '#d6392f' : INK}"/>`).join('')}</g>`; };
export { die };
export const CARD_ART = {
  aomua: () => `<path d="M-13 -8Q-26 -4 -27 14L-17 16Q-16 6 -13 4V25H13V4Q16 6 17 16L27 14Q26 -4 13 -8Q14 -25 0 -26Q-14 -25 -13 -8Z" fill="#ffc531" ${S(2)}/><path d="M-9 -8Q-9 -20 0 -20Q9 -20 9 -8Q0 -2 -9 -8Z" fill="#7a5310" ${S(1.6)}/><path d="M0 -4V25" ${S(1.8)}/><circle cx="4" cy="4" r="1.6" fill="#7a5310"/><circle cx="4" cy="12" r="1.6" fill="#7a5310"/><path d="M-31 -20l-3 7M-24 -28l-3 7M30 -22l-3 7M23 -29l-3 7" ${S(2.4, '#5fb4d8')}/>`,
  gay: () => `<path d="M-22 22L20 -16" ${S(8)}/><path d="M-22 22L20 -16" ${S(4.6, '#c98f4e')}/><circle cx="21" cy="-17" r="6" fill="#a9703a" ${S(2)}/><path d="M-26 -4A24 24 0 0 1 -4 -24" fill="none" ${S(3, '#e2442f')}/><path d="M-10 -28L-2 -24.4L-7 -17" fill="none" ${S(3, '#e2442f')}/>`,
  ke: () => `<circle r="22" fill="#fff" ${S(2)}/><circle r="22" fill="none" stroke="#e2442f" stroke-width="6"/><path d="M-15 -15L15 15" stroke="#e2442f" stroke-width="6"/><circle r="25" fill="none" ${S(1.6)}/><rect x="-7" y="-11" width="14" height="20" rx="2.4" fill="#fff3da" ${S(1.7)} opacity=".95"/><path d="M-15 -15L15 15" stroke="#e2442f" stroke-width="5"/>`,
  voichuoi: () => `<ellipse cx="0" cy="19" rx="27" ry="5" fill="#2a1b33" opacity=".18"/><path d="M-3 -22Q2 -26 5 -21L6 -8Q24 -4 29 15Q18 6 8 8Q10 17 4 22Q-1 14 -3 8Q-14 6 -28 17Q-24 -4 -6 -8Z" fill="#ffd440" ${S(2)}/><path d="M-1 -10Q-2 2 2 14M4 -10Q14 -4 22 6M-4 -8Q-14 -3 -21 7" fill="none" ${S(1.5, '#c99a12')}/><path d="M-3 -22Q2 -26 5 -21L4.6 -17H-2.4Z" fill="#7a5310" ${S(1.5)}/>`,
  khoachan: () => `<path d="M-12 -2V-12Q-12 -26 0 -26Q12 -26 12 -12V-2" fill="none" ${S(8)}/><path d="M-12 -2V-12Q-12 -26 0 -26Q12 -26 12 -12V-2" fill="none" ${S(4.4, '#c6ccd4')}/><rect x="-19" y="-4" width="38" height="29" rx="5" fill="#f2b134" ${S(2.1)}/><path d="M-15 1H15" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/><circle cy="9" r="4" fill="${INK}"/><path d="M0 10V17" ${S(4)}/>`,
  giay: () => `<path d="M-22 12V-12H-8Q-6 -2 8 0Q24 2 24 12Z" fill="#e2442f" ${S(2.1)}/><path d="M-24 12H25V18H-24Z" fill="#fff6e6" ${S(1.9)}/><path d="M-6 -6L0 -9M-3 -2L4 -5" ${S(2, '#fff6e6')}/><path d="M-20 -13Q-34 -14 -36 -26Q-26 -24 -23 -21Q-26 -28 -22 -31Q-12 -25 -13 -13Z" fill="#fff" ${S(1.8)}/>`,
  thuyen: () => `<path d="M-32 4H32Q26 22 14 22H-14Q-26 22 -32 4Z" fill="#ff7a2e" ${S(2.1)}/><path d="M-27 11H27" stroke="#fff3d0" stroke-width="4"/><circle cx="-6" cy="-6" r="8.6" fill="#fff" ${S(2)}/><circle cx="-6" cy="-6" r="8.6" fill="none" stroke="#e2442f" stroke-width="4.4" stroke-dasharray="6.8 6.7"/><path d="M8 4L28 -22" ${S(3.2, '#b5804a')}/><path d="M25 -26l8 5 -5 7 -7 -4Z" fill="#c98f4e" ${S(1.6)}/><path d="M-36 27q6 -5 12 0t12 0t12 0t12 0t12 0" fill="none" ${S(2.6, '#4aa3c4')}/>`,
  dathang: () => crate(0, 22, 2.3) + `<path d="M-30 -16q8 -10 15 -1M15 -17q7 -9 15 1" fill="none" ${S(2.6, '#4aa3c4')}/><path d="M0 -33V-17M-6 -22L0 -15L6 -22" ${S(3.2, '#23864f')} fill="none"/>`,
  xivang: () => die(6, 0, 1, 1.25, '#ffd040') + `<path d="M-30 -16l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2ZM29 10l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6Z" fill="#fff" ${S(1.2)}/>`,
  qua: () => `<rect x="-20" y="-6" width="40" height="29" rx="2.6" fill="#e2442f" ${S(2.1)}/><rect x="-23" y="-13" width="46" height="10" rx="2.6" fill="#f0604a" ${S(2)}/><path d="M-4.4 -13H4.4V23H-4.4Z" fill="#ffd040" ${S(1.6)}/><path d="M0 -13Q-18 -14 -15 -25Q-6 -28 0 -13Q6 -28 15 -25Q18 -14 0 -13Z" fill="#ffd040" ${S(1.9)}/>`,
  ve: () => `<g transform="rotate(-10)"><path d="M-30 -14H30V-5Q24 -3 24 2Q24 7 30 9V18H-30V9Q-24 7 -24 2Q-24 -3 -30 -5Z" fill="#fff3da" ${S(2.1)}/><path d="M12 -12V16" ${S(1.8)} stroke-dasharray="3 4"/><path d="M-20 5H4Q2 13 -3 13H-13Q-18 13 -20 5Z" fill="#2f86c9" ${S(1.7)}/><path d="M-9 4V-9L3 2H-9" fill="#ffd35a" ${S(1.6)}/></g>`,
  ongnhom: () => `<g transform="rotate(-22)"><rect x="-4" y="-9" width="26" height="18" rx="2" fill="#3f6f8f" ${S(2)}/><rect x="-24" y="-6.6" width="21" height="13.2" rx="2" fill="#d99a3a" ${S(2)}/><rect x="20" y="-12" width="9" height="24" rx="2.4" fill="#ffd35a" ${S(2)}/><path d="M0 -5H16" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/></g><path d="M31 -24l8 -5M35 -13h7M26 -28l2 -6" ${S(2.6, '#ffb02e')}/>`,
  tay: () => `<path d="M-32 -12h12M-36 -2h14M-32 8h12" ${S(2.8, '#4aa3c4')}/><path d="M-14 -10Q-8 -16 2 -13L20 -11Q26 -10 25 -5Q24 -2 18 -2.6H27Q32 -2 31 3Q30 6 25 5.4H26Q30 7 28 11Q26 13.4 21 12.4Q22 17 17 18H-2Q-12 18 -15 12Z" fill="#ffd0a8" ${S(2.1)}/><path d="M-20 -13H-12V16H-20Z" fill="#2f7fa8" ${S(2)}/><path d="M8 -2.6H18M8 5.4H25M8 12.4H21" ${S(1.5)}/>`,
  coi: () => `<path d="M-14 -8H28V4H12A16 16 0 1 1 -14 -8Z" fill="#ffc531" ${S(2.2)}/><circle cx="-4" cy="8" r="8" fill="#fff3da" ${S(1.8)}/><circle cx="-2" cy="9" r="4" fill="#c8332f" ${S(1.4)}/><path d="M6 -8V-14H16V-8" fill="#e0a21a" ${S(1.8)}/><path d="M-24 -14l-7 -5M-17 -20l-3 -8M-28 -4h-8" ${S(2.8, '#e2442f')}/>`,
  bam: () => `<g fill="#7a5a3a" ${S(1.6)}><path d="M-24 14q-6 -2 -5 -9q3 -6 8 -2q4 6 1 10q-2 3 -4 1Z"/><path d="M-8 2q-6 -2 -5 -9q3 -6 8 -2q4 6 1 10q-2 3 -4 1Z"/></g><circle cx="17" cy="-8" r="12" fill="#fff" ${S(2.2)}/><path d="M17 -20V4M5 -8H29" ${S(1.8, '#e2442f')}/><circle cx="17" cy="-8" r="5.4" fill="none" ${S(2.2, '#e2442f')}/><path d="M-20 24Q2 26 14 12" fill="none" ${S(2.6, '#e2442f')} stroke-dasharray="4 6"/>`,
  daubung: () => `<path d="M-20 24Q-26 -4 -12 -14H12Q26 -4 20 24Z" fill="#8fc46a" ${S(2.2)}/><path d="M0 0m-9 6a9 9 0 1 1 9 9a5 5 0 1 1 3 -9" fill="none" ${S(3, '#3f6f2f')}/><path d="M-26 -16l5 5M26 -16l-5 5M-30 0h6M30 0h-6" ${S(2.8, '#e2442f')}/><path d="M-9 -20q-4 -5 0 -9M9 -20q-4 -5 0 -9" fill="none" ${S(2.4, '#6b8f3a')}/>`,
  muibanh: () => `<path d="M-24 10Q-24 -4 0 -4Q24 -4 24 10Q24 19 0 19Q-24 19 -24 10Z" fill="#e0953f" ${S(2.1)}/><path d="M-14 1l5 8M-3 -1l5 9M8 0l5 8" ${S(2.4, '#fbe0a8')}/><path d="M-14 -10q-6 -7 0 -12t0 -11M0 -10q-6 -7 0 -12t0 -11M14 -10q-6 -7 0 -12t0 -11" fill="none" ${S(3, '#fff')}/><path d="M-14 -10q-6 -7 0 -12t0 -11M0 -10q-6 -7 0 -12t0 -11M14 -10q-6 -7 0 -12t0 -11" fill="none" ${S(1.6, '#e2737a')}/>`,
  rao: () => `<path d="M-22 24V-16M22 24V-16" ${S(7)}/><path d="M-22 24V-16M22 24V-16" ${S(3.8, '#b5804a')}/><g><rect x="-31" y="-14" width="62" height="13" rx="2" fill="#fff" ${S(2.1)}/><path d="M-24 -14h11l-6 13h-11ZM-3 -14h11l-6 13h-11ZM18 -14h11l-6 13h-11Z" fill="#e2442f"/><rect x="-31" y="-14" width="62" height="13" rx="2" fill="none" ${S(2.1)}/><rect x="-31" y="4" width="62" height="10" rx="2" fill="#ffc531" ${S(2)}/></g><circle cx="0" cy="-22" r="5.6" fill="#ff7a2e" ${S(1.9)}/>`,
  dike: () => crate(-8, 21, 1.9) + `<path d="M12 22V6Q12 -2 20 -2Q28 -2 28 6V22Z" fill="#2f9e57" ${S(2)}/><circle cx="20" cy="-11" r="8.4" fill="#ffd0a8" ${S(2)}/><path d="M14 8Q4 4 0 -4" fill="none" ${S(6)}/><path d="M14 8Q4 4 0 -4" fill="none" ${S(3, '#2f9e57')}/><path d="M-18 -26v9M-22.6 -21.6h9.2" ${S(3.6, '#23864f')}/>`,
  coibao: () => `<path d="M-14 8L8 -10V22L-14 14Z" fill="#e2442f" ${S(2.1)}/><rect x="-25" y="4" width="12" height="14" rx="2" fill="#fff3da" ${S(2)}/><path d="M-20 18l3 9h6l-3 -10" fill="#4b4f58" ${S(1.8)}/><path d="M14 -4Q19 6 14 16M21 -10Q30 6 21 22M28 -16Q41 6 28 28" fill="none" ${S(3, '#ffb02e')}/><path d="M-22 -22L-12 -30L-2 -22Z" fill="#e9cf96" ${S(1.7)}/>`,
  rure: () => `<circle cx="-13" cy="-9" r="9" fill="#ffd0a8" ${S(2)}/><path d="M-27 22Q-27 3 -13 3Q1 3 1 22Z" fill="#2f86c9" ${S(2)}/><circle cx="16" cy="-6" r="8" fill="#e8b78a" ${S(2)}/><path d="M4 22Q4 5 16 5Q28 5 28 22Z" fill="#e2553a" ${S(2)}/><path d="M-4 -26H18V-15H8L2 -9V-15H-4Z" fill="#fff" ${S(1.8)}/><path d="M2 -20.4h.1M7 -20.4h.1M12 -20.4h.1" ${S(3)}/>`,
  dongcua: () => `<rect x="-19" y="-26" width="38" height="50" rx="2" fill="#8a5a34" ${S(2.2)}/><path d="M-6.4 -26V24M6.4 -26V24" ${S(1.4, '#5a3a20')}/><g transform="rotate(-8)"><rect x="-25" y="-8" width="50" height="17" rx="3" fill="#fff" ${S(2.1)}/><path d="M-19 .6H19" ${S(5, '#e2442f')}/></g><path d="M0 -12V-20" ${S(1.6)}/><circle cy="-21" r="2" fill="#ffd35a" ${S(1.2)}/>`,
  gianh: () => crate(0, 20, 2) + `<path d="M-36 -2H-22Q-14 -4 -13 2Q-14 7 -22 6H-36Z" fill="#ffd0a8" ${S(2)}/><path d="M36 -2H22Q14 -4 13 2Q14 7 22 6H36Z" fill="#c98a5a" ${S(2)}/><path d="M-6 -27l3 7M6 -27l-3 7M0 -30v8" ${S(3, '#ffb02e')}/>`,
  phatqua: () => `<g transform="translate(-19,8) scale(.62)"><rect x="-20" y="-6" width="40" height="29" rx="2.6" fill="#2f86c9" ${S(3)}/><path d="M-4.4 -6H4.4V23H-4.4Z" fill="#fff3d0" ${S(2)}/><path d="M0 -6Q-16 -10 -12 -18Q-4 -20 0 -6Q4 -20 12 -18Q16 -10 0 -6Z" fill="#fff3d0" ${S(2.4)}/></g><g transform="translate(19,8) scale(.62)"><rect x="-20" y="-6" width="40" height="29" rx="2.6" fill="#2f9e57" ${S(3)}/><path d="M-4.4 -6H4.4V23H-4.4Z" fill="#ffd040" ${S(2)}/><path d="M0 -6Q-16 -10 -12 -18Q-4 -20 0 -6Q4 -20 12 -18Q16 -10 0 -6Z" fill="#ffd040" ${S(2.4)}/></g><g transform="translate(0,-8) scale(.7)"><rect x="-20" y="-6" width="40" height="29" rx="2.6" fill="#e2442f" ${S(3)}/><path d="M-4.4 -6H4.4V23H-4.4Z" fill="#ffd040" ${S(2)}/><path d="M0 -6Q-16 -10 -12 -18Q-4 -20 0 -6Q4 -20 12 -18Q16 -10 0 -6Z" fill="#ffd040" ${S(2.4)}/></g>`,
  giayra: () => `<path d="M-33 22L-15 -14L3 22Z" fill="#e9cf96" ${S(2)}/><path d="M-21 22L-15 4L-9 22Z" fill="#5a3a2a" ${S(1.5)}/><g transform="translate(15,-3) rotate(8)"><rect x="-13" y="-20" width="26" height="36" rx="2" fill="#fff8e6" ${S(2.1)}/><path d="M-8 -12H8M-8 -6H8M-8 0H2" ${S(1.8, '#8a8f98')}/><circle cx="5" cy="8" r="5.6" fill="none" ${S(2.4, '#e2442f')}/><path d="M2.4 8l2 2 3.4 -4" fill="none" ${S(2, '#e2442f')}/></g>`,
  phao: () => firecracker(0, 6, 1.5) + `<path d="M-30 -14l7 3M-26 -26l5 6M30 -14l-7 3" ${S(2.8, '#ffb02e')}/>`,
  oantuti: () => `<g transform="translate(-21,3) scale(1.02)">${HAND.bua}</g><g transform="translate(20,3) scale(1.02)">${HAND.keo}</g><path d="M1 -26l-5 11h6l-5 11" fill="none" ${S(3, '#e2442f')}/>`,
  keo: () => `<path d="M-30 20Q-26 4 -10 8Q-2 -2 8 6Q24 2 30 18Q20 27 0 25Q-22 28 -30 20Z" fill="#f4e6a0" ${S(2)}/><path d="M-19 12v-18M-9 10v-24M12 9v-20M21 11v-14" ${S(5)}/><path d="M-19 12v-18M-9 10v-24M12 9v-20M21 11v-14" ${S(2.4, '#f4e6a0')}/><circle cx="-14" cy="-19" r="8.6" fill="#6cc283" ${S(2)}/><circle cx="17" cy="-18" r="8.6" fill="#ee9433" ${S(2)}/><path d="M-17 -19h.1M-11 -19h.1M14 -18h.1M20 -18h.1" ${S(2.6)}/>`,
  saysong: () => `<circle cx="0" cy="-3" r="20" fill="#bfe08a" ${S(2.2)}/><path d="M-10 -9m-4 0a4 4 0 1 1 4 4a2.4 2.4 0 1 1 1.4 -4M10 -9m-4 0a4 4 0 1 1 4 4a2.4 2.4 0 1 1 1.4 -4" fill="none" ${S(2)}/><path d="M-9 7q4.5 -5 9 0t9 0" fill="none" ${S(2.4)}/><path d="M-34 24q5.6 -6 11.2 0t11.2 0t11.2 0t11.2 0t11.2 0t11.2 0" fill="none" ${S(3, '#4aa3c4')}/><path d="M-22 -20q-4 -5 1 -8M22 -20q4 -5 -1 -8" fill="none" ${S(2.4, '#6b8f3a')}/>`,
  saurieng: () => `<g transform="translate(0,22) scale(1.75)">${durian()}</g>`,
  duahau: () => `<g transform="translate(9,2) scale(1.5)">${melon()}</g><path d="M-38 -8h15M-40 4h13M-36 16h12" ${S(3, '#4aa3c4')}/>`,
  pho: () => `<path d="M-29 -1H29Q27 23 11 24H-11Q-27 23 -29 -1Z" fill="#fdfbf5" ${S(2.2)}/><path d="M-22 9Q0 16 22 9" fill="none" ${S(2.6, '#3558b8')}/><ellipse cx="0" cy="-1" rx="29" ry="7.6" fill="#f0c98a" ${S(2)}/><path d="M-18 -2q4 -4 8 0t8 0t8 0" fill="none" ${S(2.2, '#fff8e6')}/><path d="M6 -4h7M-6 1h6" ${S(3, '#4f9a3f')}/><ellipse cx="-11" cy="1" rx="5" ry="2.2" fill="#b5604a" ${S(1.2)}/><path d="M12 -4L30 -28M17 -3L35 -25" ${S(3, '#b5763a')}/><path d="M-14 -14q-5 -6 0 -11M-3 -14q-5 -6 0 -11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  tanghinh: () => `<path d="M-34 -2Q-12 -12 0 -31Q12 -12 34 -2Q0 7 -34 -2Z" fill="#f3dfa4" ${S(2.1)}/><path d="M-20 -7Q0 -2 20 -7M-11 -15Q0 -12 11 -15" fill="none" ${S(1.4, '#b8924a')}/><path d="M-15 6V18Q-15 26 -8 26M15 6V18Q15 26 8 26M-4 27H4" fill="none" ${S(2.4)} stroke-dasharray="4.4 4.6"/><path d="M-7 13h.1M7 13h.1" ${S(4)}/><path d="M-29 14l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6ZM29 10l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6Z" fill="#fff" ${S(1.2)}/>`,
  trao: () => `<g transform="translate(-15,3) rotate(-12)"><rect x="-11" y="-15" width="22" height="30" rx="3" fill="#2f86c9" ${S(2)}/><rect x="-7" y="-11" width="14" height="22" rx="2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.8"/></g><g transform="translate(16,3) rotate(12)"><rect x="-11" y="-15" width="22" height="30" rx="3" fill="#e2553a" ${S(2)}/><rect x="-7" y="-11" width="14" height="22" rx="2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.8"/></g><path d="M-12 -20Q2 -31 16 -21M10 -27l7 6 -8 4M13 24Q-1 34 -14 25M-8 31l-7 -6 8 -4" fill="none" ${S(3, '#23864f')}/>`,
  quat: () => `<path d="M-6 14H8L11 26H-9Z" fill="#8a9aa8" ${S(2)}/><circle cx="1" cy="-4" r="21" fill="#dff1f6" ${S(2.2)}/>${[0, 120, 240].map(a => `<path transform="translate(1,-4) rotate(${a})" d="M0 0Q-9 -7 -5 -17Q6 -18 7 -8Q6 -2 0 0Z" fill="#4aa3c4" ${S(1.7)}/>`).join('')}<circle cx="1" cy="-4" r="4" fill="#ffd35a" ${S(1.8)}/><path d="M27 -16h11M29 -4h12M27 8h10" ${S(2.8, '#4aa3c4')}/>`,
  namcham: () => `<path d="M-22 -24H-9V0Q-9 11 0 11Q9 11 9 0V-24H22V0Q22 24 0 24Q-22 24 -22 0Z" fill="#e2442f" ${S(2.2)}/><path d="M-22 -24H-9V-13H-22ZM9 -24H22V-13H9Z" fill="#eef1f5" ${S(2)}/><path d="M-31 -30l3 6M-15 -34v6M31 -30l-3 6M15 -34v6" ${S(2.6, '#ffb02e')}/><path d="M-17 2Q-16 14 -5 18" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>`,
  veso: () => `<g transform="rotate(-7)"><path d="M-33 -19H33V19H-33Z" fill="#fff3da" ${S(2.1)}/><path d="M-33 -19H33V-8H-33Z" fill="#e2442f" ${S(1.8)}/><path d="M-27 -13.5H4" ${S(2.4, '#ffe9a8')}/>${[-22, -9, 4, 17].map((x, i) => `<circle cx="${x + 2}" cy="4.6" r="5.8" fill="${['#ffd040', '#8fc9e0', '#ffb7c8', '#a9d96a'][i]}" ${S(1.6)}/>`).join('')}</g><path d="M27 -29l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#ffd040" ${S(1.4)}/>`,
  thadu: () => `<path d="M-30 -10Q-28 -33 0 -33Q28 -33 30 -10Q22 -16 15 -10Q8 -16 0 -10Q-8 -16 -15 -10Q-22 -16 -30 -10Z" fill="#fff6e6" ${S(2.1)}/><path d="M-15 -10Q-13 -31 0 -33Q13 -31 15 -10Q8 -16 0 -10Q-8 -16 -15 -10Z" fill="#e2442f" ${S(1.8)}/><path d="M-30 -10L-8 6M-15 -10L-4 5M15 -10L4 5M30 -10L8 6" ${S(1.4)}/>` + crate(0, 26, 1.5),
  trada: () => `<path d="M-14 -20H14L10 25H-10Z" fill="#e9f5ee" ${S(2.1)}/><path d="M-12.6 -8H12.6L9.8 22.6H-9.8Z" fill="#d99a3a"/><path d="M-14 -20H14L10 25H-10Z" fill="none" ${S(2.1)}/><rect x="-8" y="-6" width="9" height="9" rx="2" fill="#fff" fill-opacity=".8" ${S(1.2)} transform="rotate(-12)"/><rect x="0" y="4" width="8" height="8" rx="2" fill="#fff" fill-opacity=".8" ${S(1.2)} transform="rotate(14)"/><path d="M5 -20L13 -33" ${S(3.4, '#e2442f')}/><path d="M-32 6v9M-36.5 10.5h9M31 -10v9M26.5 -5.5h9" ${S(3.2, '#23864f')}/>`,
  loa: () => `<path d="M-2 30V-2" ${S(5)}/><path d="M-2 30V-2" ${S(2.4, '#8a6a4a')}/><path d="M-16 -13L10 -25V7L-16 -3Z" fill="#8a9aa8" ${S(2.1)}/><path d="M-16 -13V-3H-24Q-28 -8 -24 -13Z" fill="#5f6f7f" ${S(2)}/><ellipse cx="10" cy="-9" rx="5" ry="16" fill="#c9d3dc" ${S(2)}/><path d="M20 -18Q25 -9 20 0M27 -24Q35 -9 27 6" fill="none" ${S(3, '#e2442f')}/><g transform="translate(18,18) rotate(10)"><rect x="-7" y="-9" width="14" height="18" rx="2" fill="#fff" ${S(1.7)}/><path d="M-3 -4h6M-3 0h6M-3 4h4" ${S(1.5, '#8a8f98')}/></g>`,
  buayeu: () => `<path d="M0 24C-34 2 -28 -24 -12 -24Q-3 -24 0 -14Q3 -24 12 -24C28 -24 34 2 0 24Z" fill="#ff5f7d" ${S(2.3)}/><path d="M-19 -9Q-18 -17 -11 -17" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M-33 13L31 -17" ${S(3.6)}/><path d="M-33 13L31 -17" ${S(1.6, '#ffd35a')}/><path d="M31 -17l-10 0M31 -17l-5 9M-33 13l-3 -7M-33 13l1 7" ${S(2.6)}/>`,
  hoclom: () => `<path d="M0 -8Q-14 -18 -31 -13V17Q-14 12 0 22Q14 12 31 17V-13Q14 -18 0 -8Z" fill="#fff8e6" ${S(2.2)}/><path d="M0 -8V22M-25 -6Q-14 -9 -6 -4M-25 1Q-14 -2 -6 3M25 -6Q14 -9 6 -4M25 1Q14 -2 6 3" fill="none" ${S(1.7, '#8a8f98')}/><path d="M0 -34l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1Z" fill="#ffd040" ${S(1.7)}/>`,
  voirong: () => `<path d="M-30 -26Q0 -34 30 -26Q31 -18 18 -15Q22 -8 12 -5Q15 2 7 5Q9 12 3 24Q-2 14 -5 10Q-12 8 -10 1Q-18 -2 -16 -9Q-30 -14 -30 -26Z" fill="#b9c4dc" ${S(2.2)}/><path d="M-24 -23Q0 -16 24 -23M-15 -11Q0 -5 16 -12M-9 0Q0 5 10 -2M-4 10Q1 13 5 8" fill="none" ${S(2.2, '#fff')}/><g transform="translate(-27,10) rotate(-20) scale(.62)">${crate(0, 8)}</g><g transform="translate(28,6) rotate(24) scale(.5)">${crate(0, 8)}</g>`,
};
for (let v = 1; v <= 6; v++) CARD_ART['xi' + v] = () => die(v, 0, 1, 1.3);
export const cardArt = k => `<svg viewBox="-42 -34 84 66" aria-hidden="true">${(CARD_ART[k] || (() => `<rect x="-14" y="-20" width="28" height="40" rx="4" fill="#fff8e6" ${S(2)}/><path d="M-6 -4h12M-6 4h12" ${S(2)}/>`))()}</svg>`;
export const ICO = {
  crate: `<svg viewBox="-10 -17 22 18.5" aria-hidden="true">${crate()}</svg>`,
  card: `<svg viewBox="-10 -12 20 24" aria-hidden="true"><rect x="-7" y="-10" width="14" height="20" rx="2.6" fill="#fff8e6" ${S(1.7)}/><path d="M-3 -4L3 4M3 -4L-3 4" ${S(1.7, '#2f8c96')}/></svg>`,
};

// ---------- trạng thái người chơi: hiện trên đầu nhân vật, dải lượt và thẻ người chơi ----------
// khung 28×28, tâm (0,0), nền tròn; màu nền đỏ = bất lợi, tím = bão, xám = vắng mặt, vàng = dẫn đầu
const tr = (c, inner) => `<circle r="12.4" fill="${c}" ${S(2)}/>${inner}`;
export const ST = {
  skip: tr('#8fc46a', `<path d="M-1 1m-5 1a5 5 0 1 1 5 5a2.8 2.8 0 1 1 1.6 -5" fill="none" ${S(2.4, '#2f4f1f')}/>`),
  stop: tr('#ffb9ae', `<path d="M-4.4 -1V-4Q-4.4 -8.6 0 -8.6Q4.4 -8.6 4.4 -4V-1" fill="none" ${S(2.4)}/><rect x="-6.4" y="-1.4" width="12.8" height="9.4" rx="2" fill="#f2b134" ${S(1.7)}/>`),
  ban: tr('#ffb9ae', `<rect x="-4.4" y="-6.6" width="8.8" height="13" rx="1.6" fill="#fff" ${S(1.6)}/><path d="M-7.4 -7.4L7.4 7.4" ${S(3.2, '#d6281e')}/>`),
  noTake: tr('#ffb9ae', crate(-.6, 6.4, .82) + `<path d="M-7.4 -7.4L7.4 7.4" ${S(3.2, '#d6281e')}/>`),
  sh: tr('#ffe2a8', `<path d="M-8 6L0 -8L8 6Z" fill="#e9cf96" ${S(1.7)}/><path d="M-3 6L0 -1L3 6Z" fill="#5a3a2a" ${S(1)}/>`),
  storm: tr('#8f7fd8', `<path d="M-7 -5.6H7M-5 -1.6H6M-3 2.4H4.4M-.6 6.2H2" ${W(2.6)}/>`),
  soon: tr('#ffd166', `<path d="M0 -8.4L8.4 6H-8.4Z" fill="#fff" ${S(1.7)}/><path d="M0 -3.4V1.4M0 4h.1" ${S(2.3, '#d6281e')}/>`),
  phao: tr('#ffe08a', firecracker(-1, 2.4, .72)),
  say: tr('#bfe08a', `<path d="M-6 -3.4l3.4 3M-2.6 -3.4l-3.4 3M2.6 -3.4l3.4 3M6 -3.4l-3.4 3" ${S(1.8)}/><path d="M-5 5.4q2.5 -3 5 0t5 0" fill="none" ${S(1.9)}/>`),
  cham: tr('#ffb9ae', `<path d="M-7 -3Q-1 -2 1 -6L4 -2Q8 -1 8 3.4H-7Z" fill="#fff" ${S(1.6)}/><path d="M-4 7.4H4M4 7.4l-2.4 -2M4 7.4l-2.4 2" ${S(1.7, '#d6281e')} transform="scale(-1,1)"/>`),
  yeu: tr('#ffc6d3', `<path d="M0 7.6C-11 0 -8.6 -8 -3.6 -8Q-1 -8 0 -4.8Q1 -8 3.6 -8C8.6 -8 11 0 0 7.6Z" fill="#ff4f6d" ${S(1.7)}/>`),
  keo: tr('#f4e6a0', `<circle cx="-4.4" cy="0" r="3.8" fill="#fff" ${S(1.7)}/><circle cx="4.4" cy="0" r="3.8" fill="#fff" ${S(1.7)}/><path d="M-3 0H3" ${S(3)}/>`),
  lo: tr('#ffb9ae', `<path d="M-8.4 0Q0 -8.6 8.4 0Q0 8.6 -8.4 0Z" fill="#fff" ${S(1.6)}/><circle r="3" fill="#3a2a20"/>`),
  hide: tr('#cfe9ff', `<path d="M-9 1Q-3 -1.6 0 -8Q3 -1.6 9 1Q0 3.8 -9 1Z" fill="#f3dfa4" ${S(1.5)}/><path d="M-4 5.4h.1M4 5.4h.1" ${S(2.6)}/>`),
  to: tr('#ffd9a0', `<path d="M0 8V-7M-5.4 -2L0 -8L5.4 -2" fill="none" ${S(3, '#c9551f')}/>`),
  used: tr('#d5dadd', `<path d="M0 -8l2.3 5 5.4 .6 -4 3.7 1.1 5.4 -4.8 -2.8 -4.8 2.8 1.1 -5.4 -4 -3.7 5.4 -.6Z" fill="#fff" ${S(1.4)}/><path d="M-7.6 -7.6L7.6 7.6" ${S(2.6, '#8a8f98')}/>`),
  away: tr('#d5dadd', `<rect x="-6.4" y="-4.4" width="12.8" height="9.6" rx="2.4" fill="#fff" ${S(1.6)}/><path d="M-2.6 .4h.1M2.6 .4h.1" ${S(2.6)}/><path d="M0 -4.4V-7.6" ${S(1.6)}/>`),
  last: tr('#ff8a76', `<path d="M-5 -1.4a5 5 0 1 1 10 0Q5 2 2.6 2.6V5.6H-2.6V2.6Q-5 2 -5 -1.4Z" fill="#fff" ${S(1.6)}/><path d="M-1.9 -1.2h.1M1.9 -1.2h.1" ${S(2.7)}/>`),
  top: tr('#ffd040', `<path d="M-7 4.6L-8 -4.6L-3.4 -.6L0 -7L3.4 -.6L8 -4.6L7 4.6Z" fill="#fff6cf" ${S(1.7)}/>`),
};
export const stIcon = (k, sz = 22) => `<svg viewBox="-14 -14 28 28" width="${sz}" height="${sz}" aria-hidden="true">${ST[k]}</svg>`;

// ---------- sự kiện chợ ---------- khung 40×40, tâm (0,0)
const hai = (x, y) => `<circle cx="${x}" cy="${y}" r="7.6" fill="#e2332f" ${S(1.8)}/><path d="M${x - 2.8} ${y - 1.6}a2.9 2.7 0 1 1 5 1.6L${x - 2.8} ${y + 3.8}H${x + 3.2}" fill="none" ${S(2.3, '#fff')}/>`;
export const EV = {
  chuong: `<path d="M-11 8Q-8 4 -8 -3Q-8 -12 0 -12Q8 -12 8 -3Q8 4 11 8Z" fill="#ffc531" ${S(2.2)}/><path d="M-3.6 11.4a3.7 3.7 0 0 0 7.2 0M0 -12V-15.4" fill="none" ${S(2.6)}/><path d="M-15 -8Q-15 -13 -12 -16M15 -8Q15 -13 12 -16" fill="none" ${S(2.2, '#e2332f')}/>`,
  vang: `<circle cx="-2" cy="-1" r="15" fill="#ffd040" ${S(2.2)}/><circle cx="-2" cy="-1" r="10.4" fill="#fffdf6" ${S(1.6)}/><path d="M-2 -8V-1L3 2" fill="none" ${S(2.8)}/>${hai(10.6, 10)}`,
  gio: `<path d="M-17 -6H5a5 5 0 1 0 -5 -5M-13 1H11a4.6 4.6 0 1 1 -4.4 5.6M-17 8H-3a4 4 0 1 1 -3.6 5" fill="none" ${S(6)}/><path d="M-17 -6H5a5 5 0 1 0 -5 -5M-13 1H11a4.6 4.6 0 1 1 -4.4 5.6M-17 8H-3a4 4 0 1 1 -3.6 5" fill="none" ${S(2.9, '#8fe0f5')}/>`,
  tron: `<path d="M0 -17L16.4 12.6H-16.4Z" fill="#ffd040" ${S(2.2)}/><circle cx="2.6" cy="-6.4" r="2.7" fill="${INK}"/><path d="M1.4 -2L-2.6 3.4L4 5.6L8.4 8.6M-2.6 3.4L-7.4 7.4M1 -1.4L6 .6" fill="none" ${S(2.4)}/><path d="M-9 17q3 -3 6 0t6 0t6 0" fill="none" ${S(2.4, '#4aa3c4')}/>`,
  dao: `<g transform="rotate(-14)"><path d="M-8 -14C-13 -14 -14 -7 -12 -3L-11 1H-5L-4 -4C-3 -9 -4 -14 -8 -14Z" fill="#c98f4e" ${S(1.9)}/><path d="M-11 3.6H-5.4L-5.8 7.4Q-8.4 9.6 -10.6 7.4Z" fill="#c98f4e" ${S(1.9)}/></g><g transform="translate(15.4,5) rotate(10)"><path d="M-7 -14C-12 -14 -13 -7 -11 -3L-10 1H-4L-3 -4C-2 -9 -3 -14 -7 -14Z" fill="#c98f4e" ${S(1.9)}/><path d="M-10 3.6H-4.4L-4.8 7.4Q-7.4 9.6 -9.6 7.4Z" fill="#c98f4e" ${S(1.9)}/></g>`,
  toi: `<circle r="17" fill="#22305c" ${S(2)}/><path d="M-6 4.4Q-9.4 1 -9.4 -3.4A9.4 9.4 0 0 1 9.4 -3.4Q9.4 1 6 4.4V7.4H-6Z" fill="#8e9bc4" ${S(1.9)}/><path d="M-5 10.4H5M-3 13.4H3M-3 3L-4 -3L0 -.6L4 -3L3 3" fill="none" ${S(2)}/><path d="M-12.4 -12.4L12.4 12.4" ${S(6)}/><path d="M-12.4 -12.4L12.4 12.4" ${S(3, '#ff6b57')}/>`,
  soi: `<rect x="-15" y="-14" width="17" height="24" rx="3" fill="#fff8e6" ${S(2)}/><path d="M-10 -8h7M-10 -3h7" ${S(2, '#2f8c96')}/><path d="M9.4 9.4L16 16" ${S(6)}/><path d="M9.4 9.4L16 16" ${S(2.8, '#c98f4e')}/><circle cx="4" cy="4" r="8.2" fill="#d5f1fb" ${S(2.3)}/><path d="M0 2.4Q1 -.6 4 -.8" fill="none" ${S(2, '#fff')}/>`,
  qua: `<rect x="-13" y="-3" width="26" height="18" rx="2" fill="#e2442f" ${S(2)}/><rect x="-15.4" y="-8" width="30.8" height="7.4" rx="2" fill="#ff7a5c" ${S(2)}/><path d="M0 -8V15" ${S(5, '#ffd040')}/><path d="M0 -8Q-11 -8 -9.4 -14Q-4 -18 0 -8Q4 -18 9.4 -14Q11 -8 0 -8Z" fill="#ffd040" ${S(1.9)}/>`,
  tra: `<path d="M-10 -9H10L7.4 15H-7.4Z" fill="#e9fbff" ${S(2.1)}/><path d="M-9 -3H9L7 13.4H-7Z" fill="#c98a2e"/><rect x="-5.4" y="-6" width="7" height="7" rx="1.4" fill="#fff" fill-opacity=".85" ${S(1.4)} transform="rotate(-12)"/><rect x="0" y="2" width="6" height="6" rx="1.2" fill="#fff" fill-opacity=".8" ${S(1.3)}/><path d="M3 -9L8 -18" ${S(3)}/><path d="M-10 -9H10L7.4 15H-7.4Z" fill="none" ${S(2.1)}/>`,
  trom: `<circle r="15.6" fill="#f3c79b" ${S(2.1)}/><path d="M-15.4 -4Q-14 -16 0 -16Q14 -16 15.4 -4Q0 -10 -15.4 -4Z" fill="#3b3f58" ${S(1.9)}/><path d="M-15 -3Q0 -7.4 15 -3Q14 5 7.4 4.4Q2 4 0 1Q-2 4 -7.4 4.4Q-14 5 -15 -3Z" fill="#2a2d42" ${S(1.4)}/><circle cx="-6.6" cy="-.6" r="2.4" fill="#fff"/><circle cx="6.6" cy="-.6" r="2.4" fill="#fff"/><path d="M-5 9.4Q1 12 6 8" fill="none" ${S(2.2)}/>`,
  tuan: `<path d="M-14 4H14V9Q0 13 -14 9Z" fill="#1f3c66" ${S(2)}/><path d="M-13 4Q-18 -6 -9 -11Q0 -16 9 -11Q18 -6 13 4Z" fill="#3f73b8" ${S(2.1)}/><path d="M-11 9.4Q0 17.4 11 9.4Q0 12.4 -11 9.4Z" fill="#17263f" ${S(1.8)}/><path d="M0 -9.4l2 3.8 4.2 .6 -3 3 .7 4.2 -3.9 -2 -3.9 2 .7 -4.2 -3 -3 4.2 -.6Z" fill="#ffd040" ${S(1.4)}/>`,
  roi: `${`<g transform="translate(-6,14) rotate(-24)">${crate(0, 0, 1)}</g>`}${`<g transform="translate(8,2) rotate(18)">${crate(0, 0, .82)}</g>`}<path d="M-14 -10L-11 -5M-6 -16L-4 -11M2 -17V-13" ${S(2.3, '#e2332f')}/>`,
  chuyen: `<g transform="rotate(-13)"><rect x="-13" y="-11" width="13" height="19" rx="2.4" fill="#fff8e6" ${S(1.9)}/><path d="M-9.6 -5.6h6M-9.6 -1.4h6" ${S(1.7, '#2f8c96')}/></g><g transform="rotate(13)"><rect x="0" y="-9" width="13" height="19" rx="2.4" fill="#ffd9a0" ${S(1.9)}/><path d="M3.4 -3.6h6M3.4 .6h6" ${S(1.7, '#c9551f')}/></g><path d="M-8 -14.6Q0 -20 8 -14.6M8 -14.6l-5 -1M8 -14.6l-.6 -4.6M8 15Q0 20 -8 15M-8 15l5 1M-8 15l.6 4.4" fill="none" ${S(2.3, '#e2332f')}/>`,
};
export const evIcon = (k, sz = 28) => `<svg viewBox="-20 -20 40 40" width="${sz}" height="${sz}" aria-hidden="true">${EV[k] || EV.chuong}</svg>`;

// ---------- biểu cảm nhanh ----------
const mat = (c, inner) => `<circle r="13" fill="${c}" ${S(2)}/><path d="M-9 -5Q-6 -10 -1 -10.6" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/>${inner}`;
export const EMO = {
  cuoi: mat('#ffd440', `<path d="M-7 -2Q-4.6 -6 -2.4 -2M2.4 -2Q4.6 -6 7 -2" fill="none" ${S(2)}/><path d="M-7 2H7Q5 9.6 0 9.6Q-5 9.6 -7 2Z" fill="#7a2420" ${S(1.7)}/><path d="M-3 8Q0 5.6 3 8Q0 10 -3 8Z" fill="#ff8f8f"/>`),
  khoc: mat('#ffd440', `<path d="M-7 -3L-2.6 -1.6M7 -3L2.6 -1.6" ${S(2)}/><path d="M-4 8Q0 3 4 8" fill="none" ${S(2)}/><path d="M-6 0Q-9.4 6 -6.4 8Q-3 7 -6 0ZM6 0Q9.4 6 6.4 8Q3 7 6 0Z" fill="#4aa8ff" ${S(1.3)}/>`),
  gian: mat('#ff7f5c', `<path d="M-8 -5L-2.4 -2M8 -5L2.4 -2" ${S(2.4)}/><circle cx="-4.6" cy="0" r="1.7" fill="${INK}"/><circle cx="4.6" cy="0" r="1.7" fill="${INK}"/><path d="M-4.4 7.4Q0 3.4 4.4 7.4" fill="none" ${S(2)}/>`),
  hoang: mat('#a9d8f2', `<circle cx="-4.8" cy="-2.6" r="3.2" fill="#fff" ${S(1.5)}/><circle cx="4.8" cy="-2.6" r="3.2" fill="#fff" ${S(1.5)}/><circle cx="-4.8" cy="-2.6" r="1.1" fill="${INK}"/><circle cx="4.8" cy="-2.6" r="1.1" fill="${INK}"/><ellipse cy="6" rx="3" ry="3.8" fill="#7a2420" ${S(1.6)}/>`),
  tim: `<path d="M0 12C-16 1 -13 -11 -5.6 -11Q-1.6 -11 0 -6.4Q1.6 -11 5.6 -11C13 -11 16 1 0 12Z" fill="#ff4f6d" ${S(2.1)}/><path d="M-8 -5Q-7.4 -7.6 -5 -7.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`,
  votay: `<g transform="rotate(-14 -4 0)"><path d="M-10 11V-3Q-10 -5 -8 -5V-9Q-8 -11 -6 -11Q-4.4 -11 -4.4 -9V-10Q-4.4 -12 -2.6 -12Q-1 -12 -1 -10V-7Q1 -7.6 1 -5V11Z" fill="#ffd0a8" ${S(1.8)}/></g><g transform="rotate(16 6 2)"><path d="M0 12V-2Q0 -4 2 -4V-7Q2 -9 3.8 -9Q5.4 -9 5.4 -7V-8Q5.4 -10 7 -10Q8.8 -10 8.8 -8V-5Q11 -5.6 11 -3V12Z" fill="#ffbf90" ${S(1.8)}/></g><path d="M-12 -13l-2 -3M0 -15v-3M11 -14l2 -3" ${S(2.2, '#ffb02e')}/>`,
  nhanh: `<circle r="12.6" fill="#fff" ${S(2.2)}/><path d="M0 -7.4V0L5 3.4" fill="none" ${S(2.5, '#e2442f')}/><path d="M-3 -14.6H3" ${S(3)}/><path d="M10.4 -10.4l2.4 -2.4" ${S(2.6)}/>`,
  camon: `<path d="M-13 11Q-14 2 -8 -2L-1.4 -11Q.6 -12.6 1.4 -10V4L-3 12Z" fill="#ffd0a8" ${S(1.8)}/><path d="M13 11Q14 2 8 -2L1.4 -11Q-.6 -12.6 -1.4 -10V4L3 12Z" fill="#ffbf90" ${S(1.8)}/><path d="M0 -10V5" ${S(1.4)}/><path d="M-12 -10l-2.4 -2.4M12 -10l2.4 -2.4" ${S(2.2, '#ffb02e')}/>`,
};
export const emoIcon = (k, sz = 34) => `<svg viewBox="-17 -19 34 34" width="${sz}" height="${sz}" aria-hidden="true">${EMO[k]}</svg>`;
