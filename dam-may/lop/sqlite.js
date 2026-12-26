// Thay node:sqlite bằng cơ sở dữ liệu SQLite có sẵn trong Durable Object của Cloudflare.
// Chỉ làm đủ những gì src/db.js dùng: exec, prepare().get/all/run, và giao dịch.
import { layKho } from './kho.js';

const doi = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
// Số dòng đã đọc, đã ghi: gói miễn phí có hạn mức mỗi ngày nên bộ kiểm cần đo.
export const dem = { doc: 0, ghi: 0 };

class CauLenh {
  constructor(sql) { this.sql = sql; }
  _chay(a) { return layKho().sql.exec(this.sql, ...a.map(doi)); }
  _dem(c) { dem.doc += c.rowsRead; dem.ghi += c.rowsWritten; }
  get(...a) { const c = this._chay(a), r = c.next(); this._dem(c); return r.done ? undefined : r.value; }
  all(...a) { const c = this._chay(a), r = c.toArray(); this._dem(c); return r; }
  run(...a) { const c = this._chay(a); c.toArray(); this._dem(c); return { changes: 0, lastInsertRowid: 0 }; }
}

export class DatabaseSync {
  // Đám mây tự lo cách ghi xuống đĩa, không nhận các lệnh PRAGMA cài đặt.
  exec(sql) { layKho().sql.exec(String(sql).replace(/^\s*PRAGMA\s+\w+\s*=[^;]*;/gim, '')).toArray(); }
  prepare(sql) { return new CauLenh(sql); }
  giaoDich(fn) { return layKho().transactionSync(fn); }
  close() {}
}
