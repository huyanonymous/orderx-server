# OrderX — Nền Tảng Săn Sale Chuyên Nghiệp (Full-Stack + Node.js Telegram Bot)

Website **OrderX** hoàn chỉnh sẵn sàng deploy trực tiếp từ GitHub sang Vercel, tích hợp:
- **Giao diện Trắng – Xanh Blue nhạt mượt mà (Desktop & Mobile App):** hiệu ứng chuyển cảnh mượt, skeleton loading, hỗ trợ **68+ ngân hàng & ví điện tử Việt Nam** có ô tìm kiếm tức thì.
- **Bảo mật & Tách biệt tuyệt đối User/Admin:** toàn bộ giao diện & API người dùng không hiển thị nguồn đồng bộ, không lộ thông tin Admin; trang đăng nhập chuẩn bảo mật (không tài khoản demo, không OTP).
- **Hệ thống Đồng bộ Tự phục hồi (Self-Healing Sync):** khóa chống xung đột phân tán, timeout chuẩn + tự động retry & tự động gia hạn JWT khi hết phiên, không giật lag hay đứt kết nối.
- **Bot Telegram Node.js 2 kênh bảo mật (Webhook Vercel & `npm run bot`):**
  - **Group Chat:** tự động bắn **kèo mới realtime** & chúc mừng **rút tiền thành công (tự ẩn số tài khoản & thông tin bảo mật)**.
  - **Admin DM riêng tư:** nhận yêu cầu duyệt bài, báo giao hàng, lệnh rút tiền (đầy đủ STK), duyệt ngân hàng, chat hỗ trợ — kèm **nút bấm Duyệt / Từ chối 1 chạm** và hệ thống lệnh `/admin`, `/duyet`, `/hoantat`, `/tuchoi`, `/rut`, `/bank`, `/sync`, `/gia`, `/thongke`, `/thongbao`, `/keo`, `/tim`, `/chatid`.

## Chạy trên máy cá nhân (Local)

```bash
npm install
npm start       # Chạy Web Full-Stack tại http://127.0.0.1:3000
npm run bot     # (Tùy chọn) Chạy Bot Telegram Node.js chế độ Long-Polling 24/7
```

## Deploy lên Vercel (GitHub Auto-Deploy)
1. Kết nối repo vào Vercel (**Framework Preset: `Other`**), gắn **Neon Postgres** (`DATABASE_URL`) và thêm biến `APP_SECRET` (`>= 32` ký tự).
2. Vào `/admin` để cấu hình: tài khoản nguồn đồng bộ, công thức tăng giá chốt `%` / `VNĐ`, **Bot Token Telegram**, **Group Chat ID**, **Admin Chat ID riêng** rồi bấm **Bật Webhook & Menu Lệnh (1 chạm)**.
