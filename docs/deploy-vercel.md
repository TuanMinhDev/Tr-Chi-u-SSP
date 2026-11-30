# Đưa Trà Chiều SSP lên mạng — miễn phí (Vercel + Supabase + Cloudinary)

| Phần | Dịch vụ (gói miễn phí) | Ghi chú |
|---|---|---|
| App (Next.js) | **Vercel Hobby** | Máy chủ Seoul (`vercel.json` → `icn1`), cùng khu vực với database |
| Database | **Supabase Free** — PostgreSQL | Region Seoul (ap-northeast-2), 500 MB (10 người dùng chưa tới 1%) |
| Ảnh hoá đơn | **Cloudinary Free** | Ảnh tự xoá sau 25 ngày |
| Đọc hoá đơn | Gemini + OpenRouter (key miễn phí) | Nhập trong app: Tôi → Cài đặt AI |
| Việc định kỳ | Vercel Cron (1 lần/ngày) + tuỳ chọn cron-job.org | App vẫn đúng khi không có cron (xem cuối trang) |

Code đã sẵn sàng cho Vercel: ảnh được thu nhỏ trên điện thoại trước khi gửi (Vercel nhận tối đa 4,5 MB mỗi lần),
ảnh bắt buộc lưu Cloudinary (Vercel không giữ file), có `/api/cron` cho việc định kỳ.

---

## Bước 1 — Tạo database trên Supabase

1. Vào <https://supabase.com> → **Start your project** → đăng nhập bằng GitHub.
2. **New project**: Name `tra-chieu-ssp` · **Database Password**: bấm *Generate a password*, **copy và cất kỹ** ·
   Region: **Southeast Asia (Singapore)** → **Create new project**, chờ 1–2 phút.
3. Bấm **Connect** (trên cùng) → tab **ORMs** → **Prisma**: Supabase đưa sẵn 2 dòng, thay `[YOUR-PASSWORD]` bằng mật khẩu ở trên:
   - `DATABASE_URL` — Transaction pooler, cổng **6543**, có `?pgbouncer=true` (app dùng)
   - `DIRECT_URL` — Session pooler, cổng **5432** (chỉ để chạy migration)

## Bước 2 — Tạo bảng + tài khoản admin (chạy 1 lần trên máy bạn)

Trong thư mục `~/tra-chieu-ssp`:
```bash
DATABASE_URL="<DATABASE_URL>" DIRECT_URL="<DIRECT_URL>" npx prisma migrate deploy
DATABASE_URL="<DATABASE_URL>" npx tsx prisma/seed.ts
```
Lệnh thứ hai tạo admin **`admin` / `admin123`** — app ở trên mạng công khai nên **đổi mật khẩu ngay** sau lần đăng nhập đầu.

## Bước 3 — Đưa app lên Vercel

1. Vào <https://vercel.com> → **Sign up with GitHub** → **Add New… → Project** → chọn repo → **Import**.
   Tên dự án phải viết thường, vd `tra-chieu-ssp`.
2. Không cần sửa lệnh build: Vercel tự dùng script `vercel-build`
   (`prisma generate` → `prisma migrate deploy` → `next build`), mỗi lần cập nhật code database cũng tự cập nhật.
3. **Settings → Environment Variables** (menu trái của dự án), thêm — giá trị **không có dấu ngoặc kép**:

   | Tên | Giá trị |
   |---|---|
   | `DATABASE_URL` | dòng `DATABASE_URL` của Supabase (cổng 6543, `?pgbouncer=true`) |
   | `DIRECT_URL` | dòng `DIRECT_URL` của Supabase (cổng 5432) |
   | `JWT_SECRET` | giống `JWT_SECRET` trong `.env` trên máy (key AI được mã hoá theo mã này) |
   | `CLOUDINARY_URL` | giống trong `.env` |
   | `CRON_SECRET` | chuỗi ngẫu nhiên, vd `openssl rand -hex 24` (nên đặt — xem bước 5) |

4. **Deployments → ⋯ → Redeploy** (biến môi trường chỉ có tác dụng khi build lại) → được link `https://….vercel.app`.

## Bước 4 — Sau khi app chạy

1. Đăng nhập `admin` / `admin123` → **Tôi → Đổi mật khẩu**.
2. **Tôi → Cài đặt AI**: kiểm tra 3 key (nếu đã được chép sẵn) hoặc thêm key Gemini (`gemini-3.5-flash`) và OpenRouter
   (`nvidia/nemotron-3.5-super-vl:free`).
3. **Phòng**: phòng "Trà chiều SSP" (mã `TRACHIEUSSP`) — gửi link đăng ký / mã phòng cho mọi người.

## Bước 5 — Việc định kỳ (tự duyệt sau 2 ngày, xoá ảnh quá 25 ngày)

- **Không làm gì thêm cũng được:** mỗi khi có người mở app, app tự duyệt các khoản quá 2 ngày và dọn ảnh quá hạn.
  Vercel Cron (`vercel.json`) chạy thêm 1 lần lúc **7:00 sáng** mỗi ngày nếu đã đặt `CRON_SECRET`.
- **Supabase gói miễn phí tạm dừng project sau 7 ngày không có hoạt động** (vd nghỉ Tết). Đặt `CRON_SECRET` để
  cron mỗi ngày truy vấn database 1 lần (thường đủ để project không bị dừng); nếu đã bị dừng thì vào Supabase bấm **Restore**.
- **Muốn chạy dày hơn (miễn phí):** <https://cron-job.org> → **Create cronjob**: URL `https://<link app>/api/cron`,
  mỗi 15 phút, **Advanced → Headers**: `Authorization` = `Bearer <CRON_SECRET>`.

## Cập nhật code về sau

Đẩy code lên nhánh `main` → Vercel tự build và đưa bản mới lên (migration chạy luôn trong lúc build, qua `DIRECT_URL`).

## Chạy trên máy (phát triển)

Mở **Postgres.app** (Initialize / Start) → trong `.env`, `DATABASE_URL` và `DIRECT_URL` cùng là
`postgresql://<tên tài khoản Mac>@localhost:5432/tra_chieu_ssp` → `npm run setup` → `npm run dev`.

## Giới hạn gói miễn phí cần biết

- **Vercel Hobby:** dành cho dùng cá nhân / phi thương mại; mỗi lần gửi ≤ 4,5 MB (app đã tự thu nhỏ ảnh);
  mỗi lần xử lý ≤ 300 giây (đọc hoá đơn ~10–30 giây); cron 1 lần/ngày.
- **Supabase Free:** 500 MB database, tạm dừng sau 7 ngày không hoạt động (xem bước 5).
- **Cloudinary Free:** dư dùng vì ảnh tự xoá sau 25 ngày.
- **Gemini / OpenRouter:** lượt miễn phí theo ngày; hết lượt Gemini thì app tự sang OpenRouter.

## Gặp lỗi

- **Build báo `P1012 … must start with the protocol`:** giá trị biến bị dính dấu `"` hoặc dấu cách — sửa lại trong Environment Variables.
- **Build báo `P1001 Can't reach database`:** sai host / cổng, hoặc project Supabase đang bị tạm dừng.
- **Chụp hoá đơn báo "Không lưu được ảnh":** kiểm tra biến `CLOUDINARY_URL` trên Vercel.
- **`/api/cron` trả 401:** header `Authorization` phải đúng `Bearer <CRON_SECRET>`; trả 503: chưa đặt `CRON_SECRET`.
