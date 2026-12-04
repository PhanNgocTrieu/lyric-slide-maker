# Sửa lỗi giao diện: ô Tên bài bị bẹp, thẻ Thuộc tính slide xếp lệch — 2026-12-05

## Mục tiêu
Sửa 2 lỗi trong ảnh chụp ở thư mục `bugs/`:
1. Ô **Title** bị bẹp, chữ bị cắt mất.
2. Tab **Thuộc tính slide** có các khoảng trống lớn giữa các thẻ Chia slide / Chữ / Nền.

## Nguyên nhân
1. `growTitleFields()` đặt chiều cao ô bằng `scrollHeight`. Hàm này bị gọi khi ô đang ẩn: lúc đang mở tab Thuộc tính (trạng thái tab được nhớ qua lần tải lại trang), khi đổi tab bài, khi ở mục khác hoặc khi tắt song ngữ. Lúc ẩn, `scrollHeight = 0`, nên ô bị đặt cao 2px.
2. Lưới `repeat(auto-fit, minmax(320px, 1fr))` xếp các thẻ theo hàng, nên thẻ Chia slide ngắn để lại khoảng trống bên dưới, và thẻ Nền ở hàng 2 để trống bên phải.

## Thay đổi
- **js/app.js**
  - `growTitleFields()` bỏ qua ô đang ẩn (`getClientRects().length === 0`).
  - `setView('editor')` gọi lại `growTitleFields()`.
- **js/songs.js**: `setSongPanel()` và `syncBilingualUi()` gọi lại `growTitleFields()` khi ô hiện ra.
- **index.html**: các thẻ được thêm class `sec-split`, `sec-text`, `sec-bg`.
- **css/style.css**
  - Tab Thuộc tính dùng lưới 2 cột với `grid-template-areas`: trái là Chia slide + Chữ, phải là Nền, thẻ Nền kéo dài hết cột.
  - Khi khung bài hẹp hơn 700px (container query `songcard`), lưới chuyển về 1 cột.

## Kiểm tra
- Playwright (`scratchpad/bugs.mjs`, `bugs2.mjs`):
  - Mở tab Thuộc tính, tải lại trang, thêm bài, đổi tab bài, đổi mục, rồi về Nội dung: ô Title cao 40px, bằng ô Tác giả. Đã xem ảnh chụp.
  - Tab Thuộc tính ở khung rộng hiển thị 2 cột, không còn khoảng trống. Ở khung hẹp (cửa sổ 1000px) còn 1 cột.
  - Không có lỗi JS.
- `node tools/check.mjs` báo 0 lỗi.

## Lưu ý
Thư mục `bugs/` chứa ảnh chụp của người dùng. Báo cáo này không xoá và không commit thư mục đó.
