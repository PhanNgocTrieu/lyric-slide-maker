---
name: commit-push
description: Commit và push thay đổi của Lyric Slide Maker lên GitHub theo đúng quy ước dự án (message tiếng Việt, danh tính tác giả, file không được commit). Chỉ dùng khi người dùng yêu cầu commit / push.
---

# Commit & push

Chỉ làm khi người dùng yêu cầu. Nhánh làm việc: `main` (remote `origin` = GitHub `PhanNgocTrieu/lyric-slide-maker`).

1. `git status --short` — xem lại. **Không commit**: `output-test/` (ảnh test của người dùng), `tools/out/`, `*.pptx`,
   `node_modules/`, file trong scratchpad. Các mục này đã có trong `.gitignore`; nếu thấy file lạ thì hỏi trước.
2. `git add -A` (sau khi chắc chắn danh sách sạch).
3. Message tiếng Việt: dòng đầu ngắn gọn mô tả thay đổi, sau đó gạch đầu dòng các ý chính, cuối cùng dòng attribution
   theo hướng dẫn của hệ thống (ví dụ `Co-Authored-By: Claude … <noreply@anthropic.com>`).
4. Máy này **chưa cấu hình git user** → dùng danh tính của các commit trước, chỉ cho lần commit đó, không sửa config:
   ```bash
   git log -1 --format='%an <%ae>'     # lấy tên / email tác giả
   git -c user.name="<tên>" -c user.email="<email>" commit -q -F - <<'MSG'
   …
   MSG
   ```
5. `git push origin main` rồi `git log --oneline -1` và `git status --short` để xác nhận.
6. Báo lại mã commit + những gì nằm trong commit. Commit/push không cần file báo cáo trong `reports/`.
