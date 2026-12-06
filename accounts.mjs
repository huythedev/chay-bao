// Tài khoản + điểm rank của Chạy Bão. Lưu ở accounts.json (mật khẩu chỉ lưu dạng băm scrypt có muối).
import crypto from 'node:crypto';
import fs from 'node:fs';

export const START = 1500;          // điểm khởi đầu
export const PLAY = 8, LOSS = 0.5;   // điểm cộng mỗi ván đã chơi; phần bị trừ khi thua chỉ tính một nửa
const NAME_RE = /^[\p{L}\p{N}_.\- ]{2,16}$/u;
const key = n => String(n || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');

export function makeAccounts(file, admins = ['elaina']) {
  let db = { users: {}, tokens: {} };
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')); db.users ||= {}; db.tokens ||= {}; }
  catch (e) { if (e.code !== 'ENOENT') console.error('Không đọc được', file, e.message); }
  let saveT = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => fs.writeFile(file + '.tmp', JSON.stringify(db), e => { if (!e) fs.rename(file + '.tmp', file, () => {}); }), 300); };
  const hashPw = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString('hex');
  const newToken = k => { const t = crypto.randomBytes(24).toString('base64url'); db.tokens[sha(t)] = { k, at: Date.now() }; save(); return t; };
  let regLog = []; // chống tạo tài khoản hàng loạt

  const isAdmin = u => !!u && admins.includes(key(u.name));
  const pub = u => u && { name: u.name, rating: u.rating, games: u.games, wins: u.wins, ...(isAdmin(u) ? { admin: 1 } : {}) };
  const A = {
    key, isAdmin,
    get: k => db.users[k] || null,
    taken: name => !!db.users[key(name)],
    pub,
    byToken(t) { if (!t) return null; const e = db.tokens[sha(t)]; return e ? db.users[e.k] || null : null; },
    keyOf(u) { return key(u.name); },
    register(name, pw) {
      name = String(name || '').normalize('NFC').trim().replace(/\s+/g, ' ');
      if (!NAME_RE.test(name)) return { err: 'Tên tài khoản 2–16 ký tự: chữ, số, dấu cách, _ . -' };
      if (String(pw || '').length < 6) return { err: 'Mật khẩu ít nhất 6 ký tự.' };
      if (String(pw).length > 200) return { err: 'Mật khẩu dài quá.' };
      const k = key(name); if (db.users[k]) return { err: 'Tên này đã có người đăng ký.' };
      const now = Date.now(); regLog = regLog.filter(t => now - t < 3600e3);
      if (regLog.length >= 20) return { err: 'Đăng ký nhiều quá, thử lại sau ít phút.' };
      regLog.push(now);
      const salt = crypto.randomBytes(16).toString('hex');
      db.users[k] = { name, salt, hash: hashPw(pw, salt), rating: START, games: 0, wins: 0, hist: [], at: now };
      return { ok: 1, token: newToken(k), me: pub(db.users[k]) };
    },
    login(name, pw) {
      const u = db.users[key(name)];
      if (!u) return { err: 'Sai tên tài khoản hoặc mật khẩu.' };
      const now = Date.now();
      if (u.lock && now < u.lock) return { err: `Sai nhiều lần quá, thử lại sau ${Math.ceil((u.lock - now) / 1000)} giây.` };
      const ok = crypto.timingSafeEqual(Buffer.from(hashPw(pw, u.salt), 'hex'), Buffer.from(u.hash, 'hex'));
      if (!ok) { u.fails = (u.fails || 0) + 1; if (u.fails >= 5) { u.lock = now + 60e3; u.fails = 0; } save(); return { err: 'Sai tên tài khoản hoặc mật khẩu.' }; }
      u.fails = 0; u.lock = 0;
      return { ok: 1, token: newToken(key(name)), me: pub(u) };
    },
    logout(t) { if (t) { delete db.tokens[sha(t)]; save(); } return { ok: 1 }; },
    chpass(t, oldPw, pw) {
      const u = A.byToken(t); if (!u) return { err: 'Chưa đăng nhập.' };
      if (crypto.timingSafeEqual(Buffer.from(hashPw(oldPw, u.salt), 'hex'), Buffer.from(u.hash, 'hex')) === false) return { err: 'Mật khẩu cũ không đúng.' };
      if (String(pw || '').length < 6) return { err: 'Mật khẩu mới ít nhất 6 ký tự.' };
      u.salt = crypto.randomBytes(16).toString('hex'); u.hash = hashPw(pw, u.salt);
      const k = key(u.name); for (const [h, e] of Object.entries(db.tokens)) if (e.k === k) delete db.tokens[h]; // đăng xuất mọi máy khác
      return { ok: 1, token: newToken(k), me: pub(u) };
    },
    top(n = 30) {
      return Object.values(db.users).filter(u => u.games > 0).sort((a, b) => b.rating - a.rating || b.games - a.games).slice(0, n).map(pub);
    },
    // rs: [{k, s, team}] — s càng cao càng tốt; cùng đội (team > 0) thì không so với nhau.
    // Elo theo cặp: thắng/thua/hoà với từng người, chia trung bình. Người mới (dưới 5 ván) lên xuống nhanh hơn.
    // Không chia đều kiểu được bao nhiêu thì người khác mất bấy nhiêu: phần bị trừ chỉ tính một nửa (LOSS),
    // và ai chơi hết ván cũng được cộng PLAY điểm, nên tổng điểm cả bàn luôn tăng.
    rate(rs, room) {
      const seen = new Set(); rs = rs.filter(r => db.users[r.k] && !seen.has(r.k) && seen.add(r.k));
      if (rs.length < 2) return [];
      const R = rs.map(r => db.users[r.k].rating);
      const best = Math.max(...rs.map(r => r.s));
      const out = rs.map((r, i) => {
        let sum = 0, cnt = 0;
        rs.forEach((o, j) => {
          if (i === j || (r.team && r.team === o.team)) return;
          const E = 1 / (1 + 10 ** ((R[j] - R[i]) / 400)), Sc = r.s > o.s ? 1 : r.s < o.s ? 0 : 0.5;
          sum += Sc - E; cnt++;
        });
        const u = db.users[r.k], K = u.games < 5 ? 90 : 60, e = cnt ? K * sum / cnt : 0;
        return { k: r.k, d: Math.round((e < 0 ? e * LOSS : e) + PLAY), win: r.s === best };
      });
      const now = Date.now();
      return out.map(o => {
        const u = db.users[o.k], old = u.rating;
        u.rating = Math.max(0, old + o.d); u.games++; if (o.win) u.wins++;
        u.hist = (u.hist || []).concat([{ at: now, room, old, nw: u.rating }]).slice(-50);
        save();
        return { name: u.name, old, nw: u.rating, games: u.games };
      });
    },
  };
  return A;
}
