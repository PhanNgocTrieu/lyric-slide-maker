# Bật lại nhúng video vào PowerPoint làm mặc định — 2026-12-01

## Bối cảnh
Lỗi "chữ biến mất khi video chạy" và "vùng soạn thảo trống" là do **WPS Office** khi trình chiếu,
không phải do file .pptx (người dùng xác nhận). Vì vậy video nhúng trong .pptx dùng được với Microsoft PowerPoint.

## Thay đổi
| File | Nội dung |
|---|---|
| `index.html` | Ô "Nhúng video vào PowerPoint" mặc định **bật**; sửa câu giải thích: chạy tốt trên Microsoft PowerPoint, WPS có thể không hiện chữ trên video → bỏ chọn để dùng ảnh tĩnh. |
| `js/i18n.js` | Sửa `hintPptVideo`, `videoPptxStill` (VI/EN) theo nội dung trên. |

Giữ nguyên: bỏ `viewProps.xml` (vô hại, PowerPoint dùng hiển thị mặc định).

## Lưu ý
- Ai đã lưu bản nháp với ô này đang tắt thì vẫn giữ trạng thái tắt (bản nháp ghi đè mặc định).
