# Tạo skills cho dự án + cập nhật CLAUDE.md / README — 2026-12-01

## Mục tiêu
Để các lần cập nhật sau (của Claude Code hoặc agent khác) làm theo cùng một quy trình và quy ước của dự án:
quy trình làm tính năng, thêm tùy chọn giao diện, kiểm tra trên trình duyệt, xuất PowerPoint, thêm nền,
báo cáo, commit.

## Thay đổi
| File | Nội dung |
|---|---|
| `.claude/skills/feature-workflow/SKILL.md` | Quy trình chuẩn cho mọi thay đổi code: kiến trúc tóm tắt, nguyên tắc (giữ tính năng cũ, không ES module / build, chạy được ở `file://`, comment tiếng Việt, i18n), 7 bước và skill dùng ở từng bước. |
| `.claude/skills/add-ui-option/SKILL.md` | Checklist 6 chỗ khi thêm tùy chọn: HTML + thuộc tính i18n, `I18N.vi`/`en`, `readOptions()`, `SAVED_FIELDS`, vẽ lại, CSS theo biến màu; mẫu tab / hộp thoại. |
| `.claude/skills/verify-in-browser/SKILL.md` | `node tools/check.mjs` (không có npm), mẫu script Playwright, server http có `timeout` (không dùng `pkill`), selector hay dùng, đo cỡ chữ, chụp ảnh rồi tự xem. |
| `.claude/skills/pptx-export/SKILL.md` | Luồng `exportPptx` → `buildPresentation` → `finalizePptx` (bỏ viewProps, nhúng video 1 lần + timing tự chạy/lặp) → tải font; quy tắc sửa XML, thêm font; lệnh kiểm tra file .pptx; lưu ý WPS. |
| `.claude/skills/add-preset-background/SKILL.md` | Thêm nền vào `assets/`, chạy `build-video-posters.mjs` + `build-backgrounds.py`, không sửa tay `preset-backgrounds.js`. |
| `.claude/skills/completion-report/SKILL.md` | Quy tắc + mẫu file `reports/<tên>_<ngày>.md` và cách trình bày báo cáo trong câu trả lời. |
| `.claude/skills/commit-push/SKILL.md` | Quy ước commit: file không được commit, message tiếng Việt + attribution, dùng danh tính tác giả từ `git log` bằng `git -c` (máy chưa cấu hình git user). |
| `CLAUDE.md` | Giới thiệu dự án, bảng skills, ghi nhớ nhanh, giữ nguyên quy tắc báo cáo. |
| `README.md` | Cập nhật phần đã cũ: 2 chế độ cỡ chữ, ngắt dòng thông minh, video được nhúng vào .pptx (+ lưu ý WebM / `file://` / WPS), tải font, `assets/fonts/`, mô tả font fitting + `finalizePptx`, chạy check không cần npm. |
| `tools/build-video-posters.mjs` | Sửa comment cũ ("video không được nhúng vào .pptx"). |

## Kiểm tra
- Claude Code nhận đủ 7 skill (hiện trong danh sách skill khả dụng ngay sau khi tạo).
- `node tools/check.mjs` chạy OK (10 slide, 0 lỗi) — lệnh dùng trong skill `verify-in-browser` đúng với máy này.

## Lưu ý
- Không tạo `AGENTS.md`, `.mcp.json`, subagents hay hooks: dự án nhỏ, chưa cần. Có thể thêm sau nếu dùng nhiều công cụ AI khác nhau
  (khi đó chuyển phần chung của `CLAUDE.md` sang `AGENTS.md`).
- Chưa commit.
