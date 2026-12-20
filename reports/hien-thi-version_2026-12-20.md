# Hiển thị version của app

## Mục tiêu
Biết đang dùng bản nào (đặc biệt sau khi deploy lên GitHub Pages, cache có thể giữ bản cũ).

## Thay đổi
- `js/version.js` (mới): `APP_VERSION = '1.1.0'`, `APP_BUILD_DATE = '2026-12-20'`; điền nhãn `vX.Y.Z` vào header, ghi 1 dòng vào console.
- `index.html`: thêm `<span id="appVersion">` cạnh tên app + nạp `js/version.js`.
- `css/style.css`: kiểu `.ver` (nhãn nhỏ dạng viên thuốc).
- `CLAUDE.md`: quy ước tăng version + ngày mỗi lần commit thay đổi người dùng thấy được.

## Kiểm tra
Mở trang: nhãn "v1.1.0" hiện cạnh tên app, rê chuột thấy "Version 1.1.0 · 2026-12-20", không lỗi JS / CSP.

## Lưu ý
Version phải sửa tay trong `js/version.js` mỗi lần phát hành.
