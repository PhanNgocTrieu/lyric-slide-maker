/* Điểm khởi động của trang: đọc tuỳ chọn, vẽ lại slide, lưu bản nháp, gắn sự kiện.

   Thứ tự nạp file (index.html) — mỗi file chỉ khai báo hàm, app.js chạy cuối và khởi động:
     utils.js               $, escapeHtml, toast
     i18n.js                chữ giao diện vi / en, chế độ sáng / tối
     preset-backgrounds.js  ảnh nền có sẵn (tự sinh)
     parser.js              tách lời thành đoạn, ghép lời tiếng Anh
     background.js          kho ảnh, vẽ nền slide
     background-picker.js   mục "Ảnh nền" (Tĩnh / Động)
     slides.js              danh sách slide, bố cục, cỡ chữ, dựng phần tử slide
     presenter.js           trình chiếu
     export-pptx.js         xuất PowerPoint
     example.js             lời ví dụ
     app.js                 (file này) */

const state = {
  slides: [],
  imageMode: 'static',                      // 'static' | 'dynamic'
  imageId: '',                              // ảnh nền đang dùng ('' = không ảnh)
  imageByMode: { static: '', dynamic: '' }, // ảnh đã chọn của từng chế độ
};

/* ---------- Tuỳ chọn ---------- */

function readOptions() {
  const value = (id) => $(id).value;
  const checked = (id) => $(id).checked;
  return {
    // Bài hát
    title: cleanTitle(value('title')),
    titleEn: cleanTitle(value('titleEn')),
    artist: value('artist').trim(),
    // Chia slide
    linesPerSlide: +value('per'),
    repeat: checked('repeat'),
    chords: checked('chords'),
    titleSlide: checked('titleSlide'),
    endBlank: checked('endBlank'),
    showLabel: checked('showLabel'),
    labLang: value('labLang'),
    colorLyrics: checked('colorLyrics'),
    // Chữ
    fontName: value('font'),
    position: value('pos'),
    scale: +value('scale'),
    bold: checked('bold'),
    upper: checked('upper'),
    shadow: checked('shadow'),
    sameSize: checked('sameSize'),
    textColor: value('fgc'),
    textColorEn: value('fgEn'),
    // Nền
    bgColor: value('bgc'),
    bgColor2: value('bg2'),
    gradient: checked('grad'),
    dim: +value('dim'),
  };
}

/** Biến CSS dùng chung cho mọi slide (màu chữ, font, đậm, viết hoa, đổ bóng). */
function applyCssVariables(options) {
  const root = document.documentElement.style;
  root.setProperty('--fg', options.textColor);
  root.setProperty('--font', `'${options.fontName}'`);
  root.setProperty('--weight', options.bold ? 700 : 500);
  root.setProperty('--tt', options.upper ? 'uppercase' : 'none');
  root.setProperty('--shadow', options.shadow ? '0 .25cqw 1.2cqw rgba(0,0,0,.65)' : 'none');
  $('scaleVal').textContent = options.scale + '%';
  $('dimVal').textContent = options.dim + '%';
}

/* ---------- Vẽ lại ---------- */

let renderToken = 0;

async function render() {
  const token = ++renderToken;
  const options = readOptions();
  applyCssVariables(options);

  // Chờ font và ảnh nền nạp xong thì đo chữ mới đúng
  try {
    await document.fonts.load(`${options.bold ? 700 : 500} 64px '${options.fontName}'`);
  } catch (err) { /* font lỗi thì đo bằng font dự phòng */ }
  const bgSpec = {
    bgColor: options.bgColor,
    bgColor2: options.bgColor2,
    gradient: options.gradient,
    dim: options.dim,
    imageId: state.imageId,
  };
  if (bgSpec.imageId && IMAGES.has(bgSpec.imageId)) await loadImage(bgSpec.imageId).catch(() => {});
  if (token !== renderToken) return; // đã có lần vẽ mới hơn trong lúc chờ

  const slides = buildSlides(options);
  const withBackground = slides.filter((slide) => slide.type !== 'blank');
  const background = withBackground.length ? getBackground(bgSpec) : null;
  for (const slide of withBackground) slide.background = background;
  syncBackgroundCss(background ? [background] : []);

  sizeSlides(slides, options);
  state.slides = slides;
  renderThumbnails(slides, options);
  saveDraft();
}

/** Vẽ lại sau một khoảng ngắn (gõ liên tục chỉ vẽ 1 lần). Đổi nền thì vẽ nhanh hơn. */
let renderTimer = null;
function scheduleRender(fast) {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, fast ? 60 : 220);
}

function thumbnailTag(slide) {
  const tag = (text) => `<span class="tag">${text}</span>`;
  if (slide.type === 'title') return tag(t('tagTitle'));
  if (slide.type === 'blank') return tag(t('tagBlank'));
  if (slide.type === 'empty') return tag(t('tagEmpty'));
  if (!slide.label) return '';
  return tag(escapeHtml(slide.label.toUpperCase()) + (slide.repeated ? ' ↻' : ''));
}

function renderThumbnails(slides, options) {
  const grid = $('grid');
  grid.innerHTML = '';
  slides.forEach((slide, index) => {
    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    const color = sectionColor(slide.kind, false);
    if (color) {
      thumb.style.setProperty('--sc', color);      // vạch màu bên trái + nền nhãn
      thumb.style.setProperty('--sct', '#141414'); // chữ nhãn
    }
    thumb.innerHTML = `<span class="num">${index + 1}</span>` + thumbnailTag(slide);
    thumb.appendChild(createSlideElement(slide, options));
    thumb.onclick = () => openPresenter(index);
    grid.appendChild(thumb);
  });
  $('empty').hidden = slides.length > 0;
  $('count').textContent = slides.length ? t('count', { n: slides.length }) : '';
}

/* ---------- Lưu bản nháp (localStorage) ---------- */

const DRAFT_STORAGE_KEY = 'lyricSlides.v1';
/** id các ô được nhớ khi tải lại trang. */
const SAVED_FIELDS = [
  'title', 'titleEn', 'artist', 'lyrics', 'lyricsEn',
  'colorLyrics', 'per', 'repeat', 'chords', 'titleSlide', 'endBlank', 'showLabel', 'labLang',
  'font', 'pos', 'scale', 'bold', 'upper', 'shadow', 'sameSize',
  'bgc', 'bg2', 'fgc', 'fgEn', 'grad', 'dim',
];

function saveDraft() {
  try {
    const data = {};
    for (const id of SAVED_FIELDS) {
      const field = $(id);
      data[id] = field.type === 'checkbox' ? field.checked : field.value;
    }
    Object.assign(data, backgroundPickerSaveData());
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
  } catch (err) { /* localStorage đầy hoặc bị chặn */ }
}

function restoreDraft() {
  try {
    const data = JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || 'null');
    if (!data) return;
    for (const id of SAVED_FIELDS) {
      if (!(id in data)) continue;
      const field = $(id);
      if (field.type === 'checkbox') field.checked = data[id];
      else field.value = data[id];
    }
    restoreBackgroundPicker(data);
  } catch (err) { /* bản lưu hỏng — bỏ qua */ }
}

/* ---------- Ô nhập & nút ---------- */

/** Bảng màu có sẵn: đánh dấu bảng đang khớp với các ô màu. */
function highlightColorTheme() {
  document.querySelectorAll('#themes .theme').forEach((button) => {
    const { bg, fg, grad } = button.dataset;
    const active = bg === $('bgc').value && fg === $('fgc').value && (grad === '1') === $('grad').checked;
    button.classList.toggle('on', active);
  });
}

function applyColorTheme(button) {
  const { bg, bg2, fg, fgen, grad } = button.dataset;
  $('bgc').value = bg;
  $('bg2').value = bg2;
  $('fgc').value = fg;
  if (fgen) $('fgEn').value = fgen;
  $('grad').checked = grad === '1';
  highlightColorTheme();
  render();
}

/** Ô tên bài tự giãn theo số dòng. */
function growTitleFields() {
  for (const id of ['title', 'titleEn']) {
    const field = $(id);
    field.style.height = 'auto';
    field.style.height = field.scrollHeight + 2 + 'px';
  }
}

function loadExample(event) {
  event.preventDefault();
  const lyrics = $('lyrics');
  // Không ghi đè lời người dùng đã nhập (trừ khi đó chính là lời ví dụ)
  if (lyrics.value.trim() && !lyrics.dataset.example) {
    toast(t('exBusy'));
    return;
  }
  lyrics.value = EXAMPLE_LYRICS;
  lyrics.dataset.example = '1';
  if (!$('lyricsEn').value.trim()) $('lyricsEn').value = EXAMPLE_LYRICS_EN;
  if (!$('title').value) $('title').value = EXAMPLE_TITLE;
  if (!$('titleEn').value) $('titleEn').value = EXAMPLE_TITLE_EN;
  growTitleFields();
  render();
}

function initControls() {
  // Mọi ô tuỳ chọn bên trái → vẽ lại (trừ ô chọn file ảnh — xử lý trong background-picker.js)
  const BACKGROUND_FIELDS = ['bgc', 'bg2', 'grad', 'dim'];
  const COLOR_FIELDS = ['bgc', 'bg2', 'fgc'];
  document.querySelectorAll('aside input, aside select, aside textarea').forEach((field) => {
    if (field.id === 'bgFile') return;
    field.addEventListener('input', () => {
      if (COLOR_FIELDS.includes(field.id)) highlightColorTheme();
      scheduleRender(BACKGROUND_FIELDS.includes(field.id));
    });
  });

  document.querySelectorAll('#themes .theme').forEach((button) => {
    button.onclick = () => applyColorTheme(button);
  });
  for (const id of ['title', 'titleEn']) $(id).addEventListener('input', growTitleFields);

  $('loadEx').onclick = loadExample;
  $('lyrics').addEventListener('input', () => delete $('lyrics').dataset.example);

  $('btnPresent').onclick = () => openPresenter(0);
  $('btnPptx').onclick = exportPptx;

  // Ngôn ngữ giao diện & sáng / tối (i18n.js)
  document.querySelectorAll('#uiLang button').forEach((button) => {
    button.onclick = () => setLang(button.dataset.lang);
  });
  $('uiTheme').onclick = toggleTheme;
  document.addEventListener('langchange', () => {
    updateImageModeUi();
    render();
  });
}

/* ---------- Thanh kéo đổi độ rộng phần chỉnh sửa / xem trước ---------- */

function initSplitter() {
  const splitter = $('split');
  const app = $('app');
  const STORAGE_KEY = 'lyricSlides.sideW';
  const DEFAULT_WIDTH = 400;
  const MIN_WIDTH = 300;
  const MIN_PREVIEW_WIDTH = 280;

  let width = DEFAULT_WIDTH;
  const clamp = (w) => Math.round(Math.max(MIN_WIDTH, Math.min(w, window.innerWidth - MIN_PREVIEW_WIDTH)));
  const setWidth = (w, remember) => {
    width = clamp(w);
    app.style.setProperty('--side-w', width + 'px');
    splitter.setAttribute('aria-valuenow', width);
    if (remember) {
      try { localStorage.setItem(STORAGE_KEY, width); } catch (err) { /* bỏ qua */ }
    }
  };

  try {
    const saved = +localStorage.getItem(STORAGE_KEY);
    if (saved) setWidth(saved);
  } catch (err) { /* bỏ qua */ }

  // Kéo chuột / ngón tay
  splitter.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    try { splitter.setPointerCapture(event.pointerId); } catch (err) { /* bỏ qua */ }
    const startX = event.clientX;
    const startWidth = width;
    splitter.classList.add('drag');
    document.body.classList.add('resizing');

    const onMove = (moveEvent) => setWidth(startWidth + moveEvent.clientX - startX);
    const onEnd = () => {
      splitter.removeEventListener('pointermove', onMove);
      splitter.classList.remove('drag');
      document.body.classList.remove('resizing');
      setWidth(width, true);
    };
    splitter.addEventListener('pointermove', onMove);
    splitter.addEventListener('pointerup', onEnd, { once: true });
    splitter.addEventListener('pointercancel', onEnd, { once: true });
  });

  // Nhấp đúp: chuyển giữa độ rộng mặc định và chế độ chỉnh sửa rộng (~60% màn hình)
  splitter.addEventListener('dblclick', () => {
    setWidth(width > DEFAULT_WIDTH + 40 ? DEFAULT_WIDTH : window.innerWidth * 0.6, true);
  });

  // Bàn phím: ← → (giữ Shift = bước lớn), Home / End
  splitter.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -24, ArrowRight: 24 }[event.key];
    if (step) {
      event.preventDefault();
      setWidth(width + (event.shiftKey ? step * 4 : step), true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setWidth(MIN_WIDTH, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      setWidth(window.innerWidth, true);
    }
  });

  window.addEventListener('resize', () => setWidth(width));
}

/* ---------- Khởi động ---------- */

applyI18n();
initBackgroundPicker(); // đăng ký ảnh có sẵn trước khi khôi phục lựa chọn đã lưu
restoreDraft();
updateImageModeUi();
initControls();
initPresenter();
initSplitter();
initDownloads();
growTitleFields();
highlightColorTheme();
render();
// Font web nạp xong thì đo lại chữ
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => render());
