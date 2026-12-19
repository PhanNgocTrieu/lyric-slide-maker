# Sửa lỗi Repair khi xuất .pptx có nền động (GIF / video)

## Mục tiêu
Tìm nguyên nhân PowerPoint báo "cần Repair" khi tải slide có nền động.

## Điều tra
Xuất thử .pptx nền GIF và nền MP4 (qua Playwright), giải nén, kiểm tra XML / quan hệ / content type.
XML của slide, `.rels`, section, `p:timing` đều hợp lệ. Tìm thấy 2 chỗ sai chuẩn OOXML:
1. PptxGenJS đặt tên ảnh nền `Slide-N-image-1.png` nhưng dữ liệu là JPEG (đuôi ≠ nội dung).
2. `[Content_Types].xml` khai báo `.jpg` là `image/jpg` (không có trong chuẩn, phải là `image/jpeg`);
   ảnh poster của video dùng đuôi này.

## Thay đổi
- `js/export-pptx.js`: thêm `sniffImageExt()` + `fixImageTypes()` (gọi trong `finalizePptx` sau `dedupeMedia`):
  đổi đuôi file ảnh theo nội dung thật (sửa `.rels`), đổi `image/jpg` → `image/jpeg`.

## Kiểm tra
Xuất lại nền GIF và MP4: ảnh nền là `.jpeg`, content type đúng, mọi XML parse được, quan hệ trỏ đúng file.

## Lưu ý
Máy không có PowerPoint nên chưa mở thử thật. Nếu vẫn Repair, cần biết phần mềm mở file (PowerPoint Mac/Windows, WPS, Keynote)
và nền là GIF hay video để điều tra tiếp.
