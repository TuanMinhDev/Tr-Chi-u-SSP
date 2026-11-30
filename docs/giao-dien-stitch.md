# Trà Chiều SSP — nội dung giao diện để vẽ trên Stitch

Cách dùng:
1. Dán **Phần A (Bối cảnh chung)** vào prompt đầu tiên. Các prompt sau nhắc "giữ nguyên phong cách đã có".
2. Mỗi lần dán **một màn** ở Phần B (Stitch vẽ từng màn chuẩn hơn là vẽ cả app một lúc).
3. Chữ trong ngoặc kép "..." là **chữ thật trên giao diện**, giữ nguyên tiếng Việt có dấu.
4. Dữ liệu mẫu dùng chung một nhóm người để các màn khớp nhau.

---

## PHẦN A — BỐI CẢNH CHUNG (dán đầu tiên)

**App:** Trà Chiều SSP — web app trên điện thoại (PWA) giúp một nhóm đồng nghiệp chia tiền khi gọi trà sữa / đồ uống buổi chiều.
Một người trả quán (thường là đặt GrabFood), chụp màn hình đơn → AI đọc từng dòng "ai · món gì · bao nhiêu tiền" →
chọn ai uống gì → app tính mỗi người trả bao nhiêu → mỗi người quét mã VietQR để chuyển khoản → người trả quán bấm "Đã nhận".

**Khẩu hiệu:** "Chụp hoá đơn · Chia tiền · Quét QR là xong"

**Người dùng:** nhân viên văn phòng Việt Nam, dùng điện thoại là chính, quen Zalo, Grab, app ngân hàng. Giọng văn thân mật, ngắn, vui
("Trà chiều nay ai trả nhỉ?", "Không ai nợ ai — sạch sẽ!").

**Thiết bị:** mobile-first, khung iPhone 390 × 844. Có bản máy tính (xem cuối tài liệu).

**Phong cách:** ấm áp, sạch, thân thiện như quán trà sữa; nhiều khoảng trắng; không rườm rà, không dùng ảnh minh hoạ lớn.

**Màu sắc**
- Màu chính (nâu trà sữa): `#B0561B`; đậm `#7B3A0F` (tiêu đề, logo chữ); nhạt `#FDF3EC` và `#F8E2D3` (nền thẻ gợi ý, thông báo chưa đọc).
- Nền app: kem ấm `#FAF6F1`. Thẻ: trắng `#FFFFFF`, viền mảnh `#EFE5DC`, không đổ bóng đậm.
- Số tiền: **phải trả** đỏ `#E03131` · **sẽ nhận** xanh ngọc `#099268` · **hoàn lại** xanh dương `#1971C2`.
- Nhãn trạng thái (badge nền nhạt, chữ đậm cùng tông):
  - Khoản tiền: "Chưa trả" đỏ · "Chờ duyệt" vàng `#F08C00` · "Mâu thuẫn" tím `#9C36B5` · "Cần hoàn" xanh dương · "Đã trả" xanh ngọc
  - Hoá đơn: "Nháp" xám · "Đang thu" cam `#E8590C` · "Đã xong" xanh ngọc

**Chữ:** font Be Vietnam Pro. Tiêu đề đậm 700–800. Số tiền dùng chữ số đều nhau (tabular), đậm 800, ví dụ "45.000đ".
Ngày dạng "27/11/2026", giờ dạng "15:30 · 27/11".

**Hình khối**
- Nút: bo tròn hoàn toàn (pill). Nút chính nền nâu chữ trắng; nút phụ nền trắng viền xám.
- Thẻ: bo góc 16px, viền mảnh. Sheet trượt từ dưới lên: bo góc trên 16px.
- Avatar: hình tròn, hiện chữ cái đầu của tên, mỗi người một màu pastel.
- Chip chọn người ("MemberPill"): viên thuốc chứa tên; chưa chọn = viền xám; đã chọn = nền nâu nhạt, viền nâu, có dấu ✓.
- Icon nét mảnh kiểu Tabler Icons.

**Thanh tab dưới (mọi màn trong app, trừ màn đăng nhập và màn chụp / chia hoá đơn)**
Nền trắng mờ (blur), viền trên mảnh. 5 ô: "Trang chủ" (nhà) · "Phòng" (nhóm người) · **nút tròn nổi ở giữa** to 58px,
gradient nâu, icon máy ảnh trắng, nhô lên trên thanh · "Thông báo" (chuông, có chấm đỏ số chưa đọc, ví dụ "3") · "Tôi" (người).
Tab đang mở: icon và chữ màu nâu, đậm.

**Đầu trang (PageHeader):** nút quay lại "<" (nếu có) · tiêu đề to đậm · dòng phụ xám nhỏ bên dưới · nút icon tròn bên phải.

**Hiệu ứng (để ghi chú, không bắt buộc vẽ):** thẻ hiện lần lượt từ dưới lên; số tiền chạy số; bắn pháo giấy khi gửi hoá đơn xong;
vạch quét chạy dọc ảnh khi AI đang đọc.

**Dữ liệu mẫu dùng chung**
- Tôi: **Minh** (Hồ Văn Minh), SĐT 0912 345 678, MB Bank 0912345678.
- Phòng: **"Phòng Kỹ thuật"** (7 thành viên: Minh, Lan, Hùng, Thảo, Vy, Long, Dũng) và "Hội trà sữa tầng 3" (12 thành viên).
- Hoá đơn 1: **"Trà Sữa Nhà Mây"**, 27/11/2026, tổng 285.000đ, **Lan trả quán**, 5 người.
- Hoá đơn 2: **"Đơn nhóm Grab chiều thứ 2"**, 25/11/2026, tổng 243.000đ, Hùng trả quán (đơn hàng nhóm GrabFood).
- Nội dung chuyển khoản mẫu: "TCSSP HD12 MINH".

---

## PHẦN B — TỪNG MÀN

### 1. Đăng nhập
Nền kem, nội dung ở giữa màn, rộng tối đa 400px.
- Trên: logo vuông bo góc 64px (cốc trà sữa màu nâu), tên app "Trà Chiều SSP" (to, nâu đậm), dòng xám "Chụp hoá đơn · Chia tiền · Quét QR là xong".
- Thẻ trắng bo 24px, đổ bóng nhẹ:
  - Tiêu đề "Đăng nhập"
  - Ô "Số điện thoại" (icon điện thoại, gợi ý "0912 345 678")
  - Ô "Mật khẩu" (icon ổ khoá, có nút hiện/ẩn)
  - Nút chính to, full chiều ngang: "Đăng nhập"
  - Dòng giữa: "Chưa có tài khoản? **Đăng ký**" (chữ Đăng ký là link nâu)

### 2. Đăng ký
Cùng khung với màn Đăng nhập (logo + thẻ trắng), thẻ dài hơn, cuộn được.
- Tiêu đề "Đăng ký", dòng phụ "Thông tin để mọi người chuyển tiền cho bạn khi bạn trả hoá đơn"
- Các ô lần lượt:
  - "Họ và tên" — gợi ý "Nguyễn Thị Lan"
  - "Biệt danh" — gợi ý "Lan béo", chú thích nhỏ "Tên mọi người thấy trong app"
  - "Số điện thoại" — "0912 345 678", chú thích "Dùng để đăng nhập"
  - "Ngân hàng nhận tiền" — ô chọn có tìm kiếm, icon ngân hàng, "Chọn ngân hàng"
  - "Số tài khoản nhận tiền"
  - "Mật khẩu" — chú thích "Tối thiểu 6 ký tự"
  - "Nhập lại mật khẩu"
- Nút "Tạo tài khoản"
- "Đã có tài khoản? **Đăng nhập**"

### 3. Đặt mật khẩu lần đầu (tài khoản admin tạo sẵn)
Cùng khung màn Đăng nhập.
- Tiêu đề "Đặt mật khẩu của bạn", dòng phụ "Lần đầu đăng nhập — đổi mật khẩu tạm admin đưa cho bạn"
- Hộp thông tin nền nâu nhạt, icon khiên: "Đổi xong vào mục Tôi để kiểm tra tài khoản ngân hàng nhận tiền."
- Ô "Số điện thoại của bạn" — chú thích "Lần sau đăng nhập bằng số này"
- Ô "Mật khẩu tạm", "Mật khẩu mới" (chú thích "Tối thiểu 6 ký tự"), "Nhập lại mật khẩu mới"
- Nút "Lưu mật khẩu"

### 4. Trang chủ ⭐ (màn quan trọng nhất)
Có thanh tab dưới, tab "Trang chủ" đang chọn.
- Đầu trang: "Chào Minh 👋", dòng phụ "Trà chiều nay ai trả nhỉ?"
- **Thẻ số dư lớn**: bo 24px, nền gradient nâu trà (từ nâu sáng sang nâu đậm), chữ trắng, đổ bóng nâu mềm. Chia 2 cột:
  - Trái: icon mũi tên chéo lên + "Bạn cần trả" · số to **"101.000đ"** · "2 khoản"
  - Phải: icon mũi tên chéo xuống + "Bạn sẽ nhận" · số to **"112.000đ"** · "2 khoản"
- Nút to full chiều ngang, icon máy ảnh: "Chụp hoá đơn mới"
- Mục **"Bạn cần trả"** — mỗi khoản là một thẻ:
  - Avatar "L" · "Trả Lan" · dòng xám "Trà Sữa Nhà Mây · 27/11/2026" · bên phải số đỏ **"56.000đ"**
  - Hàng dưới: badge "Chưa trả" (đỏ) · nút nhỏ có icon QR "Quét QR trả"
  - Thẻ thứ 2: "Trả Hùng" · "Đơn nhóm Grab chiều thứ 2 · 25/11/2026" · "45.000đ" · badge "Chờ duyệt" (vàng) · nút chữ "Xem hoá đơn"
- Mục **"Chờ người khác trả bạn"**:
  - Avatar "T" · "Thảo" · "Cà phê Gió · 26/11/2026" · số xanh ngọc **"61.000đ"** · dòng cam nhỏ dưới số "báo chuyển 60.000đ"
  - Hàng dưới: badge "Chờ duyệt" · nút chữ "Xem bill CK" · nút xanh ngọc đặc có dấu ✓ "Đã nhận"
  - Thẻ thứ 2: "Vy" · "51.000đ" · badge "Chưa trả" · nút xanh ngọc nhạt "Đã nhận"
- (Tuỳ chọn) Mục "Cần hoàn lại (người khác trả thừa)": thẻ có mã QR nhỏ 64px bên trái · "Hoàn Long" · tên hoá đơn · số xanh dương "7.000đ" · nút xanh dương "Đã hoàn"
- (Tuỳ chọn) Mục "Được hoàn lại": "Lan hoàn lại cho bạn" · "5.000đ" xanh dương
- Mục **"Hoá đơn gần đây"** — danh sách thẻ hoá đơn (xem mẫu thẻ ở mục 4b)

**4b. Thẻ hoá đơn (dùng lại ở nhiều màn)**
Một hàng: bên trái tên quán đậm "Trà Sữa Nhà Mây" · dòng xám "27/11/2026 · Phòng Kỹ thuật · Lan trả" · 2 badge nhỏ "Đang thu" (cam) + "Chưa trả" (đỏ).
Bên phải: số đậm "56.000đ" · chữ xám nhỏ "phần của bạn" · mũi tên ">".
Biến thể: hoá đơn mình trả → "Bạn trả", bên phải là tổng "285.000đ" + "5 người"; hoá đơn nháp → badge "Nháp" xám.

**4c. Trang chủ trống**
Thẻ số dư hiện "0đ" cả hai bên; dòng giữa có icon lấp lánh "Không ai nợ ai — sạch sẽ!".
Ô trống: icon hoá đơn trong vòng tròn nâu nhạt, "Chưa có hoá đơn nào", "Uống trà xong, chụp hoá đơn là app tự chia tiền cho cả nhóm."

### 5. Hoá đơn mới — chọn ảnh
Không có thanh tab dưới. Đầu trang: "<" + "Hoá đơn mới".
- Ô chọn "Phòng": icon nhóm người, đang chọn "Phòng Kỹ thuật"
- **Vùng chọn ảnh lớn** (thẻ viền nét đứt nâu nhạt, cao ~240px, nền nâu rất nhạt):
  icon quét ảnh 72px trong ô vuông bo tròn nâu · "Chọn ảnh đơn Grab" (to, đậm) ·
  dòng xám "Đơn thường hoặc đơn hàng nhóm (đơn dài chọn tối đa 6 ảnh). AI đọc ai · món gì · bao nhiêu tiền."
- Hai nút phụ chia đôi: icon máy ảnh "Hoá đơn giấy" · icon bút "Nhập tay"
- Thẻ mẹo nền nâu nhạt: icon bóng đèn "Mẹo chụp để AI đọc chuẩn", 3 gạch đầu dòng xám:
  - "Đơn hàng nhóm: chụp màn hình danh sách từng người + Tổng cộng"
  - "Đơn dài thì cuộn và chụp thêm, chọn cùng lúc nhiều ảnh (tối đa 6)"
  - "Hoá đơn giấy: chụp thẳng, đủ sáng, thấy rõ dòng tổng"

**Trạng thái trống:** icon nhóm người, "Bạn chưa ở phòng nào", "Nhờ admin thêm bạn vào phòng uống trà của nhóm."

### 6. AI đang đọc hoá đơn ⭐
Không có thanh tab dưới.
- **Trên cùng:** ảnh chụp màn hình đơn GrabFood vừa chọn, bo góc 16px, cao ~280px, cắt vừa khung. Góc ảnh có badge "3 ảnh".
  Một **vạch sáng màu nâu chạy dọc từ trên xuống** trên ảnh (hiệu ứng đang quét).
- **Thẻ kết quả** bo 24px:
  - Icon lấp lánh trong ô vuông nâu nhạt (nhấp nháy) · "AI đang đọc hoá đơn…" · dòng xám "Đã nhận ra 3/5 dòng · còn vài giây"
  - Thanh tiến trình sọc nâu chạy ~60%
  - Danh sách dòng đã đọc (đơn hàng nhóm Grab — mỗi người một dòng):
    - Avatar "LT" · **"Long Trần"** · dưới xám "Trà sữa oolong + trân châu" · phải "52.000đ"
    - Avatar "MD" · **"Mr Dũng"** · "Hồng trà kem cheese" · "47.000đ"
    - Avatar "TN" · **"Thảo Nguyễn"** · "Combo 2 ly trà đào" · "61.000đ"
    - 2 dòng xương xám (skeleton) đang chờ
- **Hàng nút dưới:** nút phụ icon máy ảnh "Chụp lại" · nút chính rộng "Kiểm tra & sửa >" (đang mờ, chưa bấm được)

**6b. Đọc xong:** icon chuyển thành dấu ✓ xanh ngọc · "Đọc xong 5 dòng" · "Tổng 243.000đ · đơn hàng nhóm · kiểm tra rồi chia nhé" ·
thanh tiến trình đầy, xanh ngọc. Mỗi người có thêm dòng nhỏ xanh ngọc "→ Long" (đã ghép với thành viên trong phòng);
riêng "Vy Vy" có dòng cam "Chưa ghép được — chọn ở bước sau". Nút "Kiểm tra & sửa" sáng lên.

**6c. Lỗi:** "Chưa đọc được" · "Thử chụp lại, hoặc nhập tay" · hộp đỏ nhạt báo lỗi.

### 7. Chia hoá đơn ⭐ (màn sửa trước khi gửi)
Không có thanh tab dưới. Màn dài, cuộn. **Thanh nút cố định ở đáy.**
- Đầu trang: "<" · "Chia hoá đơn" · dòng phụ "Phòng Kỹ thuật" · bên phải icon thùng rác đỏ (xoá nháp)
- **Thẻ thông tin:** dải ảnh hoá đơn nhỏ (1–6 ảnh, hiện tối đa 4, ảnh thứ 4 phủ "+N", cao 88px) · ô "Tên quán" (icon cửa hàng) "Trà Sữa Nhà Mây" ·
  2 ô cạnh nhau: "Ngày" 27/11/2026 · "Tổng trên hoá đơn" 285.000đ (chú thích "Để đối chiếu")
- **Thẻ "Ai tham gia? (5)"** · link bên phải "Chọn tất cả" · các chip tên: Minh ✓, Lan ✓, Hùng ✓, Thảo ✓, Vy ✓, Long, Dũng (2 người cuối chưa chọn) ·
  ô chọn "Ai đã trả tiền cho quán?" đang là "Lan"
- **Thẻ "Món (4)"** · tổng bên phải "285.000đ"
  - Nút chọn 2 lựa chọn full ngang (segmented, bo tròn): **"Ai uống gì"** (đang chọn) | "Chia đều"
  - Dòng xám nhỏ: "Bấm tên người dưới mỗi món. Combo nhiều ly: dùng −/+ chọn mỗi người lấy mấy ly."
  - Mỗi món (ngăn bằng đường kẻ mảnh):
    - **"Combo 3 ly trà sữa trân châu"** · xám "1 × 135.000đ" · badge nâu nhạt "3 phần" · phải "135.000đ"
      Dưới: chip "Minh ✓" + bộ đếm nhỏ "− 2 +", chip "Hùng ✓" + "− 1 +", chip "Lan", "Thảo", "Vy" (chưa chọn) ·
      dòng xanh ngọc nhỏ "Đủ 3/3 phần"
    - **"Trà đào cam sả"** · "2 × 45.000đ" · "90.000đ" · chip Thảo ✓, Vy ✓
    - **"Bánh flan"** · "2 × 20.000đ" · "40.000đ" · chưa chọn ai · dòng xám "Chưa chọn ai → chia đều cả nhóm"
    - **"Trà chanh"** · "1 × 20.000đ" · "20.000đ" · chip Lan ✓
  - Ví dụ món của đơn nhóm Grab: dòng nâu nhỏ trên tên món "Trên Grab: Vy Vy", dòng cam "Chưa ghép “Vy Vy” với ai trong phòng — bấm tên người bên dưới"
  - Nút nhạt full ngang, icon "+": "Thêm món"
- **Thẻ "Mỗi người trả"** · bên phải chữ xám nhỏ "Tổng chia" + số to "285.000đ"
  - Mỗi người một hàng: avatar · tên · dòng xám "Món 54.000đ · +2.000đ" · phải số to đậm
    - Lan — badge nâu "Trả quán" — "61.000đ" (số màu xám vì là người trả quán)
    - Hùng "72.000đ" · Minh "56.000đ" · Thảo "48.000đ" · Vy "48.000đ"
  - Dòng giữa xám: "Lan sẽ nhận lại **224.000đ** · làm tròn đến 1.000đ"
  - (Biến thể) hộp vàng cảnh báo: "Tổng các dòng (280.000đ) lệch tổng trên hoá đơn (285.000đ) — 5.000đ. Kiểm tra lại món hoặc phụ phí nhé."
- **Thanh đáy cố định** (nền trắng, viền trên): nút phụ icon đĩa mềm "Lưu nháp" · nút chính rộng icon máy bay giấy "Chốt & gửi"

**7b. Sheet "Sửa món"** (trượt từ dưới, bo góc trên):
Tiêu đề "Sửa món" · ô "Tên món" (gợi ý "Combo 2 ly trà sữa") · 2 ô cạnh nhau "Số lượng" / "Đơn giá" ·
2 ô "Thành tiền" / "Số phần (ly)" · chú thích xám "Số phần dùng để chia cho từng người: combo 2 ly = 2 phần; combo 3 ly mà 2 người thì một người lấy 2 phần." ·
2 nút: đỏ nhạt icon thùng rác "Xoá món" · nút chính "Lưu". (Thêm món mới: tiêu đề "Thêm món", nút "Thêm món".)

**7c. Hộp xác nhận "Chốt & gửi hoá đơn?"** (giữa màn):
"Gửi thông báo + mã QR cho **4 người** chuyển tổng **224.000đ**. Sau khi gửi sẽ không sửa được nữa." · nút "Xem lại" · nút chính icon máy bay giấy "Gửi ngay".

### 8. Chi tiết hoá đơn — góc nhìn người cần trả (Minh) ⭐
Có thanh tab dưới.
- Đầu trang: "<" · "Trà Sữa Nhà Mây" · dòng phụ "Phòng Kỹ thuật · 27/11/2026" · icon chia sẻ tròn bên phải
- **Thẻ tổng:** badge "Đang thu" · số rất to "285.000đ" · xám "Lan đã trả quán · 5 người" · bên phải ảnh hoá đơn nhỏ 96px
- **Thẻ "Phần của tôi"** (viền nâu nhạt nổi bật):
  - Xám "Bạn cần chuyển cho Lan" · số rất to màu nâu "56.000đ"
  - **Khung mã VietQR:** QR vuông 240px ở giữa · xám nhỏ "Mở app ngân hàng → Quét QR — số tiền và nội dung đã điền sẵn" ·
    bảng 5 dòng (trái xám, phải đậm), dòng nào có icon chép thì bấm chép được:
    - "Ngân hàng" — "Vietcombank"
    - "Số tài khoản" — "1023456789" 📋
    - "Chủ tài khoản" — "NGUYEN THI LAN"
    - "Số tiền" — "56.000đ" 📋
    - "Nội dung" — "TCSSP HD12 MINH" 📋
  - Nút chính full ngang, icon máy bay giấy: **"Tôi đã chuyển khoản"**
  - 2 nút phụ chia đôi: "Quên chụp bill" · "Trả tiền mặt"
- **Thẻ "Mọi người"** · bên phải "2/4 đã xong" · thanh tiến trình xanh ngọc 50%
  - Lan — chữ nâu nhỏ "Đã trả quán" — "61.000đ" (xám)
  - Hùng — badge "Đã trả" — "72.000đ"
  - Minh — badge "Chưa trả" — "56.000đ"
  - Thảo — badge "Đã trả" — "48.000đ"
  - Vy — badge "Chờ duyệt" — "48.000đ"
  - Dưới mỗi người có link nhỏ "Lịch sử (2)"
- **Khối gập "Chi tiết 4 món · chia theo món"** (accordion, đang đóng). Khi mở: mỗi món "Combo 3 ly trà sữa trân châu × 1 · 3 phần" — dưới xám "Minh ×2, Hùng" — phải "135.000đ";
  món không ai chọn ghi "Cả nhóm"; dòng cuối kẻ nét đứt "Tổng 285.000đ".

**8b. Các trạng thái khác của thẻ "Phần của tôi"** (thay cho QR + nút):
- Đã báo chuyển: hộp vàng icon đồng hồ "Đã báo chuyển 56.000đ" — "Chờ Lan duyệt. Không ai bấm thì tự duyệt lúc 15:30 · 29/11."
- Mâu thuẫn: hộp tím icon mặt bối rối "Lan chưa nhận được tiền" — "“Mình chưa thấy tiền về”. Kiểm tra lại rồi gửi lại bill, hoặc nhờ admin xử lý." (vẫn hiện QR + nút bên dưới)
- Trả thừa: hộp xanh dương "Bạn được hoàn 4.000đ" — "Bạn đã trả thừa — Lan sẽ chuyển lại cho bạn."
- Xong: số chuyển xanh ngọc, hộp xanh ngọc icon tích tròn "Xong rồi!" — "Lan đã nhận đủ tiền của bạn."
- Trả thiếu: dưới số tiền có dòng xám "Phải trả 56.000đ · đã trả 50.000đ", số to là phần còn nợ "6.000đ".

### 9. Chi tiết hoá đơn — góc nhìn người trả quán (Lan)
Giống màn 8 nhưng không có thẻ QR của mình. Ngay sau khi gửi xong: **pháo giấy nhiều màu rơi từ trên xuống**.
Thẻ "Mọi người" có nút duyệt ngay trong từng hàng:
- **Vy — "Chờ duyệt"**: dưới tên có ảnh bill chuyển khoản nhỏ 48px + chữ xám "Báo đã chuyển **48.000đ** — bấm ảnh để xem bill" ·
  bên phải 2 nút nhỏ: chữ tím "Chưa nhận được" · nút xanh ngọc "Đã nhận"
- **Minh — "Chưa trả"**: 2 nút nhỏ: icon tiền "Nhận tiền mặt" · xanh ngọc nhạt "Đã nhận CK 56.000đ"
- **Thảo — "Cần hoàn"** (chuyển thừa): mã QR nhỏ 72px bên trái · bên phải chữ xanh dương "Cần hoàn lại 2.000đ cho Thảo" + nút xanh dương "Đã hoàn"
- Hùng — "Đã trả"
- Mở "Lịch sử (3)" của một người → dòng thời gian dọc có chấm màu:
  - chấm nâu: "Vy báo đã chuyển 48.000đ (có bill)" · "14:05 · 27/11" · ảnh bill nhỏ bên phải
  - chấm tím: "Lan báo chưa nhận được" · trích dẫn xám "“Chưa thấy tiền về”"
  - chấm xanh ngọc: "Tự duyệt 48.000đ (quá 2 ngày)"
  - chấm cam: "Admin Minh xử lý: đã nhận tổng 48.000đ"
- Admin thấy thêm dưới mỗi người link cam có icon búa "Admin xử lý"; trên đầu trang thêm icon bút cam (admin sửa hoá đơn đã gửi).
- Hoá đơn nháp: hộp xám trên cùng "Hoá đơn nháp — chưa gửi cho ai" + nút nhỏ icon bút "Tiếp tục chia".

### 10. Sheet báo đã trả (từ nút ở màn 8) — 3 biến thể
Sheet trượt từ dưới.
- **"Gửi bill chuyển khoản"**: nút nhạt to icon ảnh "Chọn ảnh bill chuyển khoản" (chọn xong: ảnh dọc 80×120 + link "Đổi ảnh khác") ·
  ô tiền "Số tiền đã chuyển" điền sẵn "56.000đ", chú thích "Trả thiếu thì còn nợ phần thiếu, trả thừa thì được hoàn lại" · nút chính "Gửi cho Lan duyệt"
- **"Tôi quên chụp bill"**: hộp vàng "Không cần ảnh — Lan kiểm tra app ngân hàng rồi duyệt." · ô tiền · nút "Gửi cho Lan duyệt"
- **"Trả tiền mặt"**: hộp xanh ngọc icon tiền "Đưa tiền mặt cho Lan rồi báo ở đây. Lan bấm “Đã nhận” là xong." · ô "Số tiền mặt đã đưa" · nút icon tiền "Báo đã trả tiền mặt"
- Thông báo nổi sau khi gửi: "Đã báo Lan — chờ duyệt (quá 2 ngày tự duyệt)"

### 11. Sheet "Chưa nhận được tiền?" (người trả quán)
"Vy sẽ được báo để kiểm tra lại. Admin cũng được báo để xử lý nếu hai bên không khớp." ·
ô nhiều dòng "Lý do" gợi ý "VD: Mình chưa thấy tiền về, hoặc chỉ nhận được 30.000đ" · nút tím full ngang "Báo chưa nhận được".

### 12. Sheet "Admin xử lý khoản"
"**Vy** phải trả 48.000đ, đã xác nhận 0đ, đang báo chuyển 48.000đ." ·
2 nút nhỏ gợi ý: "Đã trả đủ" · "Chưa nhận thêm" ·
ô tiền "Tổng số tiền đã thực nhận từ người này" (chú thích "Hệ thống tự tính còn nợ / xong / cần hoàn") ·
ô "Lý do" gợi ý "VD: Đã đối chiếu sao kê, Lan chuyển 50.000đ chứ không phải 57.000đ" ·
nút phụ icon ảnh "Thêm ảnh (tuỳ chọn)" · nút chính icon búa "Lưu quyết định".

### 13. Admin sửa hoá đơn đã gửi
Giống màn 7, khác:
- Tiêu đề "Sửa hoá đơn đã gửi"
- Hộp cam trên cùng icon bút: "Bạn đang sửa hoá đơn đã gửi. Lưu xong, ai bị đổi số tiền sẽ được báo; ai đã trả rồi thì tính lại phần còn nợ hoặc phần được hoàn."
- Ô "Ai đã trả tiền cho quán?" bị khoá, chú thích "Hoá đơn đã gửi thì không đổi người trả được"
- Thanh đáy chỉ một nút "Lưu thay đổi"
- Hộp xác nhận "Lưu thay đổi hoá đơn đã gửi?":
  "**Minh**: 56.000đ → **47.000đ** (hoàn lại 9.000đ)" · "**Hùng**: 72.000đ → **81.000đ** (còn nợ 9.000đ)" ·
  ô "Lý do sửa" gợi ý "VD: Lan chọn nhầm combo của Hùng" · nút "Xem lại" · nút chính "Lưu & báo mọi người"

### 14. Phòng
Có thanh tab dưới, tab "Phòng" đang chọn.
- Đầu trang: "Phòng" · dòng phụ "Nhóm hay đi trà chiều cùng nhau" · (chỉ admin) nút nhỏ "+ Tạo phòng"
- Mỗi phòng một thẻ: tên to đậm "Phòng Kỹ thuật" + badge cam "2 đang thu" · mô tả xám "Tầng 5 — trà chiều thứ 2, 4, 6" ·
  dãy avatar chồng lên nhau (5 cái + "+2") · "7 thành viên" · mũi tên ">"
- Mục "Đã lưu trữ" (admin): thẻ mờ có badge xám "Lưu trữ"
- Trống: "Bạn chưa ở phòng nào" · "Nhờ admin thêm bạn vào phòng uống trà của nhóm nhé."

**14b. Chi tiết phòng:** "<" · "Phòng Kỹ thuật" · admin có nút "⋯" (menu: "Thêm / bớt thành viên", "Sửa tên, mô tả", "Lưu trữ phòng" chữ đỏ) ·
nút to icon máy ảnh "Chụp hoá đơn ở phòng này" ·
thẻ "Thành viên (7)" lưới 2 cột: avatar + tên; người chưa khai ngân hàng có dòng cam nhỏ "Chưa có TK NH" ·
mục "Hoá đơn" — danh sách thẻ hoá đơn (mẫu 4b, không hiện tên phòng).

**14c. Sheet "Tạo phòng mới":** ô "Tên phòng" (gợi ý "Phòng Kỹ thuật, Hội trà sữa tầng 3…") · ô "Mô tả" ("Không bắt buộc") ·
danh sách chọn thành viên có ô tìm + checkbox · nút "Tạo phòng".

### 15. Thông báo
Có thanh tab dưới. Đầu trang "Thông báo" · bên phải nút chữ "Đọc hết".
Danh sách thẻ; thẻ chưa đọc nền nâu nhạt, viền nâu nhạt, chấm nâu bên trái, chữ đậm; thẻ đã đọc nền trắng, chữ thường. Mỗi thẻ: nội dung + giờ xám.
- "Lan đã chốt "Trà Sữa Nhà Mây": bạn cần chuyển 56.000đ" · "15:02 · 27/11"
- "Vy báo đã chuyển 48.000đ cho "Trà Sữa Nhà Mây"" · "14:05 · 27/11"
- "Hùng đã nhận 45.000đ cho "Đơn nhóm Grab chiều thứ 2" — xong" · "09:12 · 26/11"
- "Lan chưa nhận được tiền của bạn cho "Trà Sữa Nhà Mây": “Chưa thấy tiền về”"
- "Tự duyệt: Thảo đã chuyển 48.000đ cho "Cà phê Gió" — xong"
Trống: icon chuông gạch "Chưa có thông báo" · "Khi có người chốt hoá đơn hoặc chuyển tiền cho bạn, thông báo sẽ hiện ở đây."

### 16. Tôi (hồ sơ)
Có thanh tab dưới, tab "Tôi" đang chọn.
- Thẻ: avatar to 56px · "Minh" · xám "Hồ Văn Minh · 0912 345 678" · badge "Admin"
- Thẻ mã QR: QR 96px bên trái · "Mã QR nhận tiền của bạn" · "MB Bank · 0912345678" · xám nhỏ "Khi chia hoá đơn, mã QR có sẵn số tiền từng người."
- Thẻ form: "Họ và tên" (chú thích "Tên chủ tài khoản trên mã QR lấy từ đây") · "Biệt danh" · "Số điện thoại" (chú thích "Dùng để đăng nhập") ·
  tiêu đề nhỏ "Tài khoản nhận tiền" · "Ngân hàng" · "Số tài khoản" · nút "Lưu"
- (Chỉ admin) mục "Quản trị": thẻ danh sách 4 dòng, mỗi dòng icon + tên + mô tả xám + ">":
  - "Mâu thuẫn" — "Khoản bị báo chưa nhận được tiền"
  - "Thành viên" — "Khoá tài khoản, đặt lại mật khẩu"
  - "Phòng" — "Tạo phòng, thêm người vào phòng"
  - "Cài đặt AI" — "Key Gemini đọc hoá đơn"
- 2 nút chia đôi: icon chìa khoá "Đổi mật khẩu" · đỏ nhạt icon thoát "Đăng xuất"

### 17. Admin — Mâu thuẫn
"<" · "Mâu thuẫn" · dòng phụ "Khoản bị báo chưa nhận được tiền".
Mỗi thẻ: đậm "Lan chưa nhận tiền của Vy" · xám "Trà Sữa Nhà Mây · 27/11/2026 · Phòng Kỹ thuật" · phải số đậm "48.000đ" ·
trích dẫn tím "“Chưa thấy tiền về, chắc chuyển nhầm số”" · dưới: giờ xám "16:40 · 27/11" · nút cam nhỏ "Xem & xử lý".
Trống: icon mặt cười "Không có mâu thuẫn nào" · "Mọi người đang trả tiền sòng phẳng 👌".

### 18. Admin — Thành viên
"<" · "Thành viên" · nút nhạt icon link "Link đăng ký" · dòng xám "Mọi người tự đăng ký bằng số điện thoại. Đăng ký xong, thêm họ vào phòng ở mục Phòng."
Mỗi người một thẻ: avatar · biệt danh đậm · xám "Họ tên · SĐT" · badge nhỏ: "Admin" / "Mật khẩu tạm" (vàng) / "Chưa có TK NH" (cam) / "Đã khoá" (xám, cả thẻ mờ) ·
nút "⋯" (menu: "Đặt lại mật khẩu", "Cho làm admin" / "Bỏ quyền admin", "Khoá tài khoản" đỏ / "Mở khoá").
- Sheet "Đặt lại mật khẩu": "Đặt mật khẩu tạm mới cho **Vy**. Họ sẽ bị đăng xuất khỏi mọi máy và phải đổi mật khẩu khi đăng nhập lại." · ô "Mật khẩu tạm" (đã điền "k7mq3xpa") · nút "Đặt lại"
- Sau khi đặt: hộp xanh ngọc "Gửi thông tin này cho người dùng" — "Mật khẩu tạm chỉ hiện một lần…" · khối chữ đơn cách (monospace):
  "Tài khoản Trà Chiều SSP 🍵 / Vào: https://… / Số điện thoại: 0987 654 321 / Mật khẩu tạm: k7mq3xpa / (Lần đầu đăng nhập sẽ được yêu cầu đổi mật khẩu)" ·
  nút icon chép "Chép để gửi" · nút chữ "Xong"

### 19. Admin — Cài đặt AI
"<" · "Cài đặt AI" · dòng phụ "Gemini đọc hoá đơn".
- Thẻ "Model đọc hoá đơn": xám "Bản Flash có gói miễn phí. Hết lượt nhiều thì thử bản Flash-Lite (lượt miễn phí cao hơn)." · ô gõ có gợi ý "gemini-3.8-flash" · nút "Lưu"
- Thẻ "Key Gemini" · nút nhỏ "+ Thêm key" · hộp nâu nhạt "Dùng lần lượt từ trên xuống. Key nào hết lượt miễn phí sẽ tự nghỉ (theo phút hoặc tới 15:00 hôm sau) và app chuyển sang key kế tiếp."
  - Mỗi key một hàng: 2 mũi tên nhỏ lên/xuống bên trái · "1. Key của Minh" + badge "Sẵn sàng" (xanh ngọc) · xám "••••a9Xk · đã dùng 42 lần · gần nhất 15:02 · 27/11" · nút nhạt "▶ Kiểm tra" · "⋯"
  - "2. Key của Lan" + badge "Đang nghỉ" (cam) · dòng cam "Nghỉ tới 15:00 · 28/11"
  - "3. Key dự phòng" + badge "Đã tắt" (xám)
- Sheet "Thêm key Gemini": "Lấy key miễn phí tại **Google AI Studio** (mỗi tài khoản Google một key để có thêm lượt miễn phí)." · ô "Tên gợi nhớ" ("Key của Minh") · ô ẩn "API key" ("AIza…") · nút "Thêm key"
- Trống: icon chìa khoá "Chưa có key nào" · "Thêm ít nhất 1 key để AI đọc được hoá đơn. Chưa có key thì mọi người vẫn nhập tay được."

### 20. (Tuỳ chọn) Bản máy tính
Thay thanh tab dưới bằng **thanh menu trên cùng** cao 60px, nền trắng: trái logo + "Trà Chiều SSP" · giữa các link
"Trang chủ · Phòng · Thông báo (3) · Tôi" (admin thêm "Mâu thuẫn · Thành viên · Cài đặt AI") · phải nút chính icon máy ảnh "Chụp hoá đơn".
Nội dung ở giữa, rộng tối đa 960px. Sheet trượt từ dưới chuyển thành hộp thoại giữa màn.
Trang chủ: thẻ số dư rộng, các mục xếp 2 cột.

---

## Gợi ý thứ tự vẽ
1 → 4 → 5 → 6 → 7 → 8 → 9 là luồng chính (đủ để demo). Các màn còn lại vẽ sau.
