// Cơ sở dữ liệu SQLite có sẵn trong Node (node:sqlite). Một tệp data/truy-xuat.db.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';
import { nowIso, parseJson, randCode, ymd6, todayYmd } from './util.js';

let db;
// Số mã tối đa trong một câu "IN (...)". SQLite trên đám mây chỉ nhận 100 tham số một câu.
export const KHUC = 90;

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,            -- admin | worker | farmer | helper | coso (cơ sở đứng tên mã, chỉ xem)
  name TEXT NOT NULL,
  role TEXT,                     -- khâu: giong, ho, lai, gom, vua, cb, goi, xe, xk, ck, nk, ban
  login TEXT UNIQUE,             -- chỉ admin, coso
  pw TEXT,                       -- chỉ admin, coso, băm scrypt
  token TEXT UNIQUE,             -- đường dẫn riêng
  place_id TEXT,                 -- điểm đăng ký mặc định
  ma_ho TEXT, xa TEXT,           -- hộ nuôi
  households TEXT,               -- JSON [{maHo, xa}] cho người ghi giúp (tối đa 20)
  needs_approval INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  note TEXT,
  created_at TEXT, last_seen TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at TEXT, expires_at TEXT
);
CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE,              -- mã truy vết địa điểm
  name TEXT NOT NULL, role TEXT, kind TEXT,  -- kind: ao | diem
  lat REAL, lng REAL, src TEXT,
  ma_ho TEXT, xa TEXT, address TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS lots (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,     -- mã truy vết sản phẩm, in trên tem
  kind TEXT,                     -- giong | ho | gom | lo | thung | xuat
  product TEXT, sci TEXT, kg REAL, boxes INTEGER,
  ma_ho TEXT, xa TEXT, ao_id TEXT, so_ho INTEGER,
  owner TEXT, packer TEXT, buyer TEXT, origin TEXT, source TEXT,
  status TEXT NOT NULL DEFAULT 'dang-theo-doi',   -- dang-theo-doi | da-gop | da-tach | huy
  confirmed INTEGER NOT NULL DEFAULT 1,
  docs TEXT, checks TEXT, plan TEXT,
  phieu_id TEXT, created_by TEXT, created_role TEXT,
  created_at TEXT, updated_at TEXT, last_role TEXT
);
CREATE TABLE IF NOT EXISTS lot_links (
  parent TEXT NOT NULL, child TEXT NOT NULL,
  kg REAL,                       -- số kg lấy từ lô nguồn vào lô con (trống: dữ liệu cũ, tính theo tỉ lệ)
  lay INTEGER NOT NULL DEFAULT 0, -- 1: chỉ lấy một phần, lô nguồn đã được ghi lại số kg còn
  PRIMARY KEY (parent, child)
);
CREATE TABLE IF NOT EXISTS ho_cong_khai (
  ma_ho TEXT PRIMARY KEY,        -- hộ nuôi đã trả lời có cho hiện mã hộ trên trang người mua hay không
  dong_y INTEGER NOT NULL, by_user TEXT, at TEXT
);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  lot_id TEXT,                   -- null với nhật ký ao
  ma_ho TEXT, place_id TEXT, place_code TEXT, place_name TEXT,
  role TEXT NOT NULL, type TEXT NOT NULL,
  at TEXT NOT NULL, date_only INTEGER NOT NULL DEFAULT 0,
  lat REAL, lng REAL, gps TEXT, acc REAL,
  data TEXT, photos TEXT, ocr_keys TEXT, note TEXT,
  by_user TEXT, by_name TEXT, how TEXT, via TEXT,
  confirmed INTEGER NOT NULL DEFAULT 1, confirmed_by TEXT, confirmed_at TEXT,
  void INTEGER NOT NULL DEFAULT 0, void_reason TEXT,
  saved_at TEXT
);
CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY, file TEXT, mime TEXT, size INTEGER, by_user TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, lot_id TEXT, batch TEXT,
  printed INTEGER NOT NULL DEFAULT 0, printed_at TEXT,
  scans INTEGER NOT NULL DEFAULT 0, staff_scans INTEGER NOT NULL DEFAULT 0, last_scan TEXT,
  created_at TEXT, assigned_at TEXT
);
CREATE TABLE IF NOT EXISTS phieu (
  id TEXT PRIMARY KEY, code TEXT, date TEXT, data TEXT, result TEXT, by_user TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  grp TEXT NOT NULL,             -- lần ghi mua bán (một lần ghi nhiều thùng chung một grp)
  amount REAL NOT NULL, cur TEXT NOT NULL,
  at TEXT, method TEXT, note TEXT, by_user TEXT, created_at TEXT,
  void INTEGER NOT NULL DEFAULT 0, void_reason TEXT,
  payer TEXT                     -- bên khác trả thay (trống: bên nợ tự trả)
);
CREATE TABLE IF NOT EXISTS prices (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL, ev TEXT NOT NULL, -- khâu và việc mua bán
  loai TEXT NOT NULL DEFAULT '',        -- loại cua; trống = mọi loại
  cur TEXT NOT NULL DEFAULT 'VND',
  gia REAL NOT NULL, from_date TEXT NOT NULL, note TEXT, by_user TEXT, created_at TEXT
);
CREATE INDEX IF NOT EXISTS ix_pay_grp ON payments(grp);
CREATE TABLE IF NOT EXISTS counters (k TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, user_id TEXT, action TEXT, target TEXT, detail TEXT
);
CREATE INDEX IF NOT EXISTS ix_events_lot ON events(lot_id);
CREATE INDEX IF NOT EXISTS ix_events_maho ON events(ma_ho);
CREATE INDEX IF NOT EXISTS ix_events_pending ON events(confirmed, void);
CREATE INDEX IF NOT EXISTS ix_events_at ON events(at);
CREATE INDEX IF NOT EXISTS ix_links_child ON lot_links(child);
CREATE INDEX IF NOT EXISTS ix_tags_lot ON tags(lot_id);
CREATE INDEX IF NOT EXISTS ix_tags_batch ON tags(batch);
CREATE INDEX IF NOT EXISTS ix_lots_updated ON lots(updated_at);
CREATE INDEX IF NOT EXISTS ix_sessions_user ON sessions(user_id);
`;

export const DEFAULT_SETTINGS = {
  company: '',            // tên cơ sở chịu trách nhiệm (thông tin tối thiểu)
  address: '',            // địa chỉ cơ sở
  hotline: '',
  product: 'Cua bùn sống',
  sci: 'Scylla serrata',
  hs: '',
  origin: 'Cà Mau, Việt Nam',
  productPhoto: null,     // id ảnh sản phẩm (thông tin tối thiểu)
  pubDiary: true,         // hiện nhật ký ao (thả giống, dùng thuốc) trên trang công khai
  kgTolerancePct: 0.5,    // chênh kg giữa hai khâu quá mức này thì báo
  placeRadiusM: 1500,     // tọa độ cách điểm đăng ký trong bán kính này thì nhận là điểm đó
  stagesOff: [],          // khâu không dùng
  // Loại tiền và tỉ giá công ty tự nhập (đồng cho 1 đơn vị). App không tự lấy tỉ giá.
  currencies: [
    { code: 'VND', name: 'Đồng Việt Nam', rate: 1, date: '' },
    { code: 'USD', name: 'Đô la Mỹ', rate: null, date: '' },
    { code: 'CNY', name: 'Nhân dân tệ', rate: null, date: '' },
  ],
  website: '',            // in trên tem xuất khẩu
  gtin: '',               // mã GS1 của sản phẩm (GTIN) do tổ chức GS1 cấp; app không tự tạo mã
  gln: '',                // mã GS1 của công ty, cơ sở (GLN)
  packerCode: '',         // mã số cơ sở đóng gói (nếu đã được cấp), in trên tem
  productEn: 'Live mud crab', // tên tiếng Anh in trên tem xuất khẩu
  crabTypes: [], crabTypeSeq: 0,          // mã cố định theo loại cua: [{ code, name, note }]
  // Kiểm soát sản lượng: hao hụt quá mức này (so với lần ghi trước) thì người ghi phải ghi lý do.
  lossAskPct: 3,
  staleDays: 2,           // lô chưa giao mà quá số ngày này không ai ghi thêm thì báo "đứng yên"
  // Cách đánh mã lô của công ty. Để trống: dùng tiền tố trong tệp .env và mẫu mặc định.
  codePrefix: '',         // tiền tố mã (2–8 chữ in hoa hoặc số), ví dụ tên viết tắt của công ty
  codePattern: '',        // mẫu mã, ví dụ {MA}-{NGAY}-{RAND} hoặc {MA}{YY}{MM}{DD}-{STT}
};

// ---------- cách đánh mã lô ----------
export const DEFAULT_CODE_PATTERN = '{MA}-{NGAY}-{RAND}';
export const CODE_SAFE_RE = /^[A-Z0-9][A-Z0-9-]{3,38}[A-Z0-9]$/;
const TOKEN_RE = /\{(MA|NGAY|YYYY|YY|MM|DD|RAND[4-8]?|STT[2-6]?)\}/g;
export function codePrefix() {
  const p = String(getSettings().codePrefix || '').toUpperCase();
  return /^[A-Z0-9]{2,8}$/.test(p) ? p : config.codePrefix;
}
// Kiểm mẫu mã do công ty đặt. Trả về câu báo lỗi, hoặc '' nếu dùng được.
export function codePatternError(pattern) {
  const p = String(pattern || '');
  if (!p) return '';
  if (p.length > 60) return 'Mẫu mã quá dài.';
  if (!/\{(RAND[4-8]?|STT[2-6]?)\}/.test(p)) return 'Mẫu mã phải có {RAND} (chữ số ngẫu nhiên) hoặc {STT} (số thứ tự) để mỗi lô một mã khác nhau.';
  const rest = p.replace(TOKEN_RE, '');
  if (/[{}]/.test(rest)) return 'Mẫu mã có ô trong ngoặc nhọn không đúng. Chỉ dùng {MA} {NGAY} {YYYY} {YY} {MM} {DD} {RAND} {STT}.';
  if (!/^[A-Z0-9-]*$/.test(rest)) return 'Phần chữ cố định trong mẫu mã chỉ gồm chữ in hoa không dấu, số và dấu gạch ngang.';
  const sample = fillPattern(p, todayYmd(), { rand: 'AB3CD', stt: 1, prefix: 'CTY' });
  if (!CODE_SAFE_RE.test(sample)) return 'Mã tạo ra phải dài 5 đến 40 ký tự, bắt đầu và kết thúc bằng chữ hoặc số.';
  return '';
}
function fillPattern(pattern, date, { rand, stt, prefix, len = 5 }) {
  return pattern.replace(TOKEN_RE, (m, t) => {
    if (t === 'MA') return prefix;
    if (t === 'NGAY') return ymd6(date);
    if (t === 'YYYY') return date.slice(0, 4);
    if (t === 'YY') return date.slice(2, 4);
    if (t === 'MM') return date.slice(5, 7);
    if (t === 'DD') return date.slice(8, 10);
    if (t.startsWith('RAND')) return typeof rand === 'function' ? rand(Number(t.slice(4)) || len) : rand;
    return stt == null ? m : String(stt).padStart(Number(t.slice(3)) || 3, '0');
  });
}
// Ví dụ mã theo mẫu, để hiện ở mục Cài đặt.
export function codeSample(pattern, prefix) {
  return fillPattern(pattern || DEFAULT_CODE_PATTERN, todayYmd(), { rand: (n) => 'AB3CDEFG'.slice(0, n), stt: 1, prefix: prefix || codePrefix() });
}

export function openDb(file) {
  const f = file || path.join(config.dataDir, 'truy-xuat.db');
  if (f !== ':memory:') fs.mkdirSync(path.dirname(f), { recursive: true });
  db = new DatabaseSync(f);
  db.exec(SCHEMA);
  migrate();
  return db;
}
export const getDb = () => db;

// Thêm cột cho cơ sở dữ liệu tạo từ bản cũ.
function migrate() {
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
  if (!cols('events').includes('grp')) db.exec('ALTER TABLE events ADD COLUMN grp TEXT');
  if (!cols('places').includes('certs')) db.exec('ALTER TABLE places ADD COLUMN certs TEXT');
  if (!cols('payments').includes('payer')) db.exec('ALTER TABLE payments ADD COLUMN payer TEXT');
  // Số lần ghi đã có lúc lô được tạo: để biết lần ghi nào có trước, có sau khi lô được gộp, chia thùng.
  if (!cols('lots').includes('ev_seq')) db.exec('ALTER TABLE lots ADD COLUMN ev_seq INTEGER');
  if (!cols('lots').includes('so_con')) db.exec('ALTER TABLE lots ADD COLUMN so_con INTEGER'); // lô giống
  if (!cols('places').includes('gln')) db.exec('ALTER TABLE places ADD COLUMN gln TEXT');
  if (!cols('lot_links').includes('kg')) db.exec('ALTER TABLE lot_links ADD COLUMN kg REAL');
  if (!cols('lot_links').includes('lay')) db.exec('ALTER TABLE lot_links ADD COLUMN lay INTEGER NOT NULL DEFAULT 0');
  db.exec('CREATE INDEX IF NOT EXISTS ix_events_grp ON events(grp)');
}

export const one = (sql, ...a) => db.prepare(sql).get(...a) || null;
export const all = (sql, ...a) => db.prepare(sql).all(...a);
export const run = (sql, ...a) => {
  // Phiên đăng nhập, sổ theo dõi thao tác, số lần quét tem không làm đổi các trang tổng hợp.
  if (!/\b(sessions|audit|\w*scans)\b/.test(sql)) lanDoi++;
  return db.prepare(sql).run(...a);
};

// Nhớ tạm kết quả các trang tổng hợp (Tổng quan, Sổ tiền, Kiểm soát): mở lại khi chưa ai ghi gì thêm thì không phải
// đọc lại cả kho. Có lần ghi mới là tính lại ngay. Quá 10 phút cũng tính lại, vì có cảnh báo tính theo giờ.
let lanDoi = 0;
const nho = new Map();
export function nhoTam(khoa, tinh) {
  const cu = nho.get(khoa);
  if (cu && cu.db === db && cu.lanDoi === lanDoi && Date.now() - cu.luc < 600e3) return cu.kq;
  const truoc = lanDoi, kq = tinh();
  if (nho.size > 40) nho.clear();
  nho.set(khoa, { db, lanDoi: truoc, luc: Date.now(), kq });
  return kq;
}

let depth = 0;
export function tx(fn) {
  if (depth > 0) return fn();
  // Máy chủ đám mây (dam-may/) tự giữ giao dịch, không nhận lệnh BEGIN, COMMIT.
  if (db.giaoDich) { depth++; try { return db.giaoDich(fn); } finally { depth--; } }
  depth++;
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch { /* bỏ qua */ }
    throw e;
  } finally { depth--; }
}

export function insert(table, obj) {
  if (table === 'lots' && obj.ev_seq === undefined) obj = { ...obj, ev_seq: one('SELECT COALESCE(MAX(rowid), 0) n FROM events').n };
  const keys = Object.keys(obj);
  const vals = keys.map((k) => toDb(obj[k]));
  run(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`, ...vals);
}
export function update(table, id, obj) {
  const keys = Object.keys(obj);
  if (!keys.length) return;
  run(`UPDATE ${table} SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`, ...keys.map((k) => toDb(obj[k])), id);
}
function toDb(v) {
  if (v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v !== null && typeof v === 'object') return JSON.stringify(v);
  return v;
}

export function getSettings() {
  const s = { ...DEFAULT_SETTINGS };
  for (const r of all('SELECT k, v FROM settings')) s[r.k] = parseJson(r.v, s[r.k]);
  return s;
}
export function saveSettings(patch) {
  for (const [k, v] of Object.entries(patch)) {
    if (!(k in DEFAULT_SETTINGS)) continue;
    run('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, JSON.stringify(v));
  }
}

export function audit(userId, action, target, detail) {
  run('INSERT INTO audit (at, user_id, action, target, detail) VALUES (?,?,?,?,?)', nowIso(), userId || null, action, target || null, detail ? JSON.stringify(detail) : null);
}

// Mã duy nhất trong cả bảng lô và bảng tem.
export function codeTaken(code) {
  return !!(one('SELECT 1 FROM lots WHERE code=?', code) || one('SELECT 1 FROM tags WHERE code=?', code));
}
// Mã lô mới theo mẫu của công ty. {STT} là số thứ tự chạy theo phần còn lại của mã
// (mẫu có ngày thì mỗi ngày đếm lại từ 1).
export function newCode(date = todayYmd(), len = 5) {
  const S = getSettings();
  const prefix = codePrefix();
  const pattern = S.codePattern && !codePatternError(S.codePattern) ? S.codePattern : DEFAULT_CODE_PATTERN;
  const hasStt = /\{STT[2-6]?\}/.test(pattern);
  for (let i = 0; i < 200; i++) {
    const base = fillPattern(pattern, date, { rand: (n) => randCode(n), stt: null, prefix, len });
    if (!hasStt) { if (!codeTaken(base)) return base; continue; }
    // Khóa đếm: mẫu đã điền ngày, tiền tố, chưa điền số thứ tự (phần ngẫu nhiên không tính).
    const key = fillPattern(pattern, date, { rand: '', stt: null, prefix });
    const cur = one('SELECT n FROM counters WHERE k=?', key)?.n || 0;
    for (let n = cur + 1; n < cur + 5000; n++) {
      const c = base.replace(/\{STT([2-6]?)\}/g, (m, w) => String(n).padStart(Number(w) || 3, '0'));
      if (codeTaken(c)) continue;
      run('INSERT INTO counters (k, n) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET n=excluded.n', key, n);
      return c;
    }
  }
  throw new Error('Không tạo được mã mới');
}
// Mã tem in sẵn: luôn là mã ngẫu nhiên, không ăn vào số thứ tự của mã lô.
export function newTagCode(date = todayYmd()) {
  for (let i = 0; i < 50; i++) {
    const c = `${codePrefix()}-${ymd6(date)}-${randCode(6)}`;
    if (!codeTaken(c)) return c;
  }
  throw new Error('Không tạo được mã tem mới');
}
export function uniqueCode(base) {
  let c = base, n = 2;
  while (codeTaken(c)) c = `${base}-${n++}`;
  return c;
}

// Đọc một dòng lô thành đối tượng dùng trong app.
export function lotRow(r) {
  if (!r) return null;
  return {
    id: r.id, code: r.code, kind: r.kind, product: r.product, sci: r.sci, kg: r.kg, boxes: r.boxes,
    maHo: r.ma_ho, xa: r.xa, aoId: r.ao_id, soHo: r.so_ho, owner: r.owner, packer: r.packer, buyer: r.buyer,
    origin: r.origin, source: r.source, status: r.status, confirmed: !!r.confirmed,
    docs: parseJson(r.docs, []), checks: parseJson(r.checks, []), plan: parseJson(r.plan, []),
    phieuId: r.phieu_id, createdBy: r.created_by, createdRole: r.created_role,
    createdAt: r.created_at, updatedAt: r.updated_at, lastRole: r.last_role, evSeq: r.ev_seq ?? null, soCon: r.so_con ?? null,
  };
}
export function eventRow(r) {
  if (!r) return null;
  return {
    id: r.id, lotId: r.lot_id, maHo: r.ma_ho, placeId: r.place_id, placeCode: r.place_code, place: r.place_name,
    role: r.role, type: r.type, at: r.at, dateOnly: !!r.date_only,
    lat: r.lat, lng: r.lng, gps: r.gps, acc: r.acc,
    data: parseJson(r.data, {}), photos: parseJson(r.photos, []), ocrKeys: parseJson(r.ocr_keys, []),
    note: r.note, byUser: r.by_user, by: r.by_name, how: r.how, via: r.via, grp: r.grp || r.id,
    confirmed: !!r.confirmed, confirmedBy: r.confirmed_by, confirmedAt: r.confirmed_at,
    void: !!r.void, voidReason: r.void_reason, savedAt: r.saved_at,
  };
}
export function placeRow(r) {
  if (!r) return null;
  return { id: r.id, code: r.code, name: r.name, role: r.role, kind: r.kind, lat: r.lat, lng: r.lng, src: r.src, maHo: r.ma_ho, xa: r.xa, address: r.address, gln: r.gln || '', certs: parseJson(r.certs, []) };
}
export function tagRow(r) {
  if (!r) return null;
  return { id: r.id, code: r.code, lotId: r.lot_id, batch: r.batch, printed: !!r.printed, printedAt: r.printed_at, scans: r.scans, staffScans: r.staff_scans, lastScan: r.last_scan, createdAt: r.created_at, assignedAt: r.assigned_at };
}
