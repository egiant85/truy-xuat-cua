// Thay node:sqlite bằng sql.js (SQLite biên dịch sang JavaScript) để mã máy chủ chạy được trong trình duyệt.
// Chỉ làm đủ những gì src/db.js dùng: exec, prepare().get/all/run.
let SQL = null;      // thư viện sql.js đã khởi động
let banChup = null;  // Uint8Array: bản chụp để mở lại ở lần new DatabaseSync() kế tiếp
let hienTai = null;

export function datSql(mod) { SQL = mod; }
export function datBanChup(bytes) { banChup = bytes || null; }
export const dbHienTai = () => hienTai;

const doi = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);

class CauLenh {
  constructor(chu, sql) { this.chu = chu; this.sql = sql; }
  // Mỗi lần gọi là chuẩn bị, chạy, giải phóng ngay: không giữ câu lệnh qua lần chụp cơ sở dữ liệu.
  _chay(thamSo, moiDong) {
    const st = this.chu.db.prepare(this.sql);
    try {
      if (thamSo.length) st.bind(thamSo.map(doi));
      while (st.step()) { if (moiDong(st.getAsObject()) === false) break; }
    } finally { st.free(); }
  }
  get(...a) { let r; this._chay(a, (d) => { r = d; return false; }); return r; }
  all(...a) { const ra = []; this._chay(a, (d) => { ra.push(d); }); return ra; }
  run(...a) { this._chay(a, () => {}); return { changes: this.chu.db.getRowsModified(), lastInsertRowid: 0 }; }
}

export class DatabaseSync {
  constructor() {
    if (!SQL) throw new Error('Bộ máy cơ sở dữ liệu chưa sẵn sàng.');
    if (hienTai) { try { hienTai.db.close(); } catch { /* đã đóng */ } }
    this.db = banChup ? new SQL.Database(banChup) : new SQL.Database();
    banChup = null;
    hienTai = this;
  }
  // Chế độ WAL không có nghĩa với cơ sở dữ liệu nằm trong bộ nhớ: bỏ dòng đó.
  exec(sql) { this.db.exec(String(sql).replace(/PRAGMA\s+journal_mode\s*=\s*WAL\s*;/i, '')); }
  prepare(sql) { return new CauLenh(this, sql); }
  close() { this.db.close(); }
  // Bản chụp toàn bộ cơ sở dữ liệu. sql.js đóng rồi mở lại kết nối khi chụp nên phải bật lại khóa ngoại.
  chup() { const b = this.db.export(); this.db.exec('PRAGMA foreign_keys = ON'); return b; }
  // Số dòng đã thêm, sửa, xóa từ lúc mở kết nối: để biết một yêu cầu có đổi dữ liệu không.
  soThayDoi() { return this.db.exec('SELECT total_changes()')[0].values[0][0]; }
}
