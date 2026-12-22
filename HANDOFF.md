# Bàn giao: app truy xuất cua (21/12/2026, cập nhật 22/12/2026)

Tệp này để một phiên làm việc mới (chưa thấy cuộc trò chuyện cũ) tiếp tục được ngay. Đọc tệp này trước, rồi mới đọc `CLAUDE.md`, `README.md` và `docs/`.

## Điều phải biết trước tiên

- Từ ngày 22/12/2026 dự án nằm trong kho mã `egiant85/truy-xuat-cua` trên GitHub, nhánh `main`. Giant bảo đẩy thẳng lên nhánh mặc định, không tạo yêu cầu gộp.
- Một bản đính chính: bản bàn giao ngày 21/12/2026 ghi "dự án không nằm trong git". Điều đó đúng vào ngày 21/12/2026 và không còn đúng nữa.
- Kho đang ở chế độ CÔNG KHAI (kiểm ngày 22/12/2026). Giant đã quyết ngày 22/12/2026: chuyển sang RIÊNG TƯ. Phiên làm việc không đổi được (yêu cầu ghi cài đặt kho bị từ chối), nên Giant tự đổi trong Settings của kho. Trước khi làm việc khác, kiểm lại bằng lệnh `gh api repos/egiant85/truy-xuat-cua --jq .visibility`; nếu vẫn là `public` thì nhắc Giant.
- Vì kho đang công khai: tuyệt đối không ghi vào kho dữ liệu khách hàng, khóa bí mật, tệp `.env`, thư mục `data` hay `du-lieu-mau/`.
- Máy ảo của phiên làm việc là tạm thời. Việc gì chưa ghi và chưa đẩy lên kho thì mất khi hết phiên.
- Tệp `truy-xuat-cua.zip` gửi Giant ngày 21/12/2026 là bản lưu phụ, cùng nội dung mã nguồn với bản ghi đầu tiên trong kho.

## Tình trạng

ĐÃ XONG (đã kiểm, xem mục "Đã kiểm bằng cách nào"):

- App web thật chạy được: 12 khâu (hộ nuôi, lái, điểm gom, vựa, sơ chế/chế biến, đóng gói, xe, bay, xuất khẩu, cửa khẩu, nhập khẩu, bán), 32 loại ghi nhận, 182 ô nhập kể cả tiền.
- Quản lý giá, tỉ giá, loại tiền; các kiểu trả tiền: tự mua, lái mua hộ, trả thay, ăn hoa hồng, bên khác trả thay.
- In tem QR từ điện thoại và máy tính.
- Đợt 21/12/2026: báo lỗi ngay tại ô nhập thiếu/sai; giữ sản lượng giữa các khâu (hỏi lý do khi lệch); hàng lỗi ghi riêng; hao khi sơ chế, chế biến thành mục riêng; trang "Kiểm soát" cho công ty chủ chuỗi; ba biểu mẫu in để ký; mẫu mã lô do công ty tự đặt; quy tắc thời gian trước sau và quy tắc hủy; sửa kg có lý do và lưu vết.
- 439 tình huống thực tế tự động (22 nhóm) và ba kịch bản thao tác trên trình duyệt.
- Tài liệu: `docs/05` hướng dẫn từng khâu, `docs/06` bảng đối chiếu chức năng, `docs/07` báo cáo thử nghiệm (có danh sách lỗi đã sửa), `docs/08` bảng 439 tình huống.

ĐANG DỞ: không có việc nào làm dở. Mã nguồn ở trạng thái chạy được, kiểm thử đạt.

CHƯA LÀM (chờ Giant, xem mục "Việc bị chặn"):

- Biểu mẫu in theo đúng mẫu thật của công ty.
- Học theo hồ sơ sản xuất của hai doanh nghiệp Giant nhắc.
- Số hóa quy trình, hồ sơ nội bộ của công ty chủ chuỗi (Giant bảo để sau, có thể thành app riêng).
- Tự cấn trừ công nợ khi có bên trả thay.
- Nhãn có chữ Hán trong tài liệu tổng hợp Giant gửi: KHÔNG làm, vì `CLAUDE.md` cấm chữ Hán.

## Quyết định đã chốt và lý do

1. "Công ty code/cốt" trong lời Giant đọc bằng giọng nói được hiểu là công ty chủ chuỗi (sơ chế, đóng gói, xuất khẩu) và là bên kiểm soát mọi khâu. Đây là giả định đã nêu với Giant hai lần; Giant chưa phản đối nhưng cũng chưa xác nhận rõ.
2. Ba biểu mẫu in (biên bản giao nhận, bảng kê nguồn gốc, phiếu theo dõi lô) là mẫu chung của app. Ngày 21/12/2026 Giant chọn "Dùng tạm mẫu chung". Lý do: chưa có mẫu thật, không tự bịa mẫu pháp lý.
3. Phiếu in không có tên hộ (cột để trống ký tay) và không có giá. Lý do: quy tắc riêng tư trong `CLAUDE.md`.
4. Mức kiểm soát mặc định: kg tăng quá 0,5% hoặc giảm quá 3% so với khâu trước thì hỏi lý do (tối thiểu 0,1 kg); hàng đứng yên quá 2 ngày thì cảnh báo; cho lệch đồng hồ 10 phút. Đây là số đặt sẵn để bắt đầu, KHÔNG phải tiêu chuẩn; chỉnh được trong Cài đặt.
5. Số kg nhập ở một khâu là phần được nhận; kg hàng lỗi (`kgLoi`) và cách xử lý (`xuLyLoi`) ghi riêng. Khi so với khâu trước, app so kg + kg lỗi.
6. Việc có ô "kg vào" (`kgVao`, tức sơ chế, chế biến) thì hao từ kg vào đến kg ra không bị hỏi lý do và được tính vào mục "hao khi sơ chế, chế biến" (`haoCB`) trong sổ kiểm soát. Lý do: hao này là bình thường; trước đó sổ kiểm soát xếp nhầm vào "chưa rõ lý do".
7. Bán lẻ một phần là bán bớt (`part`), không phải hao hụt.
8. Mẫu mã lô dùng các từ khóa `{MA} {NGAY} {YYYY} {YY} {MM} {DD} {RAND}` (hoặc `{RAND4}` đến `{RAND8}`) và `{STT}` (hoặc `{STT2}` đến `{STT6}`); mặc định `{MA}-{NGAY}-{RAND}`. Mã thùng dạng `<mã lô>-T001`.
9. Tài liệu tổng hợp Giant gửi là của một nhà cung cấp phần mềm: chỉ học cấu trúc, không nêu tên, không dùng mã hay tên mẫu của họ.
10. Mọi dữ liệu mẫu và dữ liệu thử đều là giả định. Không lưu số CCCD. Trang công khai chỉ hiện mã hộ, xã, số kg.
11. Tên mô hình đọc ảnh trong `src/config.js`, `README.md`, `.env.example` là cài đặt của app, giữ nguyên.
12. Kho mã: ngày 22/12/2026 Giant chọn "Lập kho mã riêng tư", sau đó báo đã tạo kho công khai `egiant85/truy-xuat-cua` và bảo đẩy lên nhánh mặc định. Mã được đẩy lên theo lời đó; đã quét trước khi đẩy: không có khóa bí mật, thư điện tử, số điện thoại hay số căn cước thật. Ngay sau đó Giant chọn chuyển kho sang riêng tư.

## Thay đổi trong đợt 21/12/2026

Lúc làm đợt này dự án chưa dùng git. Ngày 22/12/2026 toàn bộ mã nguồn được ghi vào kho trong một bản ghi: `7110bbe` "Đưa mã nguồn app truy xuất cua vào kho", nằm trên bản ghi đầu của kho `fa6b481`. Các tệp đã đổi trong đợt:

- `src/control.js` (mới: sổ kiểm soát, mục `haoCB`, chọn lô đại diện của chuỗi)
- `src/forms.js` (mới: ba biểu mẫu in; cột mã chỉ xuống dòng sau dấu gạch)
- `src/trace.js`, `src/service.js`, `src/stages.js`, `src/db.js`, `src/util.js`, `src/api.js`
- `public/admin.js`, `public/app.js`, `public/ui.js`, `public/app.css`, `public/queue.js`, `public/in-bieu-mau.js`, `public/sw.js` (bộ nhớ đệm `txc-v5`)
- `test/tinh-huong.test.js` (mới: 439 tình huống), `test/app.test.js`, `test/tien.test.js`
- `test/thao-tac-that/kiem-soat.cjs`, `nhap-het.cjs` (mới), `kich-ban.cjs`, `camera.cjs`
- `README.md`, `docs/05`, `docs/06`, `docs/07`, `docs/08`

Tệp chỉ đọc, không được sửa: `CLAUDE.md`, `docs/01`, `docs/02`, `docs/03`, `nguyen-mau/index.html`.

## Đã kiểm bằng cách nào (ngày 21/12/2026, do chính phiên này chạy)

- `npm test`: 513/513 đạt. Chạy ba lần: trên thư mục dự án, trên bản giải nén sạch của tệp zip sau `npm ci` (21/12/2026), và trên bản xuất sạch của bản ghi `7110bbe` sau `npm ci` (22/12/2026).
- Ba kịch bản trình duyệt chạy bằng Chromium không màn hình, giả lập cỡ điện thoại, máy chủ app chạy tại chỗ với thư mục dữ liệu trống:
  - `kich-ban.cjs`: 112/112 bước, không có lỗi trên bảng điều khiển trình duyệt.
  - `kiem-soat.cjs`: 40/40 bước.
  - `nhap-het.cjs`: 37/37 bước, 32 việc, 213 ô đã gõ khớp với dữ liệu máy chủ lưu. Lần chạy cuối của kịch bản này là TRƯỚC khi sửa độ rộng cột mã trong `src/forms.js` (chỉ ảnh hưởng trang in); chưa chạy lại sau đó.
  - `camera.cjs`: đạt, dùng camera giả phát hình một tem QR.
- `npm run demo` trên thư mục dữ liệu trống: chạy được.
- Quét 54 tệp văn bản: không có chữ Hán, không có tên nhà cung cấp phần mềm.
- Đã xem ảnh chụp trang "Kiểm soát" và phiếu theo dõi lô: hiển thị đúng.

CHƯA KIỂM (chi tiết ở `docs/07`, mục "Phần chưa thử được trong đợt này"):

- Điện thoại thật (iPhone, Android), trình duyệt bên trong Zalo.
- Máy in thật, bản in trên giấy.
- Định vị thật ngoài hiện trường (đợt này dùng tọa độ giả lập).
- Đọc chữ trên ảnh bằng AI với khóa API thật.
- Nhiều người ghi cùng lúc với số lượng lớn; chạy lâu ngày trên máy chủ thật có https.
- App chưa được triển khai lên máy chủ nào (tính đến 21/12/2026, theo những gì phiên này đã làm).
- Căn cứ pháp lý: chỉ có những gì ghi ở `docs/04` và `CLAUDE.md`. Nội dung sửa đổi của Thông tư 07/2024/TT-BKHCN chưa kiểm; Nghị định 37/2026/NĐ-CP mới đọc qua bản tóm tắt. Không được nêu thêm kết luận pháp lý khi chưa tra bản gốc.

## Việc bị chặn và ai gỡ được

| Việc | Chờ gì | Ai |
|---|---|---|
| Dựng biểu mẫu in đúng mẫu thật | Mẫu tờ khai xuất xứ, biên bản giao hàng đang dùng | Giant gửi |
| Học theo hồ sơ sản xuất | Hồ sơ của hai doanh nghiệp Giant nhắc. Đã tìm trong các phiên cũ và thư mục dự án: không có; thư mục `du-lieu-mau/` không tồn tại | Giant gửi |
| Số hóa quy trình công ty chủ chuỗi | Bộ quy trình, quy định, biểu mẫu | Giant gửi; Giant bảo để sau |
| Tự cấn trừ công nợ khi bên khác trả thay | Câu trả lời có muốn hay không | Giant |
| Xác nhận cách hiểu "công ty code/cốt" | Một câu xác nhận | Giant |
| Chuyển kho mã sang riêng tư (Giant đã quyết ngày 22/12/2026) | Giant tự đổi trong Settings của kho, mục Change visibility; phiên làm việc không có quyền đổi | Giant |
| Thử trên điện thoại, máy in thật | Người thật thử vài chuyến đầu | Giant |

Lưu ý khi Giant nói "đã gửi": kiểm xem tệp có thật trong thư mục làm việc hay không trước khi làm; nếu chưa thấy thì hỏi lại, không tự dựng mẫu.

## Việc đầu tiên của phiên mới

1. Lấy mã từ kho `egiant85/truy-xuat-cua`, nhánh `main` (nếu phiên chưa có kho này thì nhờ Giant gắn kho vào phiên). Kiểm đang đứng đúng nhánh:

```bash
git branch --show-current && git log --oneline -3
```

2. Cài thư viện và chạy kiểm thử:

```bash
npm ci && npm test
```

Kết quả phải là 513 kiểm thử, 513 đạt. Nếu khác, dừng lại tìm nguyên nhân trước khi sửa gì.

3. Nếu Giant đã gửi biểu mẫu thật: đọc mẫu, dựng thêm biểu mẫu trong `src/forms.js` và `public/in-bieu-mau.js` theo cách ba mẫu đang có, thêm tình huống vào `test/tinh-huong.test.js`, rồi tạo lại `docs/08`.
4. Nếu Giant chưa gửi gì: hỏi Giant muốn làm việc nào trong bảng "Việc bị chặn"; không tự làm thêm.

## Cách chạy và thử

Cần Node 22 trở lên. App dùng `node:sqlite` nên luôn chạy với `--disable-warning=ExperimentalWarning` (đã có sẵn trong các lệnh `npm`).

Máy chủ thử (thư mục dữ liệu trống, không có khóa API):

```bash
env -u ANTHROPIC_API_KEY -u ANTHROPIC_AUTH_TOKEN PORT=3100 DATA_DIR=/duong/dan/thu-muc-trong ADMIN_PASSWORD=matkhau-thu-123 BASE_URL=http://localhost:3100 node --disable-warning=ExperimentalWarning server.js
```

Kịch bản trình duyệt (cần Playwright; Playwright KHÔNG phải thư viện của dự án, máy ảo đám mây có sẵn):

```bash
OUT=/duong/dan/ket-qua/ node test/thao-tac-that/kich-ban.cjs
```

- Mỗi kịch bản cần máy chủ khởi động lại với thư mục dữ liệu trống. Riêng `camera.cjs` chạy ngay sau `kich-ban.cjs` trên cùng dữ liệu và cùng `OUT`.
- Biến môi trường: `B` (địa chỉ app, mặc định `http://localhost:3100`), `ADMIN_PASSWORD` (mặc định `matkhau-thu-123`), `OUT` (thư mục kết quả).

Tạo lại bảng tình huống:

```bash
BAO_CAO=docs/08-bang-tinh-huong.md node --disable-warning=ExperimentalWarning --test test/tinh-huong.test.js
```

Gọi API bằng tay: đăng nhập `POST /api/login` với `{"login":"admin","password":"..."}`; mọi yêu cầu không phải GET cần tiêu đề `x-txc: 1`; đường dẫn API bắt đầu bằng `/api/`.

## Bẫy đã gặp

- Sửa tệp trong `public/` thì phải tăng số phiên bản bộ nhớ đệm trong `public/sw.js` (đang là `txc-v5`), nếu không điện thoại vẫn dùng bản cũ.
- Khi viết kiểm thử về hao hụt: kg hàng lỗi loại ra ngay lúc nhận nằm ngoài "kg vào chuỗi", đừng cộng vào hai lần.
- Việc tạo lô chỉ hủy được khi lô chưa có lô con và chưa có việc nào khác.
- Thời điểm ghi không được trước lúc lô ra đời (cho lệch 10 phút) và không được sau hiện tại quá 1 ngày.
- Trước khi đóng gói giao Giant hoặc ghi vào kho: quét lại chữ Hán, tên nhà cung cấp phần mềm, khóa bí mật và thông tin cá nhân; không đưa `node_modules`, `data`, `.env`, kết quả kịch bản vào tệp zip hay vào kho (tệp `.gitignore` đã loại các mục này).
- Chỉ dừng máy chủ do chính mình khởi động, dừng theo số tiến trình.

## Rà soát theo kỹ năng

- Đạt, kiểm thử: mỗi lỗi sửa trong đợt đều có tình huống kiểm thử kèm theo; chạy lại toàn bộ sau lần sửa mã cuối.
- Đã xử lý, lưu trữ mã: ngày 22/12/2026 dự án được đưa vào kho `egiant85/truy-xuat-cua`. Còn lại: Giant tự chuyển kho sang riêng tư.
- Lưu ý, công cụ thử: các tệp khởi động máy chủ thử nằm ở thư mục tạm của phiên, đã mất theo phiên; lệnh tương đương ghi ở mục "Cách chạy và thử". Đề xuất: thêm một lệnh `npm` chạy cả ba kịch bản trình duyệt.
- Lưu ý, tiếp cận thông tin: không thử được thiết bị thật và máy in thật từ máy ảo; cần Giant thử.
- Bàn giao: máy chủ thử đã dừng, không còn tiến trình nào của phiên chạy nền.
