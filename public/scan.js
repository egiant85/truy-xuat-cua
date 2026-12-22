// Quét mã QR bằng máy ảnh điện thoại.
// Dùng bộ đọc mã sẵn có của trình duyệt nếu có, nếu không thì dùng thư viện jsQR.
// Không mở được máy ảnh thì vẫn chụp ảnh mã hoặc gõ mã bằng tay.

let jsqrP = null;
function loadJsQR() {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  if (!jsqrP) jsqrP = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = '/static/vendor/jsQR.js';
    s.onload = () => ok(window.jsQR);
    s.onerror = () => { jsqrP = null; no(new Error('Không tải được bộ đọc mã.')); };
    document.head.appendChild(s);
  });
  return jsqrP;
}

// Lấy mã từ nội dung QR: đường dẫn /q/MÃ, /xem/MÃ, /app/ghi/MÃ hoặc chính mã.
export function parseCode(raw) {
  let t = String(raw || '').trim();
  try {
    const u = new URL(t);
    const m = u.pathname.match(/\/(?:q|xem|app\/ghi)\/([^/?#]+)/);
    if (m) t = decodeURIComponent(m[1]);
  } catch { /* không phải đường dẫn */ }
  t = t.toUpperCase().replace(/\s+/g, '');
  return /^[A-Z0-9][A-Z0-9_-]{3,59}$/.test(t) ? t : null;
}

let detector = null;
async function getDetector() {
  if (detector !== null) return detector;
  detector = false;
  try {
    if ('BarcodeDetector' in window) {
      const f = await window.BarcodeDetector.getSupportedFormats();
      if (f.includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    }
  } catch { detector = false; }
  return detector;
}

async function decodeSource(src, w, h, canvas) {
  const d = await getDetector();
  if (d) {
    try { const r = await d.detect(src); if (r[0]) return r[0].rawValue; } catch { /* thử cách khác */ }
  }
  const jsQR = await loadJsQR();
  const sc = Math.min(1, 800 / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
  canvas.width = cw; canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0, cw, ch);
  const img = ctx.getImageData(0, 0, cw, ch);
  const r = jsQR(img.data, cw, ch, { inversionAttempts: 'attemptBoth' });
  return r ? r.data : null;
}

export async function decodeFile(file) {
  const bmp = await createImageBitmap(file);
  try { return await decodeSource(bmp, bmp.width, bmp.height, document.createElement('canvas')); } finally { bmp.close?.(); }
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Mở màn hình quét.
 * multi: quét nhiều mã liên tiếp (nhiều thùng cùng chuyến), trả về mảng mã.
 * check(code): hàm kiểm tra tùy chọn, trả về { label } hoặc { error }.
 */
export function openScanner({ title = 'Quét mã QR', hint = 'Đưa mã QR vào giữa khung', multi = false, check = null, start = [] } = {}) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'scan';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', title);
    el.innerHTML = `
      <video playsinline muted aria-hidden="true"></video>
      <div class="frame"></div>
      <div class="top"><b>${esc(title)}</b><button type="button" class="sm" data-a="close">Đóng</button></div>
      <div class="bot">
        <div class="msg" aria-live="polite">${esc(hint)}</div>
        ${multi ? '<div class="list hide"></div>' : ''}
        <div class="acts">
          <button type="button" class="sm hide" data-a="torch">Bật đèn</button>
          <label class="btn sm pick">Chụp ảnh mã<input type="file" accept="image/*" capture="environment"></label>
          <button type="button" class="sm" data-a="type">Gõ mã</button>
          ${multi ? '<button type="button" class="pri" data-a="done">Xong</button>' : ''}
        </div>
      </div>`;
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
    const video = el.querySelector('video'), frame = el.querySelector('.frame'), msg = el.querySelector('.msg');
    const listEl = el.querySelector('.list'), doneBtn = el.querySelector('[data-a="done"]');
    const canvas = document.createElement('canvas');
    const codes = new Map(start.map((c) => [c, c]));
    let stream = null, track = null, stopped = false, busy = false, last = '', lastAt = 0, torch = false;

    const say = (t) => { msg.textContent = t; };
    const drawList = () => {
      if (!listEl) return;
      listEl.classList.toggle('hide', !codes.size);
      listEl.innerHTML = [...codes.entries()].map(([c, l]) => `<div>${esc(l || c)}</div>`).join('');
      listEl.scrollTop = listEl.scrollHeight;
      doneBtn.textContent = codes.size ? `Xong (${codes.size})` : 'Xong';
    };
    drawList();

    const finish = (val) => {
      if (stopped) return;
      stopped = true;
      if (stream) stream.getTracks().forEach((t) => t.stop());
      el.remove();
      document.body.style.overflow = '';
      resolve(val);
    };

    const got = async (raw) => {
      const code = parseCode(raw);
      const now = Date.now();
      if (!code) { if (now - lastAt > 1500) say('Mã này không phải tem của app.'); lastAt = now; return; }
      if (code === last && now - lastAt < 2500) return;
      last = code; lastAt = now;
      if (multi && codes.has(code)) { say(`Đã có ${code} trong danh sách.`); return; }
      let label = code;
      if (check) {
        busy = true;
        say(`Đang kiểm tra ${code}…`);
        const r = await check(code).catch((e) => ({ error: e.message }));
        busy = false;
        if (r?.error) { say(r.error); navigator.vibrate?.([60, 60, 60]); return; }
        if (r?.label) label = r.label;
      }
      navigator.vibrate?.(90);
      frame.classList.add('hit');
      setTimeout(() => frame.classList.remove('hit'), 400);
      if (!multi) return finish(code);
      codes.set(code, label);
      drawList();
      say(`Đã quét ${codes.size} mã. Quét tiếp hoặc bấm Xong.`);
    };

    const loop = async () => {
      if (stopped) return;
      if (!busy && video.readyState >= 2 && video.videoWidth) {
        busy = true;
        try { const r = await decodeSource(video, video.videoWidth, video.videoHeight, canvas); if (r) await got(r); } catch { /* bỏ qua khung lỗi */ }
        busy = false;
      }
      setTimeout(loop, 140);
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        say(window.isSecureContext ? 'Máy này không mở được máy ảnh trong trình duyệt. Dùng nút Chụp ảnh mã hoặc Gõ mã.' : 'Cần mở app bằng địa chỉ https để dùng máy ảnh. Tạm dùng nút Chụp ảnh mã hoặc Gõ mã.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        if (stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
        video.srcObject = stream;
        await video.play().catch(() => {});
        track = stream.getVideoTracks()[0];
        if (track?.getCapabilities?.().torch) el.querySelector('[data-a="torch"]').classList.remove('hide');
        loop();
      } catch (e) {
        say(e && e.name === 'NotAllowedError'
          ? 'Chưa cho phép dùng máy ảnh. Bấm biểu tượng ổ khóa cạnh địa chỉ trang, chọn cho phép Máy ảnh, rồi mở lại. Hoặc dùng nút Chụp ảnh mã.'
          : 'Không mở được máy ảnh. Dùng nút Chụp ảnh mã hoặc Gõ mã.');
      }
    })();

    el.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'close') finish(multi ? (codes.size ? [...codes.keys()] : null) : null);
      if (a === 'done') finish([...codes.keys()]);
      if (a === 'torch' && track) {
        torch = !torch;
        try { await track.applyConstraints({ advanced: [{ torch }] }); e.target.textContent = torch ? 'Tắt đèn' : 'Bật đèn'; } catch { /* máy không hỗ trợ */ }
      }
      if (a === 'type') {
        const v = window.prompt('Gõ mã in dưới QR (ví dụ TXC-261219-AB3CD):');
        if (v) { const c = parseCode(v); if (c) { last = ''; await got(c); } else say('Mã không đúng dạng.'); }
      }
    });
    el.querySelector('input[type=file]').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      say('Đang đọc mã trong ảnh…');
      try {
        const r = await decodeFile(f);
        if (r) { last = ''; await got(r); } else say('Không thấy mã QR trong ảnh. Chụp gần hơn, đủ sáng, mã nằm thẳng.');
      } catch { say('Không đọc được ảnh này.'); }
    });
    const onKey = (e) => { if (e.key === 'Escape') { document.removeEventListener('keydown', onKey); finish(multi ? [...codes.keys()] : null); } };
    document.addEventListener('keydown', onKey);
  });
}
