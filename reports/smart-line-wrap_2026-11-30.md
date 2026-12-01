# Ngắt dòng thông minh để chữ câu dài không bị nhỏ — 2026-11-30

## Vấn đề
- App luôn ưu tiên giữ mỗi câu trên 1 dòng. Câu dài (vd. "Tán dương Ngài không thôi, tán dương đời đời")
  chạm chiều rộng slide nên dừng ở ~47px; tăng "Cỡ chữ tối đa" không có tác dụng, trong khi câu ngắn vẫn to lên
  → các slide có cỡ chữ không đều.
- Bật "Cỡ chữ đồng đều": mọi slide lấy cỡ nhỏ nhất → cả bài bị kẹt ở ~47px dù kéo slider bao nhiêu.

## Thay đổi
| File | Nội dung |
|---|---|
| `js/slides.js` | `fitFontSize` đo cả 2 cách (giữ 1 dòng / cho xuống dòng) và chọn theo tùy chọn `wrap`. Chế độ `auto`: xuống dòng khi câu không đạt cỡ tối đa trên 1 dòng và xuống dòng giúp chữ to hơn ≥ 3% (`WRAP_GAIN`). Chế độ `oneLine`: giữ cách cũ (chỉ xuống dòng khi < 44px). Lưu `slide.oneLineSize`. |
| `js/slides.js` | "Cỡ chữ đồng đều": sau khi lấy cỡ chung, quyết định 1 dòng / xuống dòng **cho từng slide** (`oneLineSize >= cỡ chung`) thay vì áp 1 quyết định cho cả bài. |
| `js/slides.js` | `linesHtml`: tách mỗi câu thành các vế `.ph` sau dấu `, ; :` để ưu tiên ngắt dòng ở dấu câu. |
| `css/style.css` | `.ln` và `.ph`: `text-wrap: balance` (chia dòng đều); `.ph` là `inline-block`. |
| `index.html` | Thêm ô chọn **Ngắt dòng**: "Tự động (giữ cỡ chữ to)" (mặc định) / "Ưu tiên mỗi câu 1 dòng". |
| `js/app.js` | Đọc tùy chọn `wrap`, lưu vào bản nháp. |
| `js/i18n.js` | Chuỗi VI/EN cho tùy chọn mới; sửa tooltip "Cỡ chữ đồng đều". |

## Kiểm tra
Chạy Playwright (Chromium headless) với lời có câu dài, 2 câu/slide. Cỡ chữ (px trên slide 1280px):

| Vị trí | Chế độ | Slider | Trước | Sau |
|---|---|---|---|---|
| Giữa | không đồng đều | 100% | 47 / 84 / 82 | 84 / 84 / 82 |
| Giữa | không đồng đều | 140% | 47 / 118 / 82 | 112 / 118 / 118 |
| Giữa | đồng đều | 100% | 47 cả bài | 82 cả bài |
| Giữa | đồng đều | 140% | 47 cả bài | 112 cả bài |
| Phía dưới | đồng đều | 100–140% | 47 cả bài | 58 cả bài |

- Ảnh chụp slide: câu dài ngắt đúng sau dấu phẩy. Không có lỗi JS.

## Lưu ý / hạn chế
- Vị trí "Phía dưới (livestream)": vùng chữ thấp (~31% chiều cao) nên câu dài chỉ lên ~58px với 2 câu/slide — giới hạn chiều cao; dùng 1 câu/slide để chữ to hơn.
- Xuất .pptx: PowerPoint tự ngắt dòng trong khung chữ (không có `balance` / ưu tiên dấu phẩy), chỗ ngắt có thể khác xem trước; cỡ chữ vẫn giống.
- Chưa commit.
