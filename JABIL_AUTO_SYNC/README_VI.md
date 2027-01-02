# JABIL AUTO SYNC (bản thử nghiệm)

## Mục tiêu
Tải 4 nguồn Jabil (TimeAttend, LVTicketList, TATicketList, Power BI 08_FILO_RAWDATA), sau đó chuyển file vào bộ nhập sẵn có của `CHAM_CONG_LOCAL.html`.

## Yêu cầu
- Windows 10/11, Google Chrome đã cài.
- Tài khoản được Jabil cấp quyền truy cập 4 nguồn.
- Đặt `CHAM_CONG_LOCAL.html` cùng thư mục với `JABIL_AUTO_SYNC.exe`.
- Lần đầu chạy sẽ mở Chrome bằng hồ sơ riêng trong `%LOCALAPPDATA%\JABIL_AUTO_SYNC\ChromeProfile`; người dùng tự đăng nhập, tool không lưu mật khẩu.

## Chạy thủ công
1. Giải nén gói phát hành.
2. Đặt `CHAM_CONG_LOCAL.html` cạnh file EXE.
3. Mở `JABIL_AUTO_SYNC.exe`.
4. Nhấn **TẢI 4 FILE & TỰ NHẬP**.

## Cài đặt tự chạy mỗi ngày (Windows Task Scheduler)
1. Chạy `JABIL_AUTO_SYNC.exe` ít nhất **1 lần đầu** để đăng nhập Jabil/Power BI trong Chrome Profile riêng.
2. Nhấp đúp **`CAI_DAT_TU_CHAY.bat`** và nhập giờ muốn chạy hằng ngày (ví dụ `08:00`, định dạng 24h `HH:mm`).
3. Task Scheduler sẽ tạo lịch `JABIL_AUTO_SYNC_Daily` chạy lệnh:
   - `JABIL_AUTO_SYNC.exe --auto` (tự bắt đầu tải & nhập khi mở, giữ Chrome để bạn kiểm tra).
   - Có thể truyền thêm `--auto-close` nếu muốn tự đóng Chrome và app sau khi nhập đủ 4/4 file.
4. Nhật ký chạy hằng ngày được lưu tại: `%LOCALAPPDATA%\JABIL_AUTO_SYNC\logs\sync_YYYY-MM-DD.log`.
5. Để gỡ lịch tự chạy: mở PowerShell tại thư mục app và chạy:
   `.\setup_daily_task.ps1 -Remove`

## Cấu hình
Các bộ chọn CSS riêng và thời gian chờ có thể cấu hình trong `%LOCALAPPDATA%\JABIL_AUTO_SYNC\config.json`, mục `sources` -> tên nguồn -> `export_selectors`.

## Biên dịch
Chạy `build.ps1` trên Windows có Python 3.11+ và internet. File EXE sử dụng Chrome đã cài trên máy, không đóng gói Chromium.

## Bảo mật
Hồ sơ Chrome riêng lưu cookie đăng nhập trong thư mục LOCALAPPDATA. Không chia sẻ thư mục ChromeProfile. Không nhập mật khẩu vào ứng dụng.
