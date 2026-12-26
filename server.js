// Khởi động app truy xuất cua.
import path from 'node:path';
import express from 'express';
import { config } from './src/config.js';
import { openDb } from './src/db.js';
import { ensureAdmin, loadUser, csrf, linkLogin } from './src/auth.js';
import { apiRouter, pageRoutes } from './src/api.js';
import { TIEU_DE } from './src/tieu-de.js';

export function createApp({ dbFile } = {}) {
  openDb(dbFile);
  const first = ensureAdmin();
  const app = express();
  if (config.trustProxy) app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    for (const [k, v] of Object.entries(TIEU_DE)) res.setHeader(k, v);
    next();
  });
  app.use(loadUser);
  app.use(csrf);

  const pub = path.join(config.root, 'public');
  const nm = path.join(config.root, 'node_modules');
  const long = { maxAge: '7d' };
  app.use('/static', express.static(pub, { maxAge: '1h', index: false }));
  app.use('/static/vendor/jsQR.js', express.static(path.join(nm, 'jsqr/dist/jsQR.js'), long));
  app.use('/static/vendor/exifr.js', express.static(path.join(nm, 'exifr/dist/lite.umd.js'), long));
  app.use('/static/fonts', express.static(path.join(nm, '@fontsource/be-vietnam-pro/files'), long));
  // Service worker phải nằm ở gốc để quản lý cả /app.
  app.get('/sw.js', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(pub, 'sw.js')); });
  app.get('/manifest.webmanifest', (req, res) => res.type('application/manifest+json').sendFile(path.join(pub, 'manifest.webmanifest')));

  app.use('/api', apiRouter());
  app.get(['/k/:token', '/h/:token'], linkLogin);
  pageRoutes(app);
  const appHtml = path.join(pub, 'app.html');
  app.get('/', (req, res) => res.redirect('/app'));
  app.get(['/app', '/app/*rest'], (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(appHtml); });
  app.get('/suc-khoe', (req, res) => res.json({ ok: true }));

  app.use((err, req, res, _next) => {
    console.error(err);
    if (res.headersSent) return;
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Tệp quá lớn.' });
    res.status(500).json({ error: 'Máy chủ gặp lỗi. Thử lại sau.' });
  });
  return { app, first };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { app, first } = createApp();
  app.listen(config.port, () => {
    console.log(`Truy xuất cua đang chạy: ${config.baseUrl} (cổng ${config.port})`);
    if (first) console.log(`Tài khoản công ty đầu tiên: ${first.login} / ${first.password}  (đổi mật khẩu sau khi đăng nhập)`);
    if (!config.ocrEnabled) console.log('Đọc chữ trên ảnh đang tắt (chưa có ANTHROPIC_API_KEY).');
  });
}
