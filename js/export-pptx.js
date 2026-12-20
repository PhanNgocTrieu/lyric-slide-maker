/* Xuất file PowerPoint (.pptx) bằng PptxGenJS — thư viện chỉ được tải từ CDN khi bấm nút.

   Dùng lại đúng bố cục, cỡ chữ và ảnh nền đã tính cho phần xem trước (state.slides). */

const PPTX_LIBRARY_URLS = [
    'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',
    'https://unpkg.com/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',
];
/** Mã băm SRI của pptxgen.bundle.js 3.12.0 (2 CDN trả về cùng 1 file): CDN trả file khác (bị sửa) thì trình
        duyệt không chạy. Đổi phiên bản thư viện → tính lại:
        curl -sL <url> | openssl dgst -sha384 -binary | openssl base64 -A */
const PPTX_LIBRARY_INTEGRITY = 'sha384-Cck14aA9cifjYolcnjebXRfWGkz5ltHMBiG4px/j8GS+xQcb7OhNQWZYyWjQ+UwQ';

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
        // Nền video: mỗi video khác nhau (mỗi bài có thể có nền riêng) đọc 1 lần để nhúng;
        // bài tắt "Nhúng video vào PowerPoint" hoặc video không đọc được thì dùng khung hình tĩnh
        const videoBackgrounds = new Map(); // đường dẫn video → nền
        const notes = new Set();
        for (const slide of slides) {
            const background = slide.background;
            if (!background || !background.video) continue;
            if (!(slide.opts || options).pptVideo) notes.add(t('videoPptxStill'));
            else if (!videoBackgrounds.has(background.video)) videoBackgrounds.set(background.video, background);
        }
        const videos = new Map(); // đường dẫn video → dữ liệu video đã đọc
        for (const [src, background] of videoBackgrounds) {
            try {
                videos.set(src, await loadVideoForPptx(background));
                notes.add(t('videoPptxOk'));
            } catch (err) {
                notes.add(err.code === 'webm' ? t('videoPptxWebm') : t('videoPptxFail', { x: err.message || '' }));
            }
        }

        const { presentation, videoSlides, animations } = buildPresentation(slides, options, videos);
        const data = await presentation.write({ outputType: 'arraybuffer' });
        const embedded = [...videos].map(([src, video]) => ({ video, slides: videoSlides.get(src) || [] }));
        const blob = await finalizePptx(data, embedded, animations);
        await saveFile(blob, pptxFileName());
        if (notes.size) toast([...notes].join(' · '));
    } catch (err) {
        toast(err.message || t('pptxErr'));
    } finally {
        button.disabled = false;
    }
}

/* ---------- Thư viện & lưu file ---------- */

function loadScript(src, integrity) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        if (integrity) {
            script.integrity = integrity;
            script.crossOrigin = 'anonymous';
        }
        script.src = src;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

/**
 * Tăng tốc xuất .pptx: JSZip (nằm trong PptxGenJS) nhường luồng giữa mỗi file bằng setImmediate —
 * nhưng chỉ kiểm tra lúc thư viện vừa nạp; trình duyệt không có setImmediate nên nó dùng setTimeout(0)
 * (bị ép tối thiểu ~4ms) → ~10ms mỗi file, file .pptx ~150 file mất vài giây chỉ để chờ.
 * Cài sẵn setImmediate nhanh (MessageChannel) TRƯỚC khi nạp thư viện. Đo: 150 file 1,6s → 0,03s.
 */
function installFastSetImmediate() {
    if (typeof window.setImmediate === 'function' || typeof MessageChannel !== 'function') return;
    const channel = new MessageChannel();
    const queue = [];
    channel.port1.onmessage = () => {
        const task = queue.shift();
        if (task) task();
    };
    window.setImmediate = (callback, ...args) => {
        queue.push(() => callback(...args));
        channel.port2.postMessage(0);
    };
}

async function loadPptxLibrary() {
    if (window.PptxGenJS) return;
    installFastSetImmediate();
    for (const url of PPTX_LIBRARY_URLS) {
        try {
            await loadScript(url, PPTX_LIBRARY_INTEGRITY);
            if (window.PptxGenJS) return;
        } catch (err) { /* thử CDN tiếp theo */ }
    }
    throw new Error(t('pptxLib'));
}

/** Tên file .pptx: worship_<YYYYMMDD>.pptx theo ngày (giờ máy) lúc xuất, VD worship_20261205.pptx. */
const PPTX_FILE_PREFIX = 'worship_';

function pptxFileName(date = new Date()) {
    const pad = (value) => String(value).padStart(2, '0');
    const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
    return `${PPTX_FILE_PREFIX}${stamp}.pptx`;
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
 * videos: Map đường dẫn video → video đã đọc (nhúng được). Slide có nền video được ghi vào videoSlides
 * (đường dẫn → [số thứ tự slide trong file, từ 1]) để finalizePptx chèn video thật vào
 * (PptxGenJS không hỗ trợ video tự chạy + lặp + dùng chung 1 file).
 *
 * "Video chạy liền" (opts.pptContinuous): các slide liên tiếp dùng cùng 1 video được gộp thành 1 slide của file —
 * PowerPoint chạy lại video từ đầu mỗi lần sang slide khác, còn trong 1 slide thì video chạy xuyên suốt. Lời của
 * từng slide cũ là một nhóm hình; finalizePptx thêm hiệu ứng "mờ dần" để mỗi lần bấm Next: nhóm cũ ẩn, nhóm mới hiện.
 * animations: Map số slide → { base: số hình có sẵn (lớp làm tối), counts: số hình của từng slide cũ trong nhóm }.
 * Trả về { presentation, videoSlides, animations }.
 */
function buildPresentation(slides, options, videos) {
    const presentation = new PptxGenJS();
    presentation.layout = 'LAYOUT_WIDE';
    presentation.title = cleanControlChars(titleOneLine(options.title)) || 'Lời bài hát';

    const videoSlides = new Map();
    const animations = new Map();
    const sectionFor = createSectionTracker(presentation, options.labLang);
    const objectCount = (pptSlide) => pptSlide._slideObjects.length; // số hình đã thêm vào slide
    let number = 0; // số thứ tự slide trong file
    let open = null; // nhóm "video chạy liền" đang gộp: { pptSlide, src, number, base, counts }

    for (const slide of slides) {
        const opts = slide.opts || options; // thuộc tính của bài chứa slide
        const src = slide.type === 'blank' ? '' : slide.background.video;
        const withVideo = !!src && opts.pptVideo && videos.has(src);
        const continuous = withVideo && opts.pptContinuous;

        // Nối vào slide đang gộp: chỉ thêm lời, không tạo slide mới
        if (continuous && open && open.src === src) {
            const before = objectCount(open.pptSlide);
            if (slide.type !== 'empty') addSlideText(presentation, open.pptSlide, slide, opts);
            open.counts.push(objectCount(open.pptSlide) - before);
            continue;
        }
        open = null;

        number++;
        const pptSlide = presentation.addSlide({ sectionTitle: sectionFor(slide) });
        if (slide.type === 'blank') {
            pptSlide.background = { color: '000000' };
            continue;
        }
        if (withVideo) {
            if (!videoSlides.has(src)) videoSlides.set(src, []);
            videoSlides.get(src).push(number);
        }
        addBackground(presentation, pptSlide, slide.background, withVideo);
        const base = objectCount(pptSlide);
        if (slide.type !== 'empty') addSlideText(presentation, pptSlide, slide, opts);
        if (continuous) {
            open = { pptSlide, src, number, base, fadeMs: opts.pptFade, counts: [objectCount(pptSlide) - base] };
            animations.set(number, open);
        }
    }
    return { presentation, videoSlides, animations };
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
    // Mọi chữ đưa vào .pptx đi qua đây: bỏ ký tự điều khiển (lớp bảo vệ thứ 2, lời đã được làm sạch khi đọc)
    const toUpper = (text) => {
        const clean = cleanControlChars(text);
        return options.upper ? clean.toLocaleUpperCase('vi') : clean;
    };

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
        const englishColor = hexColor(slide.lyricColorEn || options.textColorEn);
        const englishStyle = isEnglish ? { fontSize: Math.round(fontPt) - 2, color: englishColor } : {};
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
        lastBlock.push({ text: cleanControlChars(info.artist), options: { fontSize: Math.round(fontPt * 0.45), bold: false } });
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
    const entry = IMAGES.get(background.imageId);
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
 *   2. Gộp ảnh trùng nhau (xem dedupeMedia).
 *   3. Video nền (nếu có): videos = [{ video, slides: [số slide] }] — mỗi video lưu 1 file trong ppt/media,
 *      các slide dùng video đó cùng trỏ tới; video nằm dưới cùng, tắt tiếng, tự chạy khi vào slide và lặp liên tục.
 */
async function finalizePptx(data, videos, animations = new Map()) {
    const zip = await JSZip.loadAsync(data);

    await removeViewProps(zip);
    await dedupeMedia(zip);
    await fixImageTypes(zip);
    await removeMissingOverrides(zip);

    const used = videos.filter(({ slides }) => slides.length);
    if (used.length) {
        let types = await zip.file('[Content_Types].xml').async('string');
        const addDefault = (extension, contentType) => {
            if (!new RegExp(`Extension="${extension}"`, 'i').test(types)) {
                types = types.replace('<Default ', `<Default Extension="${extension}" ContentType="${contentType}"/><Default `);
            }
        };
        addDefault('jpg', 'image/jpeg');

        for (const [i, { video, slides }] of used.entries()) {
            const videoPath = `media/bg-video-${i + 1}.${video.ext}`;
            const posterPath = `media/bg-video-${i + 1}-poster.jpg`;
            zip.file('ppt/' + videoPath, video.bytes, { compression: 'STORE' });
            zip.file('ppt/' + posterPath, video.poster.split(',')[1], { base64: true });
            addDefault(video.ext, video.contentType);

            const crop = videoCrop(video.width, video.height);
            for (const number of slides) {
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
                const animation = animations.get(number);
                const steps = lyricSteps(xml, animation);
                // Video là hình đầu tiên trong cây hình → nằm dưới lớp làm tối và chữ
                xml = xml.replace(/(<p:grpSpPr\s*\/>|<\/p:grpSpPr>)/, `$1${videoPicXml(crop)}`);
                const timing = videoTimingXml(video.durationMs, steps, animation && animation.fadeMs);
                xml = xml.includes('</p:clrMapOvr>')
                    ? xml.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + timing)
                    : xml.replace('</p:cSld>', '</p:cSld>' + timing);
                zip.file(slidePath, xml);
            }
        }
        zip.file('[Content_Types].xml', types);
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

/** Bỏ khai báo content type của phần không có trong file: PptxGenJS 3.12 khai báo slideMaster2…N (mỗi slide
        một master) nhưng chỉ tạo slideMaster1 — PowerPoint (nhất là trên Mac) có thể coi là file lỗi. */
async function removeMissingOverrides(zip) {
    const types = await zip.file('[Content_Types].xml').async('string');
    const cleaned = types.replace(/<Override [^>]*PartName="\/([^"]+)"[^>]*\/>/g,
        (tag, partName) => (zip.file(partName) ? tag : ''));
    zip.file('[Content_Types].xml', cleaned);
}

/** Đuôi file đúng theo nội dung (byte đầu file), '' nếu không nhận ra. */
function sniffImageExt(bytes) {
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpeg';
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'gif';
    return '';
}

/**
 * Sửa hai chỗ sai chuẩn OOXML mà PowerPoint (nhất là bản Mac) có thể báo "Repair":
 *   1. PptxGenJS đặt đuôi .png cho ảnh nền dù dữ liệu là JPEG → đổi tên file theo nội dung thật, sửa .rels.
 *   2. Content type của .jpg là "image/jpg" (không có trong chuẩn) → "image/jpeg".
 */
async function fixImageTypes(zip) {
    const renamed = new Map(); // tên cũ → tên mới (trong ppt/media)
    const mediaPaths = Object.keys(zip.files).filter((name) => name.startsWith('ppt/media/') && !zip.files[name].dir);
    for (const path of mediaPaths) {
        const name = path.slice('ppt/media/'.length);
        const ext = (name.split('.').pop() || '').toLowerCase();
        if (!['png', 'jpg', 'jpeg', 'gif'].includes(ext)) continue;
        const bytes = await zip.file(path).async('uint8array');
        const real = sniffImageExt(bytes);
        if (!real || real === ext || (real === 'jpeg' && ext === 'jpg')) continue;
        const newName = name.replace(/\.[^.]+$/, '') + '.' + real;
        zip.remove(path);
        zip.file('ppt/media/' + newName, bytes, { compression: 'STORE' });
        renamed.set(name, newName);
    }
    if (renamed.size) {
        const relsFiles = Object.keys(zip.files).filter((name) => name.startsWith('ppt/') && name.endsWith('.rels') && !zip.files[name].dir);
        for (const relsPath of relsFiles) {
            const rels = await zip.file(relsPath).async('string');
            const updated = rels.replace(/Target="([^"]*\/media\/)([^"]+)"/g, (match, folder, name) => (
                renamed.has(name) ? `Target="${folder}${renamed.get(name)}"` : match
            ));
            if (updated !== rels) zip.file(relsPath, updated);
        }
    }
    const types = await zip.file('[Content_Types].xml').async('string');
    zip.file('[Content_Types].xml', types.replace('ContentType="image/jpg"', 'ContentType="image/jpeg"'));
}

/** Hai mảng byte giống hệt nhau. */
function sameBytes(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) return false;
    }
    return true;
}

/**
 * PptxGenJS lưu ảnh nền / GIF riêng cho TỪNG slide (26 slide nền GIF 1MB → file 21MB, ghi rất lâu).
 * Gộp các file ảnh giống hệt nhau trong ppt/media thành 1 file, sửa các quan hệ (.rels) trỏ về file giữ lại
 * (nhiều slide cùng trỏ 1 file ảnh là hợp lệ — video nền cũng làm vậy).
 * File ảnh được lưu không nén (STORE): JPEG / PNG / GIF đã nén sẵn, nén lại chỉ tốn thời gian.
 */
async function dedupeMedia(zip) {
    const kept = []; // [{ path, bytes }]
    const replaced = new Map(); // tên file bị bỏ → tên file giữ lại
    const mediaPaths = Object.keys(zip.files).filter((name) => name.startsWith('ppt/media/') && !zip.files[name].dir);
    for (const path of mediaPaths) {
        const bytes = await zip.file(path).async('uint8array');
        const same = kept.find((item) => sameBytes(item.bytes, bytes));
        if (same) {
            replaced.set(path.slice('ppt/media/'.length), same.path.slice('ppt/media/'.length));
            zip.remove(path);
        } else {
            kept.push({ path, bytes });
            zip.file(path, bytes, { compression: 'STORE' });
        }
    }
    if (!replaced.size) return;

    const relsFiles = Object.keys(zip.files).filter((name) => name.startsWith('ppt/') && name.endsWith('.rels') && !zip.files[name].dir);
    for (const relsPath of relsFiles) {
        const rels = await zip.file(relsPath).async('string');
        const updated = rels.replace(/Target="([^"]*\/media\/)([^"]+)"/g, (match, folder, name) => (
            replaced.has(name) ? `Target="${folder}${replaced.get(name)}"` : match
        ));
        if (updated !== rels) zip.file(relsPath, updated);
    }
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

/**
 * Chia các hình của slide "video chạy liền" theo từng slide cũ → danh sách bước (mỗi lần bấm Next):
 * [{ exit: [id hình của nhóm cũ], enter: [id hình của nhóm mới] }]. Hình trong XML nằm đúng thứ tự PptxGenJS thêm vào.
 * Chạy TRƯỚC khi chèn video (id 9000) vào XML. Số hình không khớp → báo lỗi (tốt hơn là file chồng chữ lên nhau).
 */
function lyricSteps(xml, animation) {
    if (!animation || animation.counts.length < 2) return [];
    const ids = [...xml.matchAll(/<p:cNvPr id="(\d+)"/g)].map((match) => +match[1]).slice(1); // bỏ nhóm gốc (id 1)
    const total = animation.base + animation.counts.reduce((sum, count) => sum + count, 0);
    if (ids.length !== total) throw new Error(`Video chạy liền: số hình không khớp (${ids.length}/${total})`);
    const groups = [];
    let position = animation.base;
    for (const count of animation.counts) {
        groups.push(ids.slice(position, position + count));
        position += count;
    }
    const steps = [];
    for (let i = 1; i < groups.length; i++) {
        if (groups[i - 1].length || groups[i].length) steps.push({ exit: groups[i - 1], enter: groups[i] });
    }
    return steps;
}

/** Thời gian mờ dần mặc định (ms) khi đổi lời; chỉnh ở mục Animated slide (opts.pptFade). */
const PPT_FADE_MS = 400;

/** Hiệu ứng "Phát tự động" + "Lặp lại cho đến khi dừng" + tắt tiếng (giống PowerPoint tự ghi).
 *  steps (video chạy liền): mỗi bước là 1 lần bấm — nhóm hình cũ mờ dần rồi ẩn, nhóm hình mới mờ dần hiện ra. */
function videoTimingXml(durationMs, steps = [], fadeMs = PPT_FADE_MS) {
    fadeMs = Math.min(5000, Math.max(100, Math.round(+fadeMs) || PPT_FADE_MS));
    const target = `<p:tgtEl><p:spTgt spid="${PPT_VIDEO_SHAPE_ID}"/></p:tgtEl>`;
    let nextId = 8; // 1–7 dùng cho video (xem dưới)
    const shapeTarget = (id) => `<p:tgtEl><p:spTgt spid="${id}"/></p:tgtEl>`;
    const visibility = (id, value, delay) => `<p:set><p:cBhvr><p:cTn id="${nextId++}" dur="1" fill="hold"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst></p:cTn>`
        + `${shapeTarget(id)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="${value}"/></p:to></p:set>`;
    const fade = (id, transition) => `<p:animEffect transition="${transition}" filter="fade"><p:cBhvr><p:cTn id="${nextId++}" dur="${fadeMs}"/>${shapeTarget(id)}</p:cBhvr></p:animEffect>`;
    const effect = (id, entrance, first) => {
        const cTn = nextId++;
        const inner = entrance ? visibility(id, 'visible', 0) + fade(id, 'in') : fade(id, 'out') + visibility(id, 'hidden', fadeMs - 1);
        return `<p:par><p:cTn id="${cTn}" presetID="10" presetClass="${entrance ? 'entr' : 'exit'}" presetSubtype="0" fill="hold" nodeType="${first ? 'clickEffect' : 'withEffect'}">`
            + `<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${inner}</p:childTnLst></p:cTn></p:par>`;
    };
    const clicks = steps.map((step) => {
        const outer = nextId++;
        const middle = nextId++;
        const effects = [...step.exit.map((id) => [id, false]), ...step.enter.map((id) => [id, true])]
            .map(([id, entrance], i) => effect(id, entrance, i === 0)).join('');
        return `<p:par><p:cTn id="${outer}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>`
            + `<p:par><p:cTn id="${middle}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${effects}</p:childTnLst></p:cTn></p:par>`
            + '</p:childTnLst></p:cTn></p:par>';
    }).join('');

    return '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
        + '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
        + '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
        + '<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
        + '<p:par><p:cTn id="5" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="afterEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
        + `<p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="6" dur="${durationMs}" fill="hold"/>${target}</p:cBhvr></p:cmd>`
        + '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'
        + clicks
        + '</p:childTnLst></p:cTn>'
        + '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
        + '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
        + `<p:video><p:cMediaNode vol="0" mute="1"><p:cTn id="7" repeatCount="indefinite" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst></p:cTn>${target}</p:cMediaNode></p:video>`
        + '</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>';
}
