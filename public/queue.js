// Hàng chờ khi mất sóng: lưu lần ghi (kèm ảnh) trong máy, có mạng thì tự gửi.
// Mỗi lần ghi có mã riêng tạo từ máy, máy chủ nhận trùng thì bỏ qua, không ghi đôi.

const DB = 'txc-hang-cho', STORE = 'q';
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  return dbp;
}
async function store(mode) {
  return (await db()).transaction(STORE, mode).objectStore(STORE);
}
const wrap = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export async function enqueue(item) {
  const s = await store('readwrite');
  await wrap(s.put({ ...item, queuedAt: new Date().toISOString(), tries: 0, error: null }));
  notify();
}
export async function list() {
  try { return await wrap((await store('readonly')).getAll()); } catch { return []; }
}
export async function remove(id) {
  await wrap((await store('readwrite')).delete(id));
  notify();
}
async function put(item) {
  await wrap((await store('readwrite')).put(item));
}

const subs = new Set();
export function onChange(fn) { subs.add(fn); return () => subs.delete(fn); }
async function notify() { const l = await list(); subs.forEach((f) => f(l)); }

let running = false;
// Gửi lần lượt. Lỗi mạng: giữ lại. Máy chủ từ chối: giữ lại kèm lý do để người dùng xem.
export async function flush() {
  if (running || !navigator.onLine) return { sent: 0 };
  running = true;
  let sent = 0;
  try {
    for (const it of await list()) {
      if (it.error && it.tries >= 3) continue;
      try {
        const body = { ...it.body };
        // Ảnh chụp lúc mất sóng: gửi ảnh trước, lấy mã ảnh.
        if (it.blobs?.length) {
          const ids = [];
          for (const b of it.blobs) ids.push(await upload(b));
          if (it.kind === 'lot') body.event = { ...(body.event || {}), photos: [...(body.event?.photos || []), ...ids] };
          else body.photos = [...(body.photos || []), ...ids];
          it.blobs = []; it.body = body; await put(it);
        }
        const url = it.kind === 'lot' ? '/api/lots' : '/api/events';
        const r = await post(url, body);
        if (it.kind === 'lot' && it.tag && r.lot) await post(`/api/tags/${encodeURIComponent(it.tag)}/assign`, { lotId: r.lot.id }).catch(() => {});
        await remove(it.id);
        sent++;
      } catch (e) {
        if (e.offline) break;
        it.tries = (it.tries || 0) + 1; it.error = e.message; await put(it);
      }
    }
  } finally { running = false; notify(); }
  return { sent };
}

async function post(url, body) {
  let r;
  try {
    r = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'x-txc': '1' }, body: JSON.stringify(body) });
  } catch { const e = new Error('Mất mạng'); e.offline = true; throw e; }
  const j = await r.json().catch(() => ({}));
  // Lần ghi lúc mất sóng mà số kg lệch nhiều: người ghi không còn ở màn hình để hỏi lại,
  // nên app vẫn lưu, đánh dấu "chưa giải thích" để công ty thấy trong sổ kiểm soát.
  if (r.status === 409 && j.needConfirm === 'kg' && !body.okLech) return post(url, { ...body, okLech: true, lyDoLech: 'Ghi lúc mất sóng, chưa giải thích lý do' });
  if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
  return j;
}
async function upload(blob) {
  let r;
  try {
    r = await fetch('/api/photos', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': blob.type || 'image/jpeg', 'x-txc': '1' }, body: blob });
  } catch { const e = new Error('Mất mạng'); e.offline = true; throw e; }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Không gửi được ảnh');
  return j.id;
}

window.addEventListener('online', () => flush());
setInterval(() => flush(), 60e3);
