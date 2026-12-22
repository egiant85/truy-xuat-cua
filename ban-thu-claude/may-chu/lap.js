// Lắp app máy chủ đúng thứ tự như server.js của app thật, trên bộ định tuyến nhỏ chạy trong trang.
import express from 'express';
import { loadUser, csrf, linkLogin } from '../../src/auth.js';
import { apiRouter, pageRoutes } from '../../src/api.js';

// them(app): chỗ gắn thêm các đường riêng (bản chạy thử gắn /thu ở đây), trước các đường của app.
export function lapApp(them) {
  const app = express();
  app.use(loadUser);
  app.use(csrf);
  them?.(app);
  app.use('/api', apiRouter());
  app.get(['/k/:token', '/h/:token'], linkLogin);
  pageRoutes(app);
  app.get('/', (req, res) => res.redirect('/app'));
  return app;
}
