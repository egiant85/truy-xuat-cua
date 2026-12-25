// Cửa vào của "máy chủ chạy trong trang": lắp chính mã máy chủ của app (src/) vào một bộ định tuyến nhỏ,
// cơ sở dữ liệu là SQLite chạy trong trình duyệt, cất lên kho dữ liệu của trang trong Claude.
// Giao diện gọi window.__txcMayChu.xuLy({ method, url, headers, body }) thay cho gọi qua mạng.
import express, { chay, datTepNgoai } from 'express';
import { zipSync } from 'fflate';
import { datSql, datBanChup, dbHienTai } from 'node:sqlite';
import { tepTrongMay, khiGhiTep, tepThieu, napTep, xoaTepDaNap } from 'node:fs';
import { openDb, one, all, run, insert } from '../../src/db.js';
import { ensureAdmin, startSession, endSession, publicUser, makeLinkToken } from '../../src/auth.js';
import { publicStages } from '../../src/stages.js';
import { taoDuLieuThu } from '../../src/du-lieu-thu.js';
import { rid, nowIso, todayYmd } from '../../src/util.js';
import { lapApp } from './lap.js';
import * as kho from './kho.js';

let moc = 0;          // số thay đổi lúc dữ liệu trong trang còn khớp với bản đã cất
let canLuu = false;   // có thay đổi đã chụp nhưng chưa cất được
let xoaHet = false;   // người dùng vừa bấm "xóa hết dữ liệu thử"

// Mở (hoặc mở lại) cơ sở dữ liệu từ một bản chụp; không có bản chụp thì tạo mới.
function moLai(bytes) {
  datBanChup(bytes);
  openDb(':memory:');
  ensureAdmin();
  // Bảng riêng của bản chạy thử: ảnh nào đã gửi lên kho tệp của trang, dưới mã nào.
  dbHienTai().exec('CREATE TABLE IF NOT EXISTS thu_tep (duong TEXT PRIMARY KEY, asset TEXT NOT NULL)');
  moc = dbHienTai().soThayDoi();
  canLuu = false;
}
const thayDoi = () => canLuu || dbHienTai().soThayDoi() !== moc;
function chup() {
  const doi = thayDoi();
  const b = dbHienTai().chup();
  moc = dbHienTai().soThayDoi();
  if (doi) canLuu = true;
  return b;
}

// ---------- ảnh chụp: giữ trên kho tệp của trang trong Claude ----------
// App thật ghi ảnh ra đĩa của máy chủ. Ở đây ảnh nằm trong bộ nhớ của trang, nên phải gửi thêm lên kho tệp
// của trang thì tải lại trang hay mở ở máy khác mới còn thấy. Không gửi được thì ảnh chỉ còn trong lần mở này.
const LOAI_ANH = { '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
const MA_TEP = /^[A-Za-z0-9._~-]{1,200}$/;
let tepMoi = [];
khiGhiTep((duong, bytes) => { tepMoi.push({ duong, bytes }); });
let khoTepP = null;
const khoTep = () => (khoTepP ||= (async () => { try { return !kho.RIENG && globalThis.claude?.use ? await globalThis.claude.use('assets') : null; } catch { return null; } })());
async function guiAnhMoi() {
  const ds = tepMoi;
  tepMoi = [];
  if (!ds.length) return;
  if (kho.tt.che === 'trong-may') {
    // App Android, link dùng thử: ảnh cất ngay trong máy, cạnh cơ sở dữ liệu.
    try { await kho.luuAnhMay(ds.map((t) => ({ ten: t.duong.split('/').pop(), bytes: t.bytes }))); } catch (e) { console.error(e); kho.baoViec('anh-tam'); }
    return;
  }
  const kt = await khoTep();
  let hong = !kt;
  for (const t of (kt ? ds : [])) {
    try {
      const loai = LOAI_ANH[t.duong.slice(t.duong.lastIndexOf('.')).toLowerCase()] || 'application/octet-stream';
      const a = await kt.upload(new Blob([t.bytes], { type: loai }));
      if (!MA_TEP.test(String(a?.id || ''))) throw new Error('Mã tệp lạ');
      run('INSERT OR REPLACE INTO thu_tep (duong, asset) VALUES (?, ?)', t.duong, String(a.id));
    } catch (e) { console.error(e); hong = true; }
  }
  if (hong) kho.baoViec('anh-tam');
}
datTepNgoai((duong) => {
  const d = one('SELECT asset FROM thu_tep WHERE duong=?', duong);
  return d && MA_TEP.test(d.asset) ? `/_blob/${d.asset}` : null;
});
async function xoaAnhDaGui() {
  xoaTepDaNap();
  if (kho.tt.che === 'trong-may') { await kho.xoaAnhMay().catch((e) => console.error(e)); return; }
  const kt = await khoTep();
  if (!kt) return;
  for (const d of all('SELECT asset FROM thu_tep')) { try { await kt.delete(d.asset); } catch { /* tệp đã không còn */ } }
}

// ---------- các đường chỉ có ở bản chạy thử ----------
function thuRouter() {
  const r = express.Router();
  r.use(express.json());
  // Ai đang có trong app: để người thử chọn vai mà không cần mật khẩu hay đường dẫn riêng.
  r.get('/tinh-trang', (req, res) => {
    const ten = Object.fromEntries(publicStages().map((s) => [s.id, s.name]));
    const users = all("SELECT u.id, u.kind, u.name, u.role, u.ma_ho, p.name AS diem FROM users u LEFT JOIN places p ON p.id=u.place_id WHERE u.active=1 AND u.kind!='admin' ORDER BY u.created_at")
      .map((u) => ({ id: u.id, kind: u.kind, name: u.name, role: u.role, khau: ten[u.role] || '', diem: u.diem || '', maHo: u.ma_ho || '' }));
    res.json({ toi: req.user, users, coLo: !!one('SELECT 1 FROM lots LIMIT 1') });
  });
  r.post('/vao', (req, res) => {
    const id = String(req.body?.id || '');
    const u = id === 'admin'
      ? one("SELECT * FROM users WHERE kind='admin' AND active=1 ORDER BY created_at LIMIT 1")
      : one("SELECT * FROM users WHERE id=? AND active=1 AND kind!='admin'", id);
    if (!u) return res.status(404).json({ error: 'Không thấy người này. Mở lại bảng chọn vai.' });
    endSession(req, res);
    startSession(req, res, u);
    res.json({ ok: true, user: publicUser(u) });
  });
  r.post('/ra', (req, res) => { endSession(req, res); res.json({ ok: true }); });
  // Dữ liệu mẫu (toàn dữ liệu giả) và mỗi khâu một người, để thử được ngay cả chuỗi.
  r.post('/nap-mau', (req, res) => {
    if (one('SELECT 1 FROM lots LIMIT 1')) return res.status(400).json({ error: 'App đã có lô hàng. Dữ liệu mẫu chỉ nạp vào app còn trống.' });
    const admin = publicUser(one("SELECT * FROM users WHERE kind='admin' AND active=1 ORDER BY created_at LIMIT 1"));
    taoDuLieuThu(admin);
    for (const s of publicStages()) {
      if (one("SELECT 1 FROM users WHERE role=? AND active=1 AND kind!='admin'", s.id)) continue;
      const id = rid('u');
      insert('users', { id, kind: 'worker', name: `${s.name} (thử)`, role: s.id, needs_approval: s.needsApproval ? 1 : 0, active: 1, created_at: nowIso() });
      makeLinkToken(id);
    }
    res.json({ ok: true });
  });
  r.post('/xoa-het', (req, res) => {
    if (req.user?.kind !== 'admin') return res.status(403).json({ error: 'Vào vai Công ty rồi mới xóa được.' });
    xoaHet = true;
    res.json({ ok: true });
  });
  // Bản sao toàn bộ dữ liệu để giữ riêng: tệp cơ sở dữ liệu SQLite nén trong một tệp zip.
  r.get('/sao-luu.zip', (req, res) => {
    if (req.user?.kind !== 'admin') return res.status(403).json({ error: 'Vào vai Công ty rồi mới tải được bản sao.' });
    const ten = `truy-xuat-cua-${todayYmd()}`;
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${ten}.zip"`);
    res.send(Buffer.from(zipSync({ 'truy-xuat.db': chup() })));
  });
  return r;
}

const app = lapApp((a) => a.use('/thu', thuRouter()));

const loi = (status, error) => ({ status, headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ error }) });

// Lưu nền cho những lần xem có đổi chút dữ liệu (đếm lượt quét tem, tạo tem khi mở trang in).
let henT = 0;
function henLuu() {
  clearTimeout(henT);
  henT = setTimeout(() => kho.tuanTu(async () => {
    if (!thayDoi() || kho.tt.chiDoc) return;
    try {
      // Máy khác đã ghi bản mới thì bước này nạp bản đó, và phần đổi nhỏ ở đây (lượt quét) bỏ đi.
      await kho.batDauGhi();
      if (!thayDoi()) return;
      await kho.luu(chup());
      canLuu = false;
    } catch { /* tình trạng lưu đã báo trên màn hình; lần ghi sau thử lại */ } finally { kho.ketThucGhi(); }
  }), 1500);
}

let sanSang = null;
async function khoiDong() {
  const mod = await globalThis.initSqlJs();
  datSql(mod);
  await kho.moKho(moLai);
}

async function xuLy(vao) {
  await sanSang;
  const pt = String(vao.method || 'GET').toUpperCase();
  if (pt === 'GET' || pt === 'HEAD') {
    tepThieu.clear();
    let ra = await chay(app, vao);
    // Ảnh chụp ở lần mở trước nằm trong bộ nhớ của máy: lấy ra rồi trả lời lại.
    if (tepThieu.size && kho.tt.che === 'trong-may') {
      const cacTen = [...tepThieu];
      const ds = await kho.docAnhMay(cacTen).catch(() => []);
      ds.forEach((b, i) => { if (b) napTep(cacTen[i], b); });
      if (ds.some(Boolean)) ra = await chay(app, vao);
    }
    if (thayDoi()) henLuu();
    return ra;
  }
  if (kho.tt.chiDoc) return loi(403, 'Bạn chỉ có quyền xem bản thử này nên không ghi được. Nhờ chủ trang cấp quyền đóng góp.');
  // Mỗi lần ghi chạy trọn vẹn rồi mới tới lần sau: nạp bản mới nhất, ghi, cất lên kho, rồi mới báo "đã lưu".
  return kho.tuanTu(async () => {
    try { await kho.batDauGhi(); } catch { kho.ketThucGhi(); return loi(503, kho.tt.che === 'dam-may' ? 'Chưa nối được kho dữ liệu của Claude. Kiểm tra mạng rồi bấm lưu lại.' : 'Chưa lưu được vào máy này. Kiểm tra bộ nhớ của máy còn trống không rồi bấm lưu lại.'); }
    try {
      tepMoi = [];
      const ra = await chay(app, vao);
      await guiAnhMoi();
      if (xoaHet) { xoaHet = false; await xoaAnhDaGui(); tepTrongMay.clear(); moLai(null); canLuu = true; }
      if (!thayDoi()) return ra;
      try {
        await kho.luu(chup());
        canLuu = false;
        return ra;
      } catch {
        // Không cất được: quay về bản đã cất để màn hình và kho không lệch nhau.
        moLai(kho.banChupCuoi());
        return loi(503, kho.tt.chiDoc
          ? 'Bạn chỉ có quyền xem bản thử này nên không ghi được. Nhờ chủ trang cấp quyền đóng góp.'
          : kho.tt.che === 'dam-may'
            ? 'Chưa lưu được lên đám mây của Claude nên lần ghi này chưa được nhận. Kiểm tra mạng rồi bấm lưu lại.'
            : 'Chưa lưu được vào máy này nên lần ghi này chưa được nhận. Kiểm tra bộ nhớ của máy còn trống không rồi bấm lưu lại.');
      }
    } finally { kho.ketThucGhi(); }
  });
}

sanSang = khoiDong();
sanSang.catch((e) => console.error(e));
globalThis.__txcMayChu = { xuLy, sanSang, khiDoi: kho.khiDoi, tinhTrang: () => ({ ...kho.tt }) };
