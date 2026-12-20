# CLAUDE.md

Lyric Slide Maker: web app tĩnh (HTML + CSS + JS thuần, không build) tạo slide lời bài hát, trình chiếu và xuất .pptx.
Kiến trúc, cấu trúc thư mục: xem `README.md` (mục Development). Giao diện song ngữ VI/EN; comment code bằng tiếng Việt.

## Skills của dự án (`.claude/skills/`)
| Skill | Dùng khi |
|---|---|
| `feature-workflow` | Mọi task có sửa code — quy trình chuẩn, nguyên tắc, các bước |
| `add-ui-option` | Thêm tùy chọn / nút / chữ trên giao diện (i18n, lưu bản nháp, vẽ lại) |
| `verify-in-browser` | Kiểm tra bằng Playwright, chụp ảnh, đo cỡ chữ, bắt lỗi JS |
| `pptx-export` | Sửa phần xuất PowerPoint, video nền trong .pptx, tải font; điều tra lỗi file .pptx |
| `add-preset-background` | Thêm / xoá nền có sẵn trong `assets/` |
| `completion-report` | Viết báo cáo sau mỗi task (bắt buộc) |
| `commit-push` | Commit / push khi người dùng yêu cầu |

## Ghi nhớ nhanh
- Không có `npm` trên máy: chạy `node tools/check.mjs`, `node tools/build-video-posters.mjs`, `python3 tools/build-backgrounds.py`.
- Phiên bản app hiển thị ở đầu trang, khai báo trong `js/version.js` (`APP_VERSION`, `APP_BUILD_DATE`): tăng version + ngày mỗi lần commit thay đổi người dùng thấy được.
- Không đọc / grep `js/preset-backgrounds.js` (file sinh tự động, rất lớn).
- Giữ nguyên tính năng cũ khi thêm tính năng mới; thêm thành tùy chọn / tab riêng.
- Lỗi .pptx: hỏi phần mềm mở file (PowerPoint / WPS / Keynote) trước khi sửa code.

## Quy tắc khi hoàn thành task (Rule of completion)
Xem đầy đủ trong `.claude/report.md` và skill `completion-report`. Tóm tắt:
- Mỗi lần hoàn thành một task / cập nhật thay đổi: hiển thị báo cáo trong console (câu trả lời cuối).
- Đồng thời tạo file báo cáo trong thư mục `reports/` mô tả những gì đã thay đổi.
- Tên file: `<tên-thay-đổi>_<YYYY-MM-DD>.md` (ví dụ `reports/smart-line-wrap_2026-11-30.md`).
- Nội dung nên có: mục tiêu, nguyên nhân/vấn đề, các thay đổi theo từng file, cách kiểm tra + kết quả, lưu ý/hạn chế.
