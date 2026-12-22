// Tạo dữ liệu thử để xem app (toàn bộ là dữ liệu giả, không phải của khách hàng).
// Chạy: npm run demo   (dùng thư mục DATA_DIR hiện tại; nên chạy trên thư mục trống)
import { createApp } from '../server.js';
import { one, insert, saveSettings } from '../src/db.js';
import { publicUser, makeLinkToken, linkUrl } from '../src/auth.js';
import { savePhieu, recordEvent, createLot } from '../src/service.js';
import { addPrice } from '../src/money.js';
import { rid, nowIso } from '../src/util.js';

const { first } = createApp();
const adminRow = one("SELECT * FROM users WHERE kind='admin' ORDER BY created_at LIMIT 1");
const admin = publicUser(adminRow);
if (one('SELECT 1 FROM lots LIMIT 1')) {
  console.log('Thư mục dữ liệu đã có lô hàng. Dữ liệu thử chỉ tạo trên thư mục trống (đặt DATA_DIR khác).');
  process.exit(1);
}

saveSettings({ company: 'Công ty mẫu (dữ liệu thử)', address: 'Địa chỉ thử, Cà Mau', hotline: '0000 000 000', hs: '030633' });

const place = (name, role, kind, lat, lng, extra = {}) => {
  const id = rid('p');
  insert('places', { id, code: `DD-${role.toUpperCase()}-${rid().slice(-5).toUpperCase()}`, name, role, kind, lat, lng, src: 'tay', created_at: nowIso(), ...extra });
  return id;
};
place('Ao hộ H01 (thử)', 'ho', 'ao', 9.1770, 105.1525, { ma_ho: 'H01', xa: 'Xã A' });
place('Ao hộ H02 (thử)', 'ho', 'ao', 9.1650, 105.1702, { ma_ho: 'H02', xa: 'Xã A' });
const vua = place('Vựa thử', 'vua', 'diem', 9.1900, 105.1700);
place('Kho công ty (thử)', 'xk', 'diem', 9.1760, 105.1500);

const mk = (kind, name, role, extra = {}) => {
  const id = rid('u');
  insert('users', { id, kind, name, role, needs_approval: kind === 'farmer' ? 1 : 0, active: 1, created_at: nowIso(), ...extra });
  makeLinkToken(id);
  return one('SELECT * FROM users WHERE id=?', id);
};
const users = [
  mk('farmer', 'Hộ H01 (thử)', 'ho', { ma_ho: 'H01', xa: 'Xã A' }),
  mk('worker', 'Lái thử', 'lai'),
  mk('worker', 'Vựa thử', 'vua', { place_id: vua }),
  mk('worker', 'Đóng gói thử', 'goi', { place_id: vua }),
  mk('worker', 'Tài xế thử', 'xe'),
  mk('worker', 'Kho công ty thử', 'xk'),
];

// Dùng ngày hôm qua (giờ Việt Nam) để giờ ghi không vượt giờ máy chủ nhận.
const day = new Date(Date.now() + 7 * 3600e3 - 86400e3).toISOString().slice(0, 10);

// Giá giả định để xem phần tiền hàng: trong nước chỉ tiền Việt, xuất khẩu được chọn ngoại tệ.
addPrice({ role: 'lai', ev: 'Mua tại ao', gia: '185000', from: day, note: 'Giá thử' }, admin);
addPrice({ role: 'lai', ev: 'Mua tại ao', loai: 'Cua gạch', gia: '250000', from: day, note: 'Giá thử' }, admin);
addPrice({ role: 'xk', ev: 'Giao khách trong nước', gia: '260000', from: day, note: 'Giá thử' }, admin);
addPrice({ role: 'xk', ev: 'Xuất khẩu', cur: 'USD', gia: '13', from: day, note: 'Giá thử' }, admin);

// Phiếu ngày: mua của 3 hộ (hộ thứ ba còn nợ), đóng 2 thùng, giao khách trong nước, khách trả trước một phần.
const r = savePhieu({
  date: day, lai: 'L01', daiLy: 'Vựa thử', khach: 'Khách thử', gioDong: '10:00', gioGiao: '11:30',
  giaMua: '185000', giaBan: '260000', daTraBan: '3000000',
  thu: [{ maHo: 'H01', xa: 'Xã A', kg: '12,5', gio: '07:00' }, { maHo: 'H02', xa: 'Xã A', kg: '9,8', gio: '07:40' }, { maHo: 'H03', xa: 'Xã B', kg: '6', gio: '08:15', tra: 'no' }],
  dong: [{ tu: '1-2' }, { tu: '3' }],
}, admin);

const xe = publicUser(users[4]);
recordEvent({ role: 'xe', type: 'Lấy hàng', codes: r.boxes, data: { bienSo: '00X-000.00', diTu: 'Vựa thử', den: 'Kho công ty' }, at: `${day}T10:30:00+07:00`, lat: 9.1899, lng: 105.1701, gps: 'thiet-bi' }, xe);

// Lái mua hộ vựa, trả thay một phần, hoa hồng 5.000 đồng/kg: để xem dòng hoa hồng và bảng "Các khoản trả thay".
const lai = publicUser(users[1]);
createLot({ role: 'lai', event: { type: 'Mua tại ao', data: { tuHo: 'H02', kg: '7', gia: '185000', traNgay: 'mot-phan', daTra: '500000', muaHo: 'Vựa thử', hhGia: '5000' }, lat: 9.16505, lng: 105.17025, gps: 'thiet-bi' } }, lai);

// Hộ tự báo một lần thu hoạch để xem phần chờ xác nhận.
const ho = publicUser(users[0]);
createLot({ role: 'ho', event: { type: 'Thu hoạch', data: { maHo: 'H01', kg: '4,2', loai: 'Cua gạch', size: '3' }, lat: 9.17705, lng: 105.15255, gps: 'thiet-bi' } }, ho);
recordEvent({ role: 'ho', type: 'Thả giống', maHo: 'H01', data: { nguonGiong: 'Trại giống thử', soLuong: '3000' }, at: `${day}T06:00:00+07:00` }, ho);

console.log('Đã tạo dữ liệu thử.');
console.log(`Phiếu ngày: ${r.rows} lô hộ, thùng ${r.boxes.join(', ')}, lô giao khách ${r.xuat}`);
console.log(`Trang công khai thử: /xem/${r.boxes[0]}`);
if (first) console.log(`Tài khoản công ty: ${first.login} / ${first.password}`);
console.log('Đường dẫn của từng người (dữ liệu thử):');
for (const u of users) console.log(`  ${u.name}: ${linkUrl(one('SELECT * FROM users WHERE id=?', u.id))}`);
