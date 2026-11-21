# Slide lời bài hát

Dán lời bài hát vào, trang tự chia thành slide để trình chiếu hoặc tải về PowerPoint (.pptx).

## Chạy

Không cần build. Mở `index.html` bằng trình duyệt (double-click) là chạy.

Khi sửa code, dùng VS Code + extension **Live Server** (chuột phải `index.html` → *Open with Live Server*) để trang tự tải lại mỗi khi lưu file.

## Tự kiểm tra (Playwright)

Cài một lần: `npm install && npx playwright install chromium`

```
npm run check                                   # dùng lời ví dụ có sẵn
npm run check -- loi.txt                        # dùng lời trong file
npm run check -- --lang=vi --per=4 --pos=bottom # đổi tuỳ chọn
```

Script `tools/check.mjs` mở trang bằng Chromium headless, in danh sách slide (tên đoạn, lời, cỡ chữ), chụp ảnh toàn trang + từng slide, xuất thử .pptx rồi đọc lại nội dung, và báo lỗi JS/console/mạng. Kết quả nằm ở `tools/out/`. Thoát với mã 1 nếu có lỗi.

## Cấu trúc

```
index.html          Khung giao diện
css/style.css       Toàn bộ style (giao diện + slide + màn hình trình chiếu)
js/parser.js        Tách lời thành đoạn: nhận tên đoạn (ĐK, Phiên khúc, [Chorus]…),
                    bỏ hợp âm, tự lặp điệp khúc, chia đều số dòng mỗi slide
js/app.js           Tuỳ chọn, tạo nền (canvas), tự co cỡ chữ, xem trước, trình chiếu,
                    lưu bản nháp vào localStorage
js/export-pptx.js   Xuất .pptx bằng PptxGenJS (tải từ CDN khi bấm nút)
```

Các file JS là script thường (không phải ES module) để mở trực tiếp bằng `file://` vẫn chạy. Thứ tự nạp trong `index.html`: `parser.js` → `export-pptx.js` → `app.js`.

## Ghi chú

- **Cỡ chữ:** slide được đo ở kích thước gốc 1280×720 px (hàm `fit` trong `app.js`), rồi hiển thị bằng đơn vị `cqw` nên đúng tỉ lệ ở mọi kích thước. Khi xuất PowerPoint: pt = px × 0.75.
- **Link lời bài hát:** trình duyệt chặn đọc nội dung từ trang khác (CORS), nên hiện tại phải copy/dán lời. Muốn dán link là tự lấy lời thì cần một backend nhỏ (VD: Node/Express) tải trang về rồi tách lời.
- **Font khi xuất .pptx:** PowerPoint dùng font cài trên máy. Nếu máy chiếu không có font đã chọn thì PowerPoint sẽ thay font khác; chọn Arial cho chắc.
