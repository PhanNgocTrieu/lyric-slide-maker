# Kiểm tra bảo mật toàn dự án — 2026-12-05

## Mục tiêu
Rà toàn bộ dự án tìm vấn đề bảo mật và bổ sung những gì còn thiếu.

## Phạm vi đã rà
- Mọi chỗ chèn HTML: `innerHTML`, `insertAdjacentHTML`, `data-i18n-html`.
- Tài nguyên ngoài: CDN PptxGenJS, Google Fonts.
- Dữ liệu nạp lại từ localStorage.
- Ảnh / video tải lên hoặc dán vào.
- `fetch`: video, font.
- `postMessage`, `eval`, `window.open`, liên kết `target=_blank`.
- `run.sh`.
- Khoá bí mật trong các file đã commit.

## Phát hiện
| # | Vấn đề | Mức độ | Trạng thái |
|---|---|---|---|
| 1 | **Bản nháp có thể chèn mã (stored XSS).** Thuộc tính của từng bài (màu chữ…) đọc từ localStorage được chèn thẳng vào `style="…"` trong `innerHTML` của slide. Một bản nháp bị sửa (`fgEn: '#fff"><img src=x onerror=…>'`) **chạy được JavaScript**; đã tái hiện trên code cũ. Rủi ro thật khi trang chạy trên GitHub Pages: mọi repo của `username.github.io` dùng chung origin, nên dùng chung localStorage. | Trung bình | Đã sửa |
| 2 | **PptxGenJS tải từ CDN không có SRI.** CDN bị xâm nhập thì mã lạ chạy với toàn quyền trên trang. | Trung bình | Đã sửa |
| 3 | **Không có Content-Security-Policy**, tức không có lớp chặn thứ hai khi lọt XSS. | Thấp (gia cố) | Đã thêm |
| — | Chữ người dùng nhập (lời, tên bài, flow, tác giả, tên đoạn) đều đi qua `escapeHtml`. | — | Ổn |
| — | Ảnh tải lên / dán chỉ hiển thị qua `<img>`, CSS và canvas nên SVG không chạy được script. Video dùng blob URL. | — | Ổn |
| — | Không có `eval` / `new Function` / `postMessage` lạ. `Function("return this")` trong thư viện không bao giờ chạy trên trình duyệt. | — | Ổn |
| — | `run.sh` chỉ mở ở `127.0.0.1`. Không có khoá bí mật trong repo. Phụ thuộc duy nhất là Playwright, chỉ dùng để test. | — | Ổn |

## Thay đổi
- **js/songs.js**: thêm `sanitizePropFields()` và `HEX_COLOR_RE`. Khi khôi phục bản nháp, mỗi thuộc tính phải đúng kiểu của ô nhập tương ứng, sai thì dùng giá trị mặc định:
  - ô tick: chỉ nhận true/false;
  - ô chọn: chỉ nhận một trong các lựa chọn có sẵn;
  - ô màu: chỉ nhận `#rrggbb`;
  - ô số và thanh kéo: chỉ nhận số, giới hạn trong min–max;
  - `sizeMode`: chỉ nhận `auto` hoặc `fixed`.
- **js/export-pptx.js**: hằng `PPTX_LIBRARY_INTEGRITY` (sha384) và `loadScript(src, integrity)` đặt `integrity` + `crossOrigin='anonymous'`. Hai CDN trả về cùng một file nên dùng chung một mã băm.
- **index.html**: thẻ `<meta http-equiv="Content-Security-Policy">`:
  - `script-src 'self'` + mã băm sha256 của script chủ đề + jsDelivr + unpkg;
  - `style-src 'self' 'unsafe-inline'` + Google Fonts (slide dùng `style=""`);
  - `font-src` Google Fonts;
  - `img-src`, `media-src` và `connect-src`: `'self' data: blob:`;
  - `object-src 'none'; base-uri 'none'; form-action 'none'`.
- **README.md**: thêm mục Security.
- **.claude/skills/feature-workflow/SKILL.md**: thêm quy tắc bảo mật: phải sửa CSP khi thêm domain hoặc script nội tuyến, dùng SRI, escape HTML, kiểm tra dữ liệu localStorage.

## Kiểm tra (Playwright, cả `file://` và `http://`)
- **Bản nháp độc hại**:
  - code cũ: chèn được `<img>`, `onerror` chạy;
  - code mới: không chèn được.
  - Các giá trị sai được thay bằng mặc định: `per: '99'` → `'2'`, `font: 'Evil'` → Be Vietnam Pro, `fontPx: '9999'` → `'140'`, `dim: 'abc'` → `'45'`. Màu hợp lệ của bài khác vẫn giữ (`#ABCDEF` → `#abcdef`).
- **CSP** chặn cả 4 cách chạy mã chèn vào trang: thuộc tính `onerror`, `<script>` nội tuyến, script từ domain lạ và liên kết `javascript:`.
- **SRI**: giả lập CDN trả về file bị sửa → thư viện không được nạp, mã lạ không chạy, trang báo "Không tải được thư viện".
- **Không làm hỏng tính năng**: các phần sau vẫn chạy và không có cảnh báo CSP nào:
  - xuất .pptx (`file://` và `http://`);
  - xuất 2 video nền (qua http);
  - tải font .zip;
  - Google Fonts;
  - chế độ sáng / tối;
  - `node tools/check.mjs` báo 0 lỗi.

## Lưu ý / đề xuất thêm (chưa làm)
- **Google Fonts**: mỗi lần mở trang, trình duyệt gửi IP người dùng tới Google. Font đã có sẵn trong `assets/fonts/`, nên có thể tự phục vụ font (`@font-face`) để không còn yêu cầu ra ngoài và bỏ Google khỏi CSP. Có thể làm nếu cần.
- Thẻ meta CSP không hỗ trợ `frame-ancestors` (chặn nhúng trang vào iframe của trang khác). Nếu cần thì phải đặt header ở máy chủ; GitHub Pages không cho đặt header.
- Không giới hạn dung lượng ảnh / video tải lên. File quá lớn chỉ làm chậm tab của chính người dùng, không phải lỗ hổng.
- Đổi phiên bản PptxGenJS thì phải tính lại mã SRI. Sửa script chủ đề trong `index.html` thì phải tính lại mã băm CSP. Cách tính đã ghi trong code.
