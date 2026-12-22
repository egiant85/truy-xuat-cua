// Như may-chu/moi-truong.js nhưng lấy biến môi trường thật của Node, để bộ kiểm thử đặt mật khẩu, địa chỉ, tiền tố mã.
import { Buffer as B } from 'buffer/';

export const Buffer = B;
export const process = {
  env: globalThis.process.env,
  argv: [],
  getBuiltinModule() { throw new Error('Không dùng trong lần kiểm này.'); },
  exit() {},
};
