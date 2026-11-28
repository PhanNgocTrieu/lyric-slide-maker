/* Xuất file PowerPoint (.pptx) bằng PptxGenJS — thư viện chỉ được tải từ CDN khi bấm nút.

   Dùng lại đúng bố cục, cỡ chữ và ảnh nền đã tính cho phần xem trước (state.slides). */

const PPTX_LIBRARY_URLS = [
  'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',
  'https://unpkg.com/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',
];

/** Kích thước slide LAYOUT_WIDE (inch). */
const PPT_WIDTH = 13.333;
const PPT_HEIGHT = 7.5;
const PPT_VALIGN = { center: 'middle', bottom: 'bottom', top: 'top' };
/** Cỡ chữ tên đoạn: 2.6cqw của slide 1280px ≈ 25pt. */
const PPT_LABEL_PT = 25;

/** API tải file của môi trường chạy trang (nếu có); không có thì tải bằng thẻ <a download>. */
let downloadsApi = null;
function initDownloads() {
  if (!(window.claude && window.claude.use)) return;
  window.claude.use('downloads').then((api) => { downloadsApi = api; }).catch(() => {});
}

/** Nút "Tải PowerPoint". */
async function exportPptx() {
  const options = readOptions();
  const slides = state.slides;
  if (!slides.length) {
    toast(t('noSlides'));
    return;
  }

  const button = $('btnPptx');
  button.disabled = true;
  try {
    await loadPptxLibrary();
    const presentation = buildPresentation(slides, options);
    const blob = await presentation.write({ outputType: 'blob' });
    await saveFile(blob, pptxFileName(options));
    // Video không nhúng được vào từng slide (quá nặng) → .pptx dùng khung hình tĩnh của video
    if (slides.some((slide) => slide.background && slide.background.video)) toast(t('videoPptx'));
  } catch (err) {
    toast(err.message || t('pptxErr'));
  } finally {
    button.disabled = false;
  }
}

/* ---------- Thư viện & lưu file ---------- */

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function loadPptxLibrary() {
  if (window.PptxGenJS) return;
  for (const url of PPTX_LIBRARY_URLS) {
    try {
      await loadScript(url);
      if (window.PptxGenJS) return;
    } catch (err) { /* thử CDN tiếp theo */ }
  }
  throw new Error(t('pptxLib'));
}

function pptxFileName(options) {
  const name = titleOneLine(options.title).replace(/[\\/:*?"<>|]+/g, '').trim();
  return (name || 'loi-bai-hat') + '.pptx';
}

async function saveFile(blob, fileName) {
  if (downloadsApi) {
    try {
      await downloadsApi.save({ filename: fileName, data: blob });
      toast(t('downloaded', { x: fileName }));
    } catch (err) {
      if (err && err.code !== 'declined') toast(t('dlFail', { x: err.message || err.code }));
    }
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/* ---------- Dựng bài trình chiếu ---------- */

const hexColor = (color) => color.replace('#', '');
const pctToInches = (percent) => (PPT_HEIGHT * percent) / 100;
const dataUriBody = (uri) => uri.replace(/^data:/, ''); // PptxGenJS nhận "image/png;base64,…"

function buildPresentation(slides, options) {
  const presentation = new PptxGenJS();
  presentation.layout = 'LAYOUT_WIDE';
  presentation.title = titleOneLine(options.title) || 'Lời bài hát';

  const sectionFor = createSectionTracker(presentation, options.labLang);
  for (const slide of slides) {
    const pptSlide = presentation.addSlide({ sectionTitle: sectionFor(slide) });
    if (slide.type === 'blank') {
      pptSlide.background = { color: '000000' };
      continue;
    }
    addBackground(presentation, pptSlide, slide.background);
    if (slide.type === 'empty') continue;
    addSlideText(presentation, pptSlide, slide, options);
  }
  return presentation;
}

/**
 * Section của PowerPoint (thanh bên trái / Slide Sorter): mỗi đoạn một section,
 * tên trùng thì thêm số: "Chorus", "Chorus (2)"…
 * Trả về hàm: slide → tên section của slide đó (tạo section mới khi cần).
 */
function createSectionTracker(presentation, labLang) {
  const names = labLang === 'vi'
    ? { title: 'Tựa đề', end: 'Kết thúc', none: 'Đoạn' }
    : { title: 'Title', end: 'End', none: 'Lyrics' };
  const timesUsed = {};
  let currentName = null;
  let lastSectionIndex = null;

  const startSection = (name) => {
    timesUsed[name] = (timesUsed[name] || 0) + 1;
    currentName = timesUsed[name] > 1 ? `${name} (${timesUsed[name]})` : name;
    presentation.addSection({ title: currentName });
  };

  return (slide) => {
    if (slide.type === 'title') {
      startSection(names.title);
    } else if (slide.type === 'blank') {
      startSection(names.end);
    } else if (slide.type === 'empty') {
      if (!currentName) startSection(names.none);
    } else if (slide.sectionIndex !== lastSectionIndex) {
      startSection(slide.label || names.none);
      lastSectionIndex = slide.sectionIndex;
    }
    return currentName;
  };
}

/** Nền = ảnh JPEG (màu + ảnh tĩnh). GIF = ảnh phủ kín slide nằm dưới chữ
    (PowerPoint chạy chuyển động khi trình chiếu) + hình chữ nhật đen mờ để làm tối. */
function addBackground(presentation, pptSlide, background) {
  pptSlide.background = { data: dataUriBody(background.jpeg) };
  if (!background.gif) return;

  pptSlide.addImage({
    data: dataUriBody(background.gif),
    x: 0,
    y: 0,
    w: PPT_WIDTH,
    h: (PPT_WIDTH * background.gifHeight) / background.gifWidth,
    sizing: { type: 'cover', w: PPT_WIDTH, h: PPT_HEIGHT },
    altText: 'Ảnh nền',
  });
  if (background.dim) {
    pptSlide.addShape(presentation.ShapeType.rect, {
      x: 0, y: 0, w: PPT_WIDTH, h: PPT_HEIGHT,
      fill: { color: '000000', transparency: 100 - background.dim },
      line: { type: 'none' },
    });
  }
}

function addSlideText(presentation, pptSlide, slide, options) {
  const { layout } = slide;
  const textColor = hexColor(options.textColor);
  const fontPt = Math.max(8, Math.round(slide.fontSize * 0.75)); // px → pt
  const shadow = options.shadow
    ? { type: 'outer', blur: 8, offset: 2, angle: 90, color: '000000', opacity: 0.6 }
    : null;
  const toUpper = (text) => (options.upper ? text.toLocaleUpperCase('vi') : text);

  const baseStyle = {
    x: PPT_WIDTH * 0.07,
    w: PPT_WIDTH * 0.86,
    align: 'center',
    fontFace: options.fontName,
    fontSize: fontPt,
    color: slide.lyricColor ? hexColor(slide.lyricColor) : textColor,
    bold: options.bold,
    margin: 0,
    lineSpacingMultiple: 1.1,
    fit: 'shrink',
  };
  if (shadow) baseStyle.shadow = shadow;

  // Mỗi ô chữ là danh sách "run"; breakLine = xuống dòng sau run đó
  const linesToRuns = (lines) => lines.map((line, i) => ({
    text: toUpper(line),
    options: { breakLine: i < lines.length - 1 },
  }));

  let blocks;
  if (slide.type === 'title') blocks = titleBlocks(slide, fontPt, toUpper);
  else if (slide.bilingual) blocks = [linesToRuns(slide.lines), linesToRuns(slide.linesEn)];
  else blocks = [linesToRuns(slide.lines)];

  layout.boxes.forEach((box, i) => {
    const isEnglish = slide.bilingual && i === 1;
    const englishStyle = isEnglish ? { fontSize: Math.round(fontPt) - 2, color: hexColor(options.textColorEn) } : {};
    pptSlide.addText(blocks[i], {
      ...baseStyle,
      ...englishStyle,
      y: pctToInches(box.top),
      h: pctToInches(box.bottom - box.top),
      valign: PPT_VALIGN[box.align],
    });
  });

  // Tên đoạn (Verse, Chorus…): ô chữ riêng, màu theo loại đoạn
  if (layout.label) {
    pptSlide.addText(slide.label.toUpperCase(), {
      x: PPT_WIDTH * 0.07,
      w: PPT_WIDTH * 0.86,
      y: pctToInches(layout.label.top),
      h: pctToInches(layout.label.bottom - layout.label.top),
      align: 'center',
      valign: 'middle',
      fontFace: options.fontName,
      fontSize: PPT_LABEL_PT,
      bold: true,
      charSpacing: 4,
      color: slide.labelColor ? hexColor(slide.labelColor) : textColor,
      margin: 0,
      ...(shadow ? { shadow } : {}),
    });
  }

  // Đường kẻ ngăn 2 ngôn ngữ: rộng 3/4 slide, ở giữa
  if (layout.divider != null) {
    pptSlide.addShape(presentation.ShapeType.line, {
      x: PPT_WIDTH * 0.125,
      y: pctToInches(layout.divider),
      w: PPT_WIDTH * 0.75,
      h: 0,
      line: { color: textColor, width: 1.5, transparency: 45 },
    });
  }
}

/** Slide tựa đề: mỗi dòng tên là 1 đoạn văn (mashup nhiều tên); tác giả nằm cuối, chữ nhỏ.
    Song ngữ → [tên Việt] và [tên Anh + tác giả]; không thì 1 khối [tên + tác giả]. */
function titleBlocks(slide, fontPt, toUpper) {
  const info = slide.title;
  const linesToParagraphs = (text) => text.split('\n').map((line) => ({
    text: toUpper(line),
    options: { breakLine: true },
  }));

  const viBlock = linesToParagraphs(info.title);
  const lastBlock = slide.bilingual ? linesToParagraphs(info.titleEn) : viBlock;

  if (info.artist) {
    lastBlock.push({ text: info.artist, options: { fontSize: Math.round(fontPt * 0.45), bold: false } });
  } else {
    lastBlock[lastBlock.length - 1].options.breakLine = false;
  }
  if (slide.bilingual) viBlock[viBlock.length - 1].options.breakLine = false;

  return slide.bilingual ? [viBlock, lastBlock] : [viBlock];
}
