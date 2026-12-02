# Tách phần tải font thành tab "Tải font" riêng — 2026-12-02

## Vấn đề / Mục tiêu
Trước đây, sau khi bấm "Tải PowerPoint", app luôn hiện hộp thoại hỏi có tải font đang dùng không.
Người dùng muốn tách riêng: tải PowerPoint chỉ tải .pptx; khi cần font thì vào một tab riêng để chọn font và tải về.

## Thay đổi
| File | Nội dung |
|---|---|
| `index.html` | Thay tiêu đề "Xem trước" bằng thanh tab `#mainTabs` (👁 Xem trước / 🔤 Tải font). Bọc lưới slide vào `#previewPane`, thêm `#fontsPane` (giới thiệu, nút Chọn tất cả / Bỏ chọn, số font đã chọn, nút "Tải font đã chọn (.zip)", danh sách `#fontList`). Bỏ hộp thoại `#fontDlg`. Nạp thêm `js/font-download.js` |
| `js/font-download.js` (mới) | Chuyển `FONT_FILES` từ export-pptx.js sang. `setMainTab()`, `renderFontList()` (thẻ font: ô chọn, tên, câu mẫu tiếng Việt + tiếng Anh viết bằng chính font đó, nhãn "Đang dùng"; Arial ghi "có sẵn, không cần tải"), `selectAllFonts()`, `downloadSelectedFonts()` (1 file .zip: mỗi font 1 thư mục gồm 2 file .ttf + OFL.txt, kèm hướng dẫn cài), `initFontDownload()` |
| `js/export-pptx.js` | Bỏ `offerFontDownload()`, `askFontDownload()`, `FONT_FILES` và lời gọi hỏi tải font sau khi lưu .pptx |
| `js/app.js` | Gọi `initFontDownload()` |
| `js/i18n.js` | Bỏ các key `fontDlg*`; thêm `tabFonts`, `fontsIntro`, `fontsAll`, `fontsClear`, `fontsDownload`, `fontsCount`, `fontsNone`, `fontsInUse`, `fontsBuiltIn` (VI + EN); sửa hướng dẫn cài cho trường hợp nhiều font |
| `css/style.css` | Bỏ style `#fontDlg`, `.dlg-btns`; thêm style tab, thanh công cụ và thẻ font (mỗi thuộc tính một dòng) |
| `README.md`, `.claude/skills/pptx-export/SKILL.md` | Mô tả tab Tải font, file mới, cách thêm font |

Hành vi:
- Lần đầu mở tab: font đang dùng cho slide được chọn sẵn. Lựa chọn được giữ khi đổi tab / đổi ngôn ngữ.
- Chọn 1 font → `font-<Tên>.zip`; chọn nhiều → `fonts-lyric-slides.zip`.

## Kiểm tra
Playwright (http, Chromium headless):

| Kiểm tra | Kết quả |
|---|---|
| Mở trang | Tab Xem trước hiện, tab font ẩn |
| Chọn font Oswald rồi mở tab Tải font | 9 thẻ (8 font + Arial), chỉ Oswald được chọn và có nhãn "Đang dùng" |
| Tải 1 font | `font-Oswald.zip`: `Oswald/` (Regular, Bold, OFL.txt) + hướng dẫn cài |
| Chọn thêm Nunito, Dancing Script và tải | "Đã chọn 3 font", `fonts-lyric-slides.zip` có 3 thư mục, mỗi thư mục 3 file |
| Bỏ chọn / Chọn tất cả | 0 font (nút tải bị khoá) / 8 font |
| Quay về Xem trước, bấm Tải PowerPoint | Không còn hộp thoại hỏi font |
| `node tools/check.mjs` | Xuất .pptx 10 slide, 0 lỗi |

- Đã chụp ảnh và xem tab ở chế độ sáng và tối: câu mẫu hiện đúng font, dấu tiếng Việt đúng.
- Không có lỗi JS / console.

Chưa kiểm tra: tải font khi mở `index.html` bằng `file://` (trình duyệt chặn đọc file, app sẽ báo lấy font trong thư mục `assets/fonts/`, như trước).

## Lưu ý / hạn chế
- JSZip đi kèm thư viện PptxGenJS nên lần tải font đầu tiên cần mạng để tải thư viện từ CDN (giống tải PowerPoint).
- Chưa commit.
