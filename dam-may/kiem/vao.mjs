// Thay server.js trong bộ kiểm thử: createApp() mở máy chủ đám mây tại chỗ thay cho Express.
import { moMayChu } from './mo.mjs';

export function createApp() {
  const lay = (k) => process.env[k];
  const bien = Object.fromEntries(['ADMIN_PASSWORD', 'ADMIN_LOGIN', 'BASE_URL', 'CODE_PREFIX'].filter(lay).map((k) => [k, lay(k)]));
  return {
    app: {
      listen(_cong, xong) {
        const s = { cong: 0, address: () => ({ port: s.cong }), close: () => s.m?.dong() };
        moMayChu({ bien }).then((m) => { s.m = m; s.cong = m.cong; xong(); }, (e) => { console.error(e); process.exit(1); });
        return s;
      },
    },
  };
}
