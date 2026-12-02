# Đổi thụt lề toàn bộ code từ 2 sang 4 dấu cách — 2026-12-02

## Vấn đề / Mục tiêu
Code thụt lề 2 dấu cách khó đọc. Người dùng yêu cầu đổi toàn bộ code sang 4 dấu cách.

## Thay đổi
| File | Nội dung |
|---|---|
| `js/*.js` (trừ `preset-backgrounds.js`), `tools/check.mjs`, `tools/build-video-posters.mjs` | Thụt lề 2 → 4 dấu cách |
| `css/style.css`, `index.html`, `run.sh`, `package.json` | Thụt lề 2 → 4 dấu cách |
| `.editorconfig` (mới) | `indent_size = 4` cho mọi file (riêng `package-lock.json` giữ 2), UTF-8, LF, xuống dòng cuối file |
| `.claude/skills/feature-workflow/SKILL.md` | Thêm quy ước định dạng |

Quy tắc đổi (script trong scratchpad): n dấu cách đầu dòng → `(n // 2) * 4 + n % 2`.
**Không** đổi những chỗ khoảng trắng là dữ liệu:
- nội dung template literal nhiều dòng (lời ví dụ trong `example.js`, đoạn Python trong `tools/check.mjs`);
- heredoc Python trong `run.sh` (đã thụt 4 sẵn).

Comment đầu file vốn căn thẳng hàng theo chữ sau `/* ` (3 dấu cách) được giữ nguyên vị trí.
Khối HTML trong `font-download.js` được căn lại bằng tay (khoảng trắng HTML không ảnh hưởng hiển thị).

Không đổi:
- `js/preset-backgrounds.js`: file sinh tự động, chỉ có một dòng.
- `tools/build-backgrounds.py`: Python vốn đã thụt 4.
- Các file Markdown.

## Kiểm tra
- So từng file với bản gốc sau khi bỏ khoảng trắng đầu dòng: **không file nào khác** → chỉ đổi thụt lề.
- `node --check` mọi file JS / .mjs, `bash -n run.sh`, đọc `package.json` bằng JSON: đều ổn.
- `node tools/check.mjs`: 0 lỗi, danh sách slide + cỡ chữ **giống hệt** trước khi đổi.
- Chạy lại thử tab Tải font và bài đảo ngôn ngữ (Câu 1 / Verse 1): kết quả như trước, không lỗi JS.

## Lưu ý / hạn chế
- Diff của lần này rất lớn (gần như mọi dòng). Nên commit **riêng** để dễ xem lịch sử: `git blame --ignore-rev <mã commit>` có thể bỏ qua commit này.
- Chưa commit. Các thay đổi trước đó (tab Tải font, lời phía trên/dưới, ghép đoạn trùng tên) cũng chưa commit và giờ nằm lẫn trong cùng các file đã đổi thụt lề.
