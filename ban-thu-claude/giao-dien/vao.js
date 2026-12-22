// Cửa vào của giao diện bản chạy thử: nạp phần riêng của bản thử trước, rồi tới chính giao diện gốc của app.
import './thu.js';
import jsQR from 'jsqr';
import exifr from 'exifr/dist/lite.umd.js';
import '/static/app.js';

// Ở app thật hai thư viện này tải từ máy chủ khi cần; ở đây đóng sẵn trong gói.
globalThis.jsQR = typeof jsQR === 'function' ? jsQR : jsQR.default;
globalThis.exifr = exifr?.gps ? exifr : exifr?.default;
