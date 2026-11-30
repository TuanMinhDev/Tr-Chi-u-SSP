# 🍵 Trà Chiều SSP

Chọn ảnh đơn Grab → AI đọc món → chọn ai uống gì → mỗi người quét mã VietQR là trả xong.

- **Tài khoản**: mọi người tự đăng ký (Họ và tên, biệt danh, SĐT, ngân hàng + STK nhận tiền, mật khẩu), đăng nhập bằng SĐT.
- **Phòng**: chỉ admin tạo phòng và thêm thành viên. Mỗi hoá đơn thuộc một phòng.
- **Đọc đơn**: 1–3 ảnh chụp màn hình GrabFood / ShopeeFood / Be (hoặc hoá đơn giấy). AI đọc tới đâu hiện tới đó
  (**ai · món gì · bao nhiêu tiền**, "Đã nhận ra 3/5 dòng").
  - **Đơn hàng nhóm Grab**: mỗi người một dòng (tiền đã gồm phí + ưu đãi); không có tên món thì chỉ cần tên + tiền.
    Tên trên Grab ("Long Trần", "Mr Dũng") tự ghép với thành viên phòng theo họ tên / biệt danh.
  - **Đơn thường**: món, topping, **số phần** (combo 2 ly = 2 phần); phí ship / khuyến mãi tự chia vào từng món
    theo tỷ lệ — màn chia không còn mục phụ phí / giảm giá.
  - Đọc sai thì sửa tay, không có key thì nhập tay.
- **Chia tiền**: chọn ai lấy món nào, mấy phần — combo 3 ly mà 2 người: Lan 2 ly, Hùng 1 ly → chia 3. Hoặc chia đều.
  Phụ phí / khuyến mãi phân bổ theo tỷ lệ, làm tròn 1.000đ, người trả quán gánh phần lẻ.
- **Trả tiền**: QR điền sẵn số còn nợ. "Tôi đã chuyển khoản" (gửi ảnh bill), "Quên chụp bill" (không ảnh) hoặc
  **"Trả tiền mặt"**, ghi số tiền đã trả → người trả quán **Đã nhận** / **Chưa nhận được**. Quá **2 ngày** không ai bấm thì
  tự duyệt. Được đưa tiền mặt tận tay mà người kia chưa báo thì người trả quán bấm luôn **"Nhận tiền mặt"**.
- **Chuyển nhầm**: chuyển thiếu thì còn nợ phần thiếu, chuyển thừa thì người trả quán hoàn lại (có QR vào TK người kia).
- **Mâu thuẫn**: "Chưa nhận được" → admin được báo; admin **xử lý** bất kỳ khoản nào: nhập số tiền thực nhận + lý do + ảnh.
- **Admin sửa hoá đơn đã gửi** (chọn sai người / sai phần): tính lại tiền từng người, trừ số đã trả → còn nợ / hoàn lại, báo kèm lý do.
- Mỗi khoản có **lịch sử** (ai báo, ảnh bill, ai duyệt, lý do). **Mobile-first**, cài ra màn hình chính như app (PWA).

## Chạy lần đầu

Cần Node 20+ và PostgreSQL đang chạy (trên Mac: mở [Postgres.app](https://postgresapp.com) → Initialize).

```bash
cp .env.example .env      # điền DATABASE_URL + DIRECT_URL (PostgreSQL) và JWT_SECRET
npm install
npm run setup             # tạo DB tra_chieu_ssp + bảng + tài khoản admin
npm run dev               # http://localhost:3000
```

1. Đăng nhập: ô số điện thoại gõ **admin**, mật khẩu **admin123** → nhập SĐT thật + đổi mật khẩu
   (lần sau đăng nhập bằng SĐT).
2. **Tôi** → điền họ tên, biệt danh, tài khoản ngân hàng nhận tiền.
3. **Tôi → Cài đặt AI** → thêm key Gemini (lấy miễn phí ở https://aistudio.google.com/apikey).
   Thêm nhiều key được: key nào hết lượt thì tự nghỉ và app dùng key kế tiếp.
4. **Tôi → Thành viên** → bấm "Link đăng ký", gửi vào nhóm Zalo để mọi người tự đăng ký.
5. **Phòng** → tạo phòng, chọn thành viên.

Đã chạy `npm run setup` từ bản trước? Chỉ cần `npm run db:migrate` — migration giữ nguyên dữ liệu cũ.

### Mở trên điện thoại

Điện thoại cùng mạng Wi-Fi với máy chạy app: mở `http://<IP máy Mac>:3000`
(xem IP: `ipconfig getifaddr en0`). Muốn "Thêm vào màn hình chính" và chia sẻ thẳng sang Zalo
thì cần chạy qua HTTPS (khi deploy lên server có domain).

Thử HTTPS ngay trên máy dev, điện thoại dùng 4G hay Wi-Fi nào cũng được: chạy qua ngrok.

1. Lấy token miễn phí ở https://dashboard.ngrok.com/get-started/your-authtoken, điền `NGROK_AUTHTOKEN` trong `.env`.
2. (Tuỳ chọn) Nhận domain tĩnh miễn phí ở https://dashboard.ngrok.com/domains, điền `NGROK_DOMAIN`
   để link không đổi giữa các lần chạy.
3. `npm run dev:ngrok` → terminal in link `https://….ngrok-free.app`, mở trên điện thoại.
   Lần đầu ngrok hiện trang cảnh báo, bấm "Visit Site".

Link ngrok ai có cũng mở được, chỉ bật khi đang thử và tắt (Ctrl+C) khi xong.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy dev (cả giao diện + API) |
| `npm run dev:ngrok` | Chạy dev + link HTTPS công khai qua ngrok (cần `NGROK_AUTHTOKEN`) |
| `npm run build` / `npm start` | Build + chạy production |
| `npm test` | Test phép chia tiền, chuẩn hoá kết quả AI, xoay key |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm run db:migrate` | Áp migration mới |
| `npm run db:seed` | Tạo lại admin nếu chưa có |

## Cấu trúc

```
prisma/            schema, migration, seed (admin)
scripts/           create-db.ts
storage/bills/     ảnh hoá đơn / đơn Grab   storage/proofs/  ảnh bill chuyển khoản, ảnh admin
                   (chỉ xem qua API có kiểm tra quyền, không commit lên git)
tests/             vitest
src/
├── proxy.ts       chưa đăng nhập → /login
├── app/           trang (App Router) + api/ (Route Handlers = backend)
├── server/        chỉ chạy phía server: config, prisma, session, validators (zod), services
│   └── services/billScan/   đọc hoá đơn bằng Gemini (index · schema · prompt · gemini)
├── lib/           dùng chung 2 phía: billSplit (phép chia), money, date, banks, vietqr
├── client/        axios + React Query hooks theo domain (<domain>.api.ts + .type.ts)
└── components/    giao diện (Mantine), chia theo màn: bill/, room/, admin/, home/, layout/
```

- Phép chia (`src/lib/billSplit.ts`) dùng chung: trình duyệt xem trước ngay, server tính lại khi chốt.
- Nợ của mỗi người = `amount − paidAmount` (`src/lib/shareStatus.ts`): duyệt, tự duyệt, admin xử lý, admin sửa hoá đơn
  đều chỉ đổi một trong hai số rồi tính lại trạng thái (còn nợ / xong / cần hoàn).
- Đọc đơn dạng stream: `POST /api/bills/scan` trả NDJSON (`start` → `progress` → `done`); trình duyệt đọc bằng
  `src/client/bills/scanStream.ts`, server tách món từ JSON đang dở bằng `src/lib/partialJson.ts`.
  Thử không cần key thật: chạy một server giả và đặt `GOOGLE_GEMINI_BASE_URL` (biến của SDK Gemini).
- Tự duyệt sau 2 ngày: `src/instrumentation.ts` chạy mỗi giờ + kiểm tra mỗi lần mở trang (tối đa 1 lần/phút).
- Kiểu dữ liệu phía trình duyệt lấy thẳng từ server (`import type`), không phải khai báo hai lần.
- Key Gemini lưu trong DB, mã hoá AES-256-GCM bằng khoá suy ra từ `JWT_SECRET`
  (đổi `JWT_SECRET` thì phải nhập lại key).
