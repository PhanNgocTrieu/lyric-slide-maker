---
name: feature-workflow
description: Quy trình chuẩn khi thêm tính năng, sửa lỗi hoặc thay đổi bất kỳ code nào trong Lyric Slide Maker (index.html, css/, js/). Dùng cho mọi task có sửa code — nó chỉ ra skill nào cần dùng ở từng bước.
---

# Quy trình làm một thay đổi trong Lyric Slide Maker

Đây là app web tĩnh (không build, không framework): `index.html` + `css/style.css` + các file `js/*.js`
dạng `<script>` thường (KHÔNG phải ES module) dùng chung scope toàn cục, nạp theo thứ tự trong `index.html`.
Mỗi file chỉ khai báo hằng / hàm; `js/app.js` nạp cuối và gọi các hàm `init…()`.

## 1. Hiểu trước khi sửa
- Đọc mục **Project structure** và **Architecture** trong `README.md`.
- Luồng vẽ: `render()` (app.js) → `buildSlides()` → `getBackground()` → `sizeSlides()` → `renderThumbnails()`.
  Trình chiếu (`presenter.js`) và xuất PowerPoint (`export-pptx.js`) dùng lại `state.slides`, nên 3 đầu ra luôn khớp nhau.
  Sửa cách tính bố cục / cỡ chữ thì sửa ở `slides.js`, đừng tính riêng ở presenter hay export.
- Lỗi liên quan .pptx: **hỏi người dùng mở file bằng phần mềm gì** (Microsoft PowerPoint, WPS, Keynote) trước khi sửa code.
  WPS hiển thị sai nhiều thứ mà file không có lỗi.

## 2. Nguyên tắc
- **Giữ tính năng cũ**: thêm chế độ / tùy chọn mới bên cạnh (tab, checkbox, select), không thay hành vi mặc định đang có,
  trừ khi người dùng yêu cầu rõ.
- **Bảo mật** (xem `reports/kiem-tra-bao-mat_2026-12-05.md`):
  - `index.html` có **Content-Security-Policy**. Thêm thư viện / font từ domain mới, `fetch` ra ngoài, hoặc sửa
    `<script>` nội tuyến chủ đề → phải sửa CSP (và mã băm sha256 của script đó, cách tính ghi ngay trên thẻ meta).
    Không dùng `onclick="…"` trong HTML, `eval`, `javascript:` — CSP chặn.
  - Script tải từ CDN phải có SRI (xem `PPTX_LIBRARY_INTEGRITY`).
  - Chữ người dùng nhập → `escapeHtml()` trước khi đưa vào `innerHTML`. Giá trị đọc từ localStorage phải kiểm tra
    kiểu (xem `sanitizePropFields` trong `songs.js`) — đừng chèn thẳng vào HTML / style.
- Không dùng `import`/`export`, không thêm bước build. Thư viện ngoài chỉ tải từ CDN khi cần (xem `loadPptxLibrary`).
- App phải chạy được khi mở trực tiếp `index.html` (`file://`). Tính năng cần `fetch` file local (video, font)
  thì phải có đường lui + thông báo khi chạy ở `file://`.
- Định dạng: thụt lề **4 dấu cách** (xem `.editorconfig`), CSS mỗi thuộc tính một dòng; không viết code dồn trên một dòng.
- Comment và tên hằng giải thích bằng **tiếng Việt**, ngắn gọn, giống code hiện có. Đặt hằng số "ma thuật" thành hằng có tên ở đầu file.
- Mọi chữ trên giao diện đi qua i18n (VI + EN) — xem skill `add-ui-option`.
- Không sửa tay `js/preset-backgrounds.js` (file sinh tự động) — xem skill `add-preset-background`.
- Không tạo file trong thư mục gốc dự án cho việc thử nghiệm: dùng thư mục scratchpad của phiên.

## 3. Các bước
1. Đọc code liên quan (dùng `grep -n` thay vì đọc cả file lớn; đừng grep vào `js/preset-backgrounds.js` vì nó rất nặng).
2. Sửa code. Thêm tùy chọn giao diện → làm theo skill `add-ui-option`.
3. `for f in js/*.js; do node --check "$f"; done`
4. Kiểm tra trên trình duyệt thật → skill `verify-in-browser` (đo số liệu + chụp ảnh và XEM ảnh).
   Thay đổi đụng tới .pptx → thêm skill `pptx-export` (mở zip, kiểm tra XML).
5. Cập nhật `README.md` (tiếng Anh) nếu hành vi người dùng thấy được thay đổi: Features, Usage, Architecture.
6. Viết báo cáo → skill `completion-report` (bắt buộc theo `CLAUDE.md`).
7. Chỉ commit / push khi người dùng yêu cầu → skill `commit-push`.
