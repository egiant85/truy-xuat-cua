// Cửa vào để KIỂM "máy chủ chạy trong trang" bằng chính bộ kiểm thử của app thật (npm run thu:kiem).
// Dùng đúng các lớp thay thế của bản chạy thử (SQLite viết bằng JavaScript, bộ định tuyến nhỏ, mã hóa, kho tệp
// trong bộ nhớ); chỉ thêm một cầu nối HTTP để bộ kiểm thử gọi vào như gọi máy chủ thật.
import http from 'node:http';
import initSqlJs from 'sql.js/dist/sql-asm.js';
import { chay } from 'express';
import { datSql } from 'node:sqlite';
import { openDb } from '../../src/db.js';
import { ensureAdmin } from '../../src/auth.js';
import { lapApp } from '../may-chu/lap.js';

datSql(await initSqlJs());

export function createApp() {
  openDb(':memory:');
  const first = ensureAdmin();
  const app = lapApp();
  return {
    first,
    app: {
      listen(cong, xong) {
        const srv = http.createServer(async (rq, rs) => {
          const khuc = [];
          let dai = 0;
          for await (const c of rq) { khuc.push(c); dai += c.length; }
          let than = null;
          if (dai) { than = new Uint8Array(dai); let i = 0; for (const c of khuc) { than.set(c, i); i += c.length; } }
          const ra = await chay(app, { method: rq.method, url: rq.url, headers: rq.headers, body: than });
          rs.writeHead(ra.status, ra.headers);
          rs.end(ra.body == null ? undefined : ra.body);
        });
        return srv.listen(cong, '127.0.0.1', xong);
      },
    },
  };
}
