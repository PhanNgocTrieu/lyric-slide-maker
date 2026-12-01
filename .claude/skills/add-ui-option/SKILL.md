---
name: add-ui-option
description: Cách thêm một tùy chọn / ô nhập / nút / chuỗi chữ mới vào giao diện Lyric Slide Maker (song ngữ VI/EN, tự lưu bản nháp, tự vẽ lại). Dùng khi thêm checkbox, select, slider, tab, hộp thoại hoặc bất kỳ chữ nào hiển thị cho người dùng.
---

# Thêm tùy chọn giao diện

## Checklist (đủ cả 6 chỗ)
1. **`index.html`** — đặt control trong `<aside>` ở đúng mục (`Bài hát`, `Chia slide`, `Chữ`, `Nền`). Mỗi control có `id`.
   Gắn chữ bằng thuộc tính i18n, chữ trong HTML là bản tiếng Việt mặc định:
   `data-i18n` (text), `data-i18n-html` (có thẻ), `data-i18n-ph` (placeholder), `data-i18n-title` (tooltip), `data-i18n-aria`.
   Dùng class có sẵn: `label.f`, `.hint`, `.checks` + `label.chk`, `.seg` (tab bar: `button[data-mode]`, nút đang chọn có class `on`), `.row`.
2. **`js/i18n.js`** — thêm key vào **cả** `I18N.vi` và `I18N.en` (thiếu EN sẽ hiện tiếng Việt). Chuỗi có biến dùng `{n}` và `t('key', { n })`.
3. **`js/app.js` → `readOptions()`** — đọc giá trị vào object `options` (`value(id)`, `checked(id)`, số thì `+value(id)`).
   Mọi chỗ khác (slides.js, export-pptx.js, presenter.js) chỉ đọc từ `options`, không đọc DOM.
4. **`js/app.js` → `SAVED_FIELDS`** — thêm `id` để giá trị được lưu vào `localStorage` và khôi phục khi tải lại trang.
5. **Vẽ lại** — mọi `aside input/select/textarea` đã tự gọi `scheduleRender()` khi có sự kiện `input`.
   Nút (tab, button) không phát `input` → tự gọi `render()` trong `onclick` (gắn trong `initControls()`).
   Tab dùng `<input type="hidden">` lưu giá trị + hàm đồng bộ giao diện gọi ở đầu `render()` (ví dụ `syncSizeModeUi()`).
6. **CSS** — dùng biến màu có sẵn (`--panel`, `--txt`, `--mut`, `--line`, `--acc`, `--field`…) để đúng cả chế độ sáng / tối.
   Thêm style mới ở cuối `css/style.css`, có comment tiếng Việt cho từng khối.

## Lưu ý
- Tùy chọn chỉ có nghĩa ở một chế độ (ví dụ chế độ Động của nền) → ẩn / hiện bằng thuộc tính `hidden`
  trong hàm cập nhật giao diện tương ứng (`updateImageModeUi()` trong `background-picker.js`, `syncSizeModeUi()` trong `app.js`).
- Không ghi đè lựa chọn người dùng khi đổi chế độ; nếu cần giới hạn thì giới hạn lúc đọc (ví dụ `readLinesPerSlide()`).
- Đổi giá trị mặc định: bản nháp cũ trong `localStorage` vẫn ghi đè mặc định — nói rõ điều này với người dùng.
- Hộp thoại: dùng `<dialog>` + `<form method="dialog">`, nút có `value`, đọc `dialog.returnValue` (ví dụ `askFontDownload()`).
