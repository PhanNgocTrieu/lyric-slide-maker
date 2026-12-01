# Video nền chạy được trong PowerPoint + sửa vùng xem slide bị trống — 2026-12-01

## Vấn đề (ảnh trong `output-test/not_fixed/`)
1. `_background_not_move.png`: tải .pptx với nền Động (video) → khi trình chiếu nền đứng yên.
   Nguyên nhân: code cố ý chỉ đưa **khung hình tĩnh** của video vào .pptx (toast "video nền không nhúng vào PowerPoint").
2. `_disappear_after_present.png`: sau khi trình chiếu trong PowerPoint, vùng soạn thảo chính trống, chỉ còn danh sách slide.
   Nguyên nhân khả nghi: PptxGenJS ghi cứng `ppt/viewProps.xml` với zoom 136% và vị trí cuộn `origin 216,312`,
   nên PowerPoint (nhất là trên Mac) mở lại vùng soạn thảo ở chỗ bị cuộn lệch, nhìn như trống.

## Thay đổi
| File | Nội dung |
|---|---|
| `js/export-pptx.js` | `exportPptx`: với nền video, đọc file video (`loadVideoForPptx`, gồm thời lượng, kích thước, ảnh bìa chưa làm tối). Tạo file bằng PptxGenJS rồi sửa lại bằng JSZip (`finalizePptx`). |
| `js/export-pptx.js` | `finalizePptx`: (1) thay `viewProps.xml` bằng bản "vừa cửa sổ" (zoom 100%, `varScale`, origin 0,0). (2) Nhúng video **1 lần** (`ppt/media/bg-video.mp4`, không nén lại), mọi slide cùng trỏ tới. Chèn `<p:pic>` video ở dưới cùng mỗi slide, cắt cho phủ kín 16:9 nếu tỉ lệ khác, kèm `<p:timing>` "Phát tự động + Lặp đến khi dừng + Tắt tiếng". Thêm content type mp4/jpg. |
| `js/export-pptx.js` | `buildPresentation` trả về `{ presentation, videoSlides }`. `addBackground` có tham số `withVideo`; tách hàm `addDimLayer` (lớp làm tối dùng chung cho GIF và video). |
| `js/i18n.js` | Bỏ `videoPptx`; thêm `videoPptxOk`, `videoPptxWebm`, `videoPptxFail`, `videoPptxFileProto` (VI/EN). |

## Kiểm tra
- Chạy trang qua `http://127.0.0.1` (Playwright Chromium), chọn nền Động "09 jesus birth by the fence", tải .pptx:
  - File 12.4 MB: video 11.9 MB chỉ xuất hiện **1 lần** (`ppt/media/bg-video.mp4`).
  - Slide lời có `<p:pic>` video + `<p:timing>`; slide đen cuối không có. Mọi file XML hợp lệ (parse được).
  - `viewProps.xml` đã thay. Toast "Đã nhúng video nền…". Không có lỗi JS.
- **Chưa kiểm tra được trong PowerPoint thật** (máy này không có PowerPoint / LibreOffice) → cần mở thử trên máy bạn.

## Lưu ý / hạn chế
- Mỗi slide là một video riêng trong PowerPoint, nên khi chuyển slide video chạy lại từ đầu (không liền mạch như bản web).
- WebM: PowerPoint không chạy được → vẫn dùng khung hình tĩnh, có thông báo; nên dùng MP4.
- Mở trang trực tiếp bằng `file://` thì trình duyệt chặn đọc file video → dùng khung hình tĩnh, có thông báo. Hãy chạy bằng `run.sh`.
- File .pptx nặng thêm bằng dung lượng video (~12 MB với video có sẵn).
- Lỗi vùng xem trống: đã sửa đúng nguyên nhân khả nghi nhất nhưng chưa xác nhận trên PowerPoint.
