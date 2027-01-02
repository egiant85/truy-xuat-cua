# Bàn giao: app truy xuất cua (21/12/2026, cập nhật lần cuối 02/01/2027)

Tệp này để một phiên làm việc mới (chưa thấy cuộc trò chuyện cũ) tiếp tục được ngay. Đọc tệp này trước, rồi mới đọc `CLAUDE.md`, `README.md` và `docs/`.

## Điều phải biết trước tiên

- Từ ngày 22/12/2026 dự án nằm trong kho mã `egiant85/truy-xuat-cua` trên GitHub, nhánh `main`. Giant bảo đẩy thẳng lên nhánh mặc định, không tạo yêu cầu gộp.
- Một bản đính chính: bản bàn giao ngày 21/12/2026 ghi "dự án không nằm trong git". Điều đó đúng vào ngày 21/12/2026 và không còn đúng nữa.
- Kho đang ở chế độ CÔNG KHAI (kiểm lại ngày 02/01/2027, vẫn `public`). Giant đã quyết ngày 22/12/2026: chuyển sang RIÊNG TƯ. Phiên làm việc không đổi được (yêu cầu ghi cài đặt kho bị từ chối), nên Giant tự đổi trong Settings của kho. Trước khi làm việc khác, kiểm lại bằng lệnh `gh api repos/egiant85/truy-xuat-cua --jq .visibility`; nếu vẫn là `public` thì nhắc Giant.
- Vì kho đang công khai: tuyệt đối không ghi vào kho dữ liệu khách hàng, khóa bí mật, tệp `.env`, thư mục `data` hay `du-lieu-mau/`.
- App thật CHƯA được đưa lên máy chủ nào. Ngày 22/12/2026 Giant bảo tạm chưa thuê máy chủ, tìm phương án khác: trước hết có một link chạy thử, dữ liệu lưu trên đám mây của Claude; sau đó làm một app thử tải về dùng không cần mạng.
- Bước một đã làm tối 22/12/2026: "bản chạy thử trong Claude", một trang riêng tư trong tài khoản Claude của Giant, tên trang "Truy xuất cua - bản chạy thử". Địa chỉ và mã của trang cố ý KHÔNG ghi vào kho mã (kho đang công khai); phiên mới tìm trang bằng công cụ liệt kê trang của tài khoản, theo tên. Chưa ai mở trang thật: mọi kiểm tra là tại chỗ (xem mục "Đã kiểm").
- Bước hai: ngày 25/12/2026 Giant chọn "App máy tính" (trong ba kiểu đã đưa ra). Đã làm cùng ngày: trang chạy thử cài được thành app trên máy tính từ app Claude cho máy tính, có biểu tượng riêng và nút "In ngay". Dữ liệu vẫn nằm trên đám mây của Claude, chung với link, nên app CẦN MẠNG: đây không phải app chạy không cần mạng, và điều đó đã nói rõ với Giant khi đưa ra ba kiểu. Chiều 25/12/2026 Giant báo ĐÃ CÀI ĐƯỢC app. Chưa có báo về in thẳng, cỡ cửa sổ, máy ảnh trong app (xem "CHƯA KIỂM").
- Tối 25/12/2026 Giant yêu cầu thêm hai cách để người khác dùng thử: (1) một tệp app gửi cho mọi người tải về điện thoại chạy luôn, làm Android trước; (2) một link mở ra là dùng, không cần tải. Đã làm cả hai cùng ngày: thư mục `ban-thu-android/` (tệp `.apk`) và trang mới tên "Truy xuất cua - dùng thử" trong tài khoản Claude của Giant. Ở cả hai, dữ liệu nằm trong máy của từng người, không chung.
- Khóa ký app Android KHÔNG có trong kho. Phiên 25/12/2026 đã tạo khóa và gửi riêng cho Giant giữ. Muốn ra bản mới thì xin lại Giant tệp khóa đó; dùng khóa khác thì người đã cài phải gỡ app và mất dữ liệu.
- ĐỪNG để Giant chia sẻ công khai trang "bản chạy thử" (trang có dữ liệu chung): người có link và đã đăng nhập đọc được cả kho, gồm giá và tên người. Trang để chia sẻ công khai là trang "dùng thử"; kiểm ngày 26/12/2026: Giant đã mở công khai trang "dùng thử", ai có link cũng mở được, dữ liệu nằm trong máy từng người.
- Máy ảo của phiên làm việc là tạm thời. Việc gì chưa ghi và chưa đẩy lên kho thì mất khi hết phiên.
- Tệp `truy-xuat-cua.zip` gửi Giant ngày 21/12/2026 là bản lưu phụ, cùng nội dung mã nguồn với bản ghi đầu tiên trong kho.

## Tình trạng

ĐÃ XONG (đã kiểm, xem mục "Đã kiểm bằng cách nào"):

- App web thật chạy được: 13 khâu (trại giống, hộ nuôi, lái, điểm gom, vựa, sơ chế/chế biến, đóng gói, xe, bay, xuất khẩu, cửa khẩu, nhập khẩu, bán), 37 loại ghi nhận, 224 ô nhập kể cả tiền.
- Quản lý giá, tỉ giá, loại tiền; các kiểu trả tiền: tự mua, lái mua hộ, trả thay, ăn hoa hồng, bên khác trả thay.
- In tem QR từ điện thoại và máy tính.
- Đợt 21/12/2026: báo lỗi ngay tại ô nhập thiếu/sai; giữ sản lượng giữa các khâu (hỏi lý do khi lệch); hàng lỗi ghi riêng; hao khi sơ chế, chế biến thành mục riêng; trang "Kiểm soát" cho công ty chủ chuỗi; ba biểu mẫu in để ký; mẫu mã lô do công ty tự đặt; quy tắc thời gian trước sau và quy tắc hủy; sửa kg có lý do và lưu vết.
- 481 tình huống thực tế tự động (22 nhóm) và sáu kịch bản thao tác trên trình duyệt.
- Tài liệu: `docs/05` hướng dẫn từng khâu, `docs/06` bảng đối chiếu chức năng, `docs/07` báo cáo thử nghiệm (có danh sách lỗi đã sửa), `docs/08` bảng 481 tình huống, `docs/09` 9 mục bổ sung theo 8 nhóm dữ liệu.

- Tối 22/12/2026: bản chạy thử trong Claude (thư mục `ban-thu-claude/`), cùng bộ mã `src/` và `public/` của app thật, dữ liệu lưu trên kho dữ liệu của trang, ảnh lưu trên kho tệp của trang. Bộ dữ liệu giả tách ra `src/du-lieu-thu.js` để lệnh demo và bản thử dùng chung.

- Ngày 25/12/2026: bản chạy thử cài được thành app trên máy tính (`ban-thu-claude/giao-dien/may-tinh.js`), trang đã được cập nhật và khai báo thêm quyền app máy tính.

- Ngày 02/01/2027: bổ sung 9 mục theo 8 nhóm dữ liệu truy xuất toàn trình (Công văn 15269/BNNMT-CĐS, mới biết qua bản tóm tắt): máy chủ, màn hình, dữ liệu mẫu, kiểm thử, tài liệu. Chi tiết từng mục, cách tính và phần còn lại ở `docs/09-tam-nhom-du-lieu.md`. Yêu cầu này ghi rõ: chỉ dữ liệu giả, không lưu số căn cước, không đụng Cloudflare, không đưa lên máy chủ. Vì vậy các trang chạy thử trong Claude và tệp app Android CHƯA có phần này; muốn có thì chạy `npm run thu:dung`, cập nhật trang, dựng lại tệp app, sau khi Giant đồng ý.

Không có việc mã nào dở. Việc tiếp theo là của Giant (xem bảng "Việc bị chặn").

CHƯA LÀM (chờ Giant, xem mục "Việc bị chặn"):

- Biểu mẫu in theo đúng mẫu thật của công ty.
- Học theo hồ sơ sản xuất của hai doanh nghiệp Giant nhắc.
- Số hóa quy trình, hồ sơ nội bộ của công ty chủ chuỗi (Giant bảo để sau, có thể thành app riêng).
- Tự cấn trừ công nợ khi có bên trả thay.
- Nhãn có chữ Hán trong tài liệu tổng hợp Giant gửi: KHÔNG làm, vì `CLAUDE.md` cấm chữ Hán. Ngoại lệ duy nhất từ 02/01/2027: trang người mua tiếng Trung, mọi chữ nằm trong `src/dich-zh.js`; có kiểm thử giữ cho chữ Hán không sang tệp khác.
- Đưa app thật lên máy chủ: Giant bảo tạm dừng ngày 22/12/2026; ngày 26/12/2026 hỏi lại, bản đám mây đã sẵn, chờ quyết.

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

13. Ngày 22/12/2026 Giant không chọn thuê máy chủ ngay. Bản chạy thử làm thành một trang trong Claude vì đó là chỗ duy nhất phiên làm việc tự tạo được link mà dữ liệu vẫn nằm trên đám mây của Claude.
14. Bản chạy thử KHÔNG chép riêng mã: `ban-thu-claude/dung.mjs` đóng gói nguyên `src/` và `public/`, chỉ thay các lớp bên dưới (cơ sở dữ liệu, bộ định tuyến, mã hóa, tệp, địa chỉ trang, lệnh in, tải tệp). Lý do: sửa app thật thì bản thử đi theo, không lệch nhau.
15. Bản chạy thử không có mật khẩu: bấm chọn vai. Lý do: trang chỉ người được chủ trang chia sẻ mới mở được, và mục đích là xem nhanh. Không dùng cho dữ liệu thật.
16. Trang không khai báo quyền bỏ thanh Share của Claude: giữ thanh đó để Giant tự chia sẻ cho nhân viên. Thử khai báo quyền này bằng công cụ kiểm tra tại chỗ thì công cụ không áp dụng, nên không xác minh được và đã bỏ.

17. Ngày 25/12/2026 Giant chọn "App máy tính" cho bước hai. Làm bằng quyền app máy tính của chính trang chạy thử, không dựng app riêng. Lý do: một bộ mã, một kho dữ liệu, sửa một chỗ thì link và app cùng đổi.
18. App máy tính không xin quyền nào của máy (không đọc tệp, không chạy lệnh, không phím tắt, không thông báo), nên trang không có thẻ khai quyền. Lý do: app chỉ cần cửa sổ, biểu tượng và lệnh in, đều không cần quyền.
19. Cố ý KHÔNG đặt cỡ cửa sổ app. Lý do: theo tài liệu của Claude, lệnh đặt cỡ có thể dựng lại cửa sổ và tải lại trang; ở đây không thử được trên app thật, mà tải lại lặp thì bản thử hỏng hẳn. Muốn thêm thì thử trên app thật trước.
20. Nút "In ngay" chỉ hiện trong cửa sổ app; "Tải tệp để in" giữ nguyên ở mọi nơi làm đường lui.

21. Ngày 25/12/2026, app Android và link dùng thử giữ dữ liệu trong máy người dùng. Lý do: kho dữ liệu của trang Claude không cho người ngoài tổ chức ghi (trừ người được mời quyền sửa), và app cài từ tệp không đăng nhập được vào Claude. Muốn mọi máy chung dữ liệu thì cần máy chủ thật, Giant đang tạm hoãn.
22. Link dùng thử là một trang RIÊNG, không khai báo quyền nào. Lý do: mở công khai trang này không lộ gì của Giant, còn trang chính có dữ liệu chung.
23. App Android viết bằng Java thuần, không thư viện ngoài, dựng bằng công cụ của Ubuntu. Lý do: máy ảo của phiên không tải được bộ công cụ của Google. Không xin quyền vào mạng, để người cài yên tâm app không gửi gì đi.

## Thay đổi ngày 26/12/2026 (một dữ liệu chung, màn hình gọn)

Giant hỏi: kho mã là gì, sao phải riêng tư; app có chạy trên đám mây của Claude được không; muốn dữ liệu và tính năng (in, quét QR) giống hệt nhau trên app, link điện thoại và web máy tính; người dùng ít rành công nghệ nên phải thật đơn giản, nhanh.

- Kết luận: đám mây của Claude chỉ hợp để thử trong nhóm nhỏ có tài khoản Claude (người ngoài không ghi được vào kho chung, trang không in thẳng được). Muốn mọi máy như nhau thì app thật phải có MỘT địa chỉ chung.
- Thư mục `dam-may/`: app thật chạy trên Cloudflare (gói miễn phí), cùng `src/` và `public/`, không tách mã. Xem README, mục "Máy chủ đám mây". CHƯA đưa lên thật: chờ Giant quyết và có tài khoản.
- `src/db.js`: `KHUC` (chia nhỏ danh sách mã, kho đám mây nhận tối đa 100 tham số), `tx()` dùng giao dịch của kho đám mây, `nhoTam()` nhớ tạm ba trang tổng hợp tới lần ghi kế tiếp, thêm chỉ mục `ix_events_at`. Tìm kiếm dùng `instr` thay `LIKE`. `src/tieu-de.js`: tiêu đề bảo vệ dùng chung hai máy chủ.
- Màn hình ghi: giờ, vị trí, ghi chú gom vào một dòng "App tự ghi" (`autoHtml`, `autoWire` trong `public/ui.js`), đỏ lên khi thiếu vị trí; ảnh còn một nút; nút Lưu luôn ở đáy màn hình; các lần ghi trước thu lại; bỏ nút Quét nổi ở màn hình ghi; nút "Cài app vào máy này" khi trình duyệt cho phép; máy tính mở sẵn ô gõ mã. Đã cân nhắc và KHÔNG thêm nút "lấy số kg lần trước": dễ thành ghi số chưa cân.
- Kịch bản mới `test/thao-tac-that/moi-may.cjs`: cùng những việc đó trên điện thoại và máy tính.
- Đã kiểm ngày 26/12/2026: `npm test` 514/514; `npm run may:kiem` 514/514; `thu:kiem` 514/514; `thu:kich-ban` 45/45; `thu:dien-thoai` 17/17; trên bản đám mây chạy tại chỗ: `kich-ban.cjs` 112/112, `moi-may.cjs` 18/18, `camera.cjs` đạt; trên máy chủ thường: `nhap-het.cjs` 37/37, `kiem-soat.cjs` 40/40; dữ liệu ghi bằng trang "dùng thử" bản cũ mở bằng bản mới còn nguyên.
- CHƯA kiểm: chạy thật trên Cloudflare; địa chỉ của họ mở từ Việt Nam có thông không; điện thoại, máy in thật.
- App Android bản online (mở vào địa chỉ chung) CHƯA làm: chờ có địa chỉ. Trước mắt "Cài app vào máy này" trên Chrome đã cho biểu tượng app, dữ liệu chung. Tệp `.apk` đã gửi vẫn là bản thử có dữ liệu riêng trong từng máy.

## Thay đổi tối 25/12/2026 (app Android và link dùng thử)

- `ban-thu-claude/dung.mjs`: xuất thêm `trang-link/` và `trang-android/`, chỉ khác dấu `data-kieu` ở thẻ `<html>`, tiêu đề và mô tả. Bản trong Claude (`trang/`) giữ nguyên cách chạy.
- `may-chu/kho.js`: bản `link` và `android` không hỏi kho của Claude, cất thẳng vào bộ nhớ trình duyệt; mỗi lần ghi có mã bản (`gen`) để hai thẻ cùng mở không ghi đè nhau. `may-chu/vao.js`, `may-chu/fs.js`: ảnh chụp cất vào ngăn `anh` trong máy, mở lại app vẫn xem được (trước đó chạy ngoài Claude thì tải lại trang là mất ảnh).
- `giao-dien/gia-lap.js`: `KIEU`, cầu nối `TxcMay` của app Android, vị trí thật khi ở app Android. `giao-dien/thu.js`: lưu tệp và in qua cầu nối, lời nhắc đúng nơi chạy, hàm `__txcLui` cho nút quay lại của điện thoại.
- `ban-thu-android/`: `ManHinh.java` (màn hình), `LuuTep.java` (thư mục Tải xuống), `TepAnh.java` (chỗ nhận ảnh từ máy ảnh), `Vien30.java` (chừa thanh hệ thống), `dung-apk.mjs` (dựng và ký).
- `kiem/dien-thoai.cjs`: kịch bản 17 bước cho hai bản mới.
- Sửa thêm sau khi thử: mỗi lần lưu vào bộ nhớ trình duyệt đều chờ máy ghi hẳn xuống (`durability: 'strict'`), phòng hết pin; app Android tự mở lại khi phần vẽ trang bị tắt, nhưng tắt 3 lần trong 2 phút thì dừng và báo cách xử lý.

## Thay đổi ngày 25/12/2026 (app cài trên máy tính)

- Mới: `ban-thu-claude/giao-dien/may-tinh.js`. Lấy phần "desktop" của Claude mà không chặn lúc mở trang (phần này có thể rỗng hoặc trả lời chậm). Ngoài cửa sổ app: hỏi tình trạng cài, hiện nút "Cài app máy tính" hoặc "Mở app máy tính" khi Claude cho phép, không thì hiện hướng dẫn trong bảng chọn vai. Trong cửa sổ app: vẽ biểu tượng 256 điểm rồi đặt làm biểu tượng app, và có lệnh in thẳng.
- `giao-dien/thu.js`: nút `#thuCai` trên thanh thử; mục "App trên máy tính" trong bảng chọn vai; trang in có nút "In ngay" khi ở trong app (đánh dấu tem đã in như đường tải tệp); nút In của các màn hình trong app thử in thẳng trước, không được thì tải tệp như cũ.
- `giao-dien/thu.css`: kiểu in. Khi đang mở trang in trong app, bản in chỉ còn nội dung trang đó. Khổ giấy (`@page`) của trang in được chép ra cấp trang trong thẻ `#thuInCss` lúc mở và gỡ lúc đóng, vì khổ giấy đặt bên trong khung riêng của trang in không có tác dụng. Dòng thông báo nổi không in ra.
- `kiem/claude-gia.js`: thêm app máy tính giả (cờ `__mayTinh`: `available`, `installed`, `app`; cờ `__inHong`). `kiem/kich-ban.cjs`: thêm phần 6 gồm 7 bước; lệnh in giả cho trình duyệt xuất PDF để đo khổ giấy và số trang.
- Trang: khai báo thêm quyền app máy tính (khai trước), rồi đưa lên hai tệp đổi là `giao-dien.js` và `thu.css`. Mười ba tệp còn lại giữ nguyên.
- `README.md`: thêm đoạn "App cài trên máy tính".

## Thay đổi tối 22/12/2026 (bản chạy thử trong Claude)

- Mới: `ban-thu-claude/` gồm `may-chu/` (cơ sở dữ liệu trên sql.js, bộ định tuyến thay Express, mã hóa, tệp trong bộ nhớ, `kho.js` lưu và nhận bản dữ liệu, `vao.js` các đường `/thu/...` và gửi ảnh), `giao-dien/` (địa chỉ ảo, gọi máy chủ trong trang, thanh thử, bảng chọn vai, khung xem trang công khai và trang in, tải tệp), `dung.mjs`, `kiem/` (chạy 513 kiểm thử trên gói máy chủ; môi trường Claude giả; kịch bản 38 bước (từ 25/12/2026 là 45 bước)).
- Mới: `src/du-lieu-thu.js`; `scripts/du-lieu-thu.js` giờ gọi tệp này.
- `package.json`: thêm thư viện chỉ dùng khi dựng (`esbuild`, `sql.js`, `buffer`, `fflate`, `scrypt-js`) và ba lệnh `thu:dung`, `thu:kiem`, `thu:kich-ban`. `.gitignore`: loại `ban-thu-claude/trang/` và `ban-thu-claude/kiem/ket-qua/`.
- `README.md`: mục "Bản chạy thử trong Claude".

Cách lưu dữ liệu của bản thử (cần biết trước khi sửa `kho.js`): cả cơ sở dữ liệu nén lại, cắt thành các mẩu 150.000 ký tự trong bộ `kho` (tài liệu `m-<đợt>-<số>`), tài liệu `kho/dau` ghi đợt đang dùng, `kho/khoa` là khóa ghi có hạn 5 giây. Mỗi lệnh ghi: giữ khóa, đọc `dau`, nếu máy khác đã ghi thì nạp bản đó trước, chạy lệnh, ghi mẩu rồi ghi `dau`, xóa mẩu của đợt trước. Lưu hỏng thì quay về bản đã lưu và trả lỗi 503. Trang chỉ bắt đầu sau khi kho trả lời thật (không tin bản trong bộ nhớ đệm) và không bao giờ tự ghi dữ liệu mẫu lúc mở.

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

Kiểm tối 25/12/2026 cho app Android và link dùng thử (do chính phiên này chạy, sau lần sửa mã cuối):

- `npm test` 513/513, `npm run thu:kiem` 513/513, `npm run thu:kich-ban` 45/45, `npm run thu:dien-thoai` 17/17, không có lỗi trình duyệt.
- Tệp `.apk`: chữ ký hợp lệ (kiểu v2 và v3). Cài được và mở được màn hình app trên điện thoại Android 15 ảo của Google (bản dựng trước lần sửa cuối).
- CHƯA THẤY GIAO DIỆN APP CHẠY trên Android: máy ảo của phiên không có tăng tốc phần cứng, phần vẽ trang của Android (WebView 124) bị tắt đột ngột (SIGTRAP) ở cả hai lần có xem nhật ký, chưa lần nào đọc được nội dung trang. Chưa xác định được nguyên nhân là máy ảo hay app. Máy ảo Android 14 rút gọn thì không khởi động xong.
- Để giảm nghi ngờ về phía app: gói trang của app Android chạy đúng trên lõi Chromium 92 (thấp nhất app nhận) và 123 bản máy tính, gồm mở trang, nạp dữ liệu mẫu, tắt đột ngột 9 lần rồi mở lại, dữ liệu còn nguyên (vai đang chọn có thể phải chọn lại).
- App không xin quyền vào mạng vẫn mở được trang nằm sẵn: đã đối chiếu mã nguồn WebView các bản 92, 124, 140 (yêu cầu được app trả lời trước khi xét chặn mạng). Chưa thấy tận mắt trên máy.
- CHƯA KIỂM trên máy thật: máy ảnh, quét mã, vị trí, lưu tệp, in, nút quay lại của vỏ Android; mở link bằng tài khoản người ngoài sau khi chia sẻ; iPhone.

Kiểm tối 22/12/2026 cho bản chạy thử trong Claude (do chính phiên này chạy, sau lần sửa mã cuối):

- `npm test`: 513/513 đạt (app thật, sau khi tách bộ dữ liệu giả).
- `npm run thu:kiem`: 513/513 đạt. Đây là cùng 513 kiểm thử chạy trên gói máy chủ dùng trong trang (sql.js, bộ định tuyến thay thế, lớp mã hóa, thư viện Excel và QR bản trình duyệt).
- `npm run thu:kich-ban`: 38/38 bước, không có lỗi trình duyệt. Gồm: mở lần đầu, nạp mẫu, chín mục của vai Công ty, trang công khai, tải tệp tem và biểu mẫu rồi mở tệp, tải Excel và tệp sao lưu, lái cân mua có ảnh, quét bằng gõ mã, máy thứ hai nhận dữ liệu, hai máy lưu cùng lúc, ghi đè có báo, mất kết nối, người chỉ xem, tải lại, mở ngoài Claude, xóa hết. Kho dữ liệu trong kịch bản là bản giả viết tay (`kiem/claude-gia.js`).
- Kiểm tra giao diện trong khung xem của Claude dựng tại chỗ, có kho dữ liệu, kho tệp, tải tệp: vai chủ trang nạp mẫu, vào vai, đọc ghi Excel, gửi ảnh, lái lưu, tải lại trang thì vai và dữ liệu còn, ảnh lấy lại được từ kho tệp, không lỗi. Vai chỉ xem: thanh báo rõ, nút Công ty bị khóa, lệnh ghi bị từ chối với mã 403. Phông chữ của trang tải được.
- Sau khi tạo trang thật và khai báo quyền: đọc bộ `kho` của trang một lần, kết quả trống (chưa ai mở trang).
- Quét sáu tệp của gói trang: không có chữ Hán (chữ Hán nằm sẵn trong bảng định dạng ngày của thư viện Excel được đổi sang dạng mã khi dựng), không có địa chỉ thư, tên nhà cung cấp phần mềm, khóa bí mật.

Kiểm ngày 25/12/2026 cho phần app máy tính (do chính phiên này chạy, sau lần sửa mã cuối):

- `npm test`: 513/513 đạt. `npm run thu:kiem`: 513/513 đạt.
- `npm run thu:kich-ban`: 45/45 bước, không có lỗi trình duyệt. Bảy bước mới: nơi không cài được thì không có nút, có hướng dẫn; bấm cài thì gọi lệnh cài, nút đổi thành mở app, bấm thì gọi lệnh mở; trong app biểu tượng là ảnh PNG 256×256 (7 KB); tem "In ngay" ra 2 trang khổ 100×100 mm cho 2 tem, không lẫn thanh và màn hình app; biểu mẫu ra A4 và cùng số trang với tệp tải về; hộp in hỏng thì báo và vẫn tải tệp được; nút In ở sổ Kiểm soát in thẳng, không tải tệp.
- Đã mở xem bản in tem, bản in phiếu theo dõi lô, bản in sổ Kiểm soát và ảnh biểu tượng: đúng.
- Kiểm tra giao diện trong khung xem của Claude dựng tại chỗ với gói mới, vai chủ trang: chạy lại đủ chuỗi của ngày 22/12/2026, không lỗi; ở đó không có app máy tính nên nút cài ẩn, bảng chọn vai hiện hướng dẫn, trang tem chỉ có "Tải tệp để in".
- Quét sáu tệp của gói trang: không có chữ Hán, tên nhà cung cấp phần mềm, khóa bí mật. Hai địa chỉ thư tìm thấy trong `may-chu.js` là địa chỉ công khai của tác giả một thư viện mã hóa nằm sẵn trong thư viện, không phải của dự án.
- Đọc lại bộ `kho` của trang ngày 25/12/2026 trước khi cập nhật: vẫn trống.
- Sau khi Giant báo đã cài được app (chiều 25/12/2026): đọc lại bộ `kho`, có 2 tài liệu là `dau` và một mẩu dữ liệu. `dau` ghi lần lưu lúc 17:01 ngày 25/12/2026 (giờ Việt Nam), cơ sở dữ liệu 196.608 byte, chưa có đợt lưu nào trước đó. Nghĩa là trang thật đã mở và đã lưu được lên đám mây của Claude ít nhất một lần. Chỉ đọc thông tin tóm tắt, không đọc nội dung dữ liệu.

CHƯA KIỂM cho bản chạy thử:

- App máy tính thật: Giant báo đã cài được (25/12/2026), đó là điều duy nhất đã biết từ app thật. Công cụ kiểm tra tại chỗ không có phần app máy tính, nên biểu tượng, lệnh mở app và hộp in của máy mới chỉ chạy với bản giả viết tay theo tài liệu của Claude. Chưa biết: biểu tượng có hiện đúng không, cỡ cửa sổ mặc định, bản in thật có đúng khổ tem không, máy ảnh và tải tệp trong cửa sổ app.

- Trang thật trên claude.ai: phiên làm việc không mở được trang riêng tư của Giant. Bằng chứng duy nhất là bộ `kho` có một lần lưu ngày 25/12/2026 (xem trên). Chưa có báo của Giant về từng màn hình.
- Máy ảnh thật, điện thoại thật, app Claude trên điện thoại, hộp tải tệp thật của Claude.
- Người có quyền đóng góp (không phải chủ trang) gửi ảnh; người ngoài tổ chức.
- Dữ liệu lớn (trên vài trăm lô) và nhiều máy ghi dồn dập.

CHƯA KIỂM (chi tiết ở `docs/07`, mục "Phần chưa thử được trong đợt này"):

- Điện thoại thật (iPhone, Android), trình duyệt bên trong Zalo.
- Máy in thật, bản in trên giấy.
- Định vị thật ngoài hiện trường (đợt này dùng tọa độ giả lập).
- Đọc chữ trên ảnh bằng AI với khóa API thật.
- Nhiều người ghi cùng lúc với số lượng lớn; chạy lâu ngày trên máy chủ thật có https.
- App thật chưa được triển khai lên máy chủ nào (tính đến tối 22/12/2026).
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
| Thử bản chạy thử trong Claude | Giant nạp dữ liệu mẫu, thử vài vai, mở link trên điện thoại xem dữ liệu có sang không, báo lại chỗ sai | Giant |
| Cho nhân viên dùng bản chạy thử | Giant bấm Share trên trang; phiên làm việc không đổi được quyền chia sẻ | Giant |
| Thử app máy tính (đã cài được ngày 25/12/2026) | Giant thử "In ngay" một tem và một biểu mẫu, xem cỡ cửa sổ và biểu tượng, báo lại chỗ sai | Giant |
| Thử tệp `.apk` trên MỘT điện thoại Android thật trước khi gửi rộng | Giant cài, mở, nạp dữ liệu mẫu, quét một mã; báo lại nếu trắng màn hình hoặc tự tắt | Giant |
| Giữ khóa ký app Android | Giant cất tệp zip khóa đã gửi riêng ngày 25/12/2026 | Giant |
| Đưa app thật lên đám mây (`dam-may/`) | Ngày 31/12/2026 Giant CHỌN Cloudflare miễn phí (chạy thử, dữ liệu giả). Đã lập môi trường riêng `truy-xuat-cua` cho phiên đám mây, có chỗ lưu mã truy cập cho `api.cloudflare.com`. Mã đang lưu bị Cloudflare từ chối: lỗi 6111, sai dạng tiêu đề Authorization (thử lại ngày 01/01/2027 vẫn vậy), nên chưa đưa lên được. Cần Giant dán lại đúng chuỗi API Token, loại Bearer. Có mã đúng thì: kiểm `user/tokens/verify`, đăng ký tên miền phụ workers.dev nếu chưa có, `wrangler deploy`, đặt `ADMIN_PASSWORD`, mở thêm địa chỉ workers.dev cho phiên rồi chạy lại kịch bản | Giant |
| Nhập tên người thật khi máy chủ ở nước ngoài | Người am hiểu pháp lý đối chiếu Điều 20 Luật số 91/2025/QH15 với bản gốc | Giant |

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

Kết quả phải là 583 kiểm thử, 583 đạt. Nếu khác, dừng lại tìm nguyên nhân trước khi sửa gì.

3. Nếu Giant báo lỗi ở bản chạy thử: sửa trong `src/`, `public/` (lỗi của app) hoặc `ban-thu-claude/` (lỗi riêng của bản thử), chạy `npm test`, `npm run thu:kiem`, `npm run thu:kich-ban`, rồi `npm run thu:dung` và đưa các tệp trong `ban-thu-claude/trang/` lên trang "Truy xuất cua - bản chạy thử" (đọc phiên bản đang chạy của trang trước, giữ nguyên năm quyền đã khai báo: kho dữ liệu, kho tệp, máy ảnh, tải tệp, app máy tính). Không xóa dữ liệu trong kho của trang khi chưa hỏi Giant.
4. Nếu Giant báo lỗi ở app máy tính (không cài được, in sai khổ, cửa sổ quá nhỏ): đọc lại hướng dẫn hiện hành của Claude về quyền app máy tính trước khi sửa `ban-thu-claude/giao-dien/may-tinh.js`, vì phần này chưa từng chạy trên app thật. Nếu Giant muốn một app chạy hẳn không cần mạng (dữ liệu nằm trong máy): đó là việc khác, phần lõi dùng lại được là `ban-thu-claude/may-chu/` và `giao-dien/`, chế độ "mở ngoài Claude" đã lưu dữ liệu trong máy (IndexedDB) và đã có trong kịch bản.
5. Nếu Giant đã gửi biểu mẫu thật: đọc mẫu, dựng thêm biểu mẫu trong `src/forms.js` và `public/in-bieu-mau.js` theo cách ba mẫu đang có, thêm tình huống vào `test/tinh-huong.test.js`, rồi tạo lại `docs/08`.
6. Nếu Giant chưa gửi gì: hỏi Giant muốn làm việc nào trong bảng "Việc bị chặn"; không tự làm thêm.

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

- Mỗi kịch bản cần máy chủ khởi động lại với thư mục dữ liệu trống. Riêng `camera.cjs`, `moi-may.cjs` chạy ngay sau `kich-ban.cjs` trên cùng dữ liệu và cùng `OUT`.
- Biến môi trường: `B` (địa chỉ app, mặc định `http://localhost:3100`), `ADMIN_PASSWORD` (mặc định `matkhau-thu-123`), `OUT` (thư mục kết quả).

Tạo lại bảng tình huống:

```bash
BAO_CAO=docs/08-bang-tinh-huong.md node --disable-warning=ExperimentalWarning --test test/tinh-huong.test.js
```

Bản chạy thử trong Claude (chi tiết ở `README.md`, mục "Bản chạy thử trong Claude"):

```bash
npm run thu:dung
```

```bash
npm run thu:kiem
```

```bash
npm run thu:kich-ban
```

- `thu:kich-ban` cần Playwright và ghi ảnh chụp vào `ban-thu-claude/kiem/ket-qua/`; chạy dưới 2 phút.
- Trong trang, `window.__txcMayChu.tinhTrang()` cho biết tình trạng kho; `window.__txcKiem` (`fetch`, `mo`, `duong`) là cửa dành cho kịch bản.

Gọi API bằng tay: đăng nhập `POST /api/login` với `{"login":"admin","password":"..."}`; mọi yêu cầu không phải GET cần tiêu đề `x-txc: 1`; đường dẫn API bắt đầu bằng `/api/`.

## Bẫy đã gặp

- Sửa tệp trong `public/` thì phải tăng số phiên bản bộ nhớ đệm trong `public/sw.js` (đang là `txc-v5`), nếu không điện thoại vẫn dùng bản cũ.
- Khi viết kiểm thử về hao hụt: kg hàng lỗi loại ra ngay lúc nhận nằm ngoài "kg vào chuỗi", đừng cộng vào hai lần.
- Việc tạo lô chỉ hủy được khi lô chưa có lô con và chưa có việc nào khác.
- Thời điểm ghi không được trước lúc lô ra đời (cho lệch 10 phút) và không được sau hiện tại quá 1 ngày.
- Trước khi đóng gói giao Giant hoặc ghi vào kho: quét lại chữ Hán, tên nhà cung cấp phần mềm, khóa bí mật và thông tin cá nhân; không đưa `node_modules`, `data`, `.env`, kết quả kịch bản vào tệp zip hay vào kho (tệp `.gitignore` đã loại các mục này).
- Chỉ dừng máy chủ do chính mình khởi động, dừng theo số tiến trình.
- Bản chạy thử, khung trang của Claude chặn: hộp hỏi của trình duyệt, lệnh in, tải tệp do trang tự khởi động, mở cửa sổ mới, vị trí của máy, đường dẫn kiểu `/app/...`. Mọi chỗ đó đã được thay trong `ban-thu-claude/giao-dien/`; thêm tính năng mới vào `public/` mà đụng các lệnh này thì phải kiểm lại bản thử.
- Bản chạy thử: `dung.mjs` vá một dòng trong `public/scan.js` (hộp gõ mã) và dừng ngay nếu dòng đó đổi. Sửa dòng đó thì sửa cả chuỗi tìm trong `dung.mjs`.
- Bản chạy thử: tệp in tải về phải tự chạy được, không còn đường dẫn về app; kịch bản có bước kiểm điều này.
- App máy tính: lệnh cài, lệnh mở app và lệnh in phải được gọi thẳng trong cú bấm của người dùng, trước mọi `await`, nếu không Claude từ chối. Phần "desktop" có thể rỗng: luôn kiểm trước khi gọi.
- App máy tính: công cụ kiểm tra giao diện tại chỗ không có quyền này; muốn thử thì dùng cờ `__mayTinh` của `kiem/claude-gia.js`.
- App máy tính: thêm trang in mới thì khổ giấy phải nằm trong luật `@page` của chính trang đó; `thu.js` chép luật này ra cấp trang khi mở trong app.
- Bản chạy thử: không đọc trực tiếp `window.claude.db`; chỉ dùng `await claude.use('db')`, có thể trả về rỗng (khi đó trang lưu trong máy).
- Máy Android ảo trong phiên làm việc: không có `/dev/kvm`, khởi động mất hơn 50 phút, phần vẽ trang sập. Đừng tốn thời gian thử lại trên máy ảo loại này; nhờ thử trên điện thoại thật.
- App Android: `dalvik-exchange` chỉ nhận mã Java 8 không có biểu thức mũi tên, nên viết lớp ẩn danh. `aapt` của Ubuntu chỉ đọc được bộ tài nguyên Android 6, nên trong `AndroidManifest.xml` và `res/` không dùng thuộc tính mới hơn; phần mã thì biên dịch với Android 15.
- Kịch bản điện thoại: trình duyệt rút gọn của Playwright không có máy ảnh giả, phải mở bằng `channel: 'chromium'`.
- Công cụ kiểm giao diện tại chỗ: đặt khung cao hơn khoảng 660 điểm thì cú bấm gần đáy không tới trang. Đó là giới hạn của công cụ, không phải lỗi trang.
- Thư viện Excel (`exceljs`) kéo theo hai thư viện bị `npm audit` cảnh báo (`unzipper` mức cao, `uuid` mức vừa; kiểm ngày 22/12/2026). App chỉ gọi `xlsx.load` trên dữ liệu trong bộ nhớ và `writeBuffer`, không gọi phần đọc theo dòng là chỗ dùng `unzipper`. Cách sửa `npm` gợi ý là hạ `exceljs` xuống 1.7.0 (thay đổi lớn), chưa làm.
- Viết tệp thử dùng Playwright ở ngoài thư mục dự án: dùng tệp `.cjs`, vì lệnh `import` không tìm thấy Playwright.

## Rà soát theo kỹ năng

- Đạt, kiểm thử: mỗi lỗi sửa trong đợt đều có tình huống kiểm thử kèm theo; chạy lại toàn bộ sau lần sửa mã cuối.
- Đã xử lý, lưu trữ mã: ngày 22/12/2026 dự án được đưa vào kho `egiant85/truy-xuat-cua`. Còn lại: Giant tự chuyển kho sang riêng tư.
- Lưu ý, công cụ thử: các tệp khởi động máy chủ thử nằm ở thư mục tạm của phiên, đã mất theo phiên; lệnh tương đương ghi ở mục "Cách chạy và thử". Đề xuất: thêm một lệnh `npm` chạy cả ba kịch bản trình duyệt.
- Lưu ý, tiếp cận thông tin: không thử được thiết bị thật và máy in thật từ máy ảo; cần Giant thử.
- Bàn giao: máy chủ thử đã dừng, không còn tiến trình nào của phiên chạy nền (kiểm lại tối 22/12/2026).
