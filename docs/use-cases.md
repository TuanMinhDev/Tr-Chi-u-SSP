# Trà Chiều SSP — Use case và trường hợp test

App chia tiền khi cả nhóm uống trà chiều: một người trả quán, app đọc ảnh hoá đơn, chia tiền từng người, mọi người quét VietQR chuyển lại.

**Vai trò**
- **Khách**: chưa đăng nhập.
- **Thành viên**: đã đăng ký. Chỉ thấy hoá đơn khi đã ở trong phòng.
- **Người trả quán**: thành viên đã trả tiền cho quán, là người nhận tiền của hoá đơn đó.
- **Người nợ**: thành viên có phần phải chuyển cho người trả quán.
- **Admin**: tạo phòng, quản lý thành viên, mâu thuẫn, sửa hoá đơn đã gửi, key AI. Admin **không ở phòng nào**.

**Quy tắc chung**
- Chỉ admin tạo phòng (tên + mã phòng **admin tự nhập**, 4–12 ký tự chữ / số, không phân biệt hoa thường, không trùng phòng khác kể cả phòng đã lưu trữ). **Mỗi thành viên ở đúng một phòng**; admin không ở phòng nào. Dữ liệu vẫn lưu dạng nhiều-nhiều (`RoomMember`) để sau này một người ở nhiều phòng.
- **Không làm tròn**: mỗi người chuyển đúng đến từng đồng, mã QR cũng đúng số đó. Chia đều không hết (vd 100.000đ / 3) thì người trả quán gánh vài đồng lẻ để tổng khớp.
- **Chia đều theo phần**: mỗi người 1 phần; ai trả hộ bạn (người không dùng app) thì 2 phần trở lên (vd 4 người, 1 người 2 phần → tổng chia 5 phần). Tiền xe đã chọn người đi vẫn chia đầu người. Chia theo món thì không dùng số phần này (chọn số phần ở từng món).
- **Còn nợ = phải trả − đã trả.** Lớn hơn 0 là còn nợ, bằng 0 là xong, nhỏ hơn 0 là người trả quán phải hoàn lại.
- Báo đã trả mà người trả quán không bấm gì trong **2 ngày** thì app tự duyệt.

**Bố cục app (từ 30/11/2026)** — 4 tab + nút chụp ở giữa, chia theo việc:
- **Trang chủ**: chỉ việc tiền (số dư, cần trả gộp theo người nhận, chờ người khác trả, hoàn tiền).
- **Hoá đơn**: 3 mục là 3 trang — Hoá đơn (`/bills`, 50 hoá đơn gần nhất, lọc Tất cả / Tôi còn nợ / Tôi trả quán / Nháp, gom theo tháng) · Hoạt động (`/history`) · Thống kê (`/stats`).
- **Nhóm** (`/rooms`): bàn trà, 3 ô Vòng quay / Lịch uống / Thống kê, mã phòng, thành viên.
- **Tôi**: hồ sơ + mã QR, Sửa hồ sơ (`/profile/edit`), Đổi mật khẩu, Quản trị (admin), Đăng xuất.
- **Thông báo** là chuông ở đầu trang (điện thoại: ở trang gốc của mỗi tab; máy tính: trên menu), không còn là tab. Mục "Đã uống" của Lịch sử đã bỏ — `/history?kind=drinks` tự chuyển sang Lịch uống.

Mỗi trường hợp test có mã `TCxx.y`. Test tự động nằm ở `tests/` (logic thuần) và `tests/e2e/` (gọi API của app thật). Tên test bắt đầu bằng đúng mã này.

---

## A. Tài khoản

### UC01 · Đăng ký
**Ai**: khách. **Luồng chính**: nhập họ tên, biệt danh, SĐT, ngân hàng + số tài khoản (**không bắt buộc**, trừ khi mã phòng là phòng chia tiền — vào / tạo phòng chia tiền sau này cũng cần), mật khẩu, chọn Nam / Nữ (app chọn ngẫu nhiên avatar hợp giới tính), mã phòng (không bắt buộc) → tạo tài khoản và đăng nhập luôn.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC01.1 | Đủ thông tin + mã phòng đúng | 201, đã đăng nhập, vào thẳng phòng; admin được báo "vào phòng bằng mã" |
| TC01.2 | Mã phòng viết thường, có dấu cách / gạch ngang | Mã được chuẩn hoá, vẫn vào phòng |
| TC01.3 | Bỏ trống mã phòng | 201, chưa ở phòng nào; admin được báo "vừa đăng ký" |
| TC01.4 | Mã phòng sai | 400 `BAD_ROOM_CODE`, không tạo tài khoản |
| TC01.5 | SĐT đã có tài khoản | 409 |
| TC01.6 | SĐT sai định dạng | 400 |
| TC01.7 | Mật khẩu dưới 6 ký tự | 400 |
| TC01.8 | Ngân hàng không có trong danh sách VietQR | 400 |
| TC01.9 | Thiếu giới tính, avatar lệch giới tính, avatar sai định dạng | 400 |
| TC01.10 | Tên chủ tài khoản trên mã QR | Lấy từ họ tên, viết hoa không dấu |
| TC01.11 | Không nhập ngân hàng | Không mã / mã phòng bốc thăm → đăng ký được (chưa có mã QR nhận tiền); mã phòng chia tiền → 400 `BANK_REQUIRED`, không tạo tài khoản |
| TC01.12 | Chỉ điền ngân hàng hoặc chỉ số tài khoản | 400, báo ở ô còn thiếu |

### UC02 · Đăng nhập
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC02.1 | SĐT + mật khẩu đúng | 200, có cookie phiên |
| TC02.2 | Sai mật khẩu | 401 |
| TC02.3 | SĐT chưa đăng ký | 401 |
| TC02.4 | Tài khoản bị khoá | 403 |
| TC02.5 | Nhập SĐT dạng `+84…` hoặc có dấu cách | Vẫn đăng nhập được |

### UC03 · Đăng xuất
| TC03.1 | Đăng xuất rồi gọi API | 401 |
|---|---|---|

### UC04 · Đổi mật khẩu
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC04.1 | Đổi đúng | 200; phiên đang mở ở máy khác bị đăng xuất; đăng nhập bằng mật khẩu mới được |
| TC04.2 | Mật khẩu hiện tại sai | 400 |
| TC04.3 | Mật khẩu mới trùng mật khẩu cũ | 400 |
| TC04.4 | Tài khoản admin tạo sẵn (`admin` / `admin123`) | Dùng được luôn, không bắt đổi mật khẩu. Đổi mật khẩu không bắt nhập SĐT; có nhập SĐT thì lần sau đăng nhập bằng SĐT |

### UC05 · Sửa hồ sơ
| TC05.1 | Đổi họ tên, ngân hàng | Tên chủ tài khoản tự cập nhật theo họ tên |
|---|---|---|
| TC05.2 | Đổi sang SĐT của người khác | 409 |
| TC05.4 | Bỏ trống ngân hàng ở hồ sơ | Đang ở phòng chia tiền / còn người nợ mình → 400 `BANK_REQUIRED`; không thì được — nhưng vào / tự tạo phòng chia tiền → 400 `BANK_REQUIRED` |
| TC05.3 | Tài khoản `admin` sửa hồ sơ, bỏ trống SĐT | Vẫn đăng nhập bằng `admin` |

### UC06 · Đổi avatar
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC06.1 | Đổi avatar hợp lệ | Lưu, mục Tôi trả avatar mới |
| TC06.2 | Avatar lệch giới tính | 400 |
| TC06.3 | Danh sách avatar (`/api/people`) | Thành viên thấy avatar người cùng phòng; người chưa vào phòng chỉ thấy chính mình |

---

## B. Phòng

### UC07 · Xem phòng (tab Phòng)
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC07.1 | Thành viên mở tab Phòng | Thấy tên phòng, mã phòng, danh sách người kèm avatar, ngân hàng, món hay gọi nhất |
| TC07.2 | Người chưa vào phòng | Danh sách phòng rỗng |
| TC07.3 | Người ngoài phòng mở chi tiết phòng | 404 |

### UC08 · Vào phòng bằng mã
| TC08.1 | Mã đúng | Vào phòng, admin được báo |
|---|---|---|
| TC08.2 | Mã sai | 400 |
| TC08.3 | Đã ở phòng mà nhập lại mã | 200, không bị thêm trùng |
| TC08.4 | Admin nhập mã phòng | 400 `ADMIN_NO_ROOM` |
| TC08.5 | Đang ở phòng khác mà nhập mã phòng này | 400 `ALREADY_IN_ROOM` (mỗi người một phòng) |

### UC09 · Xem trước mã phòng (lúc đăng ký, chưa đăng nhập)
| TC09.1 | Mã đúng | Trả tên phòng + số người |
|---|---|---|
| TC09.2 | Mã sai / sai hình dạng | 404 |

### UC10 · Admin thêm / bớt người
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC10.1 | Thêm người chưa vào phòng | Người đó thấy phòng |
| TC10.2 | Bớt người | Không còn thấy phòng, nhưng vẫn xem được hoá đơn cũ mình tham gia |
| TC10.3 | Thêm người đã bị khoá | 400 |
| TC10.4 | Thành viên thường gọi | 403 |
| TC10.5 | Thêm admin vào phòng | 400 |
| TC10.6 | Thêm người đang ở phòng khác | 400 |

### UC11 · Admin sửa phòng, đổi mã
**Luồng chính**: menu ••• của phòng → Sửa tên, mã phòng → gõ mã mới (form báo ngay mã đã có phòng dùng chưa).

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC11.1 | Đổi tên phòng | Tên mới hiện cho mọi người |
| TC11.2 | Admin tự nhập mã mới | Mã mới dùng được, mã cũ hết dùng được |
| TC11.3 | Thành viên thường đổi mã | 403 |
| TC11.4 | Đổi sang mã phòng khác đang dùng | 409 `ROOM_CODE_TAKEN`; giữ nguyên mã của chính phòng → 200 |

### UC12 · Admin tạo phòng
**Luồng chính**: tab Phòng → Tạo phòng → nhập **tên phòng** và **mã phòng** (admin tự gõ; gõ xong form báo "Mã dùng được" hoặc "Mã đã có … dùng" và khoá nút Tạo phòng) → gửi mã cho mọi người.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC12.1 | Tên + mã tự nhập (gõ thường, có dấu cách cũng được) | Tạo phòng, mã được viết hoa và dùng được ngay; admin không nằm trong phòng |
| TC12.2 | Bỏ trống mã | 400 "Nhập mã phòng" |
| TC12.3 | Mã trùng phòng khác (kể cả khác hoa thường, phòng đã lưu trữ) | 409 `ROOM_CODE_TAKEN`, báo tên phòng đang dùng mã |
| TC12.4 | Mã sai dạng (dưới 4 hoặc quá 12 ký tự) | 400 |
| TC12.5 | Thành viên thường tạo phòng | 403 |
| TC12.6 | Kiểm mã khi đang gõ | Mã đã dùng → `available: false` + tên phòng; mã mới → `true`; mã của chính phòng đang sửa → `true`; thành viên thường → 403 |

---

## C. Tạo và chia hoá đơn

### UC13 · Tạo hoá đơn
**Luồng chính**: chụp 1–6 ảnh đơn Grab / hoá đơn giấy → AI đọc dần từng dòng → hoá đơn nháp. Hoặc nhập tay.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC13.1 | Nhập tay | Nháp; người tạo là người trả quán và có trong danh sách tham gia |
| TC13.2 | Quét đơn thường | Có sự kiện tiến độ rồi `done`; nháp có tên quán, ngày, tổng in, các món |
| TC13.3 | Quét đơn hàng nhóm Grab | Mỗi người một dòng; tên trên Grab tự ghép với thành viên, kể cả tên thật trùng chữ xưng hô ("Anh Lê" → Lê Văn Anh), bỏ chữ "(Trưởng nhóm)". Hai người giống hệt nhau thì không tự ghép, để người tạo chọn. Có giá gạch → lưu giá gạch + giá nhỏ để hiện; tiền chia = số Grab chia sẵn trên thẻ người đó (không có thẻ thì = giá nhỏ) |
| TC13.3b | Thẻ "Bạn" trên đơn nhóm Grab | Ghép vào chính người chụp đơn (nếu người đó ở trong phòng) |
| TC13.4 | AI lỗi / không có key | Vẫn tạo nháp kèm thông báo lỗi để nhập tay |
| TC13.5 | Đủ 6 ảnh / quá 6 ảnh / không có ảnh | 6 ảnh → nháp; quá 6 hoặc không có → 400 |
| TC13.6 | Người chưa ở phòng tạo hoá đơn | 404 |

### UC14 · Chia tiền
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC14.1 | Chia đều 100.000đ cho 3 người | 33.333đ / 33.333đ, người trả quán 33.334đ (không làm tròn) |
| TC14.1c | Chia đều 200.000đ cho 3 | Người nợ 66.666đ, người trả quán 66.668đ (gánh đồng lẻ); người trả không chia → 66.667 / 66.667 / 66.666, thu đủ đúng 200.000đ |
| TC14.1d | Chia đều 100.000đ cho 3 người, 1 người trả hộ bạn (2 phần) | Chia 4 phần: người 2 phần nợ 50.000đ (mã QR đúng số đó), mỗi người còn lại 25.000đ; lưu nháp giữ số phần |
| TC14.1e | Có số phần nhưng chia theo món / số phần 0 hoặc quá 99 | Chia theo món bỏ qua số phần; số phần sai → 400 |
| TC14.1f | Admin sửa hoá đơn đã gửi, tăng số phần 1 người (90.000đ, 4 + 1 + 1 phần) | 60.000đ / 15.000đ / 15.000đ, người bị đổi được báo |
| TC14.1b | Đơn Grab nhóm (56.589đ, 27.271đ) | Mỗi người trả đúng số trên đơn; mã QR có đúng số tiền đó |
| TC14.2 | Chia theo món + combo theo số phần | Tiền món chia theo số phần |
| TC14.3 | Món chưa ai chọn | Chia đều cả nhóm |
| TC14.4 | Người tham gia không thuộc phòng | 400 |
| TC14.5 | Người lấy món không nằm trong danh sách tham gia | 400 |
| TC14.6 | Gửi hoá đơn không có món | 400 |

### UC15 · Hoá đơn nháp
| TC15.1 | Lưu nháp | Lưu nội dung, chưa ai nợ ai |
|---|---|---|
| TC15.2 | Người khác xem / sửa nháp | 404; admin xem được |
| TC15.3 | Xoá nháp | Hoá đơn biến mất |

### UC16 · Chốt & gửi
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC16.1 | Gửi | Trạng thái Đang thu; người nợ Chưa trả và được báo; phần của người trả quán coi như xong |
| TC16.2 | Người trả quán chưa có tài khoản ngân hàng | 400 `PAYER_NO_BANK` |
| TC16.3 | Gửi lần hai | 409 |
| TC16.4 | Không ai phải chuyển tiền | Đã xong ngay |
| TC16.5 | Sửa nháp sau khi đã gửi | 409 (chỉ admin sửa được) |

### UC17 · Tiền xe
**Luồng chính**: trong màn chia, chụp hoá đơn xe → AI đọc tên dịch vụ + số tiền → chọn ai đi chuyến đó → tiền xe chia đều cho người được chọn. Người trả quán trả luôn tiền xe.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC17.1 | Chụp hoá đơn xe | AI đọc ra tên + số tiền; xem lại được ảnh |
| TC17.2 | AI lỗi | Ảnh vẫn lưu, báo nhập tay số tiền |
| TC17.3 | Chọn người đi xe | Tiền xe chia đều cho người đi; kể cả khi món chia đều |
| TC17.4 | Không chọn ai | Tiền xe chia cả nhóm |
| TC17.5 | Người đi xe không tham gia hoá đơn | 400 |
| TC17.6 | Chuyến xe trỏ tới ảnh không thuộc hoá đơn | 400 |
| TC17.7 | Bỏ chuyến xe rồi lưu | Ảnh xe bị dọn |
| TC17.8 | Người không có quyền chụp xe cho hoá đơn người khác | 404 |
| TC17.9 | Hoá đơn chỉ có tiền xe | Gửi được |

---

## D. Thu tiền

### UC18 · Người nợ báo đã trả
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC18.1 | Chuyển khoản kèm ảnh bill | Chờ duyệt; người trả quán được báo; xem được ảnh bill |
| TC18.2 | Chuyển khoản nhưng không gửi ảnh | 400 |
| TC18.3 | Quên chụp bill | Chờ duyệt, không ảnh |
| TC18.4 | Tiền mặt | Chờ duyệt |
| TC18.5 | Báo lần hai khi đang chờ duyệt | 409 |
| TC18.6 | Báo khoản của người khác | 403 |
| TC18.7 | Số tiền 0đ / âm | 400; số lẻ (vd 567đ) vẫn báo được |
| TC18.8 | Khoản đã xong | 409 |

### UC27b · Trả gộp theo người nhận (trang chủ "Bạn cần trả")
**Luồng chính**: trang chủ gom các khoản theo người nhận (một thẻ: tổng + từng hoá đơn) → bấm **Thanh toán** → một mã QR tổng (nội dung `TCSSP HD12 15 TEN`) → "Tôi đã chuyển khoản" (kèm ảnh) / "Quên chụp bill" / "Trả tiền mặt" → mọi hoá đơn chuyển sang chờ duyệt, mỗi hoá đơn báo đúng phần còn nợ; người nhận vẫn duyệt từng hoá đơn. Chỉ gộp các khoản chưa báo chuyển.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC27.2 | Nợ cùng một người 2 hoá đơn | Một nhóm: tổng đúng từng đồng, QR có tổng tiền, nội dung ghi cả 2 mã hoá đơn |
| TC27.3 | Chuyển khoản thiếu ảnh / khoản người khác / khác người nhận / rỗng | 400 / 403 / 400 / 400 |
| TC27.4 | Thanh toán gộp kèm ảnh | Mọi khoản chờ duyệt đúng số còn nợ, mỗi khoản có ảnh + ghi chú "Trả gộp N hoá đơn · tổng X"; các lần báo chung một `batchId` (Lịch sử gom theo mã này); người nhận được báo 1 lần; báo lại → 409; duyệt từng hoá đơn được |

### UC19 · Người trả quán duyệt "Đã nhận"
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC19.1 | Nhận đủ | Xong |
| TC19.2 | Nhận thiếu | Còn nợ phần thiếu; mã QR theo số còn thiếu |
| TC19.3 | Nhận thừa | Chờ hoàn lại, người trả quán thấy QR hoàn |
| TC19.4 | Người không phải người trả quán duyệt | 403; admin duyệt được |
| TC19.5 | Mọi khoản xong | Hoá đơn tự chuyển Đã xong |

### UC20 · Nhận tiền mặt trực tiếp
| TC20.1 | Người nợ chưa báo, người trả quán bấm nhận tiền mặt | Xong, lịch sử ghi "nhận tiền mặt" |
|---|---|---|

### UC21 · Chưa nhận được tiền (mâu thuẫn)
| TC21.1 | Khoản đang chờ duyệt bị báo chưa nhận | Mâu thuẫn; người nợ + admin được báo |
|---|---|---|
| TC21.2 | Khoản chưa báo chuyển mà bấm chưa nhận | 409 |
| TC21.3 | Người nợ báo lại sau mâu thuẫn | Chờ duyệt lại |

### UC22 · Tự duyệt sau 2 ngày
| TC22.1 | Báo chuyển quá 2 ngày không ai bấm | Tự duyệt, cả hai được báo |
|---|---|---|
| TC22.2 | Chưa quá 2 ngày | Giữ nguyên chờ duyệt |

### UC23 · Hoàn tiền thừa
| TC23.1 | Người trả quán bấm đã hoàn | Xong |
|---|---|---|
| TC23.2 | Khoản không cần hoàn | 409 |

---

## E. Quản trị

### UC24 · Admin xử lý mâu thuẫn
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC24.1 | Danh sách mâu thuẫn | Có khoản đang mâu thuẫn |
| TC24.2 | Số thực nhận ít hơn phải trả | Còn nợ phần thiếu |
| TC24.3 | Bằng phải trả | Xong |
| TC24.4 | Nhiều hơn | Chờ hoàn lại |
| TC24.5 | Lý do dưới 3 ký tự | 400 |
| TC24.6 | Thành viên thường gọi | 403 |

### UC25 · Admin sửa hoá đơn đã gửi
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC25.1 | Tăng phần người đã trả | Còn nợ phần chênh; người bị đổi được báo |
| TC25.1b | Giảm phần người đã trả | Chờ hoàn lại phần thừa |
| TC25.2 | Đổi người trả quán | 400 |
| TC25.3 | Thiếu lý do | 400 |
| TC25.4 | Thêm người mới | Có khoản mới Chưa trả |
| TC25.5 | Thành viên thường | 403 |
| TC25.6 | Hoá đơn nháp | 400 |

### UC25b · Sửa hoá đơn: giữ tiền đã chuyển, giữ người đã rời phòng
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC25.7 | Bỏ người đang chờ duyệt | Khoản còn (0đ, chờ duyệt, không còn trong danh sách chia), người đó được báo; duyệt xong → cần hoàn đúng số đã chuyển |
| TC25.8 | Sửa hoá đơn có người đã rời phòng / bị khoá | Vẫn giữ được họ (hiện "đã rời phòng"), nợ không mất; thêm người MỚI ngoài phòng → 400 nêu tên |
| TC25.9 | Bỏ người đã trả | Giữ khoản để hoàn; lần sửa sau không tự tick lại |

### UC26 · Xoá hoá đơn đã gửi
| TC26.3 | Xoá hoá đơn đã có người trả / báo chuyển / mâu thuẫn / cần hoàn | 409 `BILL_HAS_PAYMENTS` nêu tên — dùng Sửa thay vì xoá |
| TC26.4 | Xoá hoá đơn đã gửi chưa ai trả | Xoá được, người đang nợ được báo |
| TC26.1 | Thành viên thường xoá | 403 |
|---|---|---|
| TC26.2 | Admin xoá | Hoá đơn và ảnh bị xoá |

### UC27 · Trang chủ: cần trả / sẽ nhận
| TC27.1 | Tổng cần trả, sẽ nhận, khoản cần hoàn | Đúng số theo các khoản đang mở |
|---|---|---|

### UC28 · Thông báo
| TC28.1 | Danh sách thông báo | Mới nhất trước, có số chưa đọc |
|---|---|---|
| TC28.2 | Đánh dấu một / tất cả đã đọc | Số chưa đọc giảm về 0 |

### UC36 · Cập nhật trực tiếp: ai đã trả, xác nhận "Đã nhận"
Không cần tải lại trang. Khi đang mở app, mỗi máy hỏi `GET /api/live` **2 giây một lần** (tab ẩn thì ngừng, mở lại hỏi ngay). API chỉ trả một dấu `stamp` và 3 thông báo mới nhất. `stamp` đổi khi có ai báo trả / được duyệt / bị từ chối / hoàn tiền / admin xử lý trong hoá đơn mình xem được, khi hoá đơn được gửi / sửa / xong / xoá, hoặc khi mình có thông báo mới. Lúc đó máy tải lại trang chủ, hoá đơn, phòng, lịch sử, thông báo.
- **Người nợ báo đã trả** → máy người trả quán bật thông báo (bấm vào là mở hoá đơn), dòng của người đó nháy vàng và hiện nút "Đã nhận". Người cùng phòng đang xem hoá đơn thấy "Chờ duyệt" ngay.
- **Người trả quán bấm "Đã nhận"** → máy người nợ bật thông báo xác nhận. Nếu đang mở hoá đơn thì thẻ "Phần của bạn" chuyển sang "Xong rồi!" kèm pháo giấy. Ở trang chủ, khoản đó biến khỏi "Bạn cần trả".
- Danh sách "Mọi người" của hoá đơn đang thu có chấm xanh **Trực tiếp**. Mất mạng thì chấm chuyển đỏ "Mất kết nối, đang thử lại…".

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC36.1 | Không có gì mới / chưa đăng nhập | `stamp` giữ nguyên / 401 |
| TC36.2 | Người nợ báo đã trả | Người trả quán: `stamp` đổi + thông báo mới. Người cùng phòng: `stamp` đổi, không có thông báo. Phòng khác: không đổi |
| TC36.3 | Người trả quán bấm "Đã nhận" | Người nợ: `stamp` đổi + thông báo "đã nhận"; khoản Đã trả, hoá đơn Đã xong |
| TC36.4 | Người trả quán bấm "Chưa nhận được" | Người nợ: `stamp` đổi + thông báo |
| TC36.5 | Hoá đơn nháp / gửi hoá đơn | Nháp: người khác không đổi. Gửi: cả phòng đổi |

### UC29 · Admin quản lý thành viên
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC29.1 | Khoá tài khoản | Phiên đang mở bị đăng xuất, không đăng nhập được |
| TC29.2 | Mở khoá | Đăng nhập lại được |
| TC29.3 | Cho làm admin / bỏ admin | Quyền đổi theo |
| TC29.4 | Tự khoá / tự bỏ admin chính mình | 400 |
| TC29.5 | Đặt lại mật khẩu | Mật khẩu tạm dùng được, phiên cũ mất; phải đổi mật khẩu trước khi dùng tiếp (403 `MUST_CHANGE_PASSWORD`) |
| TC29.6 | Thành viên thường gọi API admin | 403 |

### UC30 · Cài đặt AI
**Luật**: key **Gemini** (Google AI Studio) dùng trước; hết lượt hoặc lỗi hết mới sang key **OpenRouter** (model miễn phí `:free`, đọc được ảnh). Màn Cài đặt AI có thẻ "Lấy key miễn phí ở đâu?" kèm link và các bước cho cả hai nơi.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC30.1 | Thêm key | Key được che, không trả lại key gốc |
| TC30.2 | Key quá ngắn / ký tự lạ | 400 |
| TC30.3 | Kiểm tra key tốt | Báo dùng được |
| TC30.4 | Kiểm tra key sai | Báo key không hợp lệ, key tạm nghỉ |
| TC30.5 | Key đầu hết lượt khi quét | Key đó tự nghỉ, app dùng key kế tiếp, quét vẫn thành công |
| TC30.6 | Sắp xếp thứ tự key | Thứ tự mới được lưu |
| TC30.7 | Đổi model hợp lệ / sai định dạng | Lưu / 400 |
| TC30.8 | Xoá key | Không còn trong danh sách |
| TC30.9 | Không còn key nào | Quét báo "Chưa có key AI" nhưng vẫn tạo nháp |
| TC30.10 | Thêm key OpenRouter (`sk-or-v1-…`) | Xếp sau key Gemini dù thêm trước, key được che; dán key sai loại → 400 |
| TC30.11 | Kiểm tra key OpenRouter | Tốt → dùng được; sai → không hợp lệ + tạm nghỉ; tài khoản chưa cho dùng model miễn phí → chỉ link openrouter.ai/settings/privacy |
| TC30.12 | Mọi key Gemini hết lượt khi quét đơn | App chuyển sang OpenRouter (gửi ảnh, nhận dần từng món), đọc đủ món kể cả khi model bọc JSON trong ```json |
| TC30.13 | Key Gemini sai khi đọc hoá đơn xe | Đọc bằng OpenRouter, ra đúng tên + số tiền |
| TC30.14 | OpenRouter hết lượt trong ngày | Key nghỉ tới 0h UTC (7:00 sáng VN); hết key thì báo nhập tay, vẫn tạo nháp |
| TC30.15 | Model OpenRouter không đọc được ảnh / tên sai định dạng | Báo đổi model, key không bị nghỉ / 400 |
| TC30.16 | Model Gemini quá tải (503 "high demand") | Không ghi lỗi lên key, không thử tiếp các key Gemini khác (cùng model), chuyển sang OpenRouter |
| TC30.18 | Gemini chậm (chưa trả lời sau 40 giây — hàng chờ Google kẹt) | Bỏ, chuyển ngay sang OpenRouter; key Gemini không bị ghi lỗi (chạy test với `AI_FIRST_TOKEN_TIMEOUT_MS=1500`) |
| TC30.17 | Model Gemini quá tải, không có key OpenRouter | Báo "đang quá tải bên Google (không phải lỗi key)", gợi ý đổi model; vẫn tạo nháp |

---

### UC34 · Lưu ảnh (Cloudinary) và tự xoá sau 25 ngày
**Luật**: có `CLOUDINARY_URL` thì mọi ảnh (ảnh hoá đơn, ảnh hoá đơn xe, ảnh bill chuyển khoản, ảnh admin đính kèm) lưu lên Cloudinary ở chế độ **authenticated** (không mở được bằng link trần; app tải qua API có ký rồi mới trả cho người có quyền). Không có thì lưu trong `storage/` trên máy. Ảnh quá **25 ngày** tự xoá (hằng số `IMAGE_KEEP_DAYS` trong `src/lib/constants.ts`) (chạy mỗi giờ + khi mở hoá đơn); hoá đơn, chuyến xe, tiền, lịch sử trả vẫn giữ nguyên, app hiện "Ảnh đã tự xoá sau 25 ngày".

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC34.1 | Quét hoá đơn, chụp hoá đơn xe, báo chuyển khoản kèm ảnh | Cả 3 ảnh lên Cloudinary chế độ authenticated (`tcssp/bills`, `tcssp/proofs`), app vẫn mở xem được |
| TC34.2 | Ảnh 26 ngày (và ảnh 24 ngày) | Ảnh quá hạn bị xoá trên Cloudinary, mở ảnh → 404, hoá đơn báo đã xoá ảnh; chuyến xe, số tiền, lịch sử còn nguyên; ảnh 24 ngày không bị đụng |
| TC34.3 | Xoá hoá đơn nháp | Ảnh trên Cloudinary bị xoá theo |

---

### UC35 · Việc định kỳ qua `/api/cron` (Vercel Cron / cron-job.org)
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC35.1 | Gọi `/api/cron` không có / sai `Authorization: Bearer <CRON_SECRET>` | 401; đúng mã → tự duyệt khoản quá 2 ngày + xoá ảnh quá hạn, trả số lượng đã xử lý |

Chạy test này: đặt `CRON_SECRET` giống nhau cho **cả** app lẫn lệnh test. Hướng dẫn đưa app lên Vercel: `docs/deploy-vercel.md`.

---

## F. Khác

### UC31 · Lịch sử
| TC31.1 | Mở Lịch sử | Có hoạt động theo ngày, lọc được theo người |
|---|---|---|

### UC37 · Lịch sử uống (mục "Đã uống" trong Lịch sử)
Mỗi ngày (theo ngày trên hoá đơn) ai uống / ăn món gì, mấy phần, phần tiền bao nhiêu — lấy từ hoá đơn đã gửi mà người xem thấy được. "Ai uống món nào" là người được chọn cho món đó lúc chia; món không chọn ai là **món chung** (chia đều). Dùng chung bộ lọc người / ngày của màn Lịch sử, mỗi trang 7 ngày. Chọn một người thì có thẻ tổng kết: số ngày, số phần, tổng tiền, 3 món hay uống nhất.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC37.1 | Xem mọi người | Ngày mới trước; mỗi hoá đơn có từng người: món + số phần + phần tiền; món chung ghi riêng |
| TC37.2 | Chọn một người | Chỉ hoá đơn có phần của người đó, chỉ dòng của người đó |
| TC37.3 | Tổng kết một người | Số ngày, số phần, tổng tiền đúng; món trùng tên (khác hoa/thường) gộp làm một |
| TC37.4 | Xem cũ hơn / ngày sai | `before` bỏ ngày đó trở về sau; ngày sai → 400 |
| TC37.5 | Người ngoài phòng | Không thấy hoá đơn; xem tổng kết người khác → 404 |

### UC32 · Vòng quay ý kiến (theo phòng)
Một vòng quay chung cho cả phòng (admin chọn phòng). Ai trong phòng cũng nhập ý kiến; mỗi ý kiến hiện kèm "Họ tên (biệt danh)" người nhập. Máy chủ chọn ý kiến trúng, mọi máy đang mở trang quay tới đúng ô đó. Trình duyệt hỏi máy chủ mỗi 1,5 giây nên ý kiến / lần quay của người khác hiện gần như ngay. Lịch sử ghi lần 1, lần 2… của vòng hôm nay và vài vòng trước. Sang ngày mới (giờ VN) hoặc có người bấm "Vòng mới" thì vòng cũ chuyển thành vòng trước. Giới hạn: 24 ý kiến mỗi vòng, 5 ý kiến mỗi người. Sau mỗi lần quay phải chờ 6 giây mới quay tiếp được, để máy khác kịp xem hết vòng quay. Phép tính góc quay có test logic: ô dừng dưới kim đúng là ô máy chủ chọn, luôn quay ít nhất 5 vòng.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC32.1 | Một người thêm ý kiến | Người khác trong phòng thấy ngay, kèm họ tên + biệt danh |
| TC32.2 | Quay khi dưới 2 ý kiến; ý kiến rỗng / quá 40 ký tự | 400 |
| TC32.3 | Quay hai lần liền | Lần 1, lần 2; người khác bấm khi vòng đang quay → 409 `WHEEL_BUSY` |
| TC32.4 | Một người thêm trùng ý kiến của chính mình | 409; người khác cùng ý kiến vẫn thêm được |
| TC32.5 | Thêm ý kiến thứ 6 | 400 `WHEEL_MY_LIMIT` |
| TC32.6 | Bỏ ý kiến của người khác | 403 (người nhập hoặc admin mới bỏ được); lịch sử vẫn giữ ý kiến đã trúng |
| TC32.7 | Người ngoài phòng xem / thêm | 404 |
| TC32.8 | Vòng mới | Hết ý kiến trên vòng, các lần quay sang "vòng trước", vòng sau đếm lại từ lần 1 |
| TC32.9 | Vòng của hôm qua | Tự thành vòng trước |
| TC32.10 | Hai người thêm / quay cùng lúc | Chỉ một vòng, chỉ một lần quay |

### UC38 · Lịch uống (`/calendar`)
Lịch theo tháng kiểu "Kỷ niệm": mỗi tháng một khung 7 cột (thứ Hai đầu tuần). Ngày không uống là **chấm**. Ngày có uống là **ô vuông bo góc chứa icon món**: 1–2 món thì hiện đủ, **từ 3 món trở lên thì 1 icon + "+N"** (N = số món còn lại). Món xếp theo số phần, nhiều nhất trước. Ngày có hoá đơn mà không ghi món thì vẽ theo tên quán. Hôm nay chưa có gì thì hiện ô **"+"** để chụp hoá đơn; các ngày sau hôm nay để trống. Bấm một ô sẽ mở bảng các hoá đơn hôm đó (ai uống gì + phần tiền), có nút "Xem trong Lịch sử".
Mặc định là **của tôi**; hàng chọn người đổi được sang người khác hoặc "Mọi người" (admin mặc định "Mọi người"). Một người thì gồm món của họ + món chung của hoá đơn họ có phần; "Mọi người" thì gồm mọi món cả nhóm gọi. Mỗi trang 3 tháng tính lùi. Tháng đầu trang luôn hiện, kể cả khi trống; các tháng trống khác bị bỏ. "Xem các tháng trước" nhảy tới tháng gần nhất còn hoá đơn. Lấy ngày theo ngày trên hoá đơn, chỉ tính hoá đơn đã gửi mà người xem thấy được. Trên điện thoại vào từ nút ở đầu Trang chủ và mục Tôi; trên máy tính có ở menu trên.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC38.1 | Xem mọi người | Mỗi ngày đủ món cả nhóm, món trùng tên gộp lại, nhiều phần nhất trước; tháng trống (không phải tháng đầu) bị bỏ |
| TC38.2 | Chọn một người | Món của họ + món chung; chia đều không chọn món thì món của hoá đơn tính là món chung |
| TC38.3 | Trang sau | Tháng đầu trang trống vẫn hiện; `nextMonth` = tháng cũ hơn gần nhất có hoá đơn, hết thì null |
| TC38.4 | Tháng sai / người ngoài phòng | `month=2025-13` → 400; người ngoài phòng chỉ thấy tháng trống |
| TC38.5 | Ô ngày (test logic) | 1–2 món hiện đủ; 3 món → 1 icon + "+2"; 5 món → 1 icon + "+4"; lưới tháng bắt đầu thứ Hai |

### UC39 · Thống kê (`/stats`)
Xem theo **tháng** hoặc **năm** (nút Tháng / Năm + ‹ ›, không tiến quá tháng / năm hiện tại), theo ngày trên hoá đơn, chỉ tính hoá đơn đã gửi mà người xem thấy được. Mặc định là số **của tôi**; chọn "Mọi người" để xem cả nhóm.
- **Số tổng**: đã tiêu (một người = phần tiền của họ; cả nhóm = tổng các hoá đơn, đều gồm tiền xe), so với kỳ trước (tăng / giảm %), số ngày uống, số ly / phần (một người thì chỉ tính món có chọn họ), trung bình mỗi ngày.
- **Biểu đồ cột tiền theo tháng**: xem tháng thì gồm tháng đó + 5 tháng trước, cột tháng đang xem đậm; xem năm thì gồm 12 tháng của năm. Rê chuột / chạm vào cột để xem số, bấm cột để chuyển sang tháng đó.
- **Món hay gọi** (top 5 theo số phần) và **quán hay đặt** (top 5 theo số lần, tên quán gộp hoa / thường).
- **Bảng xếp hạng cả nhóm** (không phụ thuộc người đang chọn, top 5): uống nhiều (số phần, bằng nhau thì xét tiền), trả quán nhiều (tổng tiền các hoá đơn đã trả quán trước), trả nợ nhanh (trung bình từ lúc gửi hoá đơn đến lần báo trả / nhận tiền mặt đầu tiên).

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC39.1 | Một người theo tháng | Tiền, số ngày, số hoá đơn, số phần, trung bình mỗi ngày đúng; tiền tháng trước đúng; biểu đồ 6 tháng |
| TC39.2 | Cả nhóm | Tổng các hoá đơn; món hay gọi gộp trùng tên; quán "Phúc Long" và "phúc long " tính là một |
| TC39.3 | Theo năm | Biểu đồ 12 tháng của năm, tổng cả năm |
| TC39.4 | Bảng xếp hạng | Đúng thứ tự cả 3 bảng; người báo trả trước đứng trên ở bảng trả nợ nhanh |
| TC39.5 | Kỳ sai / thiếu kỳ / người ngoài phòng | 400; xem số của người ngoài phòng → 404; người ngoài phòng không thấy số của phòng |

### UC40 · Phòng có loại, thành viên tự tạo phòng (phí mở phòng)
Mỗi phòng thuộc một loại: **Chia tiền hoá đơn** (BILL) hoặc **Bốc thăm** (DRAW). Mỗi người ở tối đa **một phòng mỗi loại** (1 chia tiền + 1 bốc thăm); admin không ở phòng nào. Thành viên tự tạo phòng ở tab Nhóm (loại, tên, mã). Admin đặt **phí mở phòng** (Nhóm › Phí mở phòng; **mặc định 30.000đ**, 0 = miễn phí) và **tài khoản nhận phí** (mặc định BIDV 5180783890, admin bấm "Đổi" để sửa ngân hàng / số TK / tên chủ TK). Câu chữ quy phí ra ly trà sữa ("chưa tới một ly trà sữa", "mời người làm app một ly trà sữa nhé"). Có phí thì phòng **chờ duyệt**: người tạo quét mã VietQR, bấm "Tôi đã chuyển"; admin bấm "Đã nhận, mở phòng". Phòng chờ duyệt: chưa ai vào bằng mã được, chưa chơi / chưa tạo hoá đơn được, người tạo vẫn soạn bộ bài được. Phòng bốc thăm không tạo hoá đơn được.

Thanh tab dưới (điện thoại) theo phòng mình ở: chỉ chia tiền → Trang chủ · Hoá đơn · chụp · Nhóm · Tôi; chỉ bốc thăm → Trang chủ · Bốc bài · Nhóm · Tôi; cả hai → Trang chủ · Bốc bài · chụp · Nhóm · Tôi (Hoá đơn vào từ Trang chủ). Trang chủ có ảnh nền bàn trà: ly trà (chia tiền), mỗi người một lá bài (bốc thăm), hoặc cả hai.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC40.1 | Phí 0, thành viên tạo phòng bốc thăm | Mở ngay, người tạo ở trong phòng, vẫn giữ phòng chia tiền |
| TC40.2 | Tạo / vào thêm phòng bốc thăm thứ hai | 400 `ALREADY_IN_ROOM` |
| TC40.3 | Có phí | Phòng chờ duyệt; vào bằng mã → 400; bắt đầu ván → 400 `ROOM_PENDING`; người khác xem phí → 403; báo đã chuyển → admin thấy trong danh sách chờ; thành viên duyệt → 403; admin duyệt → vào bằng mã được |
| TC40.4 | Tạo hoá đơn trong phòng bốc thăm | 400 `ROOM_NOT_BILL` |
| TC40.5 | Phí / tài khoản mặc định, admin đổi tài khoản | Chưa đặt → 30.000đ, BIDV 5180783890; ngân hàng sai → 400; thành viên đổi → 403; admin đổi → tên chủ TK viết hoa không dấu |

### UC41 · Bộ bài (cả phòng cùng soạn)
Mỗi lá một dòng nội dung (tối đa 200 ký tự, 200 lá). **Ai trong phòng cũng thêm lá được** trong một khung "Thêm lá bài": **tự gõ** (Enter xuống lá mới, dán nhiều dòng thì mỗi dòng một lá) hoặc **AI viết** theo chủ đề (dùng key Gemini / OpenRouter trong Cài đặt AI). Mọi lá nằm chung một danh sách, sửa thẳng trong ô và tick lá muốn thêm. Lá trống / trùng / na ná lá đã có (không phân biệt hoa thường, dấu câu; ≥ 75% số từ giống nhau) bị đánh dấu và không thêm. AI viết lá khác hẳn các lá đã có trong bộ, các lá đang soạn và **các lá AI đã gợi ý cho bất kỳ ai trong phòng trong 24 giờ qua** — mỗi người nhận lá khác nhau, hai người bấm cùng lúc cũng vậy ("Viết 20 lá" mỗi lần — chia 2 lượt gọi AI song song 10 + 10 lá, mỗi lượt một kiểu lá; thử lần lượt `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → model chính (mỗi lần tối đa 10 giây; đổi bằng biến CARD_AI_MODELS), rồi mới tới OpenRouter, Gemini suy nghĩ ít nhất — đo thật 01/12/2026: 2,1 giây cho 28 lá, bấm lại là "Viết thêm 20 lá khác"). Màn Bộ bài tự cập nhật mỗi 3 giây: lá người khác vừa thêm hiện ngay. Mỗi lá ghi ai thêm; **người thêm sửa / xoá lá của mình, chủ phòng (và admin) sửa được mọi lá**.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC41.1 | Thêm nhiều lá | Lá trống, trùng bỏ qua; trả số lá thêm / bỏ qua |
| TC41.2 | Thành viên thường / người ngoài | Thành viên thêm được lá; sửa / xoá lá người khác → 403, lá mình → được; chủ phòng xoá được lá thành viên; người ngoài → 404 |
| TC41.3 | Sửa, xoá một lá | Nội dung chuẩn hoá khoảng trắng; sửa thành lá trùng → 400 `CARD_DUPLICATE`; xoá xong bớt một lá |
| TC41.4 | AI viết | Bỏ số đầu dòng, lá trùng / na ná bộ, lá đang soạn (`exclude`), lá đã gợi ý cho người khác trong phòng và trùng nhau; chưa thêm vào bộ; hết ý mới → 400 `AI_EMPTY`; thành viên thường nhờ được, người ngoài → 404 |
| TC41.5 | AI viết khi Gemini chậm | Có key OpenRouter dự phòng: Gemini chưa trả lời sau 25 giây → chuyển ngay sang OpenRouter (tối đa 30 giây), vẫn ra lá (không có key dự phòng thì chờ Gemini tới 50 giây); chủ đề có phạt rượu vẫn viết (chỉ phạt nhẹ, xen thử thách không cần uống) |
| TC41.7 | Chủ đề có rượu bia | Mỗi lá: "<thử thách> — không làm được: uống N chén" (N 1–3); lọc trùng so phần thử thách, bỏ phần phạt |
| TC41.6 | Model không nhận mức suy nghĩ ít (MINIMAL) | Tự hỏi lại kiểu thường, vẫn ra lá; key không bị ghi lỗi |

### UC42 · Bốc thăm theo lượt (6 người, 6 máy)
Bắt đầu ván: bộ bài trộn ngẫu nhiên, người bấm đi trước rồi tới mọi người theo thứ tự vào phòng. Tới lượt ai thì máy người đó **chạm vào lá bài để bốc**; bốc xong **lượt tự chuyển**, người kế được báo. Lá vừa bốc lật ra trên mọi máy, chân lá ghi **người đã thêm lá đó** (avatar + "Minh thêm lá này", lưu lúc bốc nên lá bị xoá sau vẫn còn tên); phải chờ **4 giây** (DRAW_REVEAL_MS) mới bốc tiếp được để cả bàn kịp xem. Người tới lượt bấm **Xáo bài** được (trộn lại các lá còn lại, mọi máy chạy hiệu ứng xáo). Hết lá thì xong ván. Chủ phòng / admin / người bắt đầu ván kết thúc ván sớm được. **Lịch sử bốc** (trang riêng, nút "Lịch sử"): theo người hoặc theo lượt, chọn ván cũ, ai trong phòng cũng xem. Màn bốc hỏi máy chủ mỗi 1,5 giây.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC42.1 | Bắt đầu ván | Người bấm đi trước; người khác bốc → 403; bắt đầu lần nữa → 409 `DRAW_IN_PROGRESS` |
| TC42.2 | Bốc | Lượt tự chuyển, người kế có thông báo; lá vừa bốc kèm người thêm lá (máy khác cũng thấy); bốc tiếp ngay → 409 `DRAW_BUSY` |
| TC42.3 | Xáo, bốc lá cuối | Chỉ người tới lượt xáo; xáo không đổi số lá; bốc lá cuối → ván xong |
| TC42.4 | Lịch sử | Theo lượt mới trước; theo người đúng thứ tự lượt; người ngoài → 404 |
| TC42.5 | Kết thúc ván sớm | Chỉ chủ phòng / người bắt đầu ván |

### UC43 · Chủ phòng
Mỗi phòng một **chủ phòng**. Thành viên tự tạo phòng là chủ phòng; phòng admin tạo chưa có chủ phòng cho tới khi admin phong. Chủ phòng (và admin) **mời người ra khỏi phòng** (nút ⋯ cạnh tên trong mục "Ai ở trong phòng"); người bị mời ra có thông báo, vẫn xem được hoá đơn cũ mình tham gia. Phòng bốc thăm đang có ván: người bị mời ra được bỏ khỏi thứ tự lượt, đang tới lượt họ thì chuyển cho người kế (có thông báo), số lá đã bốc giữ nguyên, lá họ đã bốc vẫn ở lịch sử. **Admin phong** một người đang ở trong phòng làm chủ phòng (chủ cũ thành thành viên thường; cả hai có thông báo). Chủ phòng bốc thăm sửa được mọi lá và kết thúc ván. Admin bỏ chủ phòng ra khỏi phòng → phòng chưa có chủ phòng.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC43.1 | Người tự tạo phòng | Là chủ phòng; mọi người thấy nhãn "Chủ phòng" |
| TC43.2 | Mời người đang tới lượt ra giữa ván | Lượt chuyển người kế (có thông báo), số lá đã bốc giữ nguyên; người bị mời có thông báo, không vào phòng được nữa |
| TC43.3 | Không đủ quyền | Thành viên thường → 403; tự mời mình → 400 `KICK_SELF`; người đã ra → 404 |
| TC43.4 | Admin phong chủ phòng | Không phải admin → 403; người ngoài phòng → 400 `NOT_MEMBER`; quyền chuyển sang người mới; mời chủ cũ ra thì lá họ đã bốc vẫn ở lịch sử |
| TC43.5 | Admin bỏ chủ phòng khỏi phòng | Phòng chưa có chủ phòng |

### UC44 · Nhắc người còn nợ
Trang chủ › "Chờ người khác trả bạn": mỗi người còn khoản chưa báo chuyển có nút **Nhắc**. Bấm → người đó nhận thông báo "Minh nhắc bạn trả 60.500đ (Phúc Long) — vào Trang chủ bấm Thanh toán là xong". Mỗi người tối đa **1 lần / 12 giờ** (REMIND_COOLDOWN_HOURS); trong lúc chờ hiện "Đã nhắc lúc …". Khoản đã báo chuyển không nhắc.

| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC44.1 | Nhắc | Người nợ có thông báo; nhắc lại ngay → 409 `REMIND_TOO_SOON`; quá 12 giờ nhắc lại được |
| TC44.2 | Không có gì để nhắc | Không ai nợ mình → 400 `NOTHING_TO_REMIND`; tự nhắc mình → 400 |

### UC33 · Bảo mật chung
| Mã | Trường hợp | Kết quả đúng |
|---|---|---|
| TC33.1 | Gọi API khi chưa đăng nhập | 401 |
| TC33.2 | Gửi yêu cầu POST từ trang web khác (Origin lạ) | 403 |
| TC33.3 | Người ngoài phòng xem hoá đơn đã gửi | 404 |
| TC33.4 | Người ngoài phòng xem ảnh hoá đơn | 404 |

---

## Chạy test

**Test logic** (không cần database): `npm test`.

**Test đầu-cuối** (`npm run test:e2e`) gọi API của app đang chạy, dùng một database **riêng để test**. Để không đụng dữ liệu thật, test từ chối chạy nếu tên database không chứa chữ `test`.

1. Tạo database test (PostgreSQL, vd Postgres.app trên máy), chạy migration và seed:
   ```bash
   export T="postgresql://TEN_MAC@localhost:5432/tra_chieu_test"
   DATABASE_URL=$T npx tsx scripts/create-db.ts
   DATABASE_URL=$T DIRECT_URL=$T npx prisma migrate deploy
   DATABASE_URL=$T npx tsx prisma/seed.ts
   ```
2. Build và chạy app trỏ vào database test, AI trỏ sang Gemini giả (test tự bật Gemini giả ở cổng 3199):
   ```bash
   npm run build
   DATABASE_URL=$T DIRECT_URL=$T JWT_SECRET="bat-ky-chuoi-dai" CRON_SECRET="ma-cron-test" \
   GOOGLE_GEMINI_BASE_URL="http://127.0.0.1:3199" OPENROUTER_BASE_URL="http://127.0.0.1:3199/api/v1" npx next start -p 3130
   ```
   Muốn chạy cả test ảnh Cloudinary (UC34): thêm `CLOUDINARY_URL="cloudinary://e2ekey:e2e-cloud-secret@tcssp-e2e" CLOUDINARY_API_BASE="http://127.0.0.1:3199"` vào **cả** lệnh chạy app lẫn lệnh chạy test (Cloudinary giả nằm cùng server Gemini giả). Không đặt thì 3 test này tự bỏ qua.
3. Ở cửa sổ khác:
   ```bash
   E2E_BASE_URL="http://127.0.0.1:3130" CRON_SECRET="ma-cron-test" \
   E2E_DATABASE_URL=$T npm run test:e2e
   ```
