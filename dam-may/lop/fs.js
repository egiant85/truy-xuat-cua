// Thay node:fs: ảnh chứng từ nằm trong cùng cơ sở dữ liệu, cắt khúc 1 MB vì một ô dữ liệu có giới hạn.
import { layKho } from './kho.js';

const KHUC = 1024 * 1024;
let daTao = null;
function sql(cau, ...a) {
  const kho = layKho();
  if (daTao !== kho) {
    kho.sql.exec('CREATE TABLE IF NOT EXISTS tep_luu (ten TEXT NOT NULL, khuc INTEGER NOT NULL, du_lieu BLOB NOT NULL, PRIMARY KEY (ten, khuc)) WITHOUT ROWID');
    daTao = kho;
  }
  return kho.sql.exec(cau, ...a).toArray();
}

const fs = {
  mkdirSync() {},
  existsSync: (p) => sql('SELECT 1 FROM tep_luu WHERE ten=? LIMIT 1', String(p)).length > 0,
  writeFileSync(p, duLieu) {
    const b = typeof duLieu === 'string' ? new TextEncoder().encode(duLieu) : new Uint8Array(duLieu);
    layKho().transactionSync(() => {
      sql('DELETE FROM tep_luu WHERE ten=?', String(p));
      for (let i = 0; i === 0 || i * KHUC < b.length; i++) sql('INSERT INTO tep_luu (ten, khuc, du_lieu) VALUES (?,?,?)', String(p), i, b.slice(i * KHUC, (i + 1) * KHUC));
    });
  },
  readFileSync(p, maHoa) {
    const ds = sql('SELECT du_lieu FROM tep_luu WHERE ten=? ORDER BY khuc', String(p));
    if (!ds.length) throw Object.assign(new Error(`Không có tệp ${p}`), { code: 'ENOENT' });
    const b = Buffer.concat(ds.map((r) => Buffer.from(r.du_lieu)));
    return maHoa ? b.toString(maHoa) : b;
  },
  unlinkSync(p) { sql('DELETE FROM tep_luu WHERE ten=?', String(p)); },
};
export default fs;
