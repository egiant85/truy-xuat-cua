// App cài trên máy tính. Trong app Claude cho máy tính, trang này cài được thành một app có cửa sổ và biểu tượng riêng.
// Dữ liệu vẫn là kho của trang trên đám mây của Claude (cần mạng), nên app và link dùng chung một bộ dữ liệu.
// Tệp này lo ba việc: nút cài và nút mở app, biểu tượng của app, và lệnh in thẳng khi đang chạy trong cửa sổ app.
// Cố ý KHÔNG đặt cỡ cửa sổ: lệnh đó có thể làm trang tải lại, mà ở đây không thử được trên app thật.
import { KIEU, mayAndroid } from './gia-lap.js';

const W = globalThis;

export const mt = {
  cap: null,        // phần "desktop" của Claude; rỗng khi trang không được dùng (trình duyệt lạ, chưa đăng nhập, bị tắt)
  trongApp: !!mayAndroid, // đang chạy trong app đã cài (cửa sổ app máy tính, hoặc app Android): in thẳng được
  cai: 'chua-biet', // 'chua-biet' | 'available' (cài được ngay) | 'installed' (máy này đã cài) | 'unavailable'
};
const nghe = new Set();
export const khiMayTinhDoi = (f) => { nghe.add(f); };
const bao = () => nghe.forEach((f) => { try { f(mt); } catch (e) { console.error(e); } });

// Biểu tượng app: cùng hình với biểu tượng ở đầu trang (ô vuông cam, ba ô góc của mã QR), vẽ trên khung 256 điểm.
function veBieuTuong() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const hop = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  g.fillStyle = '#e4572e';
  hop(0, 0, 256, 256, 56); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 20;
  for (const [x, y] of [[48, 48], [148, 48], [48, 148]]) { hop(x, y, 60, 60, 10); g.stroke(); }
  g.fillStyle = '#fff';
  g.fillRect(150, 150, 30, 30);
  g.fillRect(185, 185, 23, 23);
  return c.toDataURL('image/png');
}

async function hoiTinhTrangCai() {
  try { mt.cai = (await mt.cap?.install?.state()) || 'unavailable'; } catch { mt.cai = 'unavailable'; }
  bao();
}

// Bấm nút cài hoặc nút mở app. Phải gọi thẳng từ cú bấm của người dùng, nếu không Claude từ chối.
// Trả về lời báo cho người dùng (chuỗi rỗng khi không cần báo).
export async function caiHoacMo() {
  const ci = mt.cap?.install;
  if (!ci) return 'Máy này chưa cài được app. Mở trang trong app Claude cho máy tính rồi thử lại.';
  try {
    if (mt.cai === 'installed') {
      if (!ci.open) return 'Máy này đã cài app. Mở app Truy xuất cua từ danh sách ứng dụng của máy.';
      const r = await ci.open();
      return r === 'opened' || r === 'cancelled' ? '' : 'Chưa mở được app. Mở app Truy xuất cua từ danh sách ứng dụng của máy.';
    }
    const r = await ci.request();
    if (r === 'installed') { mt.cai = 'installed'; bao(); return 'Claude đang cài app. Cài xong, mở app Truy xuất cua từ danh sách ứng dụng của máy.'; }
    if (r === 'cancelled') return '';
    await hoiTinhTrangCai();
    return 'Chưa cài được app trên máy này.';
  } catch {
    return 'Chưa cài được app. Thử lại, hoặc bấm menu của trang trong app Claude cho máy tính rồi chọn Install as app.';
  }
}

// In thẳng bằng hộp in của máy. Chỉ có trong cửa sổ app. Trả về true khi đã in, false khi người dùng bỏ qua;
// ném lỗi khi cửa sổ không in được (đang ẩn, đang mở hộp thoại khác...), nơi gọi sẽ chuyển sang cách tải tệp.
// kho: khổ giấy của trang in { rong, cao } tính bằng mm (tem có khổ riêng); không có thì là A4.
export const inCuaSo = async (kho) => {
  if (!mayAndroid) return mt.cap.window.print();
  const loi = mayAndroid.inTrang('Truy xuat cua', kho?.rong || 210, kho?.cao || 297);
  if (loi) throw new Error(loi);
  return true;
};

if (KIEU === 'claude') (async () => {
  try { mt.cap = W.claude?.use ? await W.claude.use('desktop') : null; } catch { mt.cap = null; }
  if (!mt.cap) { mt.cai = 'unavailable'; bao(); return; }
  mt.trongApp = typeof mt.cap.window?.print === 'function';
  bao();
  // Biểu tượng đặt lúc trang mở; không đặt được thì app dùng biểu tượng mặc định, không ảnh hưởng gì khác.
  try { await mt.cap.app?.dock?.setIcon?.(veBieuTuong()); } catch (e) { console.warn('Chưa đặt được biểu tượng app:', e?.message || e); }
  await hoiTinhTrangCai();
})();
