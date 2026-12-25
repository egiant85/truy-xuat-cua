// Thay node:fs bằng kho tệp nằm trong bộ nhớ trang (ảnh chụp chứng từ).
const tep = new Map(); // đường dẫn → Uint8Array
const nghe = new Set();
const theoTen = new Map(); // ảnh lấy lại từ bộ nhớ của máy (tên tệp → Uint8Array)
export const tepThieu = new Set(); // tên các tệp vừa đọc mà không có trong bộ nhớ trang
export const napTep = (ten, bytes) => { theoTen.set(ten, bytes); };
export const xoaTepDaNap = () => { theoTen.clear(); tepThieu.clear(); };
const tenTep = (p) => String(p).split('/').pop();
export const tepTrongMay = tep;
export const khiGhiTep = (fn) => { nghe.add(fn); };

const fs = {
  mkdirSync() {},
  existsSync: (p) => tep.has(String(p)),
  writeFileSync(p, duLieu) {
    const b = typeof duLieu === 'string' ? new TextEncoder().encode(duLieu) : new Uint8Array(duLieu);
    tep.set(String(p), b);
    nghe.forEach((f) => f(String(p), b));
  },
  readFileSync(p, maHoa) {
    const b = tep.get(String(p)) || theoTen.get(tenTep(p));
    if (!b) tepThieu.add(tenTep(p));
    if (!b) throw Object.assign(new Error(`Không có tệp ${p}`), { code: 'ENOENT' });
    return maHoa ? new TextDecoder().decode(b) : Buffer.from(b);
  },
  unlinkSync(p) { tep.delete(String(p)); },
};
export default fs;
