---
name: completion-report
description: Viết báo cáo khi hoàn thành một task hoặc cập nhật thay đổi trong Lyric Slide Maker — in tóm tắt ở câu trả lời và tạo file reports/<tên-thay-đổi>_<YYYY-MM-DD>.md theo mẫu. Bắt buộc sau mỗi task có sửa file (quy tắc trong CLAUDE.md).
---

# Báo cáo hoàn thành

Quy tắc (`.claude/report.md`, `CLAUDE.md`): mỗi lần xong task → (1) báo cáo trong câu trả lời, (2) tạo file trong `reports/`.

- Tên file: `reports/<tên-thay-đổi-kebab-case>_<YYYY-MM-DD>.md` — ngày lấy theo ngày hiện tại của phiên.
- Task chỉ hỏi đáp / chỉ commit-push (không sửa file) → không cần file, nói rõ điều đó trong câu trả lời.
- Viết bằng **tiếng Việt**. Không bịa số liệu: chỉ ghi những gì đã thật sự chạy / đo.

## Mẫu
```markdown
# <Tiêu đề thay đổi> — <YYYY-MM-DD>

## Vấn đề / Mục tiêu
<người dùng gặp gì hoặc muốn gì; nguyên nhân nếu là lỗi>

## Thay đổi
| File | Nội dung |
|---|---|
| `js/...` | <hàm / hằng nào, làm gì> |

## Kiểm tra
<cách kiểm tra (Playwright, check.mjs, mở zip…) + bảng kết quả trước / sau; "Không có lỗi JS">
<ghi rõ những gì CHƯA kiểm tra được>

## Lưu ý / hạn chế
- <giới hạn, việc người dùng cần làm, trạng thái commit>
```

## Câu trả lời trong chat
Mở đầu bằng kết quả, rồi `## Báo cáo`: thay đổi chính, bảng kết quả, lưu ý, danh sách file đã sửa,
đường dẫn file báo cáo, và hỏi có commit không (nếu chưa commit).
