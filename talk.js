// Chat + voice chat trong phòng (chỉ chế độ nhiều máy).
// Chat: gửi qua /api {op:'chat'}, nhận qua SSE {chat:[...]} / {chatAll:[...]}.
// Voice: WebRTC nối thẳng giữa các máy (mesh, hợp với ≤ 10 người). Server chỉ chuyển tín hiệu (op 'rtc' → SSE {rtc}).
// Máy có mã (vid) nhỏ hơn là bên gọi (gửi offer), bên kia trả lời — hai bên không bao giờ gọi chéo nhau.

const ICON = {
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  head: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  micOff: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16"/>',
  hang: '<path d="M3 14c5-5 13-5 18 0l-2.5 2.5-3-1.5v-2.5a10 10 0 0 0-5 0V15l-3 1.5z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
  vol: '<path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6"/>',
  volOff: '<path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6"/>',
  hide: '<path d="M4 5h16v11H9l-5 4z"/><path d="M3 3l18 18"/>',
};
const svg = (k, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || '') ?? d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const QUICK = ['👍', '😂', '😱', 'GG', 'Nhanh lên nào!', 'Ối dồi ôi'];

const CSS = `
#talk{position:fixed;right:16px;bottom:16px;z-index:12;display:flex;flex-direction:column;align-items:flex-end;gap:8px;font:15px/1.4 'Be Vietnam Pro',system-ui,sans-serif;pointer-events:none}
#talk[hidden]{display:none}
#talk>*{pointer-events:auto}
.tfab{display:flex;align-items:center;gap:8px;min-height:48px;padding:6px 16px 6px 12px;border-radius:99px;border:2px solid #c9551f;background:var(--acc);color:#fff;font-weight:800;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35)}
.tfab:hover{filter:brightness(1.06)}
.tfab:focus-visible,.tpanel button:focus-visible,.tpanel input:focus-visible{outline:3px solid #2e67d1;outline-offset:2px}
.tfab .bd{min-width:22px;height:22px;border-radius:11px;background:#fff;color:#c9551f;font-size:13px;display:grid;place-items:center;padding:0 6px}
.tfab .bd:empty{display:none}
.tfab .vi{display:none;align-items:center;gap:3px;background:rgba(0,0,0,.22);border-radius:99px;padding:1px 8px 1px 5px;font-size:13px}
.tfab .vi.on{display:inline-flex}
.tfab .vi.live{background:#1f8a4c}
.tfab .vi.muted{background:#8a2a22}
.tpeek{max-width:min(320px,calc(100vw - 32px));background:var(--paper);color:var(--ink);border-radius:14px 14px 4px 14px;padding:8px 12px;box-shadow:0 8px 24px rgba(0,0,0,.35);cursor:pointer;animation:tpin .25s ease-out;overflow-wrap:anywhere}
.tpeek[hidden]{display:none}
.tpeek b{color:var(--nc,#1f2a30)}
@keyframes tpin{from{opacity:0;transform:translateY(8px)}}
.tpanel{width:min(380px,calc(100vw - 32px));height:min(560px,calc(100vh - 120px));background:var(--paper);color:var(--ink);border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.45);display:flex;flex-direction:column;overflow:hidden;border:2px solid #1f2a30}
.tpanel[hidden]{display:none}
.thd{display:flex;align-items:center;gap:8px;padding:10px 10px 10px 16px;background:#1b5068;color:#fff}
.thd h2{margin:0;font:800 20px/1.1 'Baloo 2',system-ui,sans-serif;flex:1}
.thd h2 small{font:600 13px 'Be Vietnam Pro',system-ui,sans-serif;opacity:.8;margin-left:6px}
.tib{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;border:0;background:transparent;color:inherit;cursor:pointer}
.tib:hover{background:rgba(255,255,255,.14)}
.tvoice{padding:10px 12px;border-bottom:1.5px solid var(--line);display:grid;gap:8px;background:#fff}
.tvrow{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.tvb{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:4px 12px;border-radius:10px;border:2px solid var(--ink);background:var(--ink);color:#fff;font-weight:700;cursor:pointer;font-size:14px}
.tvb.alt{background:transparent;color:var(--ink)}
.tvb.go{background:#1f8a4c;border-color:#156b3a}
.tvb.off{background:#b3261e;border-color:#8a1d17}
.tvb:disabled{opacity:.5;cursor:default}
.tvn{font-size:13px;color:var(--mute)}
.tvn.warn{color:#8a4b12}
.tppl{display:grid;gap:4px;max-height:132px;overflow:auto}
.tpp{display:flex;align-items:center;gap:8px;border:1.5px solid var(--line);background:var(--paper);border-radius:12px;padding:3px 4px 3px 6px;font-size:14px;font-weight:600;color:var(--ink);transition:box-shadow .12s}
.tpp>i{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#dcd3bf;color:#1f2a30}
.tpp>span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tpp>span em{font-style:normal;font-weight:400;font-size:12px;color:var(--mute)}
.tpp.sp{box-shadow:0 0 0 3px #2fbf6a}
.tpp.sp>i{background:#2fbf6a;color:#fff}
.tpp.mu>i{background:#e3b5b0;color:#8a1d17}
.tpp.lm>span{opacity:.55}
.tspk{flex:none;display:inline-flex;align-items:center;gap:4px;min-height:32px;padding:0 10px;border-radius:9px;border:1.5px solid var(--line);background:#fff;color:var(--ink);font-size:12px;font-weight:700;cursor:pointer}
.tspk:hover{border-color:var(--acc)}
.tspk.on{background:#b3261e;border-color:#8a1d17;color:#fff}
.tmsgs{flex:1;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:2px;overscroll-behavior:contain}
.tmsgs .empty{margin:auto;color:var(--mute);text-align:center;font-size:14px;max-width:240px}
.tm{align-self:flex-start;max-width:85%;margin-top:6px}
.tm.cont{margin-top:0}
.tm .n{font-size:12px;font-weight:800;color:var(--nc,#5a676c);margin:0 0 1px 10px}
.tm .n em{font-style:normal;font-weight:600;color:var(--mute)}
.tm .b{background:#fff;border:1.5px solid var(--line);border-radius:4px 14px 14px 14px;padding:5px 10px;white-space:pre-wrap;overflow-wrap:anywhere}
.tm.cont .b{border-radius:14px}
.tm time{font-size:11px;color:var(--mute);margin:0 6px}
.tm.me{align-self:flex-end;text-align:right}
.tm.me .b{background:#ffe2cf;border-color:#f3b48f;border-radius:14px 4px 14px 14px;text-align:left}
.tm.me.cont .b{border-radius:14px}
.tm.big .b{font-size:28px;line-height:1.1;background:none;border:0;padding:0 4px}
.tm .n{display:flex;align-items:center;gap:4px}
.tmute{display:inline-grid;place-items:center;width:24px;height:24px;border:0;border-radius:6px;background:transparent;color:var(--mute);cursor:pointer;opacity:0;transition:opacity .12s}
.tm:hover .tmute,.tmute:focus-visible{opacity:1}
@media(hover:none){.tmute{opacity:.6}}
.tmute:hover{background:#efe4c8;color:#b3261e}
.tmuted{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;padding:6px 12px;font-size:12px;color:var(--mute);background:#f4ead2;border-bottom:1.5px solid var(--line)}
.tmuted[hidden]{display:none}
.tmuted button{display:inline-flex;align-items:center;gap:4px;min-height:28px;border-radius:99px;border:1.5px solid var(--line);background:#fff;color:var(--ink);padding:0 4px 0 10px;font-size:12px;font-weight:600;cursor:pointer}
.tmuted button:hover{border-color:var(--acc)}
.tday{align-self:center;font-size:12px;color:var(--mute);margin:8px 0 2px}
.tquick{display:flex;gap:5px;padding:6px 10px 0;overflow-x:auto;scrollbar-width:none}
.tquick button{flex:none;min-height:32px;border-radius:99px;border:1.5px solid var(--line);background:#fff;color:var(--ink);padding:2px 10px;font-size:13px;font-weight:600;cursor:pointer}
.tquick button:hover{border-color:var(--acc)}
.tform{display:flex;gap:6px;padding:8px 10px 10px}
.tform input{flex:1;min-height:44px;border-radius:12px;border:1.5px solid #c9b98f;padding:6px 12px;background:#fff;color:var(--ink)}
.tform button{width:48px;min-height:44px;border-radius:12px;border:2px solid #c9551f;background:var(--acc);color:#fff;display:grid;place-items:center;cursor:pointer}
.tform button:disabled{opacity:.45;cursor:default}
.tcnt{font-size:11px;color:var(--mute);text-align:right;padding:0 14px 6px;margin-top:-6px}
.tcnt:empty{display:none}
@media(max-width:640px){
  body.has-talk{padding-bottom:68px}
  #talk{right:12px;bottom:12px}
  #talk.open{left:0;right:0;bottom:0;align-items:stretch}
  #talk.open .tfab,#talk.open .tpeek{display:none}
  .tpanel{width:100%;height:min(78vh,620px);border-radius:18px 18px 0 0;border-width:2px 0 0}
  .tfab{min-height:44px;padding:4px 12px 4px 10px}
  .tfab .lb{display:none}
}
@media(prefers-reduced-motion:reduce){.tpeek{animation:none}}
`;

export function Talk({ api, toast, esc, looks, onMsg }) {
  const $ = s => root.querySelector(s);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'talk'; root.hidden = true;
  root.innerHTML = `
    <section class="tpanel" id="tpanel" role="dialog" aria-label="Chat trong phòng" hidden>
      <div class="thd"><h2>Chat <small id="troom"></small></h2><button class="tib" data-t="close" aria-label="Đóng chat">${svg('x', 22)}</button></div>
      <div class="tvoice" id="tvoice"></div>
      <div class="tmuted" id="tmuted" hidden></div>
      <div class="tmsgs" id="tmsgs" aria-live="polite"></div>
      <div class="tquick">${QUICK.map(q => `<button type="button" data-t="quick" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <form class="tform" id="tform" autocomplete="off"><input id="tmsgi" maxlength="300" placeholder="Nhắn cho cả phòng…" aria-label="Tin nhắn"><button id="tsend" aria-label="Gửi" disabled>${svg('send', 20)}</button></form>
      <div class="tcnt" id="tcnt"></div>
    </section>
    <div class="tpeek" id="tpeek" hidden></div>
    <button class="tfab" id="tfab" data-t="open" aria-expanded="false">${svg('chat', 20)}<span class="lb">Chat</span><span class="bd" id="tbd"></span><span class="vi" id="tvi"></span></button>`;
  document.body.appendChild(root);
  const audioBox = document.createElement('div'); audioBox.hidden = true; document.body.appendChild(audioBox);

  let V = null, room = '', msgs = [], unread = 0, open = false, peekT = 0;
  // trạng thái voice của máy này
  const VC = { deaf: lsGet('cb-deaf', false), on: false, joining: false, vid: '', stream: null, track: null, muted: false, listen: false, why: '', ice: [], ctx: null, list: [] };
  const peers = new Map();   // vid → { pc, audio, cands: ICE tới trước khi có mô tả phiên }
  const lmute = new Set(lsGet('cb-vmute', []));   // người mình tự tắt tiếng voice (chỉ máy này, nhớ lại)
  const saveLmute = () => lsSet('cb-vmute', [...lmute].slice(-50));
  const level = new Map();   // vid → đang nói?
  // ẩn tin nhắn của từng người (theo mã công khai trong phòng), nhớ trên máy này
  const cmute = new Set((() => { try { return JSON.parse(localStorage.getItem('cb-cmute') || '[]'); } catch (e) { return []; } })());
  const saveCmute = () => { try { localStorage.setItem('cb-cmute', JSON.stringify([...cmute].slice(-50))); } catch (e) {} };
  const cname = new Map();   // mã công khai → tên gần nhất (để hiện trong danh sách đang ẩn)

  // ---------- chat ----------
  const nameColor = m => m.w || !looks[m.look] ? '#5a676c' : looks[m.look].c;
  const hhmm = t => new Date(t).toTimeString().slice(0, 5);
  const onlyEmoji = t => t.length <= 8 && /^(\p{Extended_Pictographic}|️|‍|\s)+$/u.test(t);
  function renderMsgs(stick) {
    const box = $('#tmsgs'); const atEnd = stick || box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    renderMuted();
    const shown = msgs.filter(m => !cmute.has(m.p));
    if (!shown.length) { box.innerHTML = `<p class="empty">${msgs.length ? 'Các tin nhắn đều đang bị ẩn.' : 'Chưa có tin nhắn nào. Chào cả phòng một câu đi!'}</p>`; return; }
    let h = '', prev = null;
    for (const m of shown) {
      const day = new Date(m.at).toDateString();
      if (!prev || new Date(prev.at).toDateString() !== day) h += `<div class="tday">${new Date(m.at).toLocaleDateString('vi-VN')}</div>`;
      const me = V && m.p === V.me, cont = prev && prev.p === m.p && prev.n === m.n && m.at - prev.at < 120e3;
      h += `<div class="tm${me ? ' me' : ''}${cont ? ' cont' : ''}${onlyEmoji(m.t) ? ' big' : ''}" style="--nc:${nameColor(m)}">`
        + (cont || me ? '' : `<p class="n">${esc(m.n)}${m.w ? ' <em>· đang xem</em>' : ''}<button type="button" class="tmute" data-t="cmute" data-p="${esc(m.p)}" title="Ẩn tin nhắn của ${esc(m.n)}" aria-label="Ẩn tin nhắn của ${esc(m.n)}">${svg('hide', 14)}</button></p>`)
        + `<div class="b">${esc(m.t)}</div><time datetime="${new Date(m.at).toISOString()}">${hhmm(m.at)}</time></div>`;
      prev = m;
    }
    box.innerHTML = h;
    if (atEnd) box.scrollTop = box.scrollHeight;
  }
  function renderMuted() {
    for (const m of msgs) cname.set(m.p, m.n);
    const box = $('#tmuted'), ids = [...cmute].filter(p => cname.has(p));
    box.hidden = !ids.length;
    box.innerHTML = ids.length ? `<span>Đang ẩn tin của:</span>${ids.map(p => `<button type="button" data-t="cunmute" data-p="${esc(p)}" title="Hiện lại tin nhắn của ${esc(cname.get(p))}">${esc(cname.get(p))}${svg('x', 14)}</button>`).join('')}` : '';
  }
  function badge() {
    $('#tbd').textContent = unread ? (unread > 9 ? '9+' : unread) : '';
    $('#tfab').setAttribute('aria-label', `Mở chat${unread ? `, ${unread} tin chưa đọc` : ''}`);
  }
  function peek(m) {
    const p = $('#tpeek'); p.style.setProperty('--nc', nameColor(m));
    p.innerHTML = `<b>${esc(m.n)}:</b> ${esc(m.t.length > 90 ? m.t.slice(0, 90) + '…' : m.t)}`; p.hidden = false;
    clearTimeout(peekT); peekT = setTimeout(() => { p.hidden = true; }, 4500);
  }
  function setOpen(on) {
    open = on; $('#tpanel').hidden = !on; root.classList.toggle('open', on);
    $('#tfab').setAttribute('aria-expanded', on); $('#tpeek').hidden = true;
    if (on) { unread = 0; badge(); renderMsgs(true); renderVoice(); if (matchMedia('(pointer:fine)').matches) $('#tmsgi').focus(); }
  }
  async function sendChat(text) {
    text = text.trim(); if (!text) return;
    const j = await api('chat', { text });
    return !j.err;
  }

  // ---------- voice: giao diện ----------
  function renderVoice() {
    const box = $('#tvoice'), list = V ? V.voice || [] : [];
    const others = list.filter(x => x.vid !== V?.me);
    let h = '<div class="tvrow">';
    if (!VC.on) {
      h += `<button class="tvb go" data-t="vjoin" ${VC.joining ? 'disabled' : ''}>${svg('head')}${VC.joining ? 'Đang vào…' : 'Vào voice'}</button>`;
      h += `<span class="tvn">${others.length ? `${others.length} người đang nói chuyện` : 'Chưa ai trong voice'}</span>`;
    } else {
      if (!VC.listen) h += `<button class="tvb ${VC.muted ? 'off' : 'alt'}" data-t="vmute" aria-pressed="${VC.muted}">${svg(VC.muted ? 'micOff' : 'mic')}${VC.muted ? 'Bật mic' : 'Tắt mic'}</button>`;
      h += `<button class="tvb ${VC.deaf ? 'off' : 'alt'}" data-t="vdeaf" aria-pressed="${VC.deaf}" title="${VC.deaf ? 'Nghe lại mọi người' : 'Tắt tiếng tất cả mọi người trên máy bạn'}">${svg(VC.deaf ? 'volOff' : 'vol')}${VC.deaf ? 'Bật loa' : 'Tắt loa'}</button>`;
      h += `<button class="tvb alt" data-t="vleave">${svg('hang')}Rời voice</button>`;
    }
    h += '</div>';
    if (VC.on && VC.listen) h += `<p class="tvn warn" style="margin:0">Đang chỉ nghe: ${esc(VC.why)}</p>`;
    if (VC.on && VC.deaf) h += `<p class="tvn warn" style="margin:0">Loa đang tắt: bạn không nghe thấy ai.</p>`;
    if (list.length) h += `<div class="tppl">${list.map(x => {
      const me = x.vid === V.me, sp = level.get(me ? 'me' : x.vid) && !x.muted, lm = lmute.has(x.vid);
      const state = x.muted ? 'tắt mic' : sp ? 'đang nói' : '';
      return `<div class="tpp${sp ? ' sp' : ''}${x.muted ? ' mu' : ''}${me ? ' me' : ''}${lm ? ' lm' : ''}" data-vid="${esc(x.vid)}"><i>${svg(x.muted ? 'micOff' : 'mic', 14)}</i><span>${esc(x.name)}${me ? ' (bạn)' : ''}${state ? ` <em>· ${state}</em>` : ''}</span>`
        + (me ? '' : `<button type="button" class="tspk${lm ? ' on' : ''}" data-t="lmute" data-vid="${esc(x.vid)}" aria-pressed="${lm}" title="${lm ? `Nghe lại ${esc(x.name)}` : `Tắt tiếng ${esc(x.name)} (chỉ trên máy bạn)`}">${svg(lm ? 'volOff' : 'vol', 14)}${lm ? 'Đã tắt' : 'Tắt tiếng'}</button>`)
        + '</div>';
    }).join('')}</div>`;
    box.innerHTML = h;
    // chỉ báo trên nút nổi
    const vi = $('#tvi');
    vi.className = 'vi' + (list.length ? ' on' : '') + (VC.on ? (VC.muted || VC.listen || VC.deaf ? ' muted' : ' live') : '');
    vi.innerHTML = list.length ? `${svg(VC.on && VC.deaf ? 'volOff' : VC.on && VC.muted ? 'micOff' : VC.on ? 'mic' : 'head', 14)}${list.length}` : '';
  }
  function paintLevels() { // đổi viền "đang nói" mà không vẽ lại cả khung
    root.querySelectorAll('.tpp').forEach(b => {
      const me = b.classList.contains('me'), k = me ? 'me' : b.dataset.vid;
      b.classList.toggle('sp', !!level.get(k) && !b.classList.contains('mu'));
    });
  }

  // ---------- voice: âm lượng (ai đang nói) ----------
  function meter(k, stream) {
    if (!VC.ctx) return null;
    try {
      const src = VC.ctx.createMediaStreamSource(stream), an = VC.ctx.createAnalyser();
      an.fftSize = 512; src.connect(an);
      return { k, an, buf: new Uint8Array(an.fftSize), src };
    } catch (e) { return null; }
  }
  const meters = new Map();
  setInterval(() => {
    if (!VC.on || !meters.size) return;
    let ch = false;
    for (const [k, m] of meters) {
      m.an.getByteTimeDomainData(m.buf);
      let s = 0; for (const v of m.buf) { const d = v - 128; s += d * d; }
      const talking = Math.sqrt(s / m.buf.length) > 6 && !(k === 'me' && VC.muted) && !lmute.has(k);
      if (!!level.get(k) !== talking) { level.set(k, talking); ch = true; }
    }
    if (ch && open) paintLevels();
  }, 150);

  // ---------- voice: WebRTC ----------
  // gom tín hiệu gửi đi theo từng người, gửi lần lượt để đối phương nhận đúng thứ tự
  const outQ = new Map();
  function sig(vid, item) {
    let q = outQ.get(vid); if (!q) { q = { items: [], busy: false, t: 0 }; outQ.set(vid, q); }
    q.items.push(item);
    clearTimeout(q.t); q.t = setTimeout(() => flushSig(vid), item.sdp ? 0 : 60);
  }
  async function flushSig(vid) {
    const q = outQ.get(vid); if (!q || q.busy || !q.items.length) return;
    q.busy = true; const items = q.items.splice(0);
    try { await api('rtc', { to: vid, data: { items } }); } catch (e) {}
    q.busy = false; if (q.items.length) flushSig(vid);
  }
  function newPeer(vid) {
    const pc = new RTCPeerConnection({ iceServers: VC.ice });
    const audio = document.createElement('audio'); audio.autoplay = true; audio.playsInline = true; audio.muted = lmute.has(vid) || VC.deaf; audioBox.appendChild(audio);
    const p = { pc, audio, cands: [] };
    pc.onicecandidate = e => { if (e.candidate) sig(vid, { c: e.candidate.toJSON() }); };
    pc.ontrack = e => {
      const s = e.streams[0] || new MediaStream([e.track]);
      audio.srcObject = s; audio.play().catch(() => needTap());
      meters.delete(vid); const m = meter(vid, s); if (m) meters.set(vid, m);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') { // hỏng: đóng rồi bên gọi sẽ gọi lại
        closePeer(vid); setTimeout(reconcile, 1500);
      }
    };
    peers.set(vid, p);
    return p;
  }
  function closePeer(vid) {
    const p = peers.get(vid); if (!p) return;
    try { p.pc.close(); } catch (e) {}
    p.audio.srcObject = null; p.audio.remove();
    peers.delete(vid); meters.delete(vid); level.delete(vid); outQ.delete(vid);
  }
  async function call(vid) {
    const p = newPeer(vid), pc = p.pc;
    if (VC.track) pc.addTransceiver(VC.track, { direction: 'sendrecv', streams: [VC.stream] });
    else pc.addTransceiver('audio', { direction: 'recvonly' });
    try { await pc.setLocalDescription(await pc.createOffer()); sig(vid, { sdp: pc.localDescription.toJSON() }); }
    catch (e) { console.warn('voice offer', e); closePeer(vid); }
  }
  async function handle(vid, it) {
    if (it.sdp && it.sdp.type === 'offer') {
      if (peers.has(vid)) closePeer(vid);
      const p = newPeer(vid), pc = p.pc;
      await pc.setRemoteDescription(it.sdp);
      const tr = pc.getTransceivers()[0];
      if (tr) { if (VC.track) { await tr.sender.replaceTrack(VC.track); tr.sender.setStreams?.(VC.stream); tr.direction = 'sendrecv'; } else tr.direction = 'recvonly'; }
      await pc.setLocalDescription(await pc.createAnswer());
      sig(vid, { sdp: pc.localDescription.toJSON() });
      for (const c of p.cands.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      return;
    }
    const p = peers.get(vid); if (!p) return;
    if (it.sdp && it.sdp.type === 'answer') {
      if (p.pc.signalingState !== 'have-local-offer') return;
      await p.pc.setRemoteDescription(it.sdp);
      for (const c of p.cands.splice(0)) await p.pc.addIceCandidate(c).catch(() => {});
    } else if (it.c) {
      if (p.pc.remoteDescription) await p.pc.addIceCandidate(it.c).catch(() => {});
      else p.cands.push(it.c);
    }
  }
  // tín hiệu từ một người được xử lý lần lượt (offer xong mới tới ICE); bên gửi cũng gửi lần lượt nên không bị đảo thứ tự
  const chains = new Map();
  function onRtc({ from, data }) {
    if (!VC.on || !data || !Array.isArray(data.items)) return;
    for (const it of data.items)
      chains.set(from, (chains.get(from) || Promise.resolve()).then(() => VC.on && handle(from, it)).catch(e => console.warn('voice', e)));
  }
  // so danh sách voice từ server với các kết nối đang có
  function reconcile() {
    if (!VC.on || !VC.vid) return;
    const ids = new Set(VC.list.map(x => x.vid).filter(v => v !== VC.vid));
    for (const vid of [...peers.keys()]) if (!ids.has(vid)) closePeer(vid);
    for (const vid of [...chains.keys()]) if (!ids.has(vid)) chains.delete(vid);
    for (const vid of ids) if (!peers.has(vid) && VC.vid < vid) call(vid);
  }
  let tapAsked = false;
  function needTap() { // trình duyệt chặn tự phát âm thanh: chờ một lần chạm
    if (tapAsked) return; tapAsked = true;
    toast('Chạm vào màn hình một lần để nghe voice chat.', 5000);
    const go = () => { tapAsked = false; for (const p of peers.values()) p.audio.play().catch(() => {}); VC.ctx?.resume(); };
    addEventListener('pointerdown', go, { once: true, capture: true });
  }

  async function joinVoice() {
    if (VC.on || VC.joining) return;
    if (!window.RTCPeerConnection) return toast('Trình duyệt này không hỗ trợ voice chat.');
    VC.joining = true; renderVoice();
    VC.listen = false; VC.why = '';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      VC.listen = true; VC.why = 'trình duyệt chỉ cho dùng micro khi mở bằng link https (Funnel) hoặc localhost.';
    } else {
      try {
        VC.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
        VC.track = VC.stream.getAudioTracks()[0] || null;
        if (!VC.track) { VC.listen = true; VC.why = 'không tìm thấy micro.'; }
      } catch (e) {
        VC.listen = true;
        VC.why = e && e.name === 'NotAllowedError' ? 'bạn chưa cho phép dùng micro (bật lại trong cài đặt trang).' : e && e.name === 'NotFoundError' ? 'không tìm thấy micro.' : 'không mở được micro.';
      }
    }
    try { VC.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { VC.ctx = null; }
    if (VC.track) { VC.track.enabled = !VC.muted; const m = meter('me', VC.stream); if (m) meters.set('me', m); }
    VC.on = true; // nhận offer ngay cả khi server chưa trả lời xong
    const j = await api('voice', { on: true, muted: VC.muted || VC.listen });
    VC.joining = false;
    if (j.err) { stopVoice(); renderVoice(); return; }
    VC.vid = j.vid; VC.ice = j.ice || [];
    toast(VC.listen ? 'Đã vào voice (chỉ nghe).' : 'Đã vào voice. Mọi người trong voice nghe được bạn.');
    reconcile(); renderVoice();
  }
  function stopVoice() {
    for (const vid of [...peers.keys()]) closePeer(vid);
    chains.clear(); outQ.clear(); meters.clear(); level.clear();
    if (VC.stream) VC.stream.getTracks().forEach(t => t.stop());
    try { VC.ctx?.close(); } catch (e) {}
    Object.assign(VC, { on: false, joining: false, vid: '', stream: null, track: null, listen: false, why: '', ctx: null });
  }
  async function leaveVoice() { stopVoice(); renderVoice(); await api('voice', { on: false }); }
  function applyMute() { for (const [vid, p] of peers) p.audio.muted = VC.deaf || lmute.has(vid); }
  function toggleMute() {
    if (!VC.on || VC.listen) return;
    VC.muted = !VC.muted; if (VC.track) VC.track.enabled = !VC.muted;
    api('voice', { muted: VC.muted }); renderVoice();
  }

  // ---------- sự kiện ----------
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-t]'); if (!b || !b.dataset.t) { if (e.target.closest('#tpeek')) setOpen(true); return; }
    const t = b.dataset.t;
    if (t === 'open') return setOpen(!open);
    if (t === 'close') return setOpen(false);
    if (t === 'quick') return sendChat(b.dataset.q);
    if (t === 'vjoin') return joinVoice();
    if (t === 'vleave') return leaveVoice();
    if (t === 'vmute') return toggleMute();
    if (t === 'vdeaf') { VC.deaf = !VC.deaf; lsSet('cb-deaf', VC.deaf); applyMute(); toast(VC.deaf ? 'Đã tắt loa: bạn không nghe thấy ai trong voice.' : 'Đã bật loa.'); return renderVoice(); }
    if (t === 'cmute' || t === 'cunmute') {
      const p = b.dataset.p; if (t === 'cmute') cmute.add(p); else cmute.delete(p); saveCmute();
      if (t === 'cmute') toast(`Đã ẩn tin nhắn của ${cname.get(p) || 'người này'}. Bấm tên ở đầu khung chat để hiện lại.`);
      renderMsgs(); return;
    }
    if (t === 'lmute') {
      const vid = b.dataset.vid; if (lmute.has(vid)) lmute.delete(vid); else lmute.add(vid); saveLmute();
      applyMute();
      return renderVoice();
    }
  });
  const inp = $('#tmsgi');
  inp.addEventListener('input', () => {
    $('#tsend').disabled = !inp.value.trim();
    $('#tcnt').textContent = inp.value.length > 240 ? `${inp.value.length}/300` : '';
  });
  $('#tform').addEventListener('submit', async e => {
    e.preventDefault(); const t = inp.value; if (!t.trim()) return;
    $('#tsend').disabled = true;
    if (await sendChat(t)) { inp.value = ''; $('#tcnt').textContent = ''; } else $('#tsend').disabled = false;
    inp.focus();
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); $('#tfab').focus(); } });

  return {
    // gọi mỗi khi có bản tin mới của phòng (hoặc khi rời phòng: v = null)
    view(v, active) {
      if (!active || !v) { if (room) this.reset(); return; }
      if (v.code !== room) { room = v.code; $('#troom').textContent = room; } // đổi phòng: index gọi reset() trước khi nối SSE mới
      V = v; root.hidden = false; document.body.classList.add('has-talk');
      VC.list = v.voice || [];
      // server đã bỏ mình khỏi voice (vd. rớt mạng lâu): tắt micro
      if (VC.on && VC.vid && !v.inVoice && !VC.joining) { stopVoice(); toast('Bạn đã bị ngắt khỏi voice chat.'); }
      // tải lại trang: server còn ghi mình trong voice nhưng máy này chưa bật → báo rời để người khác khỏi chờ
      if (v.inVoice && !VC.on && !VC.joining && !this.fixing) { this.fixing = true; api('voice', { on: false }).finally(() => { this.fixing = false; }); }
      reconcile(); renderVoice();
    },
    // tin SSE riêng của chat / voice; trả true nếu đã xử lý
    event(d) {
      if (d.chatAll) { msgs = d.chatAll; unread = 0; badge(); renderMsgs(true); return true; }
      if (d.chat) {
        for (const m of d.chat) {
          if (msgs.some(x => x.id === m.id)) continue;
          msgs.push(m); if (msgs.length > 200) msgs = msgs.slice(-160);
          if (!open && !(V && m.p === V.me) && !cmute.has(m.p)) { unread++; peek(m); }
          if (!(V && m.p === V.me) && !cmute.has(m.p)) onMsg?.(m);
        }
        badge(); if (open) renderMsgs(V && d.chat.some(m => m.p === V.me)); else renderMuted();
        return true;
      }
      if (d.rtc) { onRtc(d.rtc); return true; }
      return false;
    },
    reset() {
      if (VC.on) stopVoice();
      room = ''; V = null; msgs = []; unread = 0; badge(); setOpen(false);
      $('#tmsgs').innerHTML = ''; root.hidden = true; document.body.classList.remove('has-talk');
    },
  };
}
