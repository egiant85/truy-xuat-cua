// Những thứ Node có sẵn mà trình duyệt không có: Buffer và process. Công cụ đóng gói tự chèn vào nơi cần.
import { Buffer as B } from 'buffer/';

export const Buffer = B;
// Địa chỉ trong mã QR của bản thử: tên miền ".invalid" chắc chắn không tồn tại, đọc là biết chưa có địa chỉ thật.
export const DIA_CHI_THU = 'https://ban-thu-chua-co-dia-chi.invalid';
export const process = {
  env: { BASE_URL: DIA_CHI_THU, TRUST_PROXY: '0' },
  argv: [],
  getBuiltinModule() { throw new Error('Không có trong trình duyệt.'); },
  exit() {},
};
