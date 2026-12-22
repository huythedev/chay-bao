// So hai bản trạng thái và chỉ giữ phần thay đổi. Dùng chung cho: luồng gửi trực tiếp, lịch sử ván (server) và trang web.
// f = { d: các khoá đổi, x: khoá bị xoá }. Mảng đổi ít phần tử: { $p: { chỉ số: giá trị mới }, n: độ dài }.
// Phần tử là object mà chỉ đổi vài trường: { $m: { chỉ số: { trường: giá trị } }, n } (trường bị xoá thì ghi null trong $x).
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const fields = o => { const m = {}; for (const k in o) m[k] = JSON.stringify(o[k]); return m; };
// ghi nhớ một giá trị để lần sau so: mảng thì nhớ từng phần tử, phần tử là object thì nhớ từng trường
const keep = v => Array.isArray(v) ? v.map(x => isObj(x) ? fields(x) : JSON.stringify(x)) : JSON.stringify(v);
const same = (a, b) => { if (typeof a === 'string' || typeof b === 'string') return a === b; const ka = Object.keys(a), kb = Object.keys(b); return ka.length === kb.length && ka.every(k => a[k] === b[k]); };

// prev: bộ nhớ của lần trước ({} cho lần đầu). Trả về { f, cur } với f = null nếu không có gì đổi.
export function diff(prev, obj, skip = []) {
  const d = {}, cur = {}; let any = false;
  for (const k of Object.keys(obj)) {
    if (skip.includes(k) || obj[k] === undefined) continue;
    const v = obj[k], o = prev[k], m = keep(v); cur[k] = m;
    if (Array.isArray(m) && Array.isArray(o)) {
      const ch = m.map((x, i) => i >= o.length || !same(x, o[i]) ? i : -1).filter(i => i >= 0);
      if (!ch.length && o.length === m.length) continue;
      any = true;
      const p = {}, mg = {}; let np = 0, nm = 0;
      for (const i of ch) {
        const a = m[i], b = o[i];
        if (typeof a !== 'string' && b && typeof b !== 'string' && Object.keys(b).every(f => f in a)) { const e = {}; for (const f in a) if (a[f] !== b[f]) e[f] = v[i][f]; mg[i] = e; nm++; }
        else { p[i] = v[i]; np++; }
      }
      if (np * 2 > m.length) d[k] = v;
      else { const q = { n: m.length }; if (np || !nm) q.$p = p; if (nm) q.$m = mg; d[k] = q; }
    } else if (Array.isArray(m) || Array.isArray(o) || m !== o) { any = true; d[k] = v; }
  }
  const x = Object.keys(prev).filter(k => !(k in cur));
  return { cur, f: any || x.length ? (x.length ? { d, x } : { d }) : null };
}
// trả về bản mới, không sửa bản cũ (giữ nguyên những phần không đổi)
export function patch(obj, f) {
  const o = { ...obj };
  for (const k in f.d) {
    const v = f.d[k];
    if (isObj(v) && (v.$p || v.$m)) {
      const a = (o[k] || []).slice(0, v.n);
      for (const i in v.$p || {}) a[+i] = v.$p[i];
      for (const i in v.$m || {}) a[+i] = { ...a[+i], ...v.$m[i] };
      o[k] = a;
    } else o[k] = v;
  }
  for (const k of f.x || []) delete o[k];
  return o;
}

// ---------- phía trang web: dựng lại toàn cảnh từ các gói tin ----------
// gói đầu: { q, now, r: f của phòng, s: f của ván, s0: 1 (ván mới, dựng lại từ đầu), L: dòng nhật ký mới, m: phần riêng của mình }
export function Net() {
  let room = {}, S = null, me = {}, q = 0;
  return function feed(p) { // trả về toàn cảnh V, hoặc null nếu lạc nhịp (phải nối lại)
    if (p.full) { room = {}; S = null; me = {}; } else if (p.q !== q + 1) return null;
    q = p.q;
    if (p.r) room = patch(room, p.r);
    if (p.m) me = patch(me, p.m);
    if (p.s0) S = p.s0 === 2 ? null : { log: [] };
    if (p.s) S = patch(S || { log: [] }, p.s);
    if (S && p.L) S = { ...S, log: p.L.slice().reverse().concat(S.log).slice(0, 150) };
    const V = { ...room, ...me, now: p.now }; delete V.hand; delete V.ch;
    if (S) {
      const left = t => t ? Math.max(0, t - p.now) : 0;
      V.S = { ...S, tdlLeft: left(S.tdl), holdLeft: left(S.hold) };
      if (me.pi >= 0 && me.hand) V.S.players = S.players.map((x, i) => i === me.pi ? { ...x, hand: me.hand } : x);
      if (me.ch) V.S.choice = me.ch;
    } else V.S = null;
    return V;
  };
}
