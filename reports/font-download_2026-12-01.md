# Hỏi tải font chữ khi tải PowerPoint — 2026-12-01

## Vấn đề
Mở file .pptx trên máy chưa cài font (Be Vietnam Pro, Montserrat…) thì PowerPoint / WPS thay bằng font khác
→ chữ sai dáng, có thể lỗi dấu tiếng Việt, lệch khung.

## Thay đổi
| File | Nội dung |
|---|---|
| `assets/fonts/` (mới) | Font .ttf tĩnh (Regular + Bold) và giấy phép `OFL.txt` cho 4 font của app: `BeVietnamPro/`, `Montserrat/`, `RobotoCondensed/`, `NotoSerif/` (tổng ~1.8 MB, lấy từ Google Fonts). Đã kiểm tra đủ toàn bộ ký tự có dấu tiếng Việt. |
| `index.html` | Hộp thoại `#fontDlg` (Không, cảm ơn / Tải font). |
| `css/style.css` | Style hộp thoại (theo màu sáng / tối của giao diện). |
| `js/export-pptx.js` | Sau khi tải .pptx: `offerFontDownload` hỏi có tải font đang chọn không. Đồng ý → tải `font-<Tên-font>.zip` gồm 2 file .ttf + `OFL.txt` + file hướng dẫn cài (Windows / macOS). Font Arial (có sẵn trên máy) thì không hỏi. Không đọc được file font (mở trang bằng `file://`) → thông báo lấy trong thư mục `assets/fonts/...`. |
| `js/i18n.js` | Chuỗi VI/EN cho hộp thoại, thông báo, nội dung hướng dẫn cài. |

## Kiểm tra (Playwright, qua http://127.0.0.1)
| Font | Hộp thoại | Chọn | File tải về |
|---|---|---|---|
| Montserrat | có | Tải font | `Test.pptx`, `font-Montserrat.zip` (Regular, Bold, OFL.txt, hướng dẫn) |
| Be Vietnam Pro | có | Không | chỉ `Test.pptx` |
| Arial | không hỏi | — | chỉ `Test.pptx` |

Đã xem ảnh chụp hộp thoại. Không có lỗi JS.

## Lưu ý
- Chỉ có Regular + Bold: PowerPoint chọn font theo tên họ font nên chữ không đậm dùng Regular
  (bản xem trước web dùng độ đậm 500, nên trong PowerPoint chữ không đậm trông mảnh hơn một chút).
- Người mở file vẫn phải tự cài font (giải nén → cài) rồi mở lại PowerPoint / WPS.
- Font dùng giấy phép SIL OFL: được phân phối lại kèm file OFL.txt.
