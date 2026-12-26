// Mở máy chủ đám mây ngay trên máy này (đúng bộ máy chạy của Cloudflare, tên "workerd"), để kiểm trước khi đưa lên thật.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const day = path.dirname(fileURLToPath(import.meta.url));

export async function moMayChu({ cong = 0, bien = {}, luu = '' } = {}) {
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: [{ type: 'ESModule', path: path.join(day, '../ra/may-chu.js') }],
    compatibilityDate: '2026-12-01', compatibilityFlags: ['nodejs_compat'],
    durableObjects: { KHO: { className: 'KhoChung', useSQLite: true } },
    bindings: bien, host: '127.0.0.1', port: cong, telemetry: { enabled: false },
    ...(luu ? { resourcePersistencePath: luu } : {}),
  }));
  const u = await mf.ready;
  return { mf, cong: Number(u.port), dong: () => mf.dispose() };
}
