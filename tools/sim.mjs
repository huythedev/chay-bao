// Chạy thử hàng loạt ván: bot + "người chơi ngẫu nhiên" bấm bừa mọi hành động hợp lệ.
// node tools/sim.mjs [số ván] [nho|lon] [nhieu|sinhton] [số người, bỏ trống = đủ cỡ] [ván bắt đầu]
// EV=0: tắt sự kiện chợ (mặc định bật).
// Chợ Lớn chạy bằng đồng hồ giả: máy nghĩ đúng nhịp của server, người thật bấm sau 1,2–5 giây, nên đo được thời lượng ván.
import * as G from '../game.js';
const games = +process.argv[2] || 200, MAPID = process.argv[3] || 'nho', WIN = process.argv[4] || 'nhieu', FIXN = +process.argv[5] || 0, FROM = +process.argv[6] || 0;
const LON = MAPID === 'lon', PC = G.PACES[MAPID];
let clock = Date.now(); Date.now = () => clock;
let tFin = 0; const finMin = [], turnMs = [], mins = [], warnErr = []; let cr0 = [], swept = [], left = [];
const pick = a => a[Math.floor(Math.random() * a.length)];
const sk = {}, sum = {}, evs = {}; let sk0 = [];
let errors = 0, stuck = 0, finals = 0, rounds = [], used = {};
for (let g = FROM; g < FROM + games; g++) {
  const n = FIXN || (LON ? 8 + (g * 5) % 23 : 2 + (g % 5)), nt = LON ? [2, 3, 6].filter(k => n % k === 0) : [2], teams = n >= 4 && g % 3 === 0 && nt.length > 0, T = nt[g % nt.length] || 2;
  const cfg = Array.from({ length: n }, (_, i) => ({ name: 'P' + i, look: G.LK[i % G.LK.length], bot: i % 2 === 0, team: teams ? 1 + (i % T) : 0 }));
  let S;
  try {
    S = G.newGame(cfg, teams, { map: MAPID, win: WIN, ev: process.env.EV !== '0' }); sk0 = S.players.map(p => p.sk); const t0 = clock; let tk = S.log.length, tTurn = clock, cur = S.cur, lastMv = S.mv.k, zone = new Map(), act0 = clock;
    let steps = 0, idle = 0, mvK = S.mv.k, logN = S.logN, moves = 0;
    while (steps++ < 60000) {
      if (S.cur !== cur) { if (!S.final) turnMs.push(clock - tTurn); tTurn = clock; cur = S.cur; }
      if (S.over) { if (S.over.tie) { finals++; tFin = clock; G.act(S, S.over.tie[0], { t: 'final' }); continue; } break; }
      let did = false;
      const wait = () => { let w = 0; if (S.mv.k !== lastMv) { w = S.mv.path.length * PC.step; lastMv = S.mv.k; } return w; };
      if (G.pendingBot(S)) { clock += (S.choice || S.win ? PC.quick : PC.act) + wait(); did = G.botStep(S); }
      if (!did) {
        // người chơi ngẫu nhiên
        const seats = S.players.filter(p => !p.out && !p.bot).map(p => p.i);
        { const dl = S.win ? S.win.dl : S.hold > clock ? S.hold : S.tdl || Infinity, t = clock + wait() + 900 + Math.random() * 3100; // nghĩ 0,9–4 giây rồi bấm, trễ quá thì hết giờ
          if (LON && t >= dl) { clock = Math.max(clock, dl); did = G.tickTime(S, clock); } else clock = t; }
        for (const seat of did ? [] : seats) {
          const o = G.options(S, seat);
          const acts = [];
          if (o.choice) S.choice.opts.forEach(x => acts.push({ t: 'opt', v: x.v }));
          if (o.inWin) { acts.push({ t: 'pass' }, { t: 'pass' }); o.react.forEach(r => acts.push({ t: 'react', kind: r.kind, ref: r.ref })); }
          if (o.roll) acts.push({ t: 'roll' }, { t: 'roll' });
          if (o.shroll) acts.push({ t: 'shroll' });
          if (o.end) acts.push({ t: 'end' }, { t: 'end' });
          o.reach.forEach(n => acts.push({ t: 'move', n }));
          o.cards.forEach((u, i) => { if (u) acts.push({ t: 'card', i }); });
          if (o.skill) acts.push({ t: 'skill' });
          if (S.hold && (S.holdW || []).includes(seat)) acts.push({ t: 'hpass' });
          if (Math.random() < 0.03) acts.push({ t: 'pref', auto: Math.random() < 0.3, muteSk: Math.random() < 0.5 });
          if (acts.length) {
            const a = pick(acts);
            if (a.t === 'card') used[S.players[seat].hand[a.i]] = (used[S.players[seat].hand[a.i]] || 0) + 1;
            if (a.t === 'react') used['R:' + (a.kind === 'card' ? S.players[seat].hand[a.ref] : a.ref)] = (used['R:' + (a.kind === 'card' ? S.players[seat].hand[a.ref] : a.ref)] || 0) + 1;
            if (G.act(S, seat, a)) { did = true; break; }
          }
        }
      }
      if (!did && (S.win || S.hold)) { if (!LON) G.tickTime(S, Date.now() + 1e6); else { clock = Math.max(clock + 50, S.win ? S.win.dl : S.hold); G.tickTime(S, clock); } did = true; }
      if (!did) { if (++idle > 5) { stuck++; console.log('KẸT', g, S.phase, JSON.stringify(S.choice), S.cur, S.players[S.cur].bot, S.queue, 'ctrl', S.ctrl, 'steps', S.steps, 'pos', S.players[S.cur].pos, 'noMove', S.players[S.cur].noMove, 'win', JSON.stringify(S.win), 'opt', JSON.stringify(G.options(S, S.cur)), '\n   ' + S.log.slice(0, 10).join('\n   ')); break; } } else idle = 0;
      // kiểm tra bất biến
      { const nl = S.log.slice(0, Math.min(S.logN - logN, S.log.length)); logN = S.logN;
        for (const l of nl) { const m = /^Sự kiện vòng (\d+): (.+)\.$/.exec(l); if (m) { evs[m[2]] = (evs[m[2]] || 0) + 1; if (+m[1] !== S.round || S.round < 2 || G.EVENTS[S.ev.k].n !== m[2]) throw new Error('sự kiện sai vòng'); } }
        if (S.final && S.ev) throw new Error('chung kết còn sự kiện');
        if (nl.some(l => typeof l === 'string' && (l.startsWith('Lượt của ') || l.endsWith('được đi thêm lần nữa.')))) moves = 0;
        if (S.mv.k !== mvK) { mvK = S.mv.k; if (S.mv.who === S.cur && S.mv.path.length > 1 && S.phase !== 'over') { moves++; if (moves > 1) throw new Error('đi 2 lần trong một lượt'); } } }
      // Sinh tồn: ai bị loại thì ô họ đứng phải đã được báo trước ít nhất một lượt
      if (S.z) { for (const p of S.players) if (!p.out && !p.sh && G.stormSoon(S, p.pos)) zone.set(p.i, 1); if (S.players.filter(p => !p.out).length === 0) throw new Error('không còn ai'); if (S.over && !S.over.surv) throw new Error('Sinh tồn kết thúc sai cách'); }
      const tot = S.players.reduce((a, p) => a + p.hand.length, 0) + S.item.length + S.disc.length + Object.values(S.pl).filter(p => p.kind === 'card' && !S.players[p.seat].hand.includes(p.k)).length;
      if (S.players.some(p => p.cr < 0) || S.st.some(s => s.cr < 0)) throw new Error('số thùng âm');
      if (!S.over && S.players.some(p => !p.out && p.hand.length > 6) && !S.choice && !S.queue.length && !S.win) throw new Error('quá 6 lá');
      for (const p of S.players) if (!p.out && (p.sh ? p.pos !== -1 : !G.N[p.pos])) throw new Error(`vị trí sai: ${p.name} pos=${p.pos} sh=${p.sh}`);
    }
    if (steps >= 60000) { stuck++; console.log('QUÁ DÀI', g); }
    if (S.over && !teams) { const w = S.over.win; S.players.forEach(p => { const x = sk[sk0[p.i]] || (sk[sk0[p.i]] = [0, 0]); x[0]++; if (p.i === w) x[1] += n; }); } for (const p of S.players) for (const k in p.ss || {}) sum[k] = (sum[k] || 0) + p.ss[k];
    rounds.push(S.round); if (S.final) finMin.push((clock - tFin) / 6e4); mins.push((clock - t0) / 6e4); cr0.push(S.players.reduce((a, p) => a + p.cr, 0) / n); swept.push(S.swept || 0); left.push(S.st.filter(x => !x.dead).length);
  } catch (e) {
    errors++; console.log('LỖI ván', g, e.stack.split('\n').slice(0, 4).join(' | '));
    if (S) console.log('  phase', S.phase, 'cur', S.cur, 'pos', S.players.map(p => p.pos).join(','), 'tay', S.players.map(p => p.hand.length).join(','), 'choice', JSON.stringify(S.choice)?.slice(0, 120), 'queue', JSON.stringify(S.queue).slice(0, 200), '\n   ' + S.log.slice(0, 30).map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('\n   '));
    if (errors > 12) break;
  }
}
console.log({ games, n: FIXN || 'đủ cỡ', errors, stuck, finals, avgRound: (rounds.reduce((a, b) => a + b, 0) / rounds.length).toFixed(1), maxRound: Math.max(...rounds) });
{ const q = (a, k) => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length * k)] : 0, av = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  console.log({ map: MAPID, win: WIN, 'phút/ván': av(mins).toFixed(1), 'phút chung kết': av(finMin).toFixed(1), 'dài nhất': Math.max(...mins).toFixed(1), 'giây/lượt giữa': (q(turnMs, .5) / 1e3).toFixed(1), '90%': (q(turnMs, .9) / 1e3).toFixed(1), 'thùng/người': av(cr0).toFixed(2), 'sạp còn': av(left).toFixed(1), 'thùng bị cuốn': av(swept).toFixed(1) }); }
if (Object.keys(evs).length) console.log('sự kiện:', JSON.stringify(evs));
if (!process.env.GON) console.log('đã dùng:', Object.keys(used).length, 'loại', JSON.stringify(used));
if (process.env.SK) console.log('thắng so với trung bình theo kỹ năng (1 = ngang nhau):', Object.entries(sk).map(([k, [c, w]]) => [k, w / c, c]).sort((a, b) => b[1] - a[1]).map(([k, r, c]) => `${k} ${r.toFixed(2)}`).join(', '), '\ntổng:', JSON.stringify(sum));
