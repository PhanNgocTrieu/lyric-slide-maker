# Tên file .pptx: worship_<YYYYMMDD>.pptx — 2026-12-05

## Mục tiêu
File PowerPoint xuất ra có tên theo dạng `worship_<YYYYMMDD>.pptx`, ví dụ `worship_20261205.pptx`.

## Trước đây
Tên file lấy theo tên các bài, nối bằng " + " (ví dụ `Bài A + Bài B.pptx`). Nếu không có tên bài thì file tên là `loi-bai-hat.pptx`.

## Thay đổi
- **js/export-pptx.js**
  - `pptxFileName(date = new Date())` trả về `worship_` + năm, tháng, ngày theo giờ máy, tháng và ngày luôn có 2 chữ số.
  - Thêm hằng `PPTX_FILE_PREFIX = 'worship_'`.
  - Tiêu đề bên trong file (`presentation.title`) vẫn là tên các bài.
- **README.md**: mục Download PowerPoint ghi tên file mới.

## Kiểm tra
- Playwright (`scratchpad/fname.mjs`):
  - Bấm "Tải PowerPoint" tải về file `worship_20261205.pptx`.
  - `pptxFileName(new Date(2027, 0, 3))` trả về `worship_20270103.pptx` (có số 0 ở đầu tháng và ngày).
  - Không có lỗi JS.
- `node tools/check.mjs` báo 0 lỗi.

## Lưu ý
Xuất nhiều lần trong cùng một ngày thì trình duyệt tự thêm `(1)`, `(2)`… vào tên file.
