# Truy xuất cua

App web truy xuất nguồn gốc cua bùn sống, từ trại giống, ao nuôi tới khách mua. Mỗi khâu ghi phần của mình bằng điện thoại, mỗi lần ghi gắn giờ, vị trí và người ghi. Người mua quét tem QR trên thùng là thấy hành trình, không cần tài khoản.

## Ai dùng, dùng thế nào

| Người dùng | Vào app bằng | Làm gì |
|---|---|---|
| Trại giống | Đường dẫn riêng | Ghi lứa giống xuất bán, số con, giấy tờ; in tem lô giống để hộ quét khi thả |
| Hộ nuôi | Đường dẫn riêng gửi qua Zalo, không mật khẩu | Báo thu hoạch (kg, cỡ, loại), nhật ký ao (thả giống, cho ăn, dùng thuốc, nhật ký nuôi), chọn hiện hay ẩn mã hộ. Chờ công ty xác nhận. |
| Người ghi giúp (tổ trưởng, lái gom) | Đường dẫn riêng, ghi cho tối đa 20 hộ | Như hộ nuôi, chọn hộ trước khi ghi |
| Thương lái, điểm gom, vựa, chế biến, đóng gói, tài xế, sân bay, kho xưởng công ty, cửa khẩu, nhập khẩu, bán hàng | Đường dẫn riêng theo khâu | Bấm Quét mã QR → app chọn sẵn việc kế tiếp → điền vài ô → Lưu. Khâu có mua bán thì ghi luôn giá và trả tiền |
| Công ty | Tên đăng nhập và mật khẩu | Phiếu ngày, tiền hàng và công nợ, tem, duyệt dữ liệu, người dùng, điểm, xuất dữ liệu, cài đặt |
| Cơ sở đứng tên mã | Tên đăng nhập và mật khẩu | Chỉ xem: mọi lô, kiểm soát sản lượng, bảng 8 nhóm dữ liệu. Không thấy tiền, người dùng, cài đặt |
| Khách mua | Quét tem bằng máy ảnh điện thoại | Xem trang công khai tiếng Việt, Anh hoặc Trung: mã hộ (hộ không đồng ý thì ẩn), xã, số kg, các khâu, chứng từ |

Các điểm chính:
- Quét QR bằng máy ảnh trực tiếp. Máy không mở được máy ảnh thì chụp ảnh mã hoặc gõ mã.
- Vị trí: lấy từ điện thoại → tọa độ trong ảnh → điểm đăng ký của người ghi → chọn tay. Ghi gần điểm đăng ký nào thì tự nhận mã địa điểm của điểm đó.
- Mất sóng vẫn ghi được: lần ghi và ảnh lưu trong máy, có sóng tự gửi, gửi lại không bị ghi đôi.
- Tài xế quét nhiều thùng cùng chuyến, ghi một lần.
- Chụp phiếu cân, AI đọc chữ và điền sẵn (ô tô màu cam), người dùng kiểm rồi mới lưu. Tính năng này cần khóa API, không có thì tự tắt.
- Phiếu ngày: nhập cả chuỗi trong ngày một lần trên máy tính, nhập/xuất Excel, dán nhiều dòng từ Excel.
- Tiền hàng: công ty đặt giá theo khâu, việc, loại cua, ngày áp dụng; người ghi thấy giá điền sẵn, sửa được. Bên nhận hàng trả tiền cho bên giao: trả đủ, trả một phần hoặc ghi nợ. Sổ tiền hàng cho từng người, công nợ theo từng bên cho công ty, tải Excel.
- Ba kiểu trả tiền: trả theo chuỗi (bên nhận hàng trả bên giao, mặc định); mua hộ ăn hoa hồng (lái, điểm gom, vựa mua giúp và trả thay bên khác, hoa hồng theo đồng/kg hoặc % tiền hàng, tính thành dòng riêng); bên khác trả thay (ví dụ nhà nhập khẩu trả thẳng cho lái), có bảng liệt kê ai trả thay ai.
- Loại tiền và tỉ giá: mua bán trong nước chỉ tiền Việt. Việc Xuất khẩu và việc Nhận hàng của nhà nhập khẩu được chọn loại tiền, nhập tỉ giá; công ty khai tỉ giá bằng tay. Đổi giá, đổi tỉ giá không làm thay đổi các lần đã ghi.
- Hai bên cùng ghi một lần mua bán (bên bán và bên mua) thì app ghép lại, tính một lần và báo chỗ lệch.
- Tem nhiệt 100×100, 100×70, 70×50 mm; mẫu tem truy xuất và tem xuất khẩu Việt–Anh; tem in sẵn theo đợt, quét để gán; mã cố định theo loại cua.
- In tem từ điện thoại và máy tính: bấm In tem, hoặc Lưu ảnh tem để in bằng app của máy in tem cầm tay.
- Màn hình ghi chỉ có vài ô chính; ô phụ nằm trong mục "Ghi thêm (không bắt buộc)".
- Gộp lô (lấy hết hoặc lấy một phần kg của từng lô nguồn), tách lô, chia thùng; luôn truy ngược được về từng hộ.
- Bảng đủ hay thiếu 8 nhóm dữ liệu truy xuất toàn trình theo từng lô, gói xuất 8 nhóm (bản nháp). Xem `docs/09-tam-nhom-du-lieu.md`.
- Báo công ty giấy hết hạn hoặc còn dưới 30 ngày, và hộ thu hoạch trước ngày ngưng thuốc.
- Mã GS1 (GTIN, GLN): chỉ nhận mã đã được cấp, kiểm số cuối, không tự tạo mã.
- Đối chiếu: lệch kg giữa hai khâu, thiếu vị trí, thiếu mã địa điểm, lô gốc không rõ nguồn, chờ xác nhận.
- Nhắc ngay khi nhập: ô bắt buộc bỏ trống, gõ chữ vào ô số, số âm thì ô tô đỏ và có dòng nhắc dưới ô, chưa gửi gì cho tới khi sửa. Dưới ô khối lượng có dòng "Lần cân trước: … kg".
- Giữ sản lượng: khối lượng tăng quá sai số cân hoặc hụt quá mức công ty đặt thì app dừng lại hỏi lý do. Hàng chết, yếu ghi vào ô "Kg loại ra" kèm cách xử lý. Hao khi sơ chế, chế biến ghi riêng. Gộp, tách, đóng thùng phải khớp tổng. Công ty sửa khối lượng phải ghi lý do, số cũ vẫn còn trong sổ.
- Kiểm soát của công ty chủ chuỗi: mỗi chuỗi hàng có kg mua vào, hiện còn, hao hụt, loại ra, hao chế biến, chưa rõ lý do; sản lượng qua từng khâu; từng điểm chênh kèm lý do và người ghi; công ty ghi kết quả Đạt hoặc Chưa đạt; tải CSV, in sổ.
- In biểu mẫu khổ A4 để ký (in giấy hoặc lưu PDF): Biên bản giao nhận hàng, Bảng kê nguồn gốc nguyên liệu, Phiếu theo dõi lô. Đây là mẫu chung của app dùng nội bộ, chưa phải mẫu do cơ quan nhà nước ban hành.
- Mã lô theo mẫu công ty tự đặt (tiền tố, ngày, số thứ tự hoặc số ngẫu nhiên), ví dụ LO-{YY}{MM}{DD}-{STT3}.
- Xuất JSON (dạng sự kiện kiểu GS1 EPCIS), CSV, Excel; kiểm 10 mục thông tin tối thiểu.

Không hiện trên trang công khai: họ tên, số điện thoại, giá, tiền, tỉ giá. Tệp xuất JSON, CSV, Excel cũng không có giá, tiền, tỉ giá (bảng Excel các lần ghi có cột Người ghi, chỉ công ty tải được). Ao nuôi chỉ hiện là "Ao hộ <mã hộ>" (tên ao công ty đặt có thể chứa tên chủ hộ); tên nơi gõ tay chỉ công ty xem được. App không có ô nhập số căn cước, từ chối mọi lần ghi có dãy số giống số căn cước, và chặn số 9 hoặc 12 chữ số trong tên, ghi chú người dùng.

## Chạy thử trên máy tính

Cần Node.js 22.13 trở lên.

```bash
npm install
```

```bash
cp .env.example .env
```

Mở `.env`, đặt `ADMIN_PASSWORD` (từ 8 ký tự) và `BASE_URL=http://localhost:3000`.

```bash
npm start
```

Mở http://localhost:3000/app, đăng nhập bằng `admin` và mật khẩu vừa đặt.

Muốn có sẵn dữ liệu giả để xem: chạy trên một thư mục dữ liệu trống.

```bash
DATA_DIR=data-thu npm run demo
```

```bash
DATA_DIR=data-thu npm start
```

Kiểm thử tự động (583 bài, trong đó 481 tình huống thực tế ở từng khâu; bảng tình huống ở `docs/08-bang-tinh-huong.md`):

```bash
npm test
```

Các kịch bản thao tác như người dùng thật trên trình duyệt nằm trong `test/thao-tac-that/`: từ hộ nuôi đến nhà nhập khẩu (112 bước), kiểm soát sản lượng và biểu mẫu in (40 bước), nhập hết mọi ô ở mọi khâu (42 bước), 9 mục bổ sung theo 8 nhóm dữ liệu (32 bước). Cách chạy và kết quả: xem `docs/07-bao-cao-thu-nghiem.md`.

Lưu ý: trên `http://localhost` máy ảnh và định vị chạy được trên chính máy tính đó. Mở từ điện thoại qua địa chỉ mạng nội bộ (http://192.168...) thì trình duyệt chặn máy ảnh và định vị vì không phải https; khi đó vẫn dùng được nút Chụp ảnh mã và Gõ mã.

## Bản chạy thử trong Claude

Dùng để xem app chạy thế nào khi chưa thuê máy chủ. Đây là một trang riêng tư trong tài khoản Claude của chủ dự án, tên trang là "Truy xuất cua - bản chạy thử" (địa chỉ trang không ghi vào kho mã). Chỉ chủ trang mở được cho tới khi chủ trang bấm Share trên trang đó.

Cách làm: cùng một bộ mã máy chủ (`src/`) và giao diện (`public/`) của app thật được đóng gói để chạy ngay trong trang, không sửa hay chép riêng dòng nào. Phần khác với app thật nằm cả trong `ban-thu-claude/`:

- Cơ sở dữ liệu SQLite chạy trong bộ nhớ của trang. Sau mỗi lần ghi, cả cơ sở dữ liệu được nén lại và lưu vào kho dữ liệu của trang trên đám mây Claude; máy khác đang mở trang tự nhận bản mới. Ảnh chụp lưu vào kho tệp của trang.
- Không có mật khẩu và đường dẫn riêng: bấm "Chọn vai" rồi chọn Công ty, một người ở khâu, hoặc Người mua. Chỉ để thử, không dùng cho dữ liệu thật.
- App trống thì có nút "Nạp dữ liệu mẫu" (toàn dữ liệu giả). Vai Công ty có nút "Tải bản sao dữ liệu" và "Xóa hết, làm lại từ đầu".

Khác app thật ở những điểm sau:

- Người ngoài tổ chức Claude của chủ trang, và người chỉ được quyền xem hoặc bình luận, không ghi được; trang báo rõ và chỉ cho vào vai Người mua.
- Ai mở được trang là chọn được mọi vai.
- Máy ảnh: lần đầu trang hỏi quyền một lần rồi tự tải lại. Trong app Claude trên điện thoại máy ảnh có thể không dùng được; khi đó chọn ảnh có sẵn hoặc gõ mã.
- Không lấy được vị trí của máy: app dùng tọa độ điểm đã đăng ký hoặc tọa độ trong ảnh.
- In tem, in biểu mẫu: bấm "Tải tệp để in", mở tệp vừa tải bằng trình duyệt rồi in như thường. Riêng trong app cài trên máy tính (mục dưới) có thêm nút "In ngay" mở thẳng hộp in của máy.
- Mã QR trên tem của bản thử mang địa chỉ giả, nên chỉ nút Quét trong app hoặc gõ mã mới đọc được; máy ảnh thường của điện thoại quét sẽ không mở ra gì.
- Đọc chữ trên ảnh bằng AI: tắt.
- Mỗi lần lưu gửi lại cả cơ sở dữ liệu đã nén, nên chỉ hợp với vài trăm lô. Hai máy bấm lưu cùng lúc thì máy sau chờ vài giây.
- Ảnh do người có quyền đóng góp (không phải chủ trang hay người có quyền sửa) gửi lên có thể không lưu được vào kho tệp; khi đó trang báo ảnh chỉ còn trong lần mở này.

App cài trên máy tính (làm ngày 25/12/2026):

- Trang cài được thành một app có cửa sổ và biểu tượng riêng trên máy tính. Cách cài: mở trang trong app Claude cho máy tính, bấm nút "Cài app máy tính" trên thanh của bản thử (hoặc mở "Chọn vai", mục "App trên máy tính"); nếu không thấy nút thì bấm menu của trang rồi chọn "Install as app". Trên điện thoại và trên trình duyệt không cài được.
- Dữ liệu của app vẫn là kho dữ liệu của trang trên đám mây Claude, chung với link: nhập ở app thì mở link cũng thấy và ngược lại. Vì vậy app cần có mạng; đây không phải app chạy không cần mạng.
- Trong cửa sổ app: trang tem và biểu mẫu có nút "In ngay" (tem ra đúng khổ tem, mỗi tem một trang; biểu mẫu ra khổ A4), nút In ở sổ Kiểm soát in thẳng màn hình đang xem. Hộp in không mở được thì vẫn dùng "Tải tệp để in".
- Phần mã nằm ở `ban-thu-claude/giao-dien/may-tinh.js` (nút cài, nút mở app, biểu tượng, lệnh in) và kiểu in trong `thu.css`. App không xin thêm quyền nào của máy (không đọc tệp, không chạy lệnh). Cố ý không đặt cỡ cửa sổ, vì lệnh đó có thể làm trang tải lại mà chưa thử được trên app thật.
- Chủ dự án báo đã cài được app ngày 25/12/2026. Biểu tượng và in thẳng mới được thử bằng môi trường Claude giả trong kịch bản (bản in xuất ra PDF để đo khổ giấy và số trang); chưa có kết quả in trên app thật.

Dựng lại gói trang (kết quả nằm trong `ban-thu-claude/trang/`, không ghi vào kho mã):

```bash
npm run thu:dung
```

Chạy 583 kiểm thử của app trên bộ máy chủ đã đóng gói để chạy trong trang:

```bash
npm run thu:kiem
```

Kịch bản 45 bước trên trình duyệt: hai máy dùng chung một kho, người chỉ xem, mất kết nối, tải lại, mở ngoài Claude, cài và in trong app máy tính (cần Playwright, không phải thư viện của dự án):

```bash
npm run thu:kich-ban
```

Kịch bản 17 bước cho app Android và link dùng thử (mục dưới), chạy khoảng nửa phút:

```bash
npm run thu:dien-thoai
```

Sau khi sửa gì trong `src/`, `public/` hay `ban-thu-claude/` thì dựng lại rồi đưa các tệp trong `ban-thu-claude/trang/` lên trang (index.html, app.css, thu.css, may-chu.js, giao-dien.js, sql-asm.js và thư mục fonts). Trang khai báo năm quyền: kho dữ liệu, kho tệp, máy ảnh, tải tệp, app máy tính. Thêm quyền mới thì khai báo quyền trước, rồi mới đưa mã dùng quyền đó lên.

## App Android và link dùng thử

Làm ngày 25/12/2026 để gửi cho người khác thử. Cả hai dùng cùng bộ mã với bản chạy thử trong Claude; khác ở chỗ **dữ liệu nằm trong máy của người dùng**, không lên đám mây nào. Hai người dùng hai máy thì có hai bộ dữ liệu riêng, không thấy của nhau. Muốn nhiều máy chung một dữ liệu thì phải đưa app thật lên máy chủ (mục "Chạy thật"), hoặc dùng trang "bản chạy thử" và mời từng người.

| | App Android | Link dùng thử |
|---|---|---|
| Cách dùng | Gửi tệp `.apk`, bấm tệp để cài, mở như app thường, không cần mạng | Mở link trong trình duyệt, không cài gì |
| Quét mã bằng máy ảnh | Quét trực tiếp | Chụp ảnh mã hoặc gõ mã |
| Vị trí của máy | Có, sau khi cho phép | Không |
| Lưu Excel, tệp in | Vào thư mục Tải xuống | Không |
| In tem, biểu mẫu | Hộp in của Android (máy in hoặc lưu PDF) | Chỉ xem |
| Mất dữ liệu khi | Gỡ app, xóa dữ liệu app | Xóa dữ liệu trình duyệt, đổi máy |

Máy nào cài được app: Android 7.0 trở lên, Android System WebView bản 92 trở lên (cũ hơn thì app báo cách cập nhật). App không xin quyền vào mạng. iPhone không cài được tệp `.apk`, dùng link.

Mã phần vỏ Android nằm trong `ban-thu-android/`: một màn hình mở trang nằm sẵn trong app, máy ảnh, vị trí, chọn tệp, lưu tệp, in, nút quay lại. Không dùng thư viện ngoài. Kiểu bản (`claude`, `link`, `android`) ghi ở thẻ `<html data-kieu>` lúc đóng gói; `npm run thu:dung` xuất ra ba thư mục `trang/`, `trang-link/`, `trang-android/`.

Dựng tệp cài trên Ubuntu (cài công cụ một lần, rồi chạy lệnh dựng):

```bash
apt-get install aapt apksigner zipalign dalvik-exchange libandroid-23-java android-sdk-platform-23
```

```bash
TXC_KHOA=/duong/dan/truy-xuat-cua.jks TXC_KHOA_MK='mat-khau' npm run apk
```

Khóa ký không nằm trong kho mã; chủ dự án giữ. Bản mới phải ký bằng đúng khóa cũ và tăng số `PHIEN_BAN` trong `ban-thu-android/dung-apk.mjs`, nếu không điện thoại không cho cài đè, phải gỡ bản cũ và mất dữ liệu trong app.

## Máy chủ đám mây (một dữ liệu chung cho mọi máy)

Thư mục `dam-may/` gói đúng app thật (`src/`, `public/`) thành một máy chủ chạy trên Cloudflare: một cơ sở dữ liệu SQLite chung, một địa chỉ https. Điện thoại mở link, app đưa ra màn hình chính và máy tính đều vào cùng địa chỉ đó nên dữ liệu và tính năng giống nhau: quét QR, chụp ảnh, in tem, in biểu mẫu, tải Excel.

Thử tại chỗ (mở `http://localhost:3100`, tài khoản admin / matkhau-thu-123):

```bash
npm install --prefix dam-may
```

```bash
npm run may:thu
```

Chạy toàn bộ kiểm thử của app trên bản đám mây:

```bash
npm run may:kiem
```

Đưa lên thật (cần tài khoản Cloudflare của chủ dự án; đặt mật khẩu quản trị trước khi gửi địa chỉ cho ai):

```bash
npm run may:dung
```

```bash
npx --prefix dam-may wrangler deploy --config dam-may/wrangler.jsonc
```

```bash
npx --prefix dam-may wrangler secret put ADMIN_PASSWORD --config dam-may/wrangler.jsonc
```

Điều cần biết:

- Mức miễn phí của Cloudflare (tra ngày 26/12/2026): 100.000 lượt gọi, 5 triệu dòng đọc, 100.000 dòng ghi mỗi ngày; vượt mức thì app dừng tới khi sang ngày mới. Đo tại chỗ: lưu một phiếu ngày 12 hộ, 12 thùng tốn khoảng 435 dòng ghi; quét một mã khoảng 50 dòng đọc; mở Tổng quan khi đã có 150 ngày dữ liệu khoảng 62.000 dòng đọc. Ba trang Tổng quan, Tiền hàng, Kiểm soát nhớ tạm kết quả tới lần ghi kế tiếp để đỡ tốn.
- Địa chỉ in vào mã QR trên tem. Đổi địa chỉ thì tem đã in không quét được bằng máy ảnh thường, nên chọn tên miền cố định trước khi in tem thật.
- Dữ liệu nằm trên máy chủ ở nước ngoài. Trước khi nhập tên người thật phải xem quy định chuyển dữ liệu cá nhân ra nước ngoài (Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, Điều 20; mới đọc qua bài tóm tắt, cần đối chiếu bản gốc). Muốn dữ liệu ở trong nước thì thuê máy chủ tại Việt Nam, xem mục "Chạy thật".
- Chưa đưa lên Cloudflare lần nào; mới chạy tại chỗ bằng đúng bộ máy của họ (workerd).

## Chạy thật

1. Thuê một máy chủ (VPS) chạy Linux hoặc dùng dịch vụ chạy ứng dụng Node.js, có ổ đĩa lưu lâu dài cho thư mục `data`.
2. Trỏ một tên miền về máy chủ. Bắt buộc https: điện thoại chỉ cho dùng máy ảnh và định vị trên trang https.
3. Đặt `BASE_URL` đúng tên miền đó. Địa chỉ này được in vào mã QR trên tem, đổi sau khi đã in thì tem cũ không quét được, nên chọn tên miền ổn định từ đầu.
4. Chạy app sau một máy chủ chuyển tiếp có chứng chỉ https, ví dụ Caddy:

```
truyxuat.ten-mien-cua-ban.vn {
    reverse_proxy 127.0.0.1:3000
}
```

Hoặc chạy bằng Docker:

```bash
docker build -t truy-xuat-cua .
```

```bash
docker run -d --name truy-xuat-cua --restart unless-stopped -p 127.0.0.1:3000:3000 -v /srv/truy-xuat-cua/data:/app/data --env-file .env truy-xuat-cua
```

Chi phí máy chủ, tên miền tùy nhà cung cấp; app không cần cấu hình mạnh (một tiến trình Node.js, cơ sở dữ liệu SQLite trong một tệp).

### Sao lưu

Toàn bộ dữ liệu nằm trong thư mục `data`: tệp `truy-xuat.db` (và `truy-xuat.db-wal` khi đang chạy) cùng thư mục `anh`. Sao lưu hằng ngày ra nơi khác. Cách chắc nhất: dừng app vài giây, chép cả thư mục, chạy lại. Thời hạn phải lưu hồ sơ truy xuất do bộ quản lý ngành quy định; app không tự xóa dữ liệu.

### Đọc chữ trên ảnh (không bắt buộc)

Đặt `ANTHROPIC_API_KEY` trong `.env` (tạo khóa ở trang Claude Console của Anthropic). Mặc định dùng mô hình `claude-opus-5-5`, đổi bằng `OCR_MODEL`. Mỗi ảnh là một lần gọi API, tính phí theo bảng giá của Anthropic. Ảnh được gửi tới Anthropic để đọc; lời nhắc yêu cầu không trả về họ tên, số căn cước, số điện thoại.

## Cấu trúc thư mục

```
server.js              khởi động máy chủ
src/config.js          đọc .env
src/db.js              cơ sở dữ liệu SQLite, bảng, hàm dùng chung
src/stages.js          các khâu, việc và ô dữ liệu của từng khâu (sửa ở đây để dùng cho sản phẩm khác)
src/service.js         nghiệp vụ: tạo lô, ghi khâu, gộp, tách, thùng, tem, phiếu ngày, duyệt
src/money.js           giá, loại tiền, tỉ giá, thành tiền, trả tiền, công nợ, mua hộ và hoa hồng, bên khác trả thay, ghép lần ghi của bên bán và bên mua
src/trace.js           truy vết cha con, trang công khai, đối chiếu, gói dữ liệu xuất
src/control.js         sổ kiểm soát sản lượng của công ty chủ chuỗi (mua vào, hiện còn, hao hụt, điểm chênh)
src/forms.js           biểu mẫu in khổ A4: biên bản giao nhận, bảng kê nguồn gốc nguyên liệu, phiếu theo dõi lô
src/api.js             các đường /api, trang /q, /xem, /in/tem, /in/giao-nhan, /in/bang-ke, /in/phieu-lo
src/auth.js            đăng nhập, đường dẫn riêng, phiên, chống giả mạo lệnh
src/xlsx.js            Excel phiếu ngày và bảng sự kiện
src/render.js          trang công khai và trang in tem dựng sẵn (tem truy xuất, tem xuất khẩu Việt–Anh, mã theo loại cua)
src/nhom8.js           bảng đủ hay thiếu 8 nhóm dữ liệu và gói xuất bản nháp
src/canh-bao.js        giấy sắp hết hạn, thu hoạch trước ngày ngưng thuốc
src/cong-khai.js       hộ đồng ý hay không đồng ý hiện mã hộ
src/ngon-ngu.js        ba thứ tiếng của trang người mua; chữ dịch ở dich-en.js, dich-zh.js
src/ocr.js             đọc chữ trên ảnh bằng Claude
public/                giao diện điện thoại và trang quản lý (app.js, admin.js, ui.js, scan.js, queue.js, sw.js, in-tem.js, in-bieu-mau.js)
src/du-lieu-thu.js     bộ dữ liệu giả (có giá và tiền hàng mẫu), dùng chung cho lệnh demo và bản chạy thử
scripts/du-lieu-thu.js tạo dữ liệu giả để xem: gọi bộ dữ liệu ở trên
test/                  kiểm thử tự động (app.test.js, tien.test.js, tinh-huong.test.js: 481 tình huống ở từng khâu, cong-van-15269.test.js: 9 mục bổ sung)
test/thao-tac-that/    kịch bản thao tác như người dùng thật, chạy bằng trình duyệt (kich-ban.cjs, kiem-soat.cjs, nhap-het.cjs, camera.cjs, moi-may.cjs, cong-van-15269.cjs)
docs/                  đặc tả, mô hình dữ liệu, căn cứ pháp lý, hướng dẫn từng khâu, đối chiếu chức năng, báo cáo thử nghiệm, bảng tình huống
nguyen-mau/index.html  bản chạy thử cũ (chỉ để đối chiếu giao diện)
ban-thu-claude/        bản chạy thử trong Claude: lớp thay máy chủ (may-chu/), lớp thay trình duyệt (giao-dien/), tệp dựng (dung.mjs), kiểm thử (kiem/)
ban-thu-android/       vỏ app Android của bản thử
dam-may/               app thật gói để chạy trên Cloudflare: máy chủ (may-chu.js), lớp thay SQLite và tệp (lop/), tệp dựng, kiểm thử
```

## Giới hạn hiện tại

- App thật chưa được đưa lên máy chủ nào (bản đám mây đã sẵn sàng, chờ tài khoản). Hiện chỉ có bản chạy thử trong Claude, với các điểm khác ghi ở mục "Bản chạy thử trong Claude".
- Chưa kết nối cổng truy xuất nào của nhà nước và chưa đối chiếu với tài liệu kỹ thuật kết nối của Bộ Nông nghiệp và Môi trường; gói 8 nhóm là bản nháp. App xuất tệp để doanh nghiệp tự nạp. App không tự đăng ký tài khoản hay nộp gì lên cổng nhà nước.
- Đường dẫn riêng là chìa khóa: ai cầm đường dẫn là ghi được dưới tên người đó. Lộ thì bấm Đổi đường dẫn ở mục Người dùng.
- Một số máy không cho dùng máy ảnh trong trình duyệt bên trong Zalo; khi đó mở đường dẫn bằng Chrome hoặc Safari.
- Chưa có video hướng dẫn; hướng dẫn chữ ở `docs/05-huong-dan-tung-khau.md`.
- Tiền hàng chỉ là sổ theo dõi công nợ: app không chuyển tiền, không xuất hóa đơn, không thay sổ kế toán. Tỉ giá nhập tay, app không tự lấy từ ngân hàng.
- Bên khác trả thay: app chỉ liệt kê ai đã trả thay ai, không tự cấn trừ sang khoản nợ khác. App cũng chưa theo dõi tiền bên nhờ mua ứng trước cho người mua hộ. Hàng mua hộ khi về tới bên nhờ mua phải để trống ô giá (app có nhắc và không tự điền giá, nhưng không chặn), nếu nhập giá lần nữa thì tiền hàng bị tính hai lần.
- Bản dịch tiếng Anh, tiếng Trung của trang người mua chưa có người duyệt.
- Chưa có tem tiếng Trung (quy tắc dự án không dùng chữ Hán, trừ trang người mua tiếng Trung) và chưa có tem bản màu; hiện có tem đen trắng tiếng Việt và tem xuất khẩu Việt–Anh.
- Biểu mẫu in là mẫu chung của app. Chưa có mẫu tờ khai xuất xứ, biên bản giao hàng theo đúng mẫu công ty đang dùng; cần mẫu thật để chỉnh. Hồ sơ, quy trình nội bộ của công ty chủ chuỗi chưa đưa vào app.
- Mức hỏi lý do khi khối lượng lệch (tăng quá 0,5%, hụt quá 3%) và số ngày hàng đứng yên (2 ngày) là số đặt sẵn, không phải mức theo quy định; chỉnh ở mục Cài đặt theo số liệu thật.
- Chưa thử trên điện thoại thật, máy in tem thật và trình duyệt trong Zalo; xem mục "Phần chưa thử được" trong `docs/07-bao-cao-thu-nghiem.md`.
