/* Ngôn ngữ giao diện (vi / en) và chế độ sáng / tối.

   Chỉ đổi chữ trên giao diện — nội dung slide (lời, tên đoạn) không bị ảnh hưởng.
   Gắn chữ vào HTML bằng thuộc tính:
     data-i18n="key"        → textContent
     data-i18n-html="key"   → innerHTML (chữ có thẻ <b>, <br>)
     data-i18n-ph="key"     → placeholder
     data-i18n-title="key"  → title (tooltip)
     data-i18n-aria="key"   → aria-label
   Chữ có biến: t('count', { n: 5 }) thay {n} trong chuỗi.
   Thêm chữ mới: thêm cùng key vào CẢ HAI bảng vi và en. */

const I18N = {
    vi: {
        // Đầu trang
        docTitle: 'Tạo slide lời bài hát',
        appName: 'Slide lời bài hát',
        pptxTip: 'Tải về file PowerPoint',
        pptxLong: 'Tải PowerPoint',
        present: 'Trình chiếu',
        langTip: 'Ngôn ngữ giao diện',
        toLight: 'Chuyển sang chế độ sáng',
        toDark: 'Chuyển sang chế độ tối',

        // Mục "Bài hát"
        secSong: 'Bài hát',
        lblTitle: 'Tên bài (phía trên)',
        lblTitleMono: 'Tên bài',
        phTitle: 'VD: Ân điển lạ lùng',
        lblTitleEn: 'Tên bài (phía dưới)',
        phTitleEn: 'VD: Amazing Grace — không bắt buộc',
        hintTitle: 'Nhấn <b>Enter</b> để xuống dòng — VD: mashup 2 bài thì ghi mỗi tên bài 1 dòng.',
        lblArtist: 'Tác giả / ca sĩ',
        phArtist: 'Không bắt buộc',
        lblLyrics: 'Lời phía trên',
        lblLyricsMono: 'Lời bài hát',
        chkUseFlow: 'Dùng flow',
        btnStripChords: 'Xoá hợp âm',
        tipStripChords: 'Xoá hợp âm (C, Am, F#m7, Bb/D…) khỏi chữ trong ô lời — kể cả hợp âm viết lẫn giữa các chữ',
        chordsRemoved: 'Đã xoá {n} hợp âm',
        chordsNone: 'Không thấy hợp âm nào',
        chordsUndo: 'Hoàn tác',
        tipUseFlow: 'Bật: slide theo thứ tự trong ô Flow. Tắt: slide theo thứ tự trong ô lời',
        chkBilingual: 'Song ngữ (2 ngôn ngữ)',
        tipBilingual: 'Slide có 2 phần lời: phía trên và phía dưới đường kẻ (VD tiếng Việt + tiếng Anh)',
        panelContent: 'Nội dung slide',
        panelProps: 'Thuộc tính slide',
        propsIntro: 'Thuộc tính riêng của bài này. Bài mới thêm sẽ chép thuộc tính của bài đang mở.',
        propsApplyAll: 'Áp dụng cho tất cả bài',
        propsAppliedAll: 'Đã áp dụng thuộc tính này cho {n} bài',
        phLyrics: 'Dán lời hiện ở nửa trên slide vào đây (ngôn ngữ nào cũng được)…\n\nMỗi đoạn cách nhau 1 dòng trống.\nDòng như “ĐK:”, “Lời 1”, “[Chorus]” sẽ được nhận ra là tên đoạn.',
        hintLyrics: '<b>Dòng trống</b> = sang đoạn mới. Ghi lại “ĐK” một mình ở chỗ cần hát lại điệp khúc, trang sẽ tự chèn lại lời điệp khúc.<br>Dòng <b>title</b> = chèn slide tựa đề (<b>title: Tên trên | Tên dưới</b> để ghi tựa riêng, VD bài thứ 2 trong mashup) · dòng <b>empty</b> = chèn slide trống.',
        example: 'Xem ví dụ',
        lblLyricsEn: 'Lời phía dưới',
        phLyricsEn: 'Dán lời hiện ở nửa dưới slide vào đây để làm slide 2 ngôn ngữ…\n\nGhi tên đoạn (Lời 1, ĐK… hoặc Verse 1, Chorus…) để tự ghép với đoạn tương ứng ở ô phía trên.',
        biHint: 'Lời ô trên hiện ở nửa trên, lời ô dưới ở nửa dưới, có đường kẻ ngăn ở giữa. Ngôn ngữ nào ở trên cũng được (VD: tiếng Anh trên, tiếng Việt dưới). Để trống thì slide chỉ có một phần lời.',
        biMissing: 'Chưa có lời phía dưới cho: {x}.',
        biUnused: 'Đoạn phía dưới không ghép được: {x}.',
        biFix: 'Đặt tên đoạn giống nhau ở 2 bên (VD: Lời 1 ↔ Verse 1, ĐK ↔ Chorus, Cầu nối ↔ Bridge) để tự ghép.',
        unnamed: '(đoạn không tên)',

        // Mục "Chia slide"
        secSplit: 'Chia slide',
        lblPer: 'Số dòng mỗi slide',
        per1: '1 dòng',
        per2: '2 dòng',
        per3: '3 dòng',
        per4: '4 dòng',
        per6: '6 dòng',
        perAll: 'Cả đoạn trên 1 slide',
        chkRepeat: 'Tự lặp điệp khúc',
        chkTitleSlide: 'Slide tựa đề',
        chkEndBlank: 'Slide đen cuối bài',
        chkShowLabel: 'Hiện tên đoạn',
        chkColorLyrics: 'Tô màu lời theo đoạn',
        lblSecColors: 'Màu chữ từng đoạn',
        lblTitleSize: 'Cỡ chữ tựa đề tối đa',
        titleSizeVal: '{px}px ≈ {pt}pt',
        tipTitleSize: 'Tựa đề tự thu nhỏ nếu tên bài dài không vừa khung',
        chkTitleColor: 'Màu riêng cho tựa đề',
        colTitle: 'Tựa đề',
        colTitleEn: 'Tựa đề phía dưới',
        secColorsReset: 'Màu mặc định',
        secColorsHint: 'Đoạn chưa đổi màu dùng màu mặc định (tự chọn tông đậm / nhạt theo nền).',
        tipSecColor: 'Bấm để đổi màu chữ của đoạn {name}',
        secColorCustom: '(đã đổi)',
        lblLabLang: 'Tên đoạn hiển thị',
        labEn: 'Tiếng Anh (Verse, Chorus, Bridge…)',
        labVi: 'Tiếng Việt (Lời, Điệp khúc, Cầu nối…)',
        labBoth: 'Cả hai (Lời 1 · Verse 1)',

        // Mục "Chữ"
        secText: 'Chữ',
        lblFont: 'Font',
        lblPos: 'Vị trí',
        posCenter: 'Giữa màn hình',
        posTop: 'Phía trên',
        posBottom: 'Phía dưới (livestream)',
        lblSizeMode: 'Cỡ chữ',
        sizeAuto: 'Tự động vừa khung',
        sizeFixed: 'Cố định (px)',
        tipSizeAuto: 'Tự thu nhỏ chữ cho vừa khung từng slide',
        tipSizeFixed: 'Chọn cỡ chữ theo px; câu dài tự xuống dòng, mọi slide cùng cỡ chữ',
        lblFontPx: 'Cỡ chữ lời',
        fontPxVal: '{px}px ≈ {pt}pt trong PowerPoint',
        fixedHint: 'Câu chạm mép slide sẽ tự xuống dòng. Tối đa {n} dòng mỗi slide ({mode}).',
        fixedModeBi: 'song ngữ',
        fixedModeSingle: '1 ngôn ngữ',
        fitMax: 'Cỡ lớn nhất vừa mọi slide: <b>{n}px</b>',
        fitUse: 'Dùng cỡ này',
        fitWarnMsg: '⚠ {n} slide sắp đầy khung chữ (≥ 90%): {list}.',
        fitOverMsg: '⛔ {n} slide bị tràn khung chữ: {list}. Hãy giảm cỡ chữ hoặc số dòng mỗi slide.',
        fitSumWarn: '⚠ {n} slide sắp đầy',
        fitSumOver: '⛔ {n} slide bị tràn',
        lblScale: 'Cỡ chữ tối đa',
        lblWrap: 'Ngắt dòng',
        wrapAuto: 'Tự động (giữ cỡ chữ to)',
        wrapOneLine: 'Ưu tiên mỗi câu 1 dòng',
        tipWrap: 'Câu dài không vừa 1 dòng ở cỡ chữ tối đa thì xuống dòng (chia đều 2 dòng), để mọi câu cùng cỡ chữ',
        chkBold: 'Chữ đậm',
        chkUpper: 'VIẾT HOA',
        chkSameSize: 'Cỡ chữ đồng đều',
        tipSameSize: 'Mọi slide lời dùng chung 1 cỡ chữ (theo slide nhiều dòng nhất)',

        // Mục "Nền"
        secBg: 'Nền',
        thBlack: 'Đen',
        thNavy: 'Xanh đêm',
        thGreen: 'Xanh lá',
        thWarm: 'Ấm',
        thPurple: 'Tím',
        thWhite: 'Trắng',
        colBg: 'Màu nền',
        colBg2: 'Màu nền 2',
        colFg: 'Màu chữ',
        colFgEn: 'Chữ phía dưới',
        tipFgEn: 'Màu lời phía dưới đường kẻ trên slide 2 ngôn ngữ',
        chkGrad: 'Nền chuyển màu',
        lblBgImg: 'Ảnh nền',
        modeStatic: 'Tĩnh',
        modeDynamic: 'Động (GIF, video)',
        tipStatic: 'Ảnh tĩnh: .jpg, .png, .webp',
        tipDynamic: 'Ảnh động .gif, video .mp4 / .webm',
        presetsStatic: 'Ảnh có sẵn',
        presetsDynamic: 'GIF & video có sẵn',
        upStatic: 'Ảnh của bạn',
        upDynamic: 'GIF / video của bạn',
        pasteImg: 'Dán ảnh',
        tipPaste: 'Dán ảnh đang copy trong clipboard',
        clearImg: 'Bỏ ảnh',
        hintUpStatic: 'Hoặc copy một ảnh (từ web, ảnh chụp màn hình…) rồi nhấn <b>Ctrl+V</b> ở bất kỳ đâu trên trang.',
        hintUpDynamic: 'Chọn file <b>.gif</b>, <b>.mp4</b> hoặc <b>.webm</b>. GIF chuyển động ở mọi nơi, kể cả PowerPoint. Video chạy khi <b>trình chiếu</b> (xem trước chỉ hiện khung hình tĩnh); trong PowerPoint video được thay bằng khung hình tĩnh.',
        lblDim: 'Làm tối ảnh nền',

        // Xem trước & trình chiếu
        splitAria: 'Kéo để đổi độ rộng cột xem trước',
        splitTip: 'Kéo để đổi độ rộng · nhấp đúp để đặt lại',
        preview: 'Xem trước',
        count: '{n} slide · bấm vào slide để trình chiếu từ đó',
        emptyB: 'Chưa có slide nào',
        emptyP: 'Dán lời bài hát vào khung soạn lời, slide sẽ hiện ở đây.',
        pBlack: 'Màn đen',
        keys: '← → / Space · B màn đen · Esc thoát',
        pClose: '✕ Thoát',
        tagTitle: 'TỰA ĐỀ',
        tagBlank: 'MÀN ĐEN',
        tagEmpty: 'TRỐNG',

        // Thông báo
        noSlides: 'Chưa có slide nào',
        badImg: 'Không đọc được ảnh này',
        pasted: 'Đã dán ảnh nền từ clipboard',
        clipNoImg: 'Clipboard không có ảnh — hãy copy một ảnh trước',
        clipDenied: 'Trình duyệt không cho đọc clipboard — hãy nhấn Ctrl+V trên trang',
        exBusy: 'Ô lời bài hát đang có nội dung — xoá trước rồi bấm lại',
        needStatic: 'Chế độ Tĩnh chỉ nhận ảnh (.jpg, .png, .webp) — chuyển sang Động để dùng GIF hoặc video',
        needGif: 'Chế độ Động chỉ nhận .gif hoặc video (.mp4, .webm) — chuyển sang Tĩnh để dùng ảnh thường',
        tabFonts: 'Tải font',
        // Thanh điều hướng, tab bài hát, Hướng dẫn
        navAria: 'Điều hướng',
        navEditor: 'Soạn lời',
        navSlides: 'Slides',
        navFonts: 'Tải font',
        navHelp: 'Hướng dẫn',
        songN: 'Bài {n}',
        songAdd: 'Thêm bài',
        songAddTip: 'Thêm bài hát — slide tạo theo thứ tự các tab',
        songRemove: 'Xoá bài',
        songRemoveConfirm: 'Xoá “{x}”? Tên bài, lời và flow của bài này sẽ mất.',
        songTabsTip: 'Bấm để mở bài · giữ chuột vào tab rồi kéo để đổi thứ tự',
        hintLyricsShort: '<b>Dòng trống</b> = sang đoạn mới · ghi tên đoạn (<b>Câu 1</b>, <b>ĐK</b>…) ở đầu mỗi đoạn.',
        optFlow: '(thứ tự hát, không bắt buộc)',
        flowHelpLink: 'Bảng tên đoạn',
        helpSongsH: 'Làm nhiều bài trong một lần',
        helpSongs: '<p>Mỗi bài là một <b>tab</b> ở đầu khung soạn lời. Bấm <b>+ Thêm bài</b> để tạo bài mới — mỗi bài có tên bài, lời và flow riêng.</p><p>Slide được tạo <b>theo thứ tự tab</b>: bài 1 → bài 2 → bài 3… Mỗi bài có slide tựa đề riêng (nếu bật “Slide tựa đề”) và slide đen sau bài (nếu bật “Slide đen cuối bài”).</p><p>Mỗi bài có 2 phần: <b>Nội dung slide</b> (tên bài, flow, lời — bật <b>Song ngữ</b> để có lời phía trên và phía dưới) và <b>Thuộc tính slide</b> (số dòng, chữ, màu, nền) riêng cho bài đó. Bài mới chép thuộc tính của bài đang mở; nút <b>Áp dụng cho tất cả bài</b> chép thuộc tính sang mọi bài.</p><p><b>Đổi thứ tự:</b> giữ chuột (hoặc ngón tay) vào tab khoảng nửa giây rồi kéo sang vị trí mới. <b>Xoá bài:</b> nút × trên tab.</p><p>Flow của mỗi bài chỉ tìm đoạn trong lời của bài đó, nên bài nào cũng có thể ghi <b>Câu 1 -&gt; ĐK</b> mà không bị lẫn với bài khác.</p><p>Bấm <b>Slides</b> ở thanh bên trái để xem toàn bộ slide dạng lưới; mỗi bài có một dòng tên ngăn cách.</p>',
        helpLyricsH: 'Viết lời',
        helpFlowH: 'Flow — thứ tự hát và bảng tên đoạn',
        helpBiH: 'Slide 2 ngôn ngữ',
        // Flow
        flowIntro: 'Ghi thứ tự hát các đoạn, VD: <b>Câu 1 -&gt; ĐK -&gt; Câu 2 -&gt; ĐK -&gt; ĐK</b>. Tên đoạn phải khớp với tên đoạn trong ô lời (Câu / Lời / Verse, ĐK / Điệp khúc / Chorus, Cầu nối / Bridge…), chữ trong ngoặc như <b>Câu 1 (verse 1)</b> được bỏ qua.<br>Ngăn cách bằng <b>-&gt;</b>, <b>-</b>, dấu phẩy hoặc xuống dòng (VD <b>Câu 1 - ĐK - Câu 2</b>) · <b>ĐK x2</b> = hát 2 lần · <b>title</b> / <b>empty</b> = slide tựa đề / slide trống. Tắt <b>Dùng flow</b> hoặc để trống thì slide theo thứ tự trong ô lời.<br>Mỗi bài (tab) có flow riêng và chỉ tìm đoạn trong lời của bài đó. Nếu vẫn gộp nhiều bài trong <b>một</b> ô lời (ngăn bằng dòng <b>title</b>): mỗi bước tìm đoạn trong bài hiện tại. <b>title: Tên bài</b> chuyển sang bài đó (kèm slide tựa đề), <b>Bài 2</b> chuyển bài không tạo slide — VD: <b>Câu 1 -&gt; ĐK -&gt; title: Bài B -&gt; Câu 1 -&gt; ĐK</b>.',
        lblFlow: 'Flow',
        phFlow: 'VD: Câu 1 -> ĐK -> Câu 2 -> ĐK -> ĐK',
        flowFromLyrics: 'Lấy theo thứ tự lời',
        flowClear: 'Xoá flow',
        flowNoParts: 'Ô lời chưa có đoạn nào có tên — ghi tên đoạn (Câu 1, ĐK…) trong lời để dùng flow.',
        flowEmpty: 'Flow đang trống — slide theo thứ tự trong ô lời.',
        flowOk: '{n} bước, {s} slide theo flow.',
        flowBad: '{n} bước không khớp với đoạn nào trong lời nên bị bỏ qua.',
        flowNotFound: 'Không có đoạn này trong lời',
        flowUnknown: 'Không nhận ra tên đoạn — xem bảng tên đoạn',
        flowRefTitle: 'Bảng tên đoạn có thể ghi',
        flowRefHint: 'Mỗi bước phải dùng một trong các tên dưới đây (không phân biệt hoa thường), thêm số nếu có: <b>Câu 1</b>, <b>Verse 2</b>. Viết tắt khác như <b>L1</b>, <b>V1</b>, <b>C</b> sẽ không được nhận ra.',
        flowRefKind: 'Loại đoạn',
        flowRefNames: 'Có thể ghi',
        flowRefExample: 'Ví dụ',
        flowRefRepeat: 'Lặp lại bước',
        flowSlides: '{n} slide',
        flowSongStep: 'Bài {n}',
        flowNoSong: 'Lời chỉ có {n} bài',
        flowNotFoundAny: 'Không có đoạn này trong bài nào',
        flowOtherSong: 'Bài {cur} không có đoạn này — đang lấy của Bài {from}',
        flowBorrowed: '{n} bước đang lấy đoạn của bài khác — kiểm tra lại.',
        flowRefSong: 'Chuyển bài (mashup)',
        fontsIntro: 'PowerPoint dùng font đã cài trên <b>máy trình chiếu</b>. Máy chưa cài font sẽ hiện chữ bằng font khác (sai dấu, lệch khung). Chọn font cần dùng rồi tải về — file .zip có font (Regular + Bold), giấy phép và hướng dẫn cài.',
        fontsAll: 'Chọn tất cả',
        fontsClear: 'Bỏ chọn',
        fontsDownload: 'Tải font đã chọn (.zip)',
        fontsCount: 'Đã chọn {n} font',
        fontsNone: 'Chưa chọn font nào',
        fontsInUse: 'Đang dùng',
        fontsBuiltIn: 'Có sẵn trên Windows / macOS — không cần tải',
        fontDlFail: 'Không tải được font — lấy trực tiếp trong thư mục {dir} của app (hoặc mở trang bằng run.sh)',
        fontReadmeName: 'HUONG-DAN-CAI-FONT.txt',
        fontReadme: 'CÀI FONT {font}\r\n\r\nWindows: giải nén file .zip, mở từng thư mục font, chọn các file .ttf, chuột phải → "Install for all users" (Cài đặt cho mọi người dùng).\r\nmacOS: giải nén, nhấp đúp từng file .ttf → "Install Font" (Cài đặt phông chữ).\r\nSau khi cài, tắt hẳn rồi mở lại PowerPoint / WPS.\r\n\r\nGiấy phép: SIL Open Font License (OFL.txt) — được dùng và chia sẻ miễn phí.\r\n',
        chkPptVideo: 'Nhúng video vào PowerPoint',
        secAnim: 'Animated slide',
        chkPptContinuous: 'Video chạy liền (mỗi bài 1 slide)',
        lblPptFade: 'Thời gian chuyển lời',
        secondsVal: '{s} giây',
        hintAnim: 'Chỉ dùng khi nền là video (tab Động) và bật "Nhúng video vào PowerPoint". PowerPoint chạy lại video từ đầu mỗi khi sang slide khác, nên chế độ này dồn cả bài vào 1 slide: video chạy liên tục, mỗi lần bấm Next lời cũ mờ đi và lời mới hiện ra. Đổi lại không còn từng slide lời riêng trong file .pptx.',
        tipPptContinuous: 'Mỗi bài chỉ 1 slide, video không bị chạy lại từ đầu khi chuyển lời. Bấm Next trong PowerPoint để đổi lời (hiệu ứng mờ dần); không còn từng slide lời riêng để sửa',
        hintPptVideo: 'Video tự chạy và lặp lại khi trình chiếu bằng Microsoft PowerPoint. WPS Office có thể không hiện chữ trên video — khi đó bỏ chọn để dùng ảnh tĩnh của video.',
        videoPptxStill: 'File PowerPoint dùng ảnh tĩnh của video nền (bật "Nhúng video vào PowerPoint" ở mục Nền để nhúng video)',
        videoPptxOk: 'Đã nhúng video nền vào PowerPoint — tự chạy, lặp lại và tắt tiếng khi trình chiếu',
        videoPptxWebm: 'PowerPoint không chạy được video WebM — file dùng khung hình tĩnh. Hãy dùng video MP4',
        videoPptxFail: 'Không đọc được file video ({x}) — file dùng khung hình tĩnh của video',
        videoPptxFileProto: 'trang đang mở trực tiếp từ file; hãy mở bằng run.sh (http://localhost)',
        pptxLib: 'Không tải được thư viện PowerPoint',
        downloaded: 'Đã tải {x}',
        dlFail: 'Không tải được: {x}',
        pptxErr: 'Có lỗi khi tạo file',
    },

    en: {
        // Header
        docTitle: 'Lyric slide maker',
        appName: 'Lyric slides',
        pptxTip: 'Download as a PowerPoint file',
        pptxLong: 'Download PowerPoint',
        present: 'Present',
        langTip: 'Interface language',
        toLight: 'Switch to light mode',
        toDark: 'Switch to dark mode',

        // "Song" section
        secSong: 'Song',
        lblTitle: 'Title (above)',
        lblTitleMono: 'Title',
        phTitle: 'e.g. Ân điển lạ lùng',
        lblTitleEn: 'Title (below)',
        phTitleEn: 'e.g. Amazing Grace — optional',
        hintTitle: 'Press <b>Enter</b> for a new line — e.g. for a mashup of 2 songs, put each title on its own line.',
        lblArtist: 'Author / artist',
        phArtist: 'Optional',
        lblLyrics: 'Above-line lyrics',
        lblLyricsMono: 'Lyrics',
        chkUseFlow: 'Use flow',
        btnStripChords: 'Remove chords',
        tipStripChords: 'Remove chords (C, Am, F#m7, Bb/D…) from the text in the lyrics box — including chords written between words',
        chordsRemoved: 'Removed {n} chords',
        chordsNone: 'No chords found',
        chordsUndo: 'Undo',
        tipUseFlow: 'On: slides follow the order in the Flow box. Off: slides follow the order of the lyrics box',
        chkBilingual: 'Bilingual (2 languages)',
        tipBilingual: 'Slides with two lyric parts: above and below a divider (e.g. Vietnamese + English)',
        panelContent: 'Slide content',
        panelProps: 'Slide properties',
        propsIntro: 'These properties belong to this song only. A new song copies the properties of the open song.',
        propsApplyAll: 'Apply to all songs',
        propsAppliedAll: 'Applied these properties to {n} songs',
        phLyrics: 'Paste the lyrics for the top half of the slide here (any language)…\n\nSeparate sections with a blank line.\nLines like “ĐK:”, “Lời 1”, “[Chorus]” are recognized as section names.',
        hintLyrics: '<b>Blank line</b> = new section. Write “ĐK” (or “Chorus”) on its own line where the chorus repeats and its lyrics are inserted again.<br>A <b>title</b> line inserts a title slide (<b>title: Above | Below</b> for a custom title, e.g. the 2nd song of a mashup) · an <b>empty</b> line inserts an empty slide.',
        example: 'See example',
        lblLyricsEn: 'Below-line lyrics',
        phLyricsEn: 'Paste the lyrics for the bottom half of the slide here to make bilingual slides…\n\nAdd section names (Verse 1, Chorus… or Lời 1, ĐK…) to match them with the sections in the box above.',
        biHint: 'The box above fills the top half of the slide, this box the bottom half, with a divider in between. Either language can go on top (e.g. English above, Vietnamese below). Leave empty for single-language slides.',
        biMissing: 'No below-line lyrics for: {x}.',
        biUnused: 'Below-line sections not matched: {x}.',
        biFix: 'Use matching section names on both sides (e.g. Lời 1 ↔ Verse 1, ĐK ↔ Chorus, Cầu nối ↔ Bridge) so they pair up.',
        unnamed: '(unnamed section)',

        // "Slides" section
        secSplit: 'Slides',
        lblPer: 'Lines per slide',
        per1: '1 line',
        per2: '2 lines',
        per3: '3 lines',
        per4: '4 lines',
        per6: '6 lines',
        perAll: 'Whole section on 1 slide',
        chkRepeat: 'Auto-repeat chorus',
        chkTitleSlide: 'Title slide',
        chkEndBlank: 'Black slide after song',
        chkShowLabel: 'Show section names',
        chkColorLyrics: 'Color lyrics by section',
        lblSecColors: 'Text color per section',
        lblTitleSize: 'Max title size',
        titleSizeVal: '{px}px ≈ {pt}pt',
        tipTitleSize: 'Long titles shrink automatically to fit the slide',
        chkTitleColor: 'Custom title color',
        colTitle: 'Title',
        colTitleEn: 'Below-line title',
        secColorsReset: 'Default colors',
        secColorsHint: 'Sections you have not changed use the default color (dark / light tone picked from the background).',
        tipSecColor: 'Click to change the text color of {name}',
        secColorCustom: '(changed)',
        lblLabLang: 'Section name language',
        labEn: 'English (Verse, Chorus, Bridge…)',
        labVi: 'Vietnamese (Lời, Điệp khúc, Cầu nối…)',
        labBoth: 'Both (Lời 1 · Verse 1)',

        // "Text" section
        secText: 'Text',
        lblFont: 'Font',
        lblPos: 'Position',
        posCenter: 'Center',
        posTop: 'Top',
        posBottom: 'Bottom (livestream)',
        lblSizeMode: 'Font size',
        sizeAuto: 'Auto fit',
        sizeFixed: 'Fixed (px)',
        tipSizeAuto: 'Shrink text to fit each slide',
        tipSizeFixed: 'Pick a size in px; long lines wrap, every slide uses the same size',
        lblFontPx: 'Lyric size',
        fontPxVal: '{px}px ≈ {pt}pt in PowerPoint',
        fixedHint: 'Lines that reach the slide edge wrap automatically. Up to {n} lines per slide ({mode}).',
        fixedModeBi: 'bilingual',
        fixedModeSingle: 'single language',
        fitMax: 'Largest size that fits every slide: <b>{n}px</b>',
        fitUse: 'Use this size',
        fitWarnMsg: '⚠ {n} slides almost fill the text area (≥ 90%): {list}.',
        fitOverMsg: '⛔ {n} slides overflow the text area: {list}. Lower the font size or lines per slide.',
        fitSumWarn: '⚠ {n} almost full',
        fitSumOver: '⛔ {n} overflowing',
        lblScale: 'Max font size',
        lblWrap: 'Line breaks',
        wrapAuto: 'Auto (keep text large)',
        wrapOneLine: 'Prefer one line per lyric',
        tipWrap: 'Lyrics too long for one line at the max size wrap onto two balanced lines, so every lyric keeps the same size',
        chkBold: 'Bold',
        chkUpper: 'UPPERCASE',
        chkSameSize: 'Uniform font size',
        tipSameSize: 'All lyric slides share one font size (set by the slide with the most lines)',

        // "Background" section
        secBg: 'Background',
        thBlack: 'Black',
        thNavy: 'Midnight blue',
        thGreen: 'Green',
        thWarm: 'Warm',
        thPurple: 'Purple',
        thWhite: 'White',
        colBg: 'Background',
        colBg2: 'Background 2',
        colFg: 'Text',
        colFgEn: 'Below-line text',
        tipFgEn: 'Color of the lyrics below the divider on bilingual slides',
        chkGrad: 'Gradient background',
        lblBgImg: 'Background image',
        modeStatic: 'Static',
        modeDynamic: 'Dynamic (GIF, video)',
        tipStatic: 'Still images: .jpg, .png, .webp',
        tipDynamic: 'Animated .gif, video .mp4 / .webm',
        presetsStatic: 'Preset images',
        presetsDynamic: 'Preset GIFs & videos',
        upStatic: 'Your image',
        upDynamic: 'Your GIF / video',
        pasteImg: 'Paste',
        tipPaste: 'Paste the image on your clipboard',
        clearImg: 'Remove',
        hintUpStatic: 'Or copy an image (from the web, a screenshot…) and press <b>Ctrl+V</b> anywhere on the page.',
        hintUpDynamic: 'Pick a <b>.gif</b>, <b>.mp4</b> or <b>.webm</b> file. GIFs animate everywhere, including PowerPoint. Videos play in the <b>presenter</b> (the preview shows a still frame); in PowerPoint they are replaced by a still frame.',
        lblDim: 'Darken background image',

        // Preview & presenter
        splitAria: 'Drag to resize the preview column',
        splitTip: 'Drag to resize · double-click to reset',
        preview: 'Preview',
        count: '{n} slides · click a slide to present from there',
        emptyB: 'No slides yet',
        emptyP: 'Paste lyrics in the editor and the slides appear here.',
        pBlack: 'Black',
        keys: '← → / Space · B black screen · Esc exit',
        pClose: '✕ Exit',
        tagTitle: 'TITLE',
        tagBlank: 'BLACK',
        tagEmpty: 'EMPTY',

        // Messages
        noSlides: 'No slides yet',
        badImg: 'Couldn’t read this image',
        pasted: 'Pasted background from the clipboard',
        clipNoImg: 'No image on the clipboard — copy one first',
        clipDenied: 'The browser blocked clipboard access — press Ctrl+V on the page instead',
        exBusy: 'The lyrics box isn’t empty — clear it and click again',
        needStatic: 'Static mode only takes images (.jpg, .png, .webp) — switch to Dynamic to use a GIF or video',
        needGif: 'Dynamic mode only takes .gif or video files (.mp4, .webm) — switch to Static to use a regular image',
        tabFonts: 'Download fonts',
        // Navigation, song tabs, Help
        navAria: 'Navigation',
        navEditor: 'Lyrics',
        navSlides: 'Slides',
        navFonts: 'Fonts',
        navHelp: 'Help',
        songN: 'Song {n}',
        songAdd: 'Add song',
        songAddTip: 'Add a song — slides follow the order of the tabs',
        songRemove: 'Remove song',
        songRemoveConfirm: 'Remove “{x}”? Its title, lyrics and flow will be lost.',
        songTabsTip: 'Click to open a song · press and hold a tab, then drag to reorder',
        hintLyricsShort: '<b>Blank line</b> = new section · put a section name (<b>Verse 1</b>, <b>Chorus</b>…) at the start of each section.',
        optFlow: '(singing order, optional)',
        flowHelpLink: 'Section names',
        helpSongsH: 'Several songs at once',
        helpSongs: '<p>Each song is a <b>tab</b> at the top of the editor. Click <b>+ Add song</b> for a new one — every song has its own title, lyrics and flow.</p><p>Slides follow <b>the order of the tabs</b>: song 1 → song 2 → song 3… Each song gets its own title slide (when “Title slide” is on) and a black slide after it (when “Black slide after song” is on).</p><p>Each song has two parts: <b>Slide content</b> (title, flow, lyrics — tick <b>Bilingual</b> for above- and below-line lyrics) and <b>Slide properties</b> (lines, text, colours, background) for that song only. A new song copies the properties of the open song; <b>Apply to all songs</b> copies them to every song.</p><p><b>Reorder:</b> press and hold a tab for about half a second, then drag it. <b>Remove:</b> the × on the tab.</p><p>A song’s flow only looks in that song’s lyrics, so every song can use <b>Verse 1 -&gt; Chorus</b> without mixing them up.</p><p>Click <b>Slides</b> in the left bar to see every slide in a grid, with a name row between songs.</p>',
        helpLyricsH: 'Writing lyrics',
        helpFlowH: 'Flow — singing order and section names',
        helpBiH: 'Bilingual slides',
        // Flow
        flowIntro: 'Write the order the sections are sung, e.g. <b>Verse 1 -&gt; Chorus -&gt; Verse 2 -&gt; Chorus -&gt; Chorus</b>. Section names must match the names in the lyrics box (Verse / Câu / Lời, Chorus / ĐK / Điệp khúc, Bridge / Cầu nối…); text in brackets such as <b>Câu 1 (verse 1)</b> is ignored.<br>Separate steps with <b>-&gt;</b>, <b>-</b>, commas or new lines (e.g. <b>Verse 1 - Chorus - Verse 2</b>) · <b>Chorus x2</b> = sing twice · <b>title</b> / <b>empty</b> = title slide / empty slide. Turn <b>Use flow</b> off or leave it empty to follow the order of the lyrics box.<br>Each song (tab) has its own flow and only looks in its own lyrics. If you still put several songs in <b>one</b> lyrics box (split by <b>title</b> lines): each step looks in the current song. <b>title: Song name</b> switches to that song (with a title slide), <b>Song 2</b> switches without a slide — e.g. <b>Verse 1 -&gt; Chorus -&gt; title: Song B -&gt; Verse 1 -&gt; Chorus</b>.',
        lblFlow: 'Flow',
        phFlow: 'e.g. Verse 1 -> Chorus -> Verse 2 -> Chorus -> Chorus',
        flowFromLyrics: 'Use lyrics order',
        flowClear: 'Clear flow',
        flowNoParts: 'The lyrics have no named sections — name them (Verse 1, Chorus…) to use a flow.',
        flowEmpty: 'The flow is empty — slides follow the order of the lyrics box.',
        flowOk: '{n} steps, {s} slides from the flow.',
        flowBad: '{n} steps don’t match any section in the lyrics and are skipped.',
        flowNotFound: 'No such section in the lyrics',
        flowUnknown: 'Not a section name — see the section name table',
        flowRefTitle: 'Section names you can use',
        flowRefHint: 'Each step must use one of the names below (any case), plus a number if needed: <b>Verse 1</b>, <b>Câu 2</b>. Other abbreviations such as <b>L1</b>, <b>V1</b> or <b>C</b> are not recognised.',
        flowRefKind: 'Section',
        flowRefNames: 'You can write',
        flowRefExample: 'Example',
        flowRefRepeat: 'Repeat a step',
        flowSlides: '{n} slides',
        flowSongStep: 'Song {n}',
        flowNoSong: 'The lyrics only have {n} songs',
        flowNotFoundAny: 'No such section in any song',
        flowOtherSong: 'Song {cur} has no such section — using Song {from}',
        flowBorrowed: '{n} steps use a section from another song — please check.',
        flowRefSong: 'Switch song (mashup)',
        fontsIntro: 'PowerPoint uses the fonts installed on the <b>presenting computer</b>. Without them the text shows in another font (broken accents, text out of place). Pick the fonts you need and download them — the .zip has the fonts (Regular + Bold), licence and install steps.',
        fontsAll: 'Select all',
        fontsClear: 'Clear',
        fontsDownload: 'Download selected (.zip)',
        fontsCount: '{n} selected',
        fontsNone: 'No font selected',
        fontsInUse: 'In use',
        fontsBuiltIn: 'Built into Windows / macOS — no download needed',
        fontDlFail: 'Couldn’t download the font — copy it from the app’s {dir} folder (or open the page with run.sh)',
        fontReadmeName: 'HOW-TO-INSTALL-FONT.txt',
        fontReadme: 'INSTALL {font}\r\n\r\nWindows: unzip, open each font folder, select the .ttf files, right-click → "Install for all users".\r\nmacOS: unzip, double-click each .ttf file → "Install Font".\r\nThen quit and reopen PowerPoint / WPS.\r\n\r\nLicense: SIL Open Font License (OFL.txt) — free to use and share.\r\n',
        chkPptVideo: 'Embed video in PowerPoint',
        secAnim: 'Animated slide',
        chkPptContinuous: 'Continuous video (1 slide per song)',
        lblPptFade: 'Lyric transition time',
        secondsVal: '{s} s',
        hintAnim: 'Only for a video background (Dynamic tab) with "Embed video in PowerPoint" on. PowerPoint restarts a video on every new slide, so this mode puts the whole song on one slide: the video keeps playing and each Next click fades the old lyrics out and the new ones in. The .pptx no longer has separate lyric slides.',
        tipPptContinuous: 'One slide per song so the video never restarts when the lyrics change. Press Next in PowerPoint to change lyrics (fade effect); there are no separate lyric slides to edit any more',
        hintPptVideo: 'The video autoplays and loops in Microsoft PowerPoint slideshows. WPS Office may hide the text over the video — uncheck to use a still frame instead.',
        videoPptxStill: 'The PowerPoint file uses a still frame of the video background (turn on "Embed video in PowerPoint" under Background to embed the video)',
        videoPptxOk: 'Video background embedded in PowerPoint — it autoplays, loops and is muted in the slideshow',
        videoPptxWebm: 'PowerPoint can’t play WebM video — the file uses a still frame. Use an MP4 video instead',
        videoPptxFail: 'Couldn’t read the video file ({x}) — the file uses a still frame of the video',
        videoPptxFileProto: 'the page is opened directly from a file; open it with run.sh (http://localhost)',
        pptxLib: 'Couldn’t load the PowerPoint library',
        downloaded: 'Downloaded {x}',
        dlFail: 'Download failed: {x}',
        pptxErr: 'Something went wrong creating the file',
    },
};

const LANG_STORAGE_KEY = 'lyricSlides.lang';
const THEME_STORAGE_KEY = 'lyricSlides.theme';

/* ---------- Ngôn ngữ ---------- */

/** Ngôn ngữ đang dùng: lấy từ lần trước, không có thì theo trình duyệt. */
let currentLang = (() => {
    try {
        const saved = localStorage.getItem(LANG_STORAGE_KEY);
        if (saved in I18N) return saved;
    } catch (e) { /* localStorage bị chặn */ }
    return /^vi\b/i.test(navigator.language || 'vi') ? 'vi' : 'en';
})();

/** Lấy chữ theo key ở ngôn ngữ hiện tại (thiếu thì dùng bản tiếng Việt). */
function t(key, vars) {
    let text = I18N[currentLang][key] ?? I18N.vi[key] ?? key;
    if (vars) {
        for (const [name, value] of Object.entries(vars)) text = text.split(`{${name}}`).join(value);
    }
    return text;
}

/** Cập nhật toàn bộ chữ có gắn data-i18n* trên trang. */
function applyI18n() {
    document.documentElement.lang = currentLang;
    document.title = t('docTitle');

    const each = (selector, apply) => document.querySelectorAll(selector).forEach(apply);
    each('[data-i18n]', (el) => { el.textContent = t(el.dataset.i18n); });
    each('[data-i18n-html]', (el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    each('[data-i18n-ph]', (el) => { el.placeholder = t(el.dataset.i18nPh); });
    each('[data-i18n-title]', (el) => { el.title = t(el.dataset.i18nTitle); });
    each('[data-i18n-aria]', (el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });

    each('#uiLang button', (button) => {
        const active = button.dataset.lang === currentLang;
        button.classList.toggle('on', active);
        button.setAttribute('aria-pressed', active);
    });
    updateThemeButton();
}

/** Đổi ngôn ngữ giao diện, rồi báo 'langchange' để phần còn lại vẽ lại chữ tự sinh. */
function setLang(lang) {
    if (!(lang in I18N) || lang === currentLang) return;
    currentLang = lang;
    try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch (e) { /* bỏ qua */ }
    applyI18n();
    document.dispatchEvent(new Event('langchange'));
}

/* ---------- Chế độ sáng / tối ----------
   Giá trị ban đầu được đặt bởi đoạn script nhỏ trong <head> (tránh nháy màu khi tải trang). */

const currentTheme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

function updateThemeButton() {
    const button = $('uiTheme');
    if (!button) return;
    const isLight = currentTheme() === 'light';
    button.textContent = isLight ? '☾' : '☀';
    button.title = t(isLight ? 'toDark' : 'toLight');
    button.setAttribute('aria-label', button.title);
}

function toggleTheme() {
    const next = currentTheme() === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch (e) { /* bỏ qua */ }
    updateThemeButton();
}
