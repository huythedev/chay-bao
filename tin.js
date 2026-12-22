// Chạy Bão — đọc các dòng diễn biến của ván rồi gộp thành biển báo: ai, làm gì, với ai, kết quả ra sao.
// Một lá bài và hậu quả của nó là MỘT biển (dòng dưới được cập nhật), không phải nhiều tin rời.
import { CARDS, SKILLS, EVENTS } from './game.js';

const DEF = new Map();
for (const k in CARDS) DEF.set(CARDS[k].n, { k, kind: 'card', ...CARDS[k] });
for (const k in SKILLS) DEF.set(SKILLS[k].n, { k, kind: 'skill', ...SKILLS[k] });

const SKK = new Map(Object.entries(EVENTS).map(([k, d]) => [d.n, k]));
const KIND = [
  [/^hết thùng trong bão và bị loại/, 'loai'], [/^mất 1 thùng \(đứng trong bão\)\.$/, 'dung'], [/^trụ lại cuối cùng và thắng/, 'thang'],
  [/^ra (?:Búa|Kéo|Bao), /, 'ott'], [/^đang cầm pháo cháy/, 'phao'], [/^giẫm phải sầu riêng/, 'sau'], [/^nhặt được 1 thùng rơi/, 'nhat'], [/^làm rơi 1 thùng/, 'roi'],
  [/^húc (.+?), văng 1 lá/, 'huc'], [/^đem thùng tặng (.+)\.$/, 'tang'], [/^(vắng mặt, máy chơi thay|đã quay lại|nhờ máy chơi thay|đi khập khiễng)/, 'nho'],
  [/^(loạng choạng đi tới)/, 'say'],
  [/^lấy \d+ thùng của (.+)\.$/, 'cuop'], [/^mất 1 thùng \((.+)\)\.$/, 'mat'], [/^bị đưa vào Lều/, 'leu'], [/^đá (.+) sang ô bên cạnh/, 'da'],
  [/^(đang ở trong Lều, không di chuyển|không được di chuyển|sẽ không được di chuyển|lượt này không được di chuyển|mất lượt này|bị đau bụng|lội vào chỗ Ngập)/, 'khoa'],
  [/^vào Lốc Xoáy/, 'loc'], [/^(thắng với|lấy được thùng cuối)/, 'thang'], [/^(nghỉ chân|được mời trà)/, 'hoi'], [/^(lấy|hưởng ké) \d+ thùng ở sạp/, 'lay'], [/^trượt thêm 1 ô/, 'nho'],
  [/^(đổ ra|đổ để thoát|ra \d, vẫn kẹt)/, 'do'], [/^(bỏ lá|nhặt được|hết giờ|chưa có thùng|không có vật phẩm)/, 'nho'],
];

export function read(line, S, me) { // một dòng → { k: loại, who, to, m }
  const P = [...S.players].sort((a, b) => b.name.length - a.name.length), at = t => P.find(p => t.startsWith(p.name) && !/^[\p{L}\d]/u.test(t.slice(p.name.length)));
  const who = at(line), rest = who ? line.slice(who.name.length + 1) : line; let m;
  const say = [who && who.i === me ? 'Bạn ' + rest : line].map(t => { const n = S.players[me] && S.players[me].name; return n ? t.slice(0, 3) + t.slice(3).split(n).join('bạn') : t; })[0];
  const e = (k, o) => ({ k, who: who ? who.i : -1, to: -1, say, ...o });
  if (who) {
    if ((m = /^dùng (?:lá|kỹ năng) (.+?)(?: nhắm vào (.+))?\.$/.exec(rest)) && DEF.has(m[1])) { const t = m[2] ? P.filter(p => m[2].split(' và ').includes(p.name)) : []; return e('la', { def: DEF.get(m[1]), to: t.length ? t[0].i : -1, tos: t.map(p => p.i) }); }
    if ((m = /^ra (Búa|Kéo|Bao), (.+) ra (Búa|Kéo|Bao): (.+)\.$/.exec(rest))) { const t = at(m[2]); return e('ott', { to: t ? t.i : -1, m }); }
    for (const [re, k] of KIND) if ((m = re.exec(rest))) { const t = m[1] && at(m[1]); return e(k, { to: t ? t.i : -1, m }); }
    return e('kq');
  }
  if ((m = /^Lượt của (.+)\.$/.exec(line))) { const p = at(m[1]); return e('luot', { who: p ? p.i : -1 }); }
  if (/^Sang vòng/.test(line)) return e('vong');
  if ((m = /^Sự kiện vòng \d+: (.+)\.$/.exec(line)) && SKK.has(m[1])) return e('sukien', { ev: SKK.get(m[1]) });
  if ((m = /^Bão cuốn sạp (.+?)(?:, mất (\d+) thùng)?\.$/.exec(line))) return e('bao', { sap: m[1], n: +(m[2] || 0) });
  if ((m = /^Pháo nổ trên tay (.+)!$/.exec(line))) { const p = at(m[1]); return e('no', { who: p ? p.i : -1 }); }
  if ((m = /^Pháo nhảy từ (.+?) sang (.+)\.$/.exec(line))) { const p = at(m[2]); return e('nhay', { who: p ? p.i : -1 }); }
  if ((m = /^Bão tràn vào (.+?), cuốn (\d+) sạp(?:, mất (\d+) thùng)?\.$/.exec(line))) return e('vung', { h: `Bão tràn vào ${m[1]}`, m: `Cuốn ${m[2]} sạp${m[3] ? `, mất ${m[3]} thùng` : ''}. Ai còn đứng trong đó mất 1 thùng mỗi lượt.` });
  if (/^Bão phủ kín chợ/.test(line)) return e('vung', { h: 'Bão phủ kín chợ', m: 'Từ giờ mỗi lượt ai cũng mất 1 thùng.' });
  if ((m = /^Bão mạnh thêm: từ giờ mỗi lượt mất (\d+) thùng/.exec(line))) return e('vung', { h: 'Bão mạnh thêm', m: `Từ giờ mỗi lượt mất ${m[1]} thùng.` });
  if ((m = /^Vòng sau bão tràn vào (.+?), chạy khỏi đó ngay/.exec(line))) return e('canh', { h: `Bão sắp tràn vào ${m[1]}`, m: 'Chạy khỏi vùng viền cam trước vòng sau.' });
  if (/^Vòng sau bão phủ kín chợ/.test(line)) return e('canh', { h: 'Vòng sau bão phủ kín chợ', m: 'Không còn chỗ nào an toàn, giữ thật nhiều thùng.' });
  if (/^Lều Trú Ẩn bị bão cuốn/.test(line)) return e('kq');
  if (/^Đội .+ trụ lại/.test(line)) return e('thang');
  if (/^Đã hết \d+ vòng/.test(line)) return e('thang');
  if (/^(Hoà \d+ thùng|Đua chung kết!)/.test(line) || /thắng với \d+ thùng/.test(line)) return e('thang');
  if (/^(Đổ chọn người|Thứ tự lượt|Cây đổ|Sạp )/.test(line)) return e('nho');
  return e('kq');
}

export function Tin() {
  let st = null, id = 0;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  // lines: từ cũ tới mới. Trả về các biển cần hiện; cùng key là cập nhật biển đang treo.
  return (lines, S, me) => {
    const out = [], ten = i => i === me ? 'bạn' : S.players[i].name;
    const put = b => { const j = out.findIndex(o => o.key === b.key); if (j >= 0) out[j] = b; else out.push(b); };
    const open = o => { st = { key: ++id, who: -1, to: -1, art: null, h: '', sub: '', tone: 'bai', res: [], sap: [], ...o }; put(st); };
    const ket = () => { // dòng dưới: ưu tiên việc dính tới mình
      const leu = st.res.filter(e => e.k === 'leu'); let R = leu.length > 2 ? [{ say: `${leu.length} người vào Lều.`, to: -1, who: leu.some(e => e.who === me) ? me : -1 }, ...st.res.filter(e => e.k !== 'leu')] : st.res;
      R = [...R].sort((a, b) => (b.who === me || b.to === me) - (a.who === me || a.to === me)).slice(0, 2);
      const t = R.map(e => e.say).join(' '), s = st.sap.map(x => x[0]).join(', '), n = st.sap.reduce((a, x) => a + x[1], 0);
      if (st.sap.length) { st.h = st.sap.length > 1 ? `Bão cuốn ${st.sap.length} sạp` : `Bão cuốn sạp ${s}`; st.sub = [st.sap.length > 1 ? s + (n ? `. Mất ${n} thùng.` : '.') : n ? `Mất ${n} thùng hàng.` : 'Sạp không còn hàng.', t].filter(Boolean).join(' '); }
      else if (t) { st.sub = t; st.xong = true; }
      if (st.res.some(e => (e.k === 'cuop' && e.to === me) || (e.who === me && ['mat', 'leu', 'khoa', 'no', 'sau', 'dung'].includes(e.k)))) st.tone = 'xau';
      put({ ...st });
    };
    for (const line of lines) {
      const e = read(line, S, me);
      switch (e.k) {
        case 'luot': st = null; if (e.who === me) open({ kind: 'luot', who: me, h: 'Tới lượt bạn!', tone: 'toi' }); break;
        case 'do': case 'vong': st = null; break;
        case 'la': open({ kind: 'la', who: e.who, to: e.to, art: [e.def.kind, e.def.k], h: `${cap(ten(e.who))} dùng ${e.def.n}${e.tos.length ? ' với ' + e.tos.map(ten).join(' và ') : ''}`, sub: e.def.d, tone: e.def.atk && e.tos.includes(me) ? 'xau' : 'bai' }); break;
        case 'da': open({ kind: 'da', who: e.who, to: e.to, art: ['card', 'giay'], h: `${cap(ten(e.who))} đá ${ten(e.to)}`, tone: e.to === me ? 'xau' : 'bai' }); break;
        case 'loc': open({ kind: 'loc', who: e.who, art: ['o', 'loc'], h: `${cap(ten(e.who))} vào Lốc Xoáy`, sub: 'Bốc lá Bão…', tone: 'bao' }); break;
        case 'bao': if (!st || !['loc', 'bao', 'la'].includes(st.kind)) open({ kind: 'bao', art: ['o', 'loc'], tone: 'bao' }); st.sap.push([e.sap, e.n]); if (st.tone !== 'xau') st.tone = 'bao'; ket(); break;
        case 'thang': open({ kind: 'thang', who: e.who, h: e.say.replace(/\.$/, ''), tone: 'thang' }); break;
        case 'nho': break;
        case 'hoi': break;
        case 'sukien': open({ kind: 'sk', art: ['ev', e.ev], h: EVENTS[e.ev].n, sub: `Vòng này: ${EVENTS[e.ev].d[0].toLowerCase()}${EVENTS[e.ev].d.slice(1)}`, tone: 'suk' }); st = null; break;
        case 'vung': open({ kind: 'vung', art: ['st', 'storm'], h: e.h, sub: e.m, tone: 'bao' }); st = null; break;
        case 'canh': open({ kind: 'canh', art: ['st', 'soon'], h: e.h, sub: e.m, tone: 'bao' }); st = null; break;
        case 'loai': open({ kind: 'loai', who: e.who, art: ['st', 'last'], h: `${cap(ten(e.who))} bị loại`, sub: cap(e.say.replace(/^.*?, còn/, 'còn')), tone: e.who === me ? 'xau' : 'bao' }); st = null; break;
        case 'no': open({ kind: 'no', who: e.who, art: ['card', 'phao'], h: `Pháo nổ trên tay ${ten(e.who)}!`, tone: e.who === me ? 'xau' : 'bai' }); break;
        case 'phao': case 'nhay': if (e.who === me) { open({ kind: 'phao', who: me, art: ['card', 'phao'], h: 'Bạn đang cầm pháo cháy!', sub: 'Dừng cạnh ai đó để pháo nhảy sang họ, không thì mất 1 thùng.', tone: 'xau' }); st = null; } else if (st && st.kind === 'la') { st.res.push(e); ket(); } break;
        case 'ott': { const [, a, , b, kq] = e.m, hoa = /^hoà/.test(kq); if (!st || st.kind !== 'la') open({ kind: 'ott', who: e.who, to: e.to, art: ['card', 'oantuti'] }); st.h = `${a} gặp ${b}`; st.who = e.who; st.to = e.to; st.res = [{ say: hoa ? cap(kq) + '.' : `${cap((me >= 0 && kq === `${S.players[me].name} thắng`) ? 'bạn thắng' : kq)}!`, who: -1, to: -1 }]; ket(); break; }
        case 'lay': case 'kq': case 'nhat': case 'roi': case 'huc': case 'tang': case 'say': if (st && ['la', 'no', 'ott'].includes(st.kind)) { st.res.push(e); ket(); } break;
        default: // cuop, mat, leu, khoa
          if (st && !(st.kind === 'luot' && e.who !== me)) { st.res.push(e); ket(); }
          else if (!['khoa', 'dung', 'sau'].includes(e.k) || e.who === me) { open({ kind: 'don', who: e.who, to: e.to, art: e.k === 'sau' ? ['card', 'saurieng'] : e.k === 'dung' ? ['st', 'storm'] : ['o', e.k === 'leu' ? 'cay' : e.k === 'khoa' ? 'ngap' : 'mat'], h: e.k === 'dung' ? `${cap(ten(e.who))} đứng trong bão, mất 1 thùng` : e.k === 'mat' ? `${cap(ten(e.who))} mất 1 thùng` : e.say.replace(/\.$/, ''), sub: e.k === 'mat' ? cap(e.m[1]) + '.' : '', tone: e.who === me || e.to === me ? 'xau' : 'bai' }); }
      }
    }
    return out;
  };
}

// một dòng → hiệu ứng ngắn vẽ trên bàn: [tên hiệu ứng, chỉ số người (hoặc null), ms, màu] hoặc null; và chữ nổi trên đầu: [chỉ số, chữ, tốt/xấu]
export function hieuUng(line, S) {
  const P = [...S.players].sort((a, b) => b.name.length - a.name.length), tim = t => { const p = P.find(p => t.startsWith(p.name) && !/^[\p{L}\d]/u.test(t.slice(p.name.length))); return p ? p.i : null; };
  let m; const w = tim(line), rest = w == null ? line : line.slice(S.players[w].name.length + 1), o = { fx: null, pop: null };
  if ((m = /^Pháo nổ trên tay (.+)!$/.exec(line))) { const i = tim(m[1]); o.fx = ['no', i, 900]; o.pop = [i, 'Bùm!', -1]; }
  else if (/^Vòi rồng cuốn/.test(line)) o.fx = ['voirong', null, 1900];
  else if (/^Sự kiện vòng \d+: Chuyền Bài/.test(line)) o.fx = ['chuyen', null, 1900];
  else if (w == null) return o;
  else if (/^bật quạt khổng lồ/.test(rest)) o.fx = ['gio', w, 1200];
  else if (/^giơ nam châm/.test(rest)) o.fx = ['hut', w, 1200];
  else if (/^(đội nón|tung khói) tàng hình/.test(rest)) o.fx = ['khoi', w, 900];
  else if (/^mê /.test(rest)) { o.fx = ['timbay', w, 1500]; o.pop = [w, 'Mê rồi', -1]; }
  else if (/^phát lộc/.test(rest)) o.fx = ['loc', w, 1300];
  else if (/^giẫm phải sầu riêng/.test(rest)) { o.fx = ['khoi', w, 700, '#d8e07a']; o.pop = [w, 'Ui da!', -1]; }
  else if (/^say sóng/.test(rest)) o.pop = [w, 'Say sóng', -1];
  else if (/^húc /.test(rest)) o.pop = [w, 'Húc!', 1];
  else if (/^(không được di chuyển|sẽ không được|lượt này không|mất lượt|bị đau bụng|lội vào chỗ)/.test(rest)) o.pop = [w, 'Mất lượt', -1];
  else if (/^bị đưa vào Lều/.test(rest)) o.pop = [w, 'Vào lều', -1];
  else if (/^(nghỉ chân|được mời trà)/.test(rest)) o.pop = [w, 'Hồi kỹ năng', 1];
  else if (/^trượt thêm 1 ô/.test(rest)) o.pop = [w, 'Trượt!', 1];
  else if (/^không bị ảnh hưởng/.test(rest)) o.pop = [w, 'Không sao!', 1];
  else if (/^hết thùng trong bão và bị loại/.test(rest)) o.fx = ['khoi', w, 900, '#b9aef0'];
  return o;
}
