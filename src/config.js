// Cấu hình đọc từ biến môi trường. Xem .env.example.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadDotEnv() {
  // Đọc tệp .env đơn giản (KHÓA=giá trị), không cần thư viện.
  try {
    const fs = process.getBuiltinModule('node:fs');
    const txt = fs.readFileSync(path.join(root, '.env'), 'utf8');
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m || process.env[m[1]] !== undefined) continue;
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch { /* không có .env thì thôi */ }
}
loadDotEnv();

const env = process.env;
export const config = {
  root,
  port: Number(env.PORT || 3000),
  // Địa chỉ công khai của app, dùng để in vào mã QR. Bắt buộc là https khi chạy thật
  // (camera và định vị trên điện thoại chỉ chạy trên https).
  baseUrl: (env.BASE_URL || `http://localhost:${env.PORT || 3000}`).replace(/\/+$/, ''),
  dataDir: path.resolve(root, env.DATA_DIR || 'data'),
  adminLogin: env.ADMIN_LOGIN || 'admin',
  adminPassword: env.ADMIN_PASSWORD || '',
  codePrefix: (env.CODE_PREFIX || 'TXC').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'TXC',
  // Đọc chữ trên ảnh bằng Claude: cần ANTHROPIC_API_KEY. Không có thì tính năng tự tắt.
  ocrModel: env.OCR_MODEL || 'claude-opus-5-5',
  ocrEnabled: !!(env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN),
  trustProxy: env.TRUST_PROXY !== '0',
  maxPhotoBytes: 8 * 1024 * 1024,
};
