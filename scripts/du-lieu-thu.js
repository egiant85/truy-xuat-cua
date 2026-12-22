// Tạo dữ liệu thử để xem app (toàn bộ là dữ liệu giả, không phải của khách hàng).
// Chạy: npm run demo   (dùng thư mục DATA_DIR hiện tại; nên chạy trên thư mục trống)
import { createApp } from '../server.js';
import { one } from '../src/db.js';
import { publicUser, linkUrl } from '../src/auth.js';
import { taoDuLieuThu } from '../src/du-lieu-thu.js';

const { first } = createApp();
const adminRow = one("SELECT * FROM users WHERE kind='admin' ORDER BY created_at LIMIT 1");
const admin = publicUser(adminRow);
if (one('SELECT 1 FROM lots LIMIT 1')) {
  console.log('Thư mục dữ liệu đã có lô hàng. Dữ liệu thử chỉ tạo trên thư mục trống (đặt DATA_DIR khác).');
  process.exit(1);
}

const { r, users } = taoDuLieuThu(admin);

console.log('Đã tạo dữ liệu thử.');
console.log(`Phiếu ngày: ${r.rows} lô hộ, thùng ${r.boxes.join(', ')}, lô giao khách ${r.xuat}`);
console.log(`Trang công khai thử: /xem/${r.boxes[0]}`);
if (first) console.log(`Tài khoản công ty: ${first.login} / ${first.password}`);
console.log('Đường dẫn của từng người (dữ liệu thử):');
for (const u of users) console.log(`  ${u.name}: ${linkUrl(one('SELECT * FROM users WHERE id=?', u.id))}`);
