// Chạy thử hàng loạt ván: bot + "người chơi ngẫu nhiên" bấm bừa mọi hành động hợp lệ.
// node tools/sim.mjs [số ván]
import * as G from '../game.js';
const games = +process.argv[2] || 200;
const pick = a => a[Math.floor(Math.random() * a.length)];
let errors = 0, stuck = 0, finals = 0, rounds = [], used = {};
for (let g = 0; g < games; g++) {
  const n = 2 + (g % 5), teams = n >= 4 && g % 3 === 0;
  const cfg = Array.from({ length: n }, (_, i) => ({ name: 'P' + i, look: G.LK[i], bot: i % 2 === 0, team: teams ? 1 + (i % 2) : 0 }));
  let S;
  try {
    S = G.newGame(cfg, teams);
    let steps = 0, idle = 0, mvK = S.mv.k, logN = S.logN, moves = 0;
    while (steps++ < 20000) {
      if (S.over) { if (S.over.tie) { finals++; G.act(S, S.over.tie[0], { t: 'final' }); continue; } break; }
      let did = false;
      if (G.pendingBot(S)) did = G.botStep(S);
      if (!did) {
        // người chơi ngẫu nhiên
        const seats = S.players.filter(p => !p.out && !p.bot).map(p => p.i);
        for (const seat of seats) {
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
      if (!did && (S.win || S.hold)) { G.tickTime(S, Date.now() + 1e6); did = true; }
      if (!did) { if (++idle > 5) { stuck++; console.log('KẸT', g, S.phase, JSON.stringify(S.choice), S.cur, S.players[S.cur].bot, S.queue, 'ctrl', S.ctrl, 'steps', S.steps, 'pos', S.players[S.cur].pos, 'noMove', S.players[S.cur].noMove, 'win', JSON.stringify(S.win), 'opt', JSON.stringify(G.options(S, S.cur)), '\n   ' + S.log.slice(0, 10).join('\n   ')); break; } } else idle = 0;
      // kiểm tra bất biến
      { const nl = S.log.slice(0, Math.min(S.logN - logN, S.log.length)); logN = S.logN;
        if (nl.some(l => typeof l === 'string' && (l.startsWith('Lượt của ') || l.endsWith('được đi thêm lần nữa.')))) moves = 0;
        if (S.mv.k !== mvK) { mvK = S.mv.k; if (S.mv.who === S.cur && S.mv.path.length > 1) { moves++; if (moves > 1) throw new Error('đi 2 lần trong một lượt'); } } }
      const tot = S.players.reduce((a, p) => a + p.hand.length, 0) + S.item.length + S.disc.length + Object.values(S.pl).filter(p => p.kind === 'card' && !S.players[p.seat].hand.includes(p.k)).length;
      if (S.players.some(p => p.cr < 0) || S.st.some(s => s.cr < 0)) throw new Error('số thùng âm');
      if (!S.over && S.players.some(p => p.hand.length > 6) && !S.choice && !S.queue.length && !S.win) throw new Error('quá 6 lá');
      for (const p of S.players) if (!p.out && (p.sh ? p.pos !== -1 : !G.N[p.pos])) throw new Error(`vị trí sai: ${p.name} pos=${p.pos} sh=${p.sh}`);
    }
    if (steps >= 20000) { stuck++; console.log('QUÁ DÀI', g); }
    rounds.push(S.round);
  } catch (e) {
    errors++; console.log('LỖI ván', g, e.stack.split('\n').slice(0, 4).join(' | '));
    if (S) console.log('  phase', S.phase, 'cur', S.cur, 'pos', S.players.map(p => p.pos).join(','), 'tay', S.players.map(p => p.hand.length).join(','), 'choice', JSON.stringify(S.choice)?.slice(0, 120), 'queue', JSON.stringify(S.queue).slice(0, 200), '\n   ' + S.log.slice(0, 30).map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('\n   '));
    if (errors > 12) break;
  }
}
console.log({ games, errors, stuck, finals, avgRound: (rounds.reduce((a, b) => a + b, 0) / rounds.length).toFixed(1), maxRound: Math.max(...rounds) });
console.log('đã dùng:', Object.keys(used).length, 'loại', JSON.stringify(used));
