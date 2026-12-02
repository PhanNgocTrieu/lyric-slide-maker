# Sửa giao diện mục Nền khi kéo nhỏ phần chỉnh sửa — 2026-12-02

## Vấn đề / Mục tiêu
Ảnh `need_fix.png`: khi kéo thanh bên trái nhỏ lại (~300px), mục **Nền** bị vỡ bố cục:
- 4 ô màu chia 4 cột quá hẹp → nhãn ("Background 2", "Below-line text") xuống dòng, các ô màu lệch cao thấp.
- Ô chọn "Gradient background" nằm trong lưới 2 cột → chữ bị ngắt thành 2 dòng, cách xa ô tick.

## Thay đổi
| File | Nội dung |
|---|---|
| `css/style.css` | `.colors label`: `justify-content: space-between`, `line-height`, `min-width: 0` → ô màu luôn thẳng hàng ở đáy dù nhãn dài ngắn khác nhau. Thêm `@container (max-width:340px)` ở cuối file: ô màu chia 2 cột, `.checks` 1 cột |

Độ rộng mặc định (400px) giữ nguyên 4 cột như cũ; chỉ khi phần chỉnh sửa hẹp hơn (~ dưới 380px) mới đổi sang 2 cột.

## Kiểm tra
Playwright (Chromium, `file://`), đặt độ rộng thanh bên qua `localStorage`, chụp ảnh và xem:

| Độ rộng | Ngôn ngữ | Cột ô màu | Ô màu thẳng hàng |
|---|---|---|---|
| 300px | EN, VI | 2 | Có (2 hàng, mỗi hàng cùng độ cao) |
| 370px | EN | 2 | Có |
| 400px | EN | 4 | Có (nhãn "Below-line text" xuống dòng nhưng ô màu vẫn thẳng) |

- Ô "Gradient background" nằm trên 1 dòng ở mọi độ rộng.
- `node tools/check.mjs`: 0 lỗi. Không có lỗi JS.

## Lưu ý / hạn chế
- Các nhóm ô chọn khác (`.checks`) cũng chuyển 1 cột khi thanh bên hẹp, để chữ không bị ngắt.
