# Sửa mũi tên ô chọn (select) sát viền phải — 2026-12-05

## Mục tiêu
Trong ảnh ở thư mục `bugs/`, mũi tên ▾ của các ô chọn nằm sát viền phải. Sửa tất cả các ô bị lỗi tương tự.

## Nguyên nhân
Mũi tên ▾ do trình duyệt tự vẽ, nhất là Chrome/Safari trên macOS. Vị trí của nó không chỉnh được bằng `padding`, nên trên ô bo góc nó trông như dính vào viền.

## Thay đổi
- **css/style.css**: quy tắc `select` dùng chung cho cả 5 ô chọn: `per`, `labLang`, `font`, `pos`, `wrap`.
  - Đặt `appearance: none` để bỏ mũi tên của trình duyệt.
  - Tự vẽ mũi tên ▾ bằng 2 dải `linear-gradient`, cách viền phải khoảng 14–19px. Mũi tên lấy màu `--mut` nên đúng cả nền sáng lẫn tối, và đổi sang màu `--acc` khi ô đang được chọn.
  - Đặt `padding-right: 36px` để chữ dài không đè lên mũi tên (thêm `text-overflow: ellipsis`).
  - Thêm style cho `select:disabled` và `option` (màu nền, màu chữ theo giao diện).

## Kiểm tra
- Playwright Chromium, độ phân giải ×2 (`scratchpad/sel.mjs`): cả 5 ô có `appearance: none` và `padding-right` 36px. Đã xem ảnh chụp ở nền sáng và nền tối: mũi tên cách viền rõ ràng.
- `node tools/check.mjs` báo 0 lỗi.

## Lưu ý
Máy không có Playwright WebKit nên chưa chụp được trên Safari. `appearance: none` cùng ảnh nền gradient hoạt động giống nhau trên Safari, Chrome và Firefox.
