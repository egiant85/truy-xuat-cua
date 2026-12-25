// Dựng file cài Android (.apk) của bản chạy thử. Chạy: npm run apk
// Không cần Android Studio. Trên Ubuntu cài một lần:
//   apt-get install aapt apksigner zipalign dalvik-exchange libandroid-23-java android-sdk-platform-23
// Cần thêm khung Android 15 để biên dịch (android-all của Robolectric trên Maven Central); lần đầu tự tải về ban-thu-android/dung/.
// Khóa ký: đặt đường dẫn trong biến TXC_KHOA và mật khẩu trong TXC_KHOA_MK. Khóa KHÔNG được ghi vào kho mã.
// Mọi bản sau phải ký bằng đúng khóa đó, nếu không điện thoại không cho cài đè lên bản cũ.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const PHIEN_BAN = 1;            // tăng 1 mỗi lần giao bản mới
const TEN_BAN = '1.0-thu';
const THAP_NHAT = '24';         // Android 7.0
const NHAM_TOI = '35';          // Android 15

const day = path.dirname(fileURLToPath(import.meta.url));
const dung = path.join(day, 'dung');
const KHUNG = { ten: '15-robolectric-14663667-2', sha1: 'e4b76351ee233c6c41b00fa3bc86d78bb3b9c0ed' };
const khung = process.env.TXC_KHUNG_ANDROID || path.join(dung, `android-all-${KHUNG.ten}.jar`);
const khung23 = '/usr/lib/android-sdk/platforms/android-23/android.jar';
const chay = (lenh, ts, o = {}) => execFileSync(lenh, ts, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 64e6, ...o });

const { TXC_KHOA: khoa, TXC_KHOA_MK: mk } = process.env;
if (!khoa || !mk || !fs.existsSync(khoa)) { console.error('Thiếu khóa ký: đặt TXC_KHOA (đường dẫn tệp khóa) và TXC_KHOA_MK (mật khẩu).'); process.exit(1); }

await import('../ban-thu-claude/dung.mjs');

const tam = path.join(dung, 'tam');
fs.rmSync(tam, { recursive: true, force: true });
fs.mkdirSync(path.join(tam, 'lop'), { recursive: true });
fs.cpSync(path.join(day, '../ban-thu-claude/trang-android'), path.join(tam, 'assets/web'), { recursive: true });
if (!fs.existsSync(khung)) {
  console.log('Tải khung Android 15 (khoảng 190 MB, chỉ lần đầu)…');
  chay('curl', ['-sfL', '-o', khung, `https://repo1.maven.org/maven2/org/robolectric/android-all/${KHUNG.ten}/android-all-${KHUNG.ten}.jar`]);
}
const bam = crypto.createHash('sha1').update(fs.readFileSync(khung)).digest('hex');
if (bam !== KHUNG.sha1) throw new Error(`Khung Android tải về không đúng mã băm: ${bam}`);

const java = [];
(function tim(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) tim(p); else if (p.endsWith('.java')) java.push(p); } })(path.join(day, 'java'));
chay('javac', ['-nowarn', '-Xlint:-options', '-encoding', 'UTF-8', '-source', '8', '-target', '8', '-bootclasspath', `${khung}:${khung23}`, // khung 15 không kèm các lớp java.*, lấy ở khung 23
   '-d', path.join(tam, 'lop'), ...java]);
chay('dalvik-exchange', ['--dex', `--min-sdk-version=${THAP_NHAT}`, `--output=${path.join(tam, 'classes.dex')}`, path.join(tam, 'lop')]);

const tho = path.join(tam, 'tho.apk'), can = path.join(tam, 'can.apk');
chay('aapt', ['package', '-f', '-M', path.join(day, 'AndroidManifest.xml'), '-S', path.join(day, 'res'), '-A', path.join(tam, 'assets'), '-I', khung23,
  '--min-sdk-version', THAP_NHAT, '--target-sdk-version', NHAM_TOI, '--version-code', String(PHIEN_BAN), '--version-name', TEN_BAN, '-0', 'arsc', '-0', 'woff2', '-F', tho]);
chay('aapt', ['add', tho, 'classes.dex'], { cwd: tam });
chay('zipalign', ['-f', '-p', '4', tho, can]);
const ra = path.join(dung, `TruyXuatCua-${TEN_BAN}.apk`);
chay('apksigner', ['sign', '--ks', khoa, '--ks-pass', 'env:TXC_KHOA_MK', '--min-sdk-version', THAP_NHAT, '--v1-signing-enabled', 'false', '--v2-signing-enabled', 'true', '--v3-signing-enabled', 'true', '--out', ra, can]);
fs.rmSync(`${ra}.idsig`, { force: true });
console.log(`${path.relative(process.cwd(), ra)}  ${(fs.statSync(ra).size / 1048576).toFixed(1)} MB`);
console.log(chay('apksigner', ['verify', '--verbose', '--min-sdk-version', THAP_NHAT, ra]).split('\n').filter((l) => /Verifies|v[123] scheme.*true|Number of signers/.test(l)).join('\n'));
