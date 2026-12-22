// Thay node:crypto bằng bộ sinh số ngẫu nhiên của trình duyệt và scrypt viết bằng JavaScript.
// Tham số scrypt giống mặc định của Node (N=16384, r=8, p=1) nên mật khẩu băm ở đây vẫn kiểm được trên máy chủ thật.
import scryptPkg from 'scrypt-js';

export const randomBytes = (n) => {
  const a = new Uint8Array(n);
  globalThis.crypto.getRandomValues(a);
  const b = Buffer.from(a);
  // Thư viện Buffer cho trình duyệt chưa có kiểu "base64url" (dùng khi tạo mã đường dẫn): tự đổi từ base64.
  const goc = b.toString;
  b.toString = function (kieu, ...con) {
    return kieu === 'base64url' ? goc.call(this, 'base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : goc.call(this, kieu, ...con);
  };
  return b;
};
export const scryptSync = (matKhau, muoi, dai) => Buffer.from(scryptPkg.syncScrypt(Buffer.from(String(matKhau), 'utf8'), Buffer.from(muoi), 16384, 8, 1, dai));
export const timingSafeEqual = (a, b) => {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a[i] ^ b[i];
  return x === 0;
};
export default { randomBytes, scryptSync, timingSafeEqual };
