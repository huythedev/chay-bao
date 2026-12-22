// Âm thanh: nhạc nền lặp + hiệu ứng theo sự kiện. Soạn bằng HAw (project nguồn để ở audio/haw/, không đưa lên git).
// Dùng WebAudio: trình duyệt chỉ cho phát sau lần chạm/bấm đầu tiên, nên mọi thứ chờ tới lúc đó mới tải và bật.
const SFX = ['dice', 'step', 'crate_up', 'crate_down', 'card', 'card_lose', 'play', 'storm', 'shelter', 'water',
  'ferry', 'turn', 'win', 'heal', 'hit', 'cancel', 'chat'];
const LOOP_SEC = 24 * 4 * 60 / 126; // 24 ô nhịp ở 126 BPM
// độ to riêng từng hiệu ứng (đã chuẩn hoá đỉnh lúc xuất, đây là cân lại cho dễ nghe khi chơi)
const GAIN = { step: .8, chat: .8 };
const CSS = `
.sndwrap{position:relative}
.sndpop{position:absolute;right:0;top:calc(100% + 8px);z-index:60;width:250px;background:#fffaf0;color:#2b2118;border-radius:14px;
  box-shadow:0 10px 30px rgba(0,0,0,.3);padding:12px 14px;display:grid;gap:10px}
.sndpop[hidden]{display:none}
.sndrow{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4px 10px}
.sndrow label{display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer;min-height:32px}
.sndrow input[type=checkbox]{width:20px;height:20px;accent-color:#d9480f}
.sndrow input[type=range]{grid-column:1/-1;width:100%;accent-color:#d9480f}
.sndpop small{color:#7a6a55;line-height:1.35}`;

export function Sound(store) {
  const pref = (() => { try { return JSON.parse(store.get('cb-sound') || '{}'); } catch (e) { return {}; } })();
  const P = { music: pref.music ?? true, sfx: pref.sfx ?? true, mv: pref.mv ?? .45, sv: pref.sv ?? .8 };
  const save = () => store.set('cb-sound', JSON.stringify(P));
  let ctx = null, mGain, sGain, duck, bufs = {}, music = null, musicBuf = null, loading = null, unlocked = false;
  const last = {};

  function setup() {
    if (ctx) return;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    duck = ctx.createGain(); duck.connect(ctx.destination);
    mGain = ctx.createGain(); mGain.gain.value = P.music ? P.mv * P.mv : 0; mGain.connect(duck);
    sGain = ctx.createGain(); sGain.gain.value = P.sfx ? P.sv : 0; sGain.connect(ctx.destination);
  }
  const fetchBuf = u => fetch(u).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(a => ctx.decodeAudioData(a));
  function load() {
    if (loading || !ctx) return loading;
    loading = Promise.all(SFX.map(n => fetchBuf(`audio/sfx/${n}.mp3`).then(b => { bufs[n] = b; }, () => {})));
    return loading;
  }
  function startMusic() {
    if (!ctx || !P.music || music) return;
    const go = b => {
      if (music || !P.music) return;
      const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
      s.loopStart = 0; s.loopEnd = Math.min(b.duration, LOOP_SEC);
      s.connect(mGain); s.start(); music = s;
    };
    if (musicBuf) return go(musicBuf);
    fetchBuf('audio/nhac-nen.mp3').then(b => { musicBuf = b; go(b); }, () => {});
  }
  function stopMusic() { if (music) { try { music.stop(); } catch (e) {} music.disconnect(); music = null; } }

  // lần chạm đầu tiên: mở khoá âm thanh
  const unlock = () => {
    if (unlocked) return; unlocked = true;
    setup(); if (!ctx) return;
    ctx.resume(); load(); startMusic();
    removeEventListener('pointerdown', unlock, true); removeEventListener('keydown', unlock, true);
  };
  addEventListener('pointerdown', unlock, true); addEventListener('keydown', unlock, true);
  // ẩn tab thì tạm dừng cho đỡ tốn pin, quay lại thì chạy tiếp
  document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });

  function play(name, { vol = 1, delay = 0 } = {}) {
    if (!ctx || !P.sfx || document.hidden || ctx.state !== 'running') return;
    const b = bufs[name]; if (!b) return;
    const now = ctx.currentTime;
    if (last[name] && now - last[name] < .07) return; // cùng một tiếng dồn dập (vd. tua nhanh) thì bỏ bớt
    last[name] = now + delay;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; g.gain.value = vol * (GAIN[name] ?? 1);
    s.connect(g); g.connect(sGain); s.start(now + delay);
  }
  // hạ nhạc nền xuống một lúc (vd. nhạc thắng cuộc)
  function duckMusic(ms, to = .25) {
    if (!ctx) return;
    const t = ctx.currentTime, g = duck.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + .15);
    g.setValueAtTime(to, t + ms / 1000); g.linearRampToValueAtTime(1, t + ms / 1000 + 1.2);
  }
  function apply() {
    save(); if (!ctx) return;
    const t = ctx.currentTime;
    mGain.gain.setTargetAtTime(P.music ? P.mv * P.mv : 0, t, .08);
    sGain.gain.setTargetAtTime(P.sfx ? P.sv : 0, t, .05);
    if (P.music) startMusic();
  }

  // nút "Âm thanh" trên header + bảng chỉnh
  function mount(before) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const w = document.createElement('div'); w.className = 'sndwrap';
    w.innerHTML = `<button class="hbtn" type="button" aria-expanded="false" aria-controls="sndpop">Âm thanh</button>
<div class="sndpop" id="sndpop" hidden role="group" aria-label="Âm thanh">
  <div class="sndrow"><label><input type="checkbox" data-k="music"> Nhạc nền</label><input type="range" min="0" max="1" step=".05" data-k="mv" aria-label="Âm lượng nhạc nền"></div>
  <div class="sndrow"><label><input type="checkbox" data-k="sfx"> Hiệu ứng</label><input type="range" min="0" max="1" step=".05" data-k="sv" aria-label="Âm lượng hiệu ứng"></div>
  <small>Nhạc tự bật sau lần bấm đầu tiên trên trang.</small>
</div>`;
    before.parentNode.insertBefore(w, before);
    const btn = w.querySelector('button'), pop = w.querySelector('.sndpop');
    const sync = () => pop.querySelectorAll('[data-k]').forEach(i => { if (i.type === 'checkbox') i.checked = P[i.dataset.k]; else i.value = P[i.dataset.k]; });
    const setOpen = o => { pop.hidden = !o; btn.setAttribute('aria-expanded', o); if (o) sync(); };
    btn.addEventListener('click', () => setOpen(pop.hidden));
    pop.addEventListener('input', e => {
      const i = e.target, k = i.dataset.k; if (!k) return;
      P[k] = i.type === 'checkbox' ? i.checked : +i.value;
      if (k === 'music' && !P.music) stopMusic();
      apply();
      if (k === 'sv' || (k === 'sfx' && P.sfx)) play('card');
    });
    document.addEventListener('pointerdown', e => { if (!pop.hidden && !w.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { setOpen(false); btn.focus(); } });
  }

  // đọc / đổi một tuỳ chọn: music, mv (to nhỏ nhạc), sfx, sv (to nhỏ hiệu ứng)
  function chinh(k, v) { if (v === undefined) return P[k]; P[k] = v; if (k === 'music' && !v) stopMusic(); apply(); if (k === 'sv' || (k === 'sfx' && v)) play('card'); }
  return { play, duckMusic, mount, chinh };
}

// nhật ký ván → tiếng hiệu ứng. Trả về danh sách tên (cũ trước, mới sau), tối đa vài tiếng một lần.
const RULES = [
  [/^Sự kiện vòng/, 'turn'],
  [/^Pháo nổ|^Vòi rồng|^Bão tràn vào|^Bão phủ kín|^Bão mạnh thêm/, 'storm'],
  [/bị loại, còn|giẫm phải sầu riêng| húc |Dưa hấu lăn trúng|bật quạt khổng lồ/, 'hit'],
  [/nhặt được 1 thùng rơi|trúng độc đắc|đem thùng tặng|thùng cứu trợ|phát lộc/, 'crate_up'],
  [/làm rơi 1 thùng/, 'crate_down'],
  [/ ra (Búa|Kéo|Bao), /, 'play'],
  [/uống trà đá|đã quay lại/, 'heal'],
  [/đang cầm pháo cháy|Pháo nhảy|bị dính vào nhau|say sóng|mê .+, thùng lấy|Vòng sau bão/, 'cancel'],
  [/loạng choạng đi tới|kéo lê theo/, 'ferry'],
  [/tráo hết bài|giơ nam châm|đưa .+ 1 lá|đền 1 lá|mủi lòng/, 'card'],
  [/ dùng (lá|kỹ năng) /, 'play'],
  [/bị huỷ\.$|không có tác dụng|không bị ảnh hưởng|Không đổi chỗ được|bị cấm dùng|quên mất kỹ năng|hết giờ, máy làm thay|Không có lựa chọn hợp lệ/, 'cancel'],
  [/đá .+ sang ô bên cạnh/, 'hit'],
  [/lấy \d+ thùng của |mất \d+ thùng/, 'crate_down'],
  [/lấy \d+ thùng ở sạp|hưởng ké \d+ thùng|lấy được thùng cuối/, 'crate_up'],
  [/vào Lều Trú Ẩn|Cây đổ|kéo .+ vào Lều|Còi báo động/, 'shelter'],
  [/thoát khỏi Lều|ra khỏi Lều|kỹ năng đã hồi/, 'heal'],
  [/Ngập Nước/, 'water'],
  [/mất lượt|đau bụng|không được di chuyển|không được lấy thùng|bị Đóng Cửa|vẫn kẹt trong Lều/, 'cancel'],
  [/đi phà tới|trượt thêm 1 ô|chèo xuồng|được chở tới|đổi chỗ cho nhau|bám theo|tới cạnh mình|quen đường|bị đẩy đi|đi thêm lần nữa|Đi thêm 2 bước/, 'ferry'],
  [/bỏ lá|hất văng lá|trượt ngã|bỏ 1 vật phẩm|Mọi người khác bỏ/, 'card_lose'],
  [/nhặt được 1 vật phẩm|bốc thêm|Mỗi người bốc|lượm lại|bắt chước|nhận lại \d+ lá|vật phẩm của /, 'card'],
];
export function sfxFromLog(lines) {
  const out = [];
  for (const m of lines.slice(0, 8).reverse()) {
    const r = RULES.find(([re]) => re.test(m));
    if (r && !out.includes(r[1])) out.push(r[1]);
  }
  return out.slice(-3);
}
