# Đưa Trà Chiều SSP lên mạng — miễn phí (Vercel + TiDB Cloud + Cloudinary)

| Phần | Dịch vụ (gói miễn phí) | Ghi chú |
|---|---|---|
| App (Next.js) | **Vercel Hobby** | Máy chủ Singapore (`vercel.json` → `sin1`) |
| Database MySQL | **TiDB Cloud Starter** (AWS Singapore) | Chuẩn MySQL, 5 GiB + 50 triệu RU/tháng |
| Ảnh hoá đơn | **Cloudinary Free** | Đã cấu hình; ảnh tự xoá sau 25 ngày |
| Đọc hoá đơn | Gemini + OpenRouter (key miễn phí) | Nhập trong app: Tôi → Cài đặt AI |
| Việc định kỳ | Vercel Cron (1 lần/ngày) + tuỳ chọn cron-job.org | App vẫn đúng khi không có cron (xem cuối trang) |

Code đã sẵn sàng cho Vercel: ảnh được thu nhỏ trên điện thoại trước khi gửi (Vercel nhận tối đa 4,5 MB mỗi lần),
ảnh bắt buộc lưu Cloudinary (Vercel không giữ file), có `/api/cron` cho việc định kỳ.

---

> **Đã có server MySQL riêng?** Bỏ qua bước 1–2 của TiDB: tạo database và bảng bằng
> `DATABASE_URL="mysql://<user>:<mật khẩu>@<host>:3306/tra_chieu_ssp" npm run db:create`, rồi `npx prisma migrate deploy` và `npx tsx prisma/seed.ts`
> với cùng `DATABASE_URL`. Nên dùng một tài khoản MySQL riêng chỉ có quyền trên database `tra_chieu_ssp` (không dùng root).

## Bước 1 — Tạo database trên TiDB Cloud

1. Vào <https://tidbcloud.com> → đăng ký (Google / GitHub).
2. **Create Cluster** → chọn **Starter** (miễn phí) → Cloud: **AWS**, Region: **Singapore (ap-southeast-1)** → đặt tên `tra-chieu-ssp` → Create.
3. Mở cluster → **SQL Editor**, chạy:
   ```sql
   CREATE DATABASE tra_chieu_ssp;
   ```
4. Bấm **Connect** → **Generate Password** → ghi lại **Host**, **Username** (dạng `xxxxxxxx.root`), **Password**, Port **4000**.
5. Ghép thành `DATABASE_URL` (mật khẩu có ký tự đặc biệt thì mã hoá, vd `@` → `%40`):
   ```
   mysql://<USERNAME>:<PASSWORD>@<HOST>:4000/tra_chieu_ssp?sslaccept=strict&connection_limit=5
   ```

## Bước 2 — Tạo bảng + tài khoản admin (chạy 1 lần trên máy bạn)

Trong thư mục `~/tra-chieu-ssp`:
```bash
DATABASE_URL="<chuỗi ở bước 1>" npx prisma migrate deploy
DATABASE_URL="<chuỗi ở bước 1>" npx tsx prisma/seed.ts
```
Lệnh thứ hai tạo admin **`admin` / `admin123`** — app sẽ ở trên mạng công khai nên **đổi mật khẩu ngay** sau lần đăng nhập đầu.

> Muốn mang dữ liệu đang có ở MySQL trên máy lên (tuỳ chọn, chạy SAU lệnh `migrate deploy`, bỏ qua bước seed):
> ```bash
> mysqldump -uroot -p --no-create-info --complete-insert --ignore-table=tra_chieu_ssp._prisma_migrations tra_chieu_ssp \
>   | mysql -h <HOST> -P 4000 -u '<USERNAME>' -p --ssl-mode=VERIFY_IDENTITY tra_chieu_ssp
> ```
> Ảnh cũ trong `storage/` trên máy không đi theo (chỉ vài ảnh, sẽ hiện "Ảnh đã xoá"). Key AI phải nhập lại (xem bước 4).

## Bước 3 — Đưa app lên Vercel

1. Vào <https://vercel.com> → **Sign up with GitHub**.
2. **Add New… → Project** → chọn repo **TuanMinhDev/Tr-Chi-u-SSP** → **Import**.
3. Framework tự nhận **Next.js**. Không cần sửa lệnh build: Vercel tự dùng script `vercel-build`
   (`prisma generate` → `prisma migrate deploy` → `next build`), nên mỗi lần cập nhật code database cũng tự cập nhật.
4. Mở **Environment Variables**, thêm 4 biến:

   | Tên | Giá trị |
   |---|---|
   | `DATABASE_URL` | chuỗi ở bước 1 |
   | `JWT_SECRET` | chuỗi ngẫu nhiên MỚI: `openssl rand -hex 32` |
   | `CLOUDINARY_URL` | giống trong `.env` trên máy (`cloudinary://…@ukc2eo44`) |
   | `CRON_SECRET` | chuỗi ngẫu nhiên: `openssl rand -hex 24` |

   Không cần `NGROK_*`, `PORT`.
5. **Deploy** → chờ 2–3 phút → được link dạng `https://tra-chieu-ssp-xxxx.vercel.app`.
   Đổi tên đẹp hơn ở **Settings → Domains** (vd `tra-chieu-ssp.vercel.app` nếu còn trống).

## Bước 4 — Sau khi app chạy

1. Đăng nhập `admin` / `admin123` → **Tôi → Đổi mật khẩu**.
2. **Tôi → Cài đặt AI**: thêm lại key Gemini (model `gemini-3.5-flash`) và key OpenRouter
   (model `nvidia/nemotron-3.5-super-vl:free`). Key cũ không dùng được vì được mã hoá bằng `JWT_SECRET` của máy bạn.
3. **Phòng → Tạo phòng** (tên + mã) → gửi link đăng ký / mã phòng cho mọi người.

## Bước 5 — Việc định kỳ (tự duyệt sau 2 ngày, xoá ảnh quá 25 ngày)

- **Không làm gì thêm cũng được:** mỗi khi có người mở app, app tự duyệt các khoản quá 2 ngày và dọn ảnh quá hạn.
  Vercel Cron (`vercel.json`) còn chạy thêm 1 lần lúc **7:00 sáng** mỗi ngày (gói miễn phí chỉ cho 1 lần/ngày).
- **Muốn chạy dày hơn (miễn phí):** <https://cron-job.org> → đăng ký → **Create cronjob**:
  - URL: `https://<link app>/api/cron`
  - Execution schedule: **Every 15 minutes**
  - **Advanced → Headers**: thêm `Authorization` = `Bearer <CRON_SECRET>`
  - Bấm **Test run** phải thấy kết quả `{"data":{"confirmed":…,"deletedImages":…}}`.

## Cập nhật code về sau

Đẩy code lên nhánh `main` của GitHub → Vercel tự build và đưa bản mới lên (migration database chạy luôn trong lúc build).

## Giới hạn gói miễn phí cần biết

- **Vercel Hobby:** dành cho dùng cá nhân / phi thương mại; mỗi lần gửi ≤ 4,5 MB (app đã tự thu nhỏ ảnh);
  mỗi lần xử lý ≤ 300 giây (đọc hoá đơn ~10–30 giây); cron 1 lần/ngày.
- **TiDB Starter:** 5 GiB dữ liệu, 50 triệu RU/tháng — vượt thì chậm lại tới đầu tháng sau (nhóm trà chiều dùng không tới).
- **Cloudinary Free:** dư dùng vì ảnh tự xoá sau 25 ngày.
- **Gemini / OpenRouter:** lượt miễn phí theo ngày; hết lượt Gemini thì app tự sang OpenRouter.

## Gặp lỗi

- **Build báo lỗi ở bước `prisma migrate deploy`:** kiểm tra `DATABASE_URL` (có `?sslaccept=strict`, cổng 4000, đúng tên database).
- **Chụp hoá đơn báo "Thiếu CLOUDINARY_URL" / "Không lưu được ảnh":** kiểm tra biến `CLOUDINARY_URL` trên Vercel.
- **`/api/cron` trả 401:** header `Authorization` phải đúng `Bearer <CRON_SECRET>`; trả 503: chưa đặt `CRON_SECRET`.
