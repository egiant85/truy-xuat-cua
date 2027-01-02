// Dữ liệu thử để xem app: toàn bộ là dữ liệu giả, không phải của khách hàng.
// Dùng chung cho lệnh "npm run demo" và nút "Nạp dữ liệu mẫu" của bản chạy thử trong Claude.
import { one, insert, saveSettings } from './db.js';
import { publicUser, makeLinkToken } from './auth.js';
import { savePhieu, recordEvent, createLot } from './service.js';
import { addPrice } from './money.js';
import { ghiDongY } from './cong-khai.js';
import { rid, nowIso } from './util.js';

// admin: người dùng công ty (dạng publicUser). Trả về phiếu ngày vừa tạo và danh sách người dùng thử.
export function taoDuLieuThu(admin) {
  saveSettings({ company: 'Công ty mẫu (dữ liệu thử)', address: 'Địa chỉ thử, Cà Mau', hotline: '0000 000 000', hs: '030633' });

  const place = (name, role, kind, lat, lng, extra = {}) => {
    const id = rid('p');
    insert('places', { id, code: `DD-${role.toUpperCase()}-${rid().slice(-5).toUpperCase()}`, name, role, kind, lat, lng, src: 'tay', created_at: nowIso(), ...extra });
    return id;
  };
  place('Ao hộ H01 (thử)', 'ho', 'ao', 9.1770, 105.1525, { ma_ho: 'H01', xa: 'Xã A' });
  place('Ao hộ H02 (thử)', 'ho', 'ao', 9.1650, 105.1702, { ma_ho: 'H02', xa: 'Xã A' });
  // Giấy của vựa còn 20 ngày là hết hạn: để xem dòng báo ở Tổng quan.
  const ngay = (n) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
  const vua = place('Vựa thử', 'vua', 'diem', 9.1900, 105.1700, { certs: [{ ten: 'Giấy thử của vựa', so: 'THU-01', noiCap: 'Nơi cấp giả định', hetHan: ngay(20) }] });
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
    mk('worker', 'Trại giống thử', 'giong', { needs_approval: 0 }),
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
  // Trại giống xuất một lô cho hộ H01; hộ quét mã lô giống khi thả.
  const lg = createLot({ role: 'giong', event: { type: 'Xuất giống', data: { maTrai: 'TG-THU', maLua: 'LUA-THU-1', ngayXuat: ngay(-95), soCon: '5000', giayTrai: 'Giấy thử của trại', hanGiay: ngay(200), kiemDich: 'KDG-THU-1', xetNghiem: 'Đạt' } } }, publicUser(users[6])).lot;
  recordEvent({ role: 'ho', type: 'Thả giống', maHo: 'H01', data: { maLoGiong: lg.code, ngayTha: ngay(-94), soLuong: '3000' }, at: `${day}T06:00:00+07:00` }, ho);
  // Hộ H03 không đồng ý hiện mã hộ trên trang người mua.
  ghiDongY('H03', false, admin.id);
  return { r, users };
}
