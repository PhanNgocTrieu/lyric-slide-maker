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
    // Nền video: đọc file video để nhúng (1 lần cho cả bài); không đọc được thì dùng khung hình tĩnh
    const videoBackground = slides.find((slide) => slide.background && slide.background.video)?.background;
    let video = null;
    let videoNote = null;
    if (videoBackground && !options.pptVideo) {
      videoNote = t('videoPptxStill');
    } else if (videoBackground) {
      try {
        video = await loadVideoForPptx(videoBackground);
        videoNote = t('videoPptxOk');
      } catch (err) {
        videoNote = err.code === 'webm' ? t('videoPptxWebm') : t('videoPptxFail', { x: err.message || '' });
      }
    }

    const { presentation, videoSlides } = buildPresentation(slides, options, !!video);
    const data = await presentation.write({ outputType: 'arraybuffer' });
    const blob = await finalizePptx(data, video, videoSlides);
    await saveFile(blob, pptxFileName(options));
    if (videoNote) toast(videoNote);
    await offerFontDownload(options.fontName);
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

/**
 * Dựng bài trình chiếu bằng PptxGenJS.
 * embedVideo = true: slide có nền video được ghi vào videoSlides (số thứ tự, từ 1) để
 * finalizePptx chèn video thật vào (PptxGenJS không hỗ trợ video tự chạy + lặp + dùng chung 1 file).
 * Trả về { presentation, videoSlides }.
 */
function buildPresentation(slides, options, embedVideo) {
  const presentation = new PptxGenJS();
  presentation.layout = 'LAYOUT_WIDE';
  presentation.title = titleOneLine(options.title) || 'Lời bài hát';

  const videoSlides = [];
  const sectionFor = createSectionTracker(presentation, options.labLang);
  slides.forEach((slide, index) => {
    const pptSlide = presentation.addSlide({ sectionTitle: sectionFor(slide) });
    if (slide.type === 'blank') {
      pptSlide.background = { color: '000000' };
      return;
    }
    const withVideo = embedVideo && !!slide.background.video;
    if (withVideo) videoSlides.push(index + 1);
    addBackground(presentation, pptSlide, slide.background, withVideo);
    if (slide.type === 'empty') return;
    addSlideText(presentation, pptSlide, slide, options);
  });
  return { presentation, videoSlides };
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
    (PowerPoint chạy chuyển động khi trình chiếu) + hình chữ nhật đen mờ để làm tối.
    Video (withVideo): video được finalizePptx chèn dưới cùng; ở đây chỉ thêm lớp làm tối. */
function addBackground(presentation, pptSlide, background, withVideo) {
  pptSlide.background = { data: dataUriBody(background.jpeg) };
  if (withVideo) {
    addDimLayer(presentation, pptSlide, background.dim);
    return;
  }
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
  addDimLayer(presentation, pptSlide, background.dim);
}

/** Hình chữ nhật đen mờ phủ kín slide (làm tối nền chuyển động). */
function addDimLayer(presentation, pptSlide, dim) {
  if (!dim) return;
  pptSlide.addShape(presentation.ShapeType.rect, {
    x: 0, y: 0, w: PPT_WIDTH, h: PPT_HEIGHT,
    fill: { color: '000000', transparency: 100 - dim },
    line: { type: 'none' },
  });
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

/* ---------- Video nền & sửa file sau khi PptxGenJS tạo ---------- */

/** Định dạng video PowerPoint chạy được (Windows + Mac). WebM không được hỗ trợ. */
const PPT_VIDEO_TYPES = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime' };
const EMU_PER_INCH = 914400;
const PPT_VIDEO_SHAPE_ID = 9000;

/** Đọc video nền → { bytes, ext, contentType, durationMs, width, height, poster (JPEG chưa làm tối) }. */
async function loadVideoForPptx(background) {
  const entry = IMAGES.get(state.imageId);
  if (!entry || entry.kind !== 'video') throw new Error('no video');

  let response;
  try {
    response = await fetch(background.video);
  } catch (err) {
    // Mở trang trực tiếp bằng file:// thì trình duyệt chặn đọc file video
    throw new Error(location.protocol === 'file:' ? t('videoPptxFileProto') : err.message);
  }
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const blob = await response.blob();

  const fromName = (background.video.split(/[?#]/)[0].split('.').pop() || '').toLowerCase();
  const fromType = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' }[blob.type];
  const ext = PPT_VIDEO_TYPES[fromName] ? fromName : fromType || fromName;
  if (!PPT_VIDEO_TYPES[ext]) {
    const err = new Error(ext);
    err.code = 'webm';
    throw err;
  }

  const meta = await videoMetadata(background.video);
  return {
    bytes: await blob.arrayBuffer(),
    ext,
    contentType: PPT_VIDEO_TYPES[ext],
    durationMs: Math.max(1000, Math.round(meta.duration * 1000)),
    width: meta.width,
    height: meta.height,
    poster: entry.element ? coverJpeg(entry.element) : background.jpeg,
  };
}

function videoMetadata(src) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'metadata';
    video.onloadedmetadata = () => resolve({
      duration: Number.isFinite(video.duration) ? video.duration : 20,
      width: video.videoWidth || 1920,
      height: video.videoHeight || 1080,
    });
    video.onerror = () => reject(new Error('video metadata'));
    video.src = src;
  });
}

/** Ảnh phủ kín 1280×720 (không làm tối) → data URI JPEG; dùng làm ảnh bìa của video. */
function coverJpeg(image) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  const scale = Math.max(1280 / image.naturalWidth, 720 / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.drawImage(image, (1280 - w) / 2, (720 - h) / 2, w, h);
  return canvas.toDataURL('image/jpeg', 0.88);
}

/**
 * Sửa file .pptx PptxGenJS vừa tạo (JSZip đi kèm PptxGenJS):
 *   1. Bỏ viewProps.xml (xem removeViewProps).
 *   2. Video nền (nếu có): lưu 1 file video duy nhất trong ppt/media, mọi slide cùng trỏ tới;
 *      video nằm dưới cùng, tắt tiếng, tự chạy khi vào slide và lặp liên tục.
 */
async function finalizePptx(data, video, videoSlides) {
  const zip = await JSZip.loadAsync(data);

  await removeViewProps(zip);

  if (video && videoSlides.length) {
    const videoPath = `media/bg-video.${video.ext}`;
    const posterPath = 'media/bg-video-poster.jpg';
    zip.file('ppt/' + videoPath, video.bytes, { compression: 'STORE' });
    zip.file('ppt/' + posterPath, video.poster.split(',')[1], { base64: true });

    let types = await zip.file('[Content_Types].xml').async('string');
    const addDefault = (extension, contentType) => {
      if (!new RegExp(`Extension="${extension}"`, 'i').test(types)) {
        types = types.replace('<Default ', `<Default Extension="${extension}" ContentType="${contentType}"/><Default `);
      }
    };
    addDefault(video.ext, video.contentType);
    addDefault('jpg', 'image/jpeg');
    zip.file('[Content_Types].xml', types);

    const crop = videoCrop(video.width, video.height);
    for (const number of videoSlides) {
      const relsPath = `ppt/slides/_rels/slide${number}.xml.rels`;
      const slidePath = `ppt/slides/slide${number}.xml`;
      let rels = await zip.file(relsPath).async('string');
      rels = rels.replace('</Relationships>',
        `<Relationship Id="rIdBgVideo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/video" Target="../${videoPath}"/>`
        + `<Relationship Id="rIdBgMedia" Type="http://schemas.microsoft.com/office/2007/relationships/media" Target="../${videoPath}"/>`
        + `<Relationship Id="rIdBgPoster" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../${posterPath}"/>`
        + '</Relationships>');
      zip.file(relsPath, rels);

      let xml = await zip.file(slidePath).async('string');
      // Video là hình đầu tiên trong cây hình → nằm dưới lớp làm tối và chữ
      xml = xml.replace(/(<p:grpSpPr\s*\/>|<\/p:grpSpPr>)/, `$1${videoPicXml(crop)}`);
      const timing = videoTimingXml(video.durationMs);
      xml = xml.includes('</p:clrMapOvr>')
        ? xml.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + timing)
        : xml.replace('</p:cSld>', '</p:cSld>' + timing);
      zip.file(slidePath, xml);
    }
  }

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    compression: 'DEFLATE',
  });
}

/** Bỏ ppt/viewProps.xml (phần tuỳ chọn của file): PptxGenJS ghi cứng zoom 136% + vị trí cuộn lệch,
    PowerPoint trên Mac có thể hiện vùng soạn thảo trống. Không có file này PowerPoint dùng mặc định (vừa cửa sổ). */
async function removeViewProps(zip) {
  zip.remove('ppt/viewProps.xml');
  const relsPath = 'ppt/_rels/presentation.xml.rels';
  const rels = await zip.file(relsPath).async('string');
  zip.file(relsPath, rels.replace(/<Relationship [^>]*Target="viewProps\.xml"\/>/, ''));
  const types = await zip.file('[Content_Types].xml').async('string');
  zip.file('[Content_Types].xml', types.replace(/<Override [^>]*PartName="\/ppt\/viewProps\.xml"[^>]*\/>/, ''));
}

/** Cắt video cho phủ kín slide 16:9 (như CSS object-fit: cover), đơn vị 1/1000 %. */
function videoCrop(width, height) {
  const slideRatio = PPT_WIDTH / PPT_HEIGHT;
  const ratio = width / height;
  if (Math.abs(ratio - slideRatio) < 0.01) return '';
  if (ratio > slideRatio) {
    const side = Math.round(((1 - slideRatio / ratio) / 2) * 100000);
    return `<a:srcRect l="${side}" r="${side}"/>`;
  }
  const side = Math.round(((1 - ratio / slideRatio) / 2) * 100000);
  return `<a:srcRect t="${side}" b="${side}"/>`;
}

function videoPicXml(crop) {
  const cx = Math.round(PPT_WIDTH * EMU_PER_INCH);
  const cy = Math.round(PPT_HEIGHT * EMU_PER_INCH);
  return '<p:pic><p:nvPicPr>'
    + `<p:cNvPr id="${PPT_VIDEO_SHAPE_ID}" name="Video nền"><a:hlinkClick r:id="" action="ppaction://media"/></p:cNvPr>`
    + '<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>'
    + '<p:nvPr><a:videoFile r:link="rIdBgVideo"/><p:extLst><p:ext uri="{DAA4B4D4-6D71-4841-9C94-3DE7FCFB9230}">'
    + '<p14:media xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" r:embed="rIdBgMedia"/>'
    + '</p:ext></p:extLst></p:nvPr></p:nvPicPr>'
    + `<p:blipFill><a:blip r:embed="rIdBgPoster"/>${crop}<a:stretch><a:fillRect/></a:stretch></p:blipFill>`
    + `<p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>`
    + '</p:pic>';
}

/** Hiệu ứng "Phát tự động" + "Lặp lại cho đến khi dừng" + tắt tiếng (giống PowerPoint tự ghi). */
function videoTimingXml(durationMs) {
  const target = `<p:tgtEl><p:spTgt spid="${PPT_VIDEO_SHAPE_ID}"/></p:tgtEl>`;
  return '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
    + '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
    + '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
    + '<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
    + '<p:par><p:cTn id="5" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="afterEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
    + `<p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="6" dur="${durationMs}" fill="hold"/>${target}</p:cBhvr></p:cmd>`
    + '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'
    + '</p:childTnLst></p:cTn>'
    + '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
    + '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
    + `<p:video><p:cMediaNode vol="0" mute="1"><p:cTn id="7" repeatCount="indefinite" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst></p:cTn>${target}</p:cMediaNode></p:video>`
    + '</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>';
}

/* ---------- Tải font chữ kèm theo (.zip) ---------- */

/** Font trong assets/fonts/ (Regular + Bold, giấy phép OFL). Arial có sẵn trên máy → không cần tải. */
const FONT_FILES = {
  'Be Vietnam Pro': { dir: 'BeVietnamPro', files: ['BeVietnamPro-Regular.ttf', 'BeVietnamPro-Bold.ttf'] },
  Montserrat: { dir: 'Montserrat', files: ['Montserrat-Regular.ttf', 'Montserrat-Bold.ttf'] },
  'Roboto Condensed': { dir: 'RobotoCondensed', files: ['RobotoCondensed-Regular.ttf', 'RobotoCondensed-Bold.ttf'] },
  'Noto Serif': { dir: 'NotoSerif', files: ['NotoSerif-Regular.ttf', 'NotoSerif-Bold.ttf'] },
  Nunito: { dir: 'Nunito', files: ['Nunito-Regular.ttf', 'Nunito-Bold.ttf'] },
  Oswald: { dir: 'Oswald', files: ['Oswald-Regular.ttf', 'Oswald-Bold.ttf'] },
  'Playfair Display': { dir: 'PlayfairDisplay', files: ['PlayfairDisplay-Regular.ttf', 'PlayfairDisplay-Bold.ttf'] },
  'Dancing Script': { dir: 'DancingScript', files: ['DancingScript-Regular.ttf', 'DancingScript-Bold.ttf'] },
};

/** Sau khi tải .pptx: hỏi có tải font đang dùng không; đồng ý thì tải file .zip (font + giấy phép + hướng dẫn cài). */
async function offerFontDownload(fontName) {
  const font = FONT_FILES[fontName];
  if (!font) return;
  if (await askFontDownload(fontName) !== 'yes') return;

  try {
    const zip = new JSZip();
    const folder = zip.folder(fontName);
    for (const name of [...font.files, 'OFL.txt']) {
      const response = await fetch(`assets/fonts/${font.dir}/${name}`);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      folder.file(name, await response.arrayBuffer());
    }
    folder.file(t('fontReadmeName'), t('fontReadme', { font: fontName }));
    const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/zip' });
    await saveFile(blob, `font-${fontName.replace(/\s+/g, '-')}.zip`);
  } catch (err) {
    // Mở trang trực tiếp bằng file:// thì trình duyệt chặn đọc file font
    toast(t('fontDlFail', { dir: `assets/fonts/${font.dir}` }));
  }
}

/** Hộp thoại "Tải font chữ?" → Promise<'yes' | 'no'>. */
function askFontDownload(fontName) {
  const dialog = $('fontDlg');
  $('fontDlgText').innerHTML = t('fontDlgText', { font: escapeHtml(fontName) });
  dialog.returnValue = 'no';
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true });
    dialog.showModal();
  });
}
