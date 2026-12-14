# OrderX — Full-Stack Website (GitHub → Vercel Ready)

Website **OrderX** hoàn chỉnh (Frontend SPA Trắng – Xanh Blue nhạt chuẩn Desktop & Mobile App + Backend Vercel Serverless API + Đồng bộ ThoSanSale Realtime + Tăng Giá Chốt `%`/`VNĐ` + **Bot Telegram cấu hình 100% trong trang Admin**).

## 1. Deploy lên GitHub → Vercel (3 bước, dưới 2 phút)

1. **Đưa thư mục `orderx-vercel/` lên GitHub:**
   ```bash
   cd orderx-vercel
   git init
   git add .
   git commit -m "Initial OrderX Full-Stack for Vercel"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```
2. **Import vào Vercel:**
   - Mở [vercel.com/new](https://vercel.com/new) → chọn repo GitHub vừa đẩy → bấm **Deploy** (không cần chỉnh build command, Vercel tự chạy `vercel.json`!).
   - *(Khuyên dùng để lưu dữ liệu vĩnh viễn)*: Trong **Vercel Project → Storage → Create Database → Neon Postgres** (miễn phí, 1 click). Vercel tự động gắn biến `DATABASE_URL` — OrderX tự khởi tạo bảng Postgres ở lần truy cập đầu tiên!
   - Thêm biến `APP_SECRET` (1 chuỗi ngẫu nhiên dài >= 32 ký tự) trong **Settings → Environment Variables** rồi **Redeploy**.
3. **Cấu hình toàn bộ ngay trên trang Admin (`https://<domain>.vercel.app/admin`):**
   - Đăng nhập Admin mặc định: **`admin` / `Admin@123`** (hãy đổi mật khẩu trong mục Hồ sơ sau khi vào!).
   - Nhập tài khoản ThoSanSale → bấm **Lưu** → **⚡ Đồng bộ ngay**.
   - Tùy chỉnh **Tăng Giá Chốt theo `%` và/hoặc `VNĐ` + Làm tròn** (tự động tính lại giá toàn bộ kèo ngay lập tức).
   - Dán **Telegram Bot Token** (từ `@BotFather`) → bấm **Kiểm tra Token** → bấm **Lưu toàn bộ** → bấm **🔗 Kích hoạt Webhook Bot tự động (1 chạm)**.
   - Thêm Bot vào **Group Telegram** → gõ `/chatid` → dán mã Group ID (VD `-100...`) vào ô **Group Chat ID** → bấm **Lưu** → bấm **✈ Test báo đơn lên Group**!

## 2. Chạy thử trên máy tính cá nhân (Local)

```bash
cd orderx-vercel
npm install
npm start
# Mở http://127.0.0.1:3000
```

## 3. Tài khoản mẫu khởi tạo sẵn

| Vai trò | Username | Mật khẩu |
| :--- | :--- | :--- |
| **Admin** | `admin` | `Admin@123` |
| **Người dùng (Hunter)** | `hunter1` | `OrderX@123` |
| **Trưởng nhóm (Leader)** | `leader1` | `OrderX@123` |
