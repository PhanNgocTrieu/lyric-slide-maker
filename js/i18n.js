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
    lblTitle: 'Tên bài hát',
    phTitle: 'VD: Ân điển lạ lùng',
    lblTitleEn: 'Tên tiếng Anh',
    phTitleEn: 'VD: Amazing Grace',
    hintTitle: 'Nhấn <b>Enter</b> để xuống dòng — VD: mashup 2 bài thì ghi mỗi tên bài 1 dòng.',
    lblArtist: 'Tác giả / ca sĩ',
    phArtist: 'Không bắt buộc',
    lblLyrics: 'Lời bài hát',
    phLyrics: 'Dán lời bài hát vào đây…\n\nMỗi đoạn cách nhau 1 dòng trống.\nDòng như “ĐK:”, “Lời 1”, “[Chorus]” sẽ được nhận ra là tên đoạn.',
    hintLyrics: '<b>Dòng trống</b> = sang đoạn mới. Ghi lại “ĐK” một mình ở chỗ cần hát lại điệp khúc, trang sẽ tự chèn lại lời điệp khúc.<br>Dòng <b>title</b> = chèn slide tựa đề (<b>title: Tên Việt | Tên Anh</b> để ghi tựa riêng, VD bài thứ 2 trong mashup) · dòng <b>empty</b> = chèn slide trống.',
    example: 'Xem ví dụ',
    lblLyricsEn: 'Lời tiếng Anh',
    optBi: '(song ngữ, không bắt buộc)',
    phLyricsEn: 'Dán lời tiếng Anh vào đây để làm slide song ngữ…\n\nGhi tên đoạn (Verse 1, Chorus…) để tự ghép với Lời 1, ĐK… bên tiếng Việt.',
    biHint: 'Lời tiếng Việt ở nửa trên, tiếng Anh ở nửa dưới, có đường kẻ ngăn ở giữa. Để trống thì slide chỉ có một ngôn ngữ.',
    biMissing: 'Chưa có lời tiếng Anh cho: {x}.',
    biUnused: 'Đoạn tiếng Anh không ghép được: {x}.',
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
    chkChords: 'Bỏ hợp âm',
    chkTitleSlide: 'Slide tựa đề',
    chkEndBlank: 'Slide đen cuối',
    chkShowLabel: 'Hiện tên đoạn',
    chkColorLyrics: 'Tô màu lời theo đoạn',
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
    lblScale: 'Cỡ chữ tối đa',
    chkBold: 'Chữ đậm',
    chkUpper: 'VIẾT HOA',
    chkShadow: 'Đổ bóng chữ',
    chkSameSize: 'Cỡ chữ đồng đều',
    tipSameSize: 'Mọi slide lời dùng chung 1 cỡ chữ (theo slide dài nhất)',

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
    colFgEn: 'Chữ tiếng Anh',
    tipFgEn: 'Màu lời tiếng Anh trên slide song ngữ',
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
    splitAria: 'Kéo để đổi độ rộng phần chỉnh sửa',
    splitTip: 'Kéo để đổi độ rộng · nhấp đúp để đặt lại',
    preview: 'Xem trước',
    count: '{n} slide · bấm vào slide để trình chiếu từ đó',
    emptyB: 'Chưa có slide nào',
    emptyP: 'Dán lời bài hát vào ô bên trái, slide sẽ hiện ở đây.',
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
    videoPptx: 'Lưu ý: video nền không nhúng vào PowerPoint — file dùng khung hình tĩnh của video',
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
    lblTitle: 'Song title',
    phTitle: 'e.g. Ân điển lạ lùng',
    lblTitleEn: 'English title',
    phTitleEn: 'e.g. Amazing Grace',
    hintTitle: 'Press <b>Enter</b> for a new line — e.g. for a mashup of 2 songs, put each title on its own line.',
    lblArtist: 'Author / artist',
    phArtist: 'Optional',
    lblLyrics: 'Lyrics',
    phLyrics: 'Paste the lyrics here…\n\nSeparate sections with a blank line.\nLines like “ĐK:”, “Lời 1”, “[Chorus]” are recognized as section names.',
    hintLyrics: '<b>Blank line</b> = new section. Write “ĐK” (or “Chorus”) on its own line where the chorus repeats and its lyrics are inserted again.<br>A <b>title</b> line inserts a title slide (<b>title: Vietnamese | English</b> for a custom title, e.g. the 2nd song of a mashup) · an <b>empty</b> line inserts an empty slide.',
    example: 'See example',
    lblLyricsEn: 'English lyrics',
    optBi: '(bilingual, optional)',
    phLyricsEn: 'Paste English lyrics here to make bilingual slides…\n\nAdd section names (Verse 1, Chorus…) to match them with Lời 1, ĐK… on the Vietnamese side.',
    biHint: 'Vietnamese lyrics go on the top half, English on the bottom half, with a divider in between. Leave empty for single-language slides.',
    biMissing: 'No English lyrics for: {x}.',
    biUnused: 'English sections not matched: {x}.',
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
    chkChords: 'Remove chords',
    chkTitleSlide: 'Title slide',
    chkEndBlank: 'Black end slide',
    chkShowLabel: 'Show section names',
    chkColorLyrics: 'Color lyrics by section',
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
    lblScale: 'Max font size',
    chkBold: 'Bold',
    chkUpper: 'UPPERCASE',
    chkShadow: 'Text shadow',
    chkSameSize: 'Uniform font size',
    tipSameSize: 'All lyric slides share one font size (set by the longest slide)',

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
    colFgEn: 'English text',
    tipFgEn: 'Color of English lyrics on bilingual slides',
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
    splitAria: 'Drag to resize the editor',
    splitTip: 'Drag to resize · double-click to reset',
    preview: 'Preview',
    count: '{n} slides · click a slide to present from there',
    emptyB: 'No slides yet',
    emptyP: 'Paste lyrics in the panel on the left and the slides appear here.',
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
    videoPptx: 'Note: video backgrounds can’t be embedded in PowerPoint — the file uses a still frame of the video',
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
