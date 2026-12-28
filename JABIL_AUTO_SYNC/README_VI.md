# JABIL AUTO SYNC (bản thử nghiệm)

## Mục tiêu
Tải 4 nguồn Jabil (TimeAttend, LVTicketList, TATicketList, Power BI 08_FILO_RAWDATA), sau đó chuyển file vào bộ nhập sẵn có của `CHAM_CONG_LOCAL.html`.

## Yêu cầu
- Windows 10/11, Google Chrome đã cài.
- Tài khoản được Jabil cấp quyền truy cập 4 nguồn.
- Đặt `CHAM_CONG_LOCAL.html` cùng thư mục với `JABIL_AUTO_SYNC.exe`.
- Lần đầu chạy sẽ mở Chrome bằng hồ sơ riêng trong `%LOCALAPPDATA%\\JABIL_AUTO_SYNC\\ChromeProfile`; người dùng tự đăng nhập, tool không lưu mật khẩu.

## Chạy
1. Giải nén gói phát hành.
2. Đặt `CHAM_CONG_LOCAL.html` cạnh file EXE.
3. Mở `JABIL_AUTO_SYNC.exe`.
4. Nhấn **TẢI 4 FILE & TỰ NHẬP**.

## Lưu ý quan trọng
Đây là khung tự động hóa có kiểm tra an toàn. Giao diện xuất file của HCMHR/Power BI có thể khác theo quyền và cấu hình Jabil; các nút xuất chưa được xác nhận trên phiên đăng nhập thực tế. Nếu tool không nhận ra nút xuất, nó ghi rõ nguồn bị thiếu và KHÔNG tự nhập thiếu file. Power BI có thể yêu cầu chọn đúng visual rồi chọn Export data; không nên tự đoán visual vì có nguy cơ lấy sai dữ liệu.

Các bộ chọn CSS riêng có thể cấu hình trong `%LOCALAPPDATA%\\JABIL_AUTO_SYNC\\config.json`, mục `sources` -> tên nguồn -> `export_selectors`.

## Biên dịch
Chạy `build.ps1` trên Windows có Python 3.11+ và internet. File EXE sử dụng Chrome đã cài trên máy, không đóng gói Chromium.

## Bảo mật
Hồ sơ Chrome riêng lưu cookie đăng nhập trong thư mục LOCALAPPDATA. Không chia sẻ thư mục ChromeProfile. Không nhập mật khẩu vào ứng dụng.
