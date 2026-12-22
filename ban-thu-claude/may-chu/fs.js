// Thay node:fs bằng kho tệp nằm trong bộ nhớ trang (ảnh chụp chứng từ).
const tep = new Map(); // đường dẫn → Uint8Array
const nghe = new Set();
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
    const b = tep.get(String(p));
    if (!b) throw Object.assign(new Error(`Không có tệp ${p}`), { code: 'ENOENT' });
    return maHoa ? new TextDecoder().decode(b) : Buffer.from(b);
  },
  unlinkSync(p) { tep.delete(String(p)); },
};
export default fs;
