# Nút "Xoá hợp âm" thay cho ô tick "Bỏ hợp âm" — 2026-12-05

## Mục tiêu
Lời có hợp âm viết lẫn trong câu (ví dụ dưới) không được bỏ hợp âm. Người dùng muốn đổi ô tick thành **nút bấm**: bấm vào thì xoá hợp âm ngay trong ô lời, rồi cập nhật lại ô lời bằng chữ đã sạch.

```
Ab.Tiếng chuông lừng vang Fm đón mừng Db đêm mầu nhiệm vinh Ab quang,
Eb Ngàn xưa muôn thiên sứ hân hoan bay Eb liệng Abca Eb vang:
```

## Nguyên nhân
Cách cũ chỉ bỏ 2 kiểu hợp âm:
- dòng chỉ có hợp âm;
- hợp âm trong ngoặc vuông `[Am]`.

Hợp âm đứng lẫn giữa các chữ (`vang Fm đón`), dính dấu chấm (`Ab.Tiếng`) hoặc dính liền chữ (`Abca`) đều bị giữ lại.

## Thay đổi
- **js/parser.js**
  - Thêm `stripChordsFromText` / `stripChordsFromLine` / `classifyChordWord`. Các kiểu được nhận ra:
    - dòng chỉ có hợp âm;
    - hợp âm trong `[ ]` hoặc `( )`;
    - từ đứng riêng là hợp âm (`Fm`, `Db`, `Bb7`, `Eb7`);
    - hợp âm dính dấu `.` hoặc `:` (`Ab.Tiếng` → `Tiếng`);
    - hợp âm có `#`/`b` dính liền 1–4 chữ thường (`Abca` → `ca`).
    - hợp âm có `m`/`7`/`sus`… nhưng không có `#`/`b`, dính liền một chữ có dấu tiếng Việt (`tang Fmchế` → `tang chế`, `Am7nghiêng` → `nghiêng`). Kiểu này luôn bị xoá, vì tiếng Việt không có chữ nào như vậy. Chữ không dấu (`Amen`, `Gmail`) thì không bị cắt. Bổ sung sau phản hồi của người dùng.
    - hợp âm sau dấu gạch nối, giữa một chữ bị tách đôi (`Jê-Db sus` → `Jê-sus`, `Ha-Em le-lu-ia` → `Ha-le-lu-ia`). Phần `Jê-` được nối liền với chữ kế tiếp. Bổ sung sau phản hồi của người dùng.
  - Chữ dễ nhầm với hợp âm (`A` tiếng Anh, `Em` tiếng Việt) và kiểu dính liền chữ chỉ bị xoá khi dòng đó có hợp âm rõ ràng khác. Chữ đầu dòng đứng trước một chữ thường (`Em yêu…`, `A mighty…`) được giữ.
  - Tên đoạn và dòng lệnh title/empty được giữ nguyên. Lời viết ngay sau tên đoạn (`ĐK: Am Ngàn xưa`) vẫn được làm sạch.
  - Xoá khoảng trắng thừa trước dấu câu.
  - `parseLyrics` không còn tự bỏ hợp âm. Bỏ hàm `removeInlineChords`.
- **index.html**
  - Bỏ ô tick `#chords`.
  - Thêm nút `#stripChords` "🎸 Xoá hợp âm" và dòng kết quả `#chordStatus`, nằm phía trên ô lời, bên trái công tắc Song ngữ.
- **js/app.js**
  - Hàm mới: `stripChordsInLyrics()`, `undoStripChords()`, `clearChordUndo()`.
  - Nút làm sạch ô lời của bài đang mở, và cả ô phía dưới khi bật song ngữ. Sau đó báo "Đã xoá n hợp âm · Hoàn tác".
  - Gõ tiếp vào ô lời hoặc đổi sang bài khác thì không hoàn tác được nữa.
  - Bỏ `chords` khỏi tuỳ chọn.
- **js/songs.js**: bỏ `chords` khỏi `PROP_FIELDS`; đổi bài thì xoá trạng thái hoàn tác.
- **js/i18n.js**: thêm `btnStripChords`, `tipStripChords`, `chordsRemoved`, `chordsNone`, `chordsUndo`; bỏ `chkChords`.
- **css/style.css**: `.lyrhead` chia 2 bên (nút ở trái, công tắc ở phải); thêm `.chordtool`.
- **README.md**: cập nhật mô tả tính năng.

## Kiểm tra
- Chạy bằng node với lời mẫu của người dùng: xoá 13 hợp âm, kết quả:
  ```
  Tiếng chuông lừng vang đón mừng đêm mầu nhiệm vinh quang,
  Ngàn xưa muôn thiên sứ hân hoan bay liệng ca vang:
  Ân điển vô biên cho nhân loại, Hoan hỉ, vô song cho muôn loài,
  Vì Hài Nhi Jê-sus đến, đem kỷ nguyên thanh bình!
  ```
- `Thế gian đầy tang Fmchế, sầu muộn vì họa binh đao,` → `Thế gian đầy tang chế, sầu muộn vì họa binh đao,`. Các chữ `Amen`, `Gmail`, `Emmanuel` được giữ.
- Hợp âm sau gạch nối:
  - `Vì Hài Nhi Jê-Db sus đến, Ab đem` → `Vì Hài Nhi Jê-sus đến, đem`;
  - `Jê-Bb7 sus Christ G` → `Jê-sus Christ`;
  - `Ha-Em le-lu-ia C` → `Ha-le-lu-ia`.
- Các trường hợp dễ nhầm được giữ đúng: "Em yêu Chúa", "A mighty fortress", "Amen, Amen", "Emmanuel". "Em Ngàn đời C ca ngợi" thì xoá được cả `Em` lẫn `C`.
- Playwright (`scratchpad/chordui.mjs`):
  - Bấm nút: ô lời và slide được cập nhật.
  - Hoàn tác: trả lại đúng chữ cũ.
  - Bấm lần nữa khi không còn hợp âm: báo "Không thấy hợp âm nào".
  - Không có lỗi JS. Đã xem ảnh chụp.
- `node tools/check.mjs` báo 0 lỗi.

## Lưu ý
- **Thay đổi hành vi**: trước đây ô tick tự bỏ hợp âm lúc tạo slide và không sửa ô lời. Giờ phải bấm nút, và ô lời bị sửa trực tiếp (có Hoàn tác). Bài cũ có dòng hợp âm sẽ hiện hợp âm trên slide cho tới khi bấm nút.
- Đây là cách nhận dạng theo kinh nghiệm. Từ viết hoa trùng tên hợp âm ở giữa một dòng có hợp âm (ví dụ "Em" giữa câu) sẽ bị xoá. Nếu sai thì bấm Hoàn tác.
- `Ha-Em le-lu-ia` khi dòng không có hợp âm nào khác thì được giữ nguyên, vì `Em` có thể là chữ.
- Hợp âm sau gạch nối có dấu câu dính kèm (`Jê-Db, sus`) chỉ bỏ được hợp âm, không nối lại được 2 phần của chữ.
