# Chấm Công V12 – Cloud Sync (giai đoạn nền tảng)

Repo giữ nguyên ứng dụng HTML V12 hiện có. Thư mục `cloudflare/` bổ sung nền tảng API đồng bộ nhiều thiết bị bằng Cloudflare Worker + D1.

## Đã có trong repo
- API kiểm tra dịch vụ: `GET /api/status`.
- API đọc/ghi snapshot: `GET/PUT /api/sync`, mã đồng bộ gửi qua header `X-Sync-Code`.
- Dữ liệu được lưu trong D1; mã đồng bộ chỉ lưu dạng SHA-256.
- Kiểm tra revision để tránh thiết bị ghi đè dữ liệu mới hơn (HTTP 409).
- Cron chạy 06:00 giờ Việt Nam (23:00 UTC), ghi nhận lịch chạy.

## Chưa bật tự động lấy 4 nguồn
Cron hiện chỉ ghi log trạng thái. Nó CHƯA tải dữ liệu từ Power BI, TimeAttend, E Leave hay E Time Adjustment. Các nguồn HCMHR/Power BI có thể yêu cầu đăng nhập, phiên làm việc, OTP hoặc quyền export/API. Cần phương thức tích hợp được Jabil phê duyệt; không đưa mật khẩu/OTP vào mã nguồn hoặc chat.

## Triển khai Worker + D1
1. Tạo D1 database tên `cham-cong-sync` trong Cloudflare.
2. Chạy `wrangler d1 execute cham-cong-sync --remote --file=cloudflare/schema.sql`.
3. Điền `database_id` vào `cloudflare/wrangler.toml`.
4. Từ thư mục `cloudflare`, chạy `npx wrangler deploy`.
5. Kiểm tra `https://<worker-domain>/api/status`.

## Lưu ý quan trọng
- Bản HTML V12 hiện tại vẫn lưu IndexedDB trên từng trình duyệt. API này chưa được nối vào giao diện HTML; chưa thể đồng bộ 5–10 thiết bị chỉ bằng việc deploy Worker.
- Không xóa dữ liệu IndexedDB hiện tại. Cần bước tích hợp giao diện và kiểm thử nhập/xuất trước khi bật đồng bộ tự động.
- Dữ liệu chấm công có thể nhạy cảm; cần xác nhận chính sách IT/Jabil và giới hạn quyền truy cập trước khi đưa lên Cloudflare.
