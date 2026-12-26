// Mở máy chủ đám mây tại chỗ để thử bằng trình duyệt. Chạy: npm run may:thu
// Dữ liệu thử nằm trong dam-may/kiem/ket-qua/du-lieu (xóa thư mục này là làm lại từ đầu).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { moMayChu } from './mo.mjs';

await import('../dung.mjs');
const cong = Number(process.env.PORT || 3100);
const bien = { BASE_URL: process.env.BASE_URL || `http://localhost:${cong}`, ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'matkhau-thu-123', DO_DEM: '1' };
if (process.env.CODE_PREFIX) bien.CODE_PREFIX = process.env.CODE_PREFIX;
const luu = process.env.DU_LIEU || path.join(path.dirname(fileURLToPath(import.meta.url)), 'ket-qua/du-lieu');
const m = await moMayChu({ cong, bien, luu });
console.log(`Máy chủ đám mây chạy tại chỗ: http://localhost:${m.cong}  (tài khoản admin / ${bien.ADMIN_PASSWORD})`);
for (const t of ['SIGINT', 'SIGTERM']) process.on(t, async () => { await m.dong(); process.exit(0); });
