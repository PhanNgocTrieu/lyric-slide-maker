# Sửa lỗi Repair: giá trị đổ bóng chữ vượt giới hạn

## Vấn đề
PowerPoint báo "found a problem with content… repair" với mọi file .pptx có chữ đổ bóng (kể cả không có nền động).
Bản thử không có video vẫn lỗi → lỗi nằm ở phần chung.

## Nguyên nhân
`addSlideText` tạo 1 object `shadow` dùng chung cho nhiều ô chữ (lời, lời tiếng Anh, tên đoạn). PptxGenJS sửa trực tiếp
object này (đổi pt → EMU, opacity → alpha), nên từ ô chữ thứ 2 giá trị bị nhân lại:
`alpha="6000000000"` (tối đa hợp lệ 100000), `blurRad="1290320000"`, `dir="324000000000"`. File tải về có 83 slide dính lỗi.

## Thay đổi
- `js/export-pptx.js`: `newShadow()` tạo object mới cho từng ô chữ.
- `.claude/skills/pptx-export/SKILL.md`: thêm quy tắc không dùng chung object tuỳ chọn của PptxGenJS.

## Kiểm tra
Xuất lại: toàn bộ 27 ô chữ có `blurRad=101600`, `dist=25400`, `dir=5400000`, alpha 60000. Chưa mở thử trên PowerPoint thật.

## Lưu ý
Bản sửa trước (đổi đuôi .png → .jpeg, image/jpg → image/jpeg) vẫn giữ: đúng chuẩn hơn, nhưng không phải nguyên nhân chính.

## Cập nhật: bỏ hẳn đổ bóng chữ trong .pptx
Theo yêu cầu (bóng không rõ), `addSlideText` không còn đặt `shadow` cho ô chữ nào → .pptx không có `outerShdw`.
Xuất thử: 0 slide có `outerShdw`, chữ vẫn đủ. Ô "Đổ bóng chữ" trên giao diện vẫn áp dụng cho xem trước / trình chiếu, không ảnh hưởng .pptx.

## Cập nhật 2: bỏ hẳn tính năng đổ bóng chữ
Xoá ô "Đổ bóng chữ" (`index.html`), chuỗi i18n `chkShadow` (VI/EN), `shadow` trong `readOptions` (`app.js`) và danh sách lưu bản nháp (`songs.js`),
biến CSS `--shadow` + các `text-shadow` / `box-shadow` của slide (`style.css`, `slides.js`), README. Bản nháp cũ còn khoá `shadow` thì bị bỏ qua.
Kiểm tra: không lỗi JS khi tải trang, .pptx không có `outerShdw`.
