// Thay node:path: chỉ các hàm mã máy chủ dùng, kiểu đường dẫn dấu gạch chéo.
const chuan = (p) => {
  const goc = p.startsWith('/');
  const ra = [];
  for (const s of p.split('/')) {
    if (!s || s === '.') continue;
    if (s === '..') ra.pop(); else ra.push(s);
  }
  return (goc ? '/' : '') + ra.join('/') || (goc ? '/' : '.');
};
export const join = (...a) => chuan(a.filter(Boolean).join('/'));
export const resolve = (...a) => {
  let p = '';
  for (const s of a) { if (s) p = s.startsWith('/') ? s : (p ? `${p}/${s}` : s); }
  return chuan(p.startsWith('/') ? p : `/${p}`);
};
export const dirname = (p) => {
  const i = p.replace(/\/+$/, '').lastIndexOf('/');
  return i < 0 ? '.' : i === 0 ? '/' : p.slice(0, i);
};
export const basename = (p, duoi) => {
  let b = p.replace(/\/+$/, '').split('/').pop();
  if (duoi && b.endsWith(duoi)) b = b.slice(0, -duoi.length);
  return b;
};
export default { join, resolve, dirname, basename, sep: '/' };
