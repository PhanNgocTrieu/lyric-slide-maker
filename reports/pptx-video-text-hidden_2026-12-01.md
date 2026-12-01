# PowerPoint: chữ bị video nền che + vùng soạn thảo trống — 2026-12-01

## Phản hồi từ người dùng (sau bản nhúng video)
1. Video nền đã chạy, nhưng khi trình chiếu **chữ biến mất**: lúc đầu có chữ, video chạy một lúc thì chữ mất.
2. Vùng soạn thảo (khung xem slide lớn) của PowerPoint vẫn trống.

## Phân tích
- Trong file .pptx chữ vẫn còn và nằm đúng thứ tự: video ở dưới, rồi lớp làm tối, rồi chữ (đã kiểm tra XML).
  Chữ hiện rồi mất khi video chạy → nhiều khả năng PowerPoint (ảnh chụp cho thấy bản Mac) vẽ video đang phát
  **đè lên mọi đối tượng khác**. Không sửa được bằng thứ tự lớp trong file.
- Bản web: đã kiểm tra trình chiếu → thoát, khung "Xem trước" vẫn đủ slide và chữ (lỗi chỉ ở PowerPoint).

## Thay đổi
| File | Nội dung |
|---|---|
| `index.html` | Mục Nền (chỉ hiện ở chế độ Động): ô chọn **"Nhúng video vào PowerPoint"** (mặc định tắt) + giải thích. |
| `js/background-picker.js` | Hiện / ẩn ô chọn theo chế độ Tĩnh / Động. |
| `js/app.js` | Tùy chọn `pptVideo`, lưu vào bản nháp. |
| `js/export-pptx.js` | Tắt `pptVideo` → .pptx dùng ảnh tĩnh của video (chữ luôn hiện), có thông báo. Bật → nhúng video như bản trước. `viewProps.xml` giờ được **bỏ hẳn** (`removeViewProps`: xoá file, quan hệ trong `presentation.xml.rels` và khai báo trong `[Content_Types].xml`) để PowerPoint dùng hiển thị mặc định. Không còn dùng `VIEW_PROPS_XML`. |
| `js/i18n.js` | Chuỗi VI/EN: `chkPptVideo`, `hintPptVideo`, `videoPptxStill`. |

## Kiểm tra (Playwright, qua http://127.0.0.1)
| Tùy chọn | File | Nội dung |
|---|---|---|
| Tắt (mặc định) | 0.4 MB | Không có video; không còn `viewProps` (file, quan hệ, content type); XML hợp lệ |
| Bật | 12.4 MB | Có `bg-video.mp4` (1 bản) + ảnh bìa; không còn `viewProps`; XML hợp lệ |

Thông báo đúng cho từng trường hợp. Không có lỗi JS. **Chưa kiểm tra được trên PowerPoint thật.**

## Lưu ý / hạn chế
- Nếu PowerPoint trên máy bạn luôn vẽ video đè chữ thì không có cách nào giữ video trong .pptx mà vẫn thấy chữ.
  Muốn nền chuyển động có chữ: dùng nút **Trình chiếu** của web app, hoặc dùng nền GIF (GIF là ảnh nên chữ luôn nằm trên).
- Vùng soạn thảo trống: nếu bỏ `viewProps` vẫn chưa hết thì nguyên nhân nằm ở chỗ khác, cần thêm thông tin
  (phiên bản PowerPoint; file có nền ảnh tĩnh / không ảnh có bị không).
