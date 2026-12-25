// Nơi cất cơ sở dữ liệu của bản chạy thử.
// Trong Claude: cất trên kho dữ liệu của trang (claude.use("db")), mọi máy mở cùng link thấy cùng dữ liệu.
// Ngoài Claude (app Android, link dùng thử, mở tệp trên máy): cất trong bộ nhớ của trình duyệt trên chính máy đó.
//
// Cách cất: chụp toàn bộ cơ sở dữ liệu SQLite, nén, đổi sang chữ, cắt thành khúc (mỗi tài liệu của kho
// chỉ chứa được 256 KiB). Tài liệu "kho/dau" ghi bản đang dùng gồm mấy khúc. Ghi khúc trước, ghi "dau" sau,
// nên máy khác không bao giờ đọc phải bản ghi dở.
import { gzipSync, gunzipSync } from 'fflate';

// App Android và link dùng thử luôn cất dữ liệu trong máy, không hỏi tới kho của Claude (kiểu bản ghi ở thẻ <html>).
export const RIENG = ['android', 'link'].includes(globalThis.document?.documentElement?.dataset?.kieu);
const KHUC = 150000; // số ký tự mỗi khúc
const MAY = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); // tên tạm của lần mở trang này

const sangChu = (u8) => {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
};
const tuChu = (s) => {
  const nhi = atob(s);
  const u = new Uint8Array(nhi.length);
  for (let i = 0; i < nhi.length; i++) u[i] = nhi.charCodeAt(i);
  return u;
};
const hetGio = (p, ms, loi = 'Kho dữ liệu của Claude chưa trả lời.') => new Promise((ok, no) => {
  const t = setTimeout(() => no(new Error(loi)), ms);
  Promise.resolve(p).then((v) => { clearTimeout(t); ok(v); }, (e) => { clearTimeout(t); no(e); });
});

// Tình trạng để giao diện hiện cho người dùng.
// che: 'dang-mo' | 'dam-may' | 'trong-may' | 'tam' (không cất được ở đâu, đóng trang là mất)
// luu: 'da-luu' | 'dang-luu' | 'loi'
export const tt = { che: 'dang-mo', luu: 'da-luu', luc: null, loi: '', cham: false, chiDoc: false, coDuLieu: false, tuMayKhac: false };
const nghe = new Set();
export const khiDoi = (fn) => { nghe.add(fn); fn({ ...tt }, ''); return () => nghe.delete(fn); };
const bao = (viec = '') => nghe.forEach((f) => { try { f({ ...tt }, viec); } catch (e) { console.error(e); } });
export const baoViec = (viec) => bao(viec);

let db = null;          // kho dữ liệu của trang trong Claude
let dauRef = null;
let khoaRef = null;     // tài liệu dùng làm "khóa": mỗi lúc chỉ một máy được ghi
let nhaP = null;        // lần nhả khóa đang chạy
let genHienTai = null;  // bản trên đám mây mà dữ liệu trong trang đang khớp
let nHienTai = 0;
let dauXa;              // "kho/dau" mới nhất nghe được: undefined = chưa biết, null = kho còn trống
const cuaToi = new Set(); // các bản do chính lần mở trang này ghi
let banCuoi = null;     // bản chụp gần nhất đã cất được (để quay lại khi một lần ghi không cất được)
let moLai = null;       // hàm mở lại cơ sở dữ liệu từ một bản chụp

export const banChupCuoi = () => banCuoi;

// Mọi việc đổi dữ liệu chạy lần lượt, không chen nhau.
let hang = Promise.resolve();
export const tuanTu = (fn) => {
  const p = hang.then(fn, fn);
  hang = p.catch(() => {});
  return p;
};

// ---------- kho trên đám mây Claude ----------
async function docBanChup(dau) {
  const phan = await hetGio(Promise.all(Array.from({ length: dau.n }, (_, i) => db.doc(`kho/m-${dau.gen}-${i}`).get())), 20000);
  if (phan.some((p) => !p.exists)) throw new Error('Bản lưu trên đám mây đang được ghi lại.');
  return gunzipSync(tuChu(phan.map((p) => p.data().d).join('')));
}
async function docDauChac() {
  // Đọc "kho/dau" và bản chụp; máy khác đang ghi thì thử lại vài lần.
  for (let lan = 0; ; lan++) {
    const snap = await hetGio(dauRef.get(), 12000);
    const dau = snap.exists ? snap.data() : null;
    if (!dau) return { dau: null, bytes: null };
    try { return { dau, bytes: await docBanChup(dau) }; } catch (e) {
      if (lan >= 3) throw e;
      await new Promise((ok) => setTimeout(ok, 700));
    }
  }
}
async function ghiBanChup(bytes) {
  const s = sangChu(gzipSync(bytes, { level: 6 }));
  const n = Math.max(1, Math.ceil(s.length / KHUC));
  const gen = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  cuaToi.add(gen);
  await hetGio(Promise.all(Array.from({ length: n }, (_, i) => db.doc(`kho/m-${gen}-${i}`).set({ gen, i, d: s.slice(i * KHUC, (i + 1) * KHUC) }))), 30000);
  // "truoc" ghi bản mà lần ghi này dựa trên: máy khác nhìn vào là biết có ai bị ghi đè không.
  await hetGio(dauRef.set({ v: 1, gen, truoc: genHienTai, n, bytes: bytes.length, at: new Date().toISOString(), may: MAY }), 15000);
  const cu = { gen: genHienTai, n: nHienTai };
  genHienTai = gen; nHienTai = n;
  // Dọn các khúc của bản trước (không chờ, lỗi thì thôi).
  if (cu.gen) for (let i = 0; i < cu.n; i++) db.doc(`kho/m-${cu.gen}-${i}`).delete().catch(() => {});
}
// Máy khác đã ghi bản mới: nạp bản đó vào trang.
async function napBanXa() {
  const { dau, bytes } = await docDauChac();
  // Bản mới không dựa trên lần ghi gần nhất của máy này: lần ghi đó đã bị ghi đè.
  const biDe = !!dau && cuaToi.has(genHienTai) && dau.truoc !== genHienTai && !cuaToi.has(dau.gen);
  genHienTai = dau?.gen || null; nHienTai = dau?.n || 0;
  banCuoi = bytes;
  moLai(bytes);
  tt.luc = dau?.at || null; tt.luu = 'da-luu'; tt.loi = ''; tt.coDuLieu = !!dau; tt.tuMayKhac = true;
  bao(biDe ? 'bi-de' : 'tai-lai');
}
const xaKhac = (xa) => !!xa && xa.gen !== genHienTai && !cuaToi.has(xa.gen);
// Kho báo có bản mới của máy khác: xếp hàng nạp bản đó (sau lần ghi đang chạy, nếu có).
const nhanBanXa = () => tuanTu(async () => { if (xaKhac(dauXa)) { try { await napBanXa(); } catch (e) { console.error(e); } } });

// Giữ khóa ghi: hai máy bấm lưu cùng lúc thì máy sau chờ máy trước xong rồi mới ghi, không ghi đè lên nhau.
// Khóa tự hết hạn sau vài giây. Không dùng được khóa thì vẫn ghi (đã có bước so bản ở dưới).
const ngu = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function giuKhoa() {
  if (nhaP) { await nhaP; nhaP = null; }
  const han = Date.now() + 9000;
  for (;;) {
    let kq;
    try { kq = await hetGio(khoaRef.acquire({ holder: MAY, ttlMs: 5000 }), 6000); } catch { return; }
    if (!kq || kq.acquired !== false) return;
    if (Date.now() > han) return;
    const con = Date.parse(kq.expiresAt || '') - Date.now();
    await ngu(Math.min(Math.max(Number.isFinite(con) ? con : 400, 150), 1500) + Math.random() * 150);
  }
}
// Ghi xong thì rút hạn khóa xuống ngắn nhất để máy khác khỏi chờ.
export function ketThucGhi() {
  if (!db || !khoaRef) return;
  nhaP = Promise.resolve().then(() => khoaRef.acquire({ holder: MAY, ttlMs: 1000 })).then(() => {}, () => {});
}

// ---------- kho trong máy (chạy ngoài Claude) ----------
// Ngăn "kho": khóa "db" là bản chụp cơ sở dữ liệu, khóa "gen" là mã của bản đó. Ngăn "anh": ảnh chụp, khóa là tên tệp.
let genMay = null; // bản trong máy mà dữ liệu trong trang đang khớp
function moIdb() {
  return new Promise((ok, no) => {
    const r = globalThis.indexedDB.open('txc-ban-thu', 2);
    r.onupgradeneeded = () => { for (const n of ['kho', 'anh']) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
// lam(ngăn): gọi các lệnh trên ngăn đó, trả về các yêu cầu cần lấy kết quả. Chỉ xong khi máy đã ghi thật.
async function idb(ngan, kieu, lam) {
  const d = await moIdb();
  try {
    return await new Promise((ok, no) => {
      const t = d.transaction(ngan, kieu, { durability: 'strict' }); // ghi hẳn xuống bộ nhớ máy rồi mới báo xong, phòng hết pin
      const ds = lam(t.objectStore(ngan)) || [];
      t.oncomplete = () => ok(ds.map((r) => r.result ?? null));
      t.onerror = t.onabort = () => no(t.error || new Error('Máy không cho lưu.'));
    });
  } finally { d.close(); }
}
const docMay = () => idb('kho', 'readonly', (s) => [s.get('db'), s.get('gen')]);
export const luuAnhMay = (ds) => idb('anh', 'readwrite', (s) => { ds.forEach((x) => s.put(x.bytes, x.ten)); });
export const docAnhMay = (cacTen) => idb('anh', 'readonly', (s) => cacTen.map((n) => s.get(n)));
export const xoaAnhMay = () => idb('anh', 'readwrite', (s) => { s.clear(); });

// ---------- mở kho lúc trang khởi động ----------
export async function moKho(hamMoLai) {
  moLai = hamMoLai;
  // Quá 10 giây chưa mở xong thì báo cho người dùng biết là vẫn đang thử, không tự tải lại trang.
  const tCham = setTimeout(() => { tt.cham = true; bao(); }, 10000);
  try { await moKhoThat(); } finally { clearTimeout(tCham); if (tt.cham) { tt.cham = false; bao(); } }
}
let daMo = false; // đã nạp xong bản đầu tiên: từ đây mới xét tới bản mới của máy khác
async function moKhoThat() {
  const cl = RIENG ? null : globalThis.claude;
  if (cl && typeof cl.use === 'function') {
    try { db = await cl.use('db'); } catch { db = null; }
    // Người chỉ có quyền xem thì không ghi được: báo trước để khỏi nhập rồi mất công.
    Promise.resolve().then(() => cl.use('user')).then((u) => u?.can('data.write')).then((duoc) => { if (duoc === false) { tt.chiDoc = true; bao(); } }).catch(() => {});
  }
  if (db) {
    try {
      dauRef = db.doc('kho/dau');
      khoaRef = db.doc('kho/khoa');
      const dau = await new Promise((ok, no) => {
        let xong = false;
        dauRef.onSnapshot((snap) => {
          // Bản lấy từ bộ nhớ đệm chưa chắc là bản mới nhất (có thể cũ hơn bản trên kho): bỏ qua, chờ kho xác nhận.
          if (snap.metadata?.fromCache) return;
          const xa = snap.exists ? snap.data() : null;
          dauXa = xa;
          if (!xong) { xong = true; ok(xa); return; }
          if (daMo && xaKhac(xa)) nhanBanXa();
        }, (e) => {
          if (!xong) { xong = true; no(e); return; }
          console.error(e);
          tt.luu = 'loi'; tt.loi = 'Mất kết nối với kho dữ liệu của Claude. Tải lại trang để nối lại.'; bao();
        });
      });
      let bytes = null;
      if (dau) {
        try { bytes = await docBanChup(dau); } catch { ({ bytes } = await docDauChac()); }
        genHienTai = dau.gen; nHienTai = dau.n;
      }
      banCuoi = bytes;
      moLai(bytes);
      tt.che = 'dam-may'; tt.luc = dau?.at || null; tt.coDuLieu = !!dau;
      bao();
      daMo = true;
      if (xaKhac(dauXa)) nhanBanXa(); // máy khác ghi đúng lúc trang đang mở
      return;
    } catch (e) {
      console.error(e);
      db = null; dauRef = null;
      tt.loi = 'Không mở được kho dữ liệu của Claude.';
    }
  }
  // Không có kho của Claude: cất trong máy này.
  let bytes = null;
  let duoc = true;
  try { [bytes, genMay] = await docMay(); } catch { duoc = false; }
  banCuoi = bytes;
  moLai(bytes);
  tt.che = duoc ? 'trong-may' : 'tam'; tt.coDuLieu = !!bytes;
  bao();
}

// Trước một lần ghi: giữ khóa, hỏi kho bản đang dùng; máy khác đã ghi bản mới thì nạp bản đó trước,
// để lần ghi này làm trên dữ liệu mới nhất và không ghi đè lên dữ liệu của máy khác.
export async function batDauGhi() {
  if (!db) {
    if (tt.che !== 'trong-may') return;
    // Cùng một máy có thể mở hai lần (hai thẻ trình duyệt): lần mở kia vừa ghi thì nạp bản đó trước, không ghi đè.
    try {
      const [bytes, gen] = await docMay();
      if (gen !== genMay) { genMay = gen; banCuoi = bytes; moLai(bytes); bao('tai-lai'); }
    } catch (e) { tt.luu = 'loi'; tt.loi = 'Chưa lưu được vào máy này.'; bao(); throw e; }
    return;
  }
  try {
    await giuKhoa();
    const snap = await hetGio(dauRef.get(), 12000);
    if (snap.metadata?.fromCache) throw new Error('Kho dữ liệu của Claude chưa trả lời.');
    const xa = snap.exists ? snap.data() : null;
    if ((xa?.gen || null) !== genHienTai) await napBanXa();
    if (tt.luu === 'loi') { tt.luu = 'da-luu'; tt.loi = ''; bao(); }
  } catch (e) {
    tt.luu = 'loi'; tt.loi = 'Chưa nối được kho dữ liệu của Claude.'; bao();
    throw e;
  }
}

// Cất bản chụp. Lỗi thì báo ra để nơi gọi trả lỗi cho người dùng.
export async function luu(bytes) {
  tt.luu = 'dang-luu'; tt.loi = ''; bao();
  try {
    if (db) {
      await ghiBanChup(bytes);
    } else if (tt.che === 'trong-may') {
      const gen = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await idb('kho', 'readwrite', (s) => { s.put(bytes, 'db'); s.put(gen, 'gen'); });
      genMay = gen;
    }
    banCuoi = bytes;
    tt.luu = 'da-luu'; tt.luc = new Date().toISOString(); tt.coDuLieu = true; tt.tuMayKhac = false;
    bao();
  } catch (e) {
    // Kho từ chối vì người này chỉ có quyền xem.
    if (e?.code === 'invalid_argument' || e?.code === 'not_granted') tt.chiDoc = true;
    tt.luu = 'loi';
    tt.loi = !db ? 'Chưa lưu được vào máy này.' : e?.code === 'quota_exceeded' ? 'Kho dữ liệu của trang đã đầy.' : 'Chưa lưu được lên đám mây của Claude.';
    bao();
    throw e;
  }
}
