/* Tạo danh sách slide từ lời bài hát, tính bố cục + cỡ chữ, và dựng phần tử slide.

   Một slide:
     type          'title' | 'lyric' | 'empty' (chỉ có nền) | 'blank' (màn đen)
     title         { title, titleEn, artist }                       — slide tựa đề
     lines         dòng phía trên;   linesEn: dòng phía dưới         — slide lời
                   (ô "Lời phía trên" / "Lời phía dưới": ngôn ngữ nào ở trên cũng được;
                                        tên biến vi/en giữ lại cho gọn, nghĩa là trên/dưới)
     label, kind   tên đoạn và loại đoạn;  repeated: điệp khúc tự lặp
     sectionIndex  thứ tự đoạn, đếm liên tục qua các bài (các slide cùng đoạn có cùng số; theo flow thì là thứ tự bước flow)
     songIndex     bài (tab) của slide; slide đen cuối không có
   Sau khi tính bố cục (sizeSlides) có thêm:
     background, layout, bilingual, fontSize, fontSizeEn, noWrap, labelColor, lyricColor

   Bố cục dùng chung cho xem trước, trình chiếu và .pptx. Mọi vị trí tính theo
   % chiều cao slide; cỡ chữ tính theo px trên slide rộng 1280px (#meas). */

/** Tiếng Anh nhỏ hơn ~2px để ô tiếng Anh không bị tràn sau khi làm tròn sang pt. */
const EN_SIZE_DIFF_PX = 2;
/** Chữ nhỏ hơn mức này thì cho phép xuống dòng thay vì giữ mỗi câu 1 dòng. */
const MIN_NOWRAP_PX = 44;
/** Chế độ ngắt dòng "Tự động": chỉ xuống dòng khi nhờ đó chữ to hơn ít nhất 3%
        (tránh tách câu chỉ để được thêm 1–2px). */
const WRAP_GAIN = 1.03;
const MIN_FONT_PX = 12;
/** Chế độ "Cố định (px)": chữ chiếm từ mức này (so với chiều cao ô) thì cảnh báo sắp tràn. */
const FIT_WARN_RATIO = 0.9;
/** Chế độ "Cố định (px)": số dòng tối đa mỗi slide (song ngữ / 1 ngôn ngữ). */
const FIXED_MAX_LINES = { bilingual: 3, single: 4 };
/** Cỡ chữ tối đa (px, ở mức "Cỡ chữ tối đa" = 100%). */
const BASE_SIZE = { lyric: 84, title: 100, titleCompact: 64 }; // titleCompact: vị trí trên / dưới

/* ---------- Danh sách slide ---------- */

const cleanTitle = (value) => value.split('\n').map((line) => line.trim()).filter(Boolean).join('\n');
const titleOneLine = (title) => title.split('\n').join(' + ');

/** Thông tin slide tựa đề. song: bài (tab) — { title, titleEn, artist }.
        Không có commandText → tên bài; có (dòng "title: A | B") → A tiếng Việt, B tiếng Anh. */
function titleInfo(song, commandText) {
    if (!commandText) return { title: song.title, titleEn: song.titleEn, artist: song.artist };
    const [vi, en] = commandText.split('|').map((part) => part.trim());
    if (vi) return { title: vi, titleEn: en || '', artist: '' };
    return { title: en || '', titleEn: '', artist: '' };
}

/** Tách theo dòng "title" (mashup): mỗi bài là 1 mảng đoạn lời. */
function splitSongs(sections) {
    const songs = [[]];
    for (const section of sections) {
        if (section.marker === 'title') songs.push([]);
        else if (!section.marker) songs[songs.length - 1].push(section);
    }
    return songs.filter((song) => song.length);
}

/**
 * Tìm lời tiếng Anh cho từng đoạn tiếng Việt.
 * Trả về { englishOf: Map(đoạn Việt → đoạn Anh | null), missing: [tên], unused: [tên] }.
 */
function pairEnglishSections(viAll, enAll) {
    const viLyrics = viAll.filter((s) => !s.marker);
    const enLyrics = enAll.filter((s) => !s.marker);
    const englishOf = new Map();

    // Mashup: nếu 2 bên có cùng số bài thì ghép trong phạm vi từng bài
    // (Verse 1 của bài 2 ↔ Verse 1 của bài 2); không thì ghép trên toàn bộ lời.
    const viSongs = splitSongs(viAll);
    const enSongs = splitSongs(enAll);
    const groups = viSongs.length > 1 && viSongs.length === enSongs.length
        ? viSongs.map((song, i) => [song, enSongs[i]])
        : [[viLyrics, enLyrics]];
    for (const [vi, en] of groups) {
        const matches = matchSections(vi, en);
        vi.forEach((section, i) => englishOf.set(section, matches[i]));
    }

    // Đoạn tự lặp (VD "ĐK" ghi lại ở bài 2) chưa có lời Anh → dùng lời Anh của đoạn gốc cùng tên
    for (const section of viLyrics) {
        if (!section.repeated || englishOf.get(section)) continue;
        const original = viLyrics.find((s) => s.label === section.label && englishOf.get(s));
        if (original) englishOf.set(section, englishOf.get(original));
    }

    const used = new Set(englishOf.values());
    const nameOf = (section) => section.label || t('unnamed');
    const missing = enLyrics.length
        ? [...new Set(viLyrics.filter((s) => !englishOf.get(s)).map(nameOf))]
        : [];
    const unused = enLyrics.filter((s) => !used.has(s)).map(nameOf);
    return { englishOf, missing, unused };
}

/** Dòng gợi ý dưới ô lời tiếng Anh: cảnh báo khi có đoạn không ghép được. */
function showPairingHint({ missing, unused }) {
    const hint = $('biHint');
    if (!missing.length && !unused.length) {
        hint.textContent = t('biHint');
        hint.style.color = '';
        return;
    }
    const problems = [];
    if (missing.length) problems.push(t('biMissing', { x: missing.join(', ') }));
    if (unused.length) problems.push(t('biUnused', { x: unused.join(', ') }));
    hint.textContent = '⚠ ' + problems.join(' ') + ' ' + t('biFix');
    hint.style.color = 'var(--acc-txt)';
}

/** Slide của một bài (một tab). song: { title, titleEn, artist, lyrics, lyricsEn, flow } (tên đã làm sạch).
        sectionStart: số thứ tự đoạn bắt đầu (để sectionIndex không trùng giữa các bài — .pptx tách section theo số này).
        Trả về { slides, sectionCount, pairing, flow, sections } — bài đang mở dùng pairing / flow để hiện gợi ý. */
function buildSongSlides(song, options, sectionStart) {
    const viAll = parseLyrics(song.lyrics, options);
    const enAll = song.lyricsEn.trim() ? parseLyrics(song.lyricsEn, options) : [];
    const pairing = pairEnglishSections(viAll, enAll);

    // Thứ tự các đoạn: theo flow của bài nếu có, không thì theo thứ tự trong lời
    const flowSteps = parseFlow(song.flow);
    const flow = flowSteps.length ? resolveFlow(flowSteps, viAll) : null;
    const sequence = flow
        ? flow.filter((item) => item.section).map((item) => ({ section: item.section, flowItem: item }))
        : viAll.map((section) => ({ section }));

    const slides = [];

    // Tựa đề tự động ở đầu bài — bỏ qua nếu lời (hoặc flow) đã bắt đầu bằng "title"
    const startsWithTitle = sequence[0] && sequence[0].section.marker === 'title';
    if (options.titleSlide && song.title && !startsWithTitle) {
        slides.push({ type: 'title', title: titleInfo(song) });
    }

    const timesUsed = new Map(); // đoạn hát lần thứ 2 trở đi (theo flow) được đánh dấu ↻
    sequence.forEach(({ section, flowItem }, position) => {
        const sectionIndex = sectionStart + position;
        const slideCountBefore = slides.length;
        if (section.marker === 'empty') {
            slides.push({ type: 'empty' });
        } else if (section.marker === 'title') {
            const info = titleInfo(song, section.text);
            if (info.title || info.titleEn) slides.push({ type: 'title', title: info });
        } else {
            const used = (timesUsed.get(section) || 0) + 1;
            timesUsed.set(section, used);

            // Lời tiếng Anh của đoạn được chia theo tỉ lệ với số dòng tiếng Việt trên mỗi slide
            const english = pairing.englishOf.get(section);
            const viCount = section.lines.length;
            const enIndex = (viIndex) => Math.round((viIndex * english.lines.length) / viCount);
            let start = 0;
            for (const lines of splitEvenly(section.lines, options.linesPerSlide)) {
                const end = start + lines.length;
                slides.push({
                    type: 'lyric',
                    lines,
                    linesEn: english ? english.lines.slice(enIndex(start), enIndex(end)) : [],
                    label: section.label,
                    kind: section.kind,
                    repeated: !!section.repeated || used > 1,
                    sectionIndex,
                });
                start = end;
            }
        }
        if (flowItem) flowItem.slideCount = slides.length - slideCountBefore;
    });
    return { slides, sectionCount: sequence.length, pairing, flow, sections: viAll };
}

/** Slide của mọi bài theo thứ tự tab. Mỗi bài dùng thuộc tính riêng (song.opts);
        mỗi slide có songIndex (bài của nó) và opts (thuộc tính của bài đó — dùng khi vẽ / xuất .pptx).
        "Slide đen cuối bài" bật ở bài nào thì thêm 1 slide đen sau bài đó. */
function buildSlides(options) {
    const slides = [];
    let sectionStart = 0;
    options.songs.forEach((song, songIndex) => {
        const result = buildSongSlides(song, song.opts, sectionStart);
        sectionStart += result.sectionCount;
        if (song.opts.endBlank && result.slides.length) result.slides.push({ type: 'blank' });
        for (const slide of result.slides) {
            slide.songIndex = songIndex;
            slide.opts = song.opts;
        }
        slides.push(...result.slides);

        // Gợi ý ghép lời 2 ngôn ngữ và danh sách bước flow: của bài đang mở
        if (songIndex === options.activeSong) {
            showPairingHint(result.pairing);
            showFlowSteps(result.flow, result.sections);
        }
    });
    return slides;
}

/* ---------- Bố cục ---------- */

/**
 * Vị trí các vùng trên slide (theo % chiều cao).
 *   boxes:   [{ top, bottom, align }] — 1 ô lời, hoặc 2 ô (Việt trên, Anh dưới)
 *            align: 'center' | 'bottom' (chữ sát đáy ô) | 'top' (chữ sát đỉnh ô)
 *   label:   { top, bottom } của tên đoạn, hoặc null
 *   divider: vị trí đường kẻ giữa 2 ngôn ngữ, hoặc null
 */
function computeLayout(position, bilingual, hasLabel) {
    let top;
    let bottom;
    let label = null;
    let singleAlign = 'center';
    if (position === 'top') {
        // Lời ở phần trên màn hình nhưng luôn nằm DƯỚI tên đoạn (tên đoạn sát mép trên)
        if (hasLabel) label = { top: 3.5, bottom: 10 };
        top = hasLabel ? 11 : 4;
        bottom = top + (bilingual ? 42 : 31); // cùng chiều cao vùng lời với vị trí "Phía dưới"
        singleAlign = 'top';
    } else if (position === 'bottom') {
        // Livestream: lời nằm ở phần dưới màn hình, tên đoạn ngay phía trên lời
        top = bilingual ? 54 : 64;
        bottom = bilingual ? 96 : 95;
        if (hasLabel) label = { top: top - 6.5, bottom: top - 1 };
    } else {
        top = hasLabel ? 12 : 8;
        bottom = bilingual && hasLabel ? 88 : 92;
        if (hasLabel) label = { top: 3.5, bottom: 10 };
    }

    if (!bilingual) return { boxes: [{ top, bottom, align: singleAlign }], label, divider: null };

    const middle = (top + bottom) / 2;
    const gap = 2.2;
    return {
        boxes: [
            { top, bottom: middle - gap, align: 'bottom' },
            { top: middle + gap, bottom, align: 'top' },
        ],
        label,
        divider: middle,
    };
}

/* ---------- Đo cỡ chữ ---------- */

const measureBox = $('meas').querySelector('.box');
const measureText = $('meas').querySelector('.t');

/** Mỗi câu là 1 .ln; trong câu, mỗi vế (tách sau dấu , ; :) là 1 .ph để khi phải xuống dòng
        thì ưu tiên ngắt ở dấu câu ("Tán dương Ngài không thôi, / tán dương đời đời"). */
const phrasesHtml = (line) => line.split(/(?<=[,;:])\s+/)
    .map((phrase) => `<span class="ph">${escapeHtml(phrase)}</span>`).join(' ');
const linesHtml = (lines) => lines.map((line) => `<span class="ln">${phrasesHtml(line)}</span>`).join('');

/** HTML của slide tựa đề: có tên tiếng Anh thì 2 phần (tên Việt | tên Anh + tác giả). */
function titleHtmlParts(info) {
    const artist = info.artist ? `<span class="sub">${escapeHtml(info.artist)}</span>` : '';
    const vi = linesHtml(info.title.split('\n'));
    if (!info.titleEn) return [vi + artist];
    return [vi, linesHtml(info.titleEn.split('\n')) + artist];
}

/** Đặt html vào ô đo #meas theo vị trí box; trả về hàm fits(size) và chiều cao ô (px). */
function prepareMeasure(html, box) {
    measureBox.style.top = box.top + '%';
    measureBox.style.bottom = 100 - box.bottom + '%';
    measureText.innerHTML = html;
    measureText.classList.remove('nw');
    const boxHeight = measureBox.clientHeight;
    const fits = (size) => {
        measureText.style.fontSize = size + 'px';
        return measureText.scrollWidth <= measureText.clientWidth + 1 && measureText.offsetHeight <= boxHeight + 1;
    };
    return { fits, boxHeight };
}

/** Tìm nhị phân cỡ chữ lớn nhất ≤ maxSize mà fits(size) đúng (nhỏ nhất là MIN_FONT_PX). */
function largestSize(fits, maxSize) {
    if (fits(maxSize)) return maxSize;
    let low = MIN_FONT_PX; // low luôn vừa (hoặc là cỡ nhỏ nhất), high luôn không vừa
    let high = maxSize;
    while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (fits(mid)) low = mid;
        else high = mid;
    }
    return low;
}

/**
 * Đo cỡ chữ lớn nhất (px) để html vừa trong ô box, theo 2 cách:
 *   oneLineSize — mỗi câu giữ trên 1 dòng
 *   wrapSize    — cho phép câu dài xuống dòng (chia dòng cân đối)
 * rồi chọn 1 cách theo options.wrap:
 *   'auto'    — xuống dòng khi câu quá dài không đạt được cỡ tối đa trên 1 dòng
 *               → mọi slide đều to tới cỡ "Cỡ chữ tối đa", câu dài không bị nhỏ hơn câu ngắn
 *   'oneLine' — giữ 1 dòng, chỉ xuống dòng khi chữ sẽ nhỏ hơn MIN_NOWRAP_PX
 * Trả về { size, noWrap, oneLineSize }.
 */
function fitFontSize(html, basePx, options, box) {
    const { fits } = prepareMeasure(html, box);
    const maxSize = Math.round((basePx * options.scale) / 100);
    const largestFittingSize = () => largestSize(fits, maxSize);
    measureText.classList.add('nw');
    const oneLineSize = largestFittingSize();
    measureText.classList.remove('nw');
    if (oneLineSize >= maxSize) return { size: oneLineSize, noWrap: true, oneLineSize };

    const wrapSize = largestFittingSize();
    const noWrap = options.wrap === 'oneLine'
        ? oneLineSize >= MIN_NOWRAP_PX
        : wrapSize < oneLineSize * WRAP_GAIN;
    return { size: noWrap ? oneLineSize : wrapSize, noWrap, oneLineSize };
}

/**
 * Chế độ "Cố định (px)": chữ luôn được xuống dòng khi chạm chiều rộng, cỡ chữ không đổi.
 * Đo xem chữ chiếm bao nhiêu % chiều cao ô → { fill, maxFit }:
 *   fill   — tỉ lệ chiều cao chữ / chiều cao ô (> 1 = tràn; tràn ngang vì 1 từ quá dài cũng tính là tràn)
 *   maxFit — cỡ chữ lớn nhất (px) mà ô này còn vừa
 */
function measureFixed(html, sizePx, box) {
    const { fits, boxHeight } = prepareMeasure(html, box);
    const maxFit = largestSize(fits, 400);
    measureText.style.fontSize = sizePx + 'px';
    const overflowX = measureText.scrollWidth > measureText.clientWidth + 1;
    const fill = overflowX ? Math.max(1.01, measureText.offsetHeight / boxHeight) : measureText.offsetHeight / boxHeight;
    return { fill, maxFit };
}

/** Cỡ chữ tiếng Anh (px) theo cỡ tiếng Việt: nhỏ hơn 2pt (PowerPoint: pt = px × 0.75). */
const englishSizePx = (px) => Math.max(MIN_FONT_PX, (Math.round(px * 0.75) - 2) / 0.75);

function sizeLyricSlideFixed(slide, options) {
    slide.bilingual = slide.linesEn.length > 0;
    slide.layout = computeLayout(options.position, slide.bilingual, options.showLabel && !!slide.label);
    slide.labelColor = sectionColor(slide.kind, slide.background.isLight);
    slide.lyricColor = options.colorLyrics ? slide.labelColor : null;
    slide.noWrap = false;
    slide.fontSize = options.fontPx;

    const vi = measureFixed(linesHtml(slide.lines), options.fontPx, slide.layout.boxes[0]);
    slide.fill = vi.fill;
    slide.maxFit = vi.maxFit;
    if (slide.bilingual) {
        const en = measureFixed(linesHtml(slide.linesEn), englishSizePx(options.fontPx), slide.layout.boxes[1]);
        slide.fill = Math.max(slide.fill, en.fill);
        slide.maxFit = Math.min(slide.maxFit, en.maxFit + EN_SIZE_DIFF_PX);
    }
    slide.fit = slide.fill > 1 + 0.01 ? 'over' : slide.fill >= FIT_WARN_RATIO ? 'warn' : 'ok';
}

function sizeTitleSlide(slide, options) {
    const parts = titleHtmlParts(slide.title);
    const base = options.position === 'center' ? BASE_SIZE.title : BASE_SIZE.titleCompact;
    slide.bilingual = parts.length > 1;
    slide.layout = computeLayout(options.position, slide.bilingual, false);
    slide.noWrap = false;
    slide.fontSize = fitFontSize(parts[0], base, options, slide.layout.boxes[0]).size;
    if (slide.bilingual) {
        const en = fitFontSize(parts[1], base, options, slide.layout.boxes[1]);
        slide.fontSize = Math.min(slide.fontSize, en.size + EN_SIZE_DIFF_PX);
    }
}

function sizeLyricSlide(slide, options) {
    slide.bilingual = slide.linesEn.length > 0;
    slide.layout = computeLayout(options.position, slide.bilingual, options.showLabel && !!slide.label);
    slide.labelColor = sectionColor(slide.kind, slide.background.isLight);
    slide.lyricColor = options.colorLyrics ? slide.labelColor : null;

    const vi = fitFontSize(linesHtml(slide.lines), BASE_SIZE.lyric, options, slide.layout.boxes[0]);
    slide.fontSize = vi.size;
    slide.noWrap = vi.noWrap;
    slide.oneLineSize = vi.oneLineSize; // cỡ lớn nhất mà mọi câu vẫn nằm trên 1 dòng
    if (slide.bilingual) {
        const en = fitFontSize(linesHtml(slide.linesEn), BASE_SIZE.lyric, options, slide.layout.boxes[1]);
        slide.fontSize = Math.min(slide.fontSize, en.size + EN_SIZE_DIFF_PX);
        slide.noWrap = slide.noWrap && en.noWrap;
        slide.oneLineSize = Math.min(slide.oneLineSize, en.oneLineSize + EN_SIZE_DIFF_PX);
    }
}

/** Tính bố cục và cỡ chữ cho mọi slide (slide phải có sẵn .background). */
function sizeSlides(slides, options) {
    for (const slide of slides) {
        if (slide.type === 'title') sizeTitleSlide(slide, options);
        else if (slide.type === 'lyric' && options.sizeMode === 'fixed') sizeLyricSlideFixed(slide, options);
        else if (slide.type === 'lyric') sizeLyricSlide(slide, options);
        else slide.fontSize = 0;
    }

    // Cỡ chữ đồng đều: mọi slide lời dùng chung cỡ nhỏ nhất. Ở chế độ "Tự động" câu dài đã
    // được xuống dòng nên cỡ chung chỉ bị giới hạn bởi slide nhiều dòng nhất (chiều cao).
    // Ngắt dòng xét lại TỪNG slide: ở cỡ chung, slide nào vẫn giữ được 1 dòng thì giữ.
    const lyricSlides = slides.filter((slide) => slide.type === 'lyric');
    if (options.sizeMode !== 'fixed' && options.sameSize && lyricSlides.length) {
        const size = Math.min(...lyricSlides.map((slide) => slide.fontSize));
        for (const slide of lyricSlides) {
            slide.fontSize = size;
            slide.noWrap = slide.oneLineSize >= size;
        }
    }

    // Tiếng Anh nhỏ hơn tiếng Việt 2pt (PowerPoint: pt = px × 0.75)
    for (const slide of slides) {
        if (slide.bilingual) slide.fontSizeEn = englishSizePx(slide.fontSize);
    }
}

/* ---------- Dựng phần tử slide ---------- */

/** Biến CSS của slide theo thuộc tính bài (màu chữ, font, đậm, viết hoa, đổ bóng) — gắn trên từng
        phần tử .slide (và ô đo #meas trước khi đo một bài) để mỗi bài hiển thị theo thuộc tính riêng. */
function applySlideVars(element, opts) {
    element.style.setProperty('--fg', opts.textColor);
    element.style.setProperty('--font', `'${opts.fontName}'`);
    element.style.setProperty('--weight', opts.bold ? 700 : 500);
    element.style.setProperty('--tt', opts.upper ? 'uppercase' : 'none');
    element.style.setProperty('--shadow', opts.shadow ? '0 .25cqw 1.2cqw rgba(0,0,0,.65)' : 'none');
}

const verticalStyle = (area) => `top:${area.top}%;bottom:${100 - area.bottom}%`;

/** Cỡ chữ theo chiều rộng slide (cqw) để thumbnail và trình chiếu cùng tỉ lệ với slide đo 1280px. */
const fontSizeStyle = (px) => `font-size:${(px / 12.8).toFixed(3)}cqw`;

/** options: tuỳ chọn chung — thuộc tính của chính slide (slide.opts, theo bài) được ưu tiên. */
function createSlideElement(slide, options) {
    const opts = slide.opts || options;
    const element = document.createElement('div');
    element.className = 'slide';
    applySlideVars(element, opts);
    if (slide.type === 'blank') {
        element.classList.add('blank');
        return element;
    }
    if (slide.background) element.classList.add(slide.background.className);
    if (slide.type === 'empty') return element;

    const { layout } = slide;
    let textParts;
    if (slide.type === 'title') textParts = titleHtmlParts(slide.title);
    else if (slide.bilingual) textParts = [linesHtml(slide.lines), linesHtml(slide.linesEn)];
    else textParts = [linesHtml(slide.lines)];

    const textStyles = [fontSizeStyle(slide.fontSize) + (slide.lyricColor ? `;color:${slide.lyricColor}` : '')];
    if (slide.bilingual) textStyles.push(fontSizeStyle(slide.fontSizeEn) + `;color:${opts.textColorEn}`);

    let html = '';
    if (layout.label) {
        const color = slide.labelColor || 'var(--fg)';
        html += `<div class="sl" style="${verticalStyle(layout.label)};color:${color}">${escapeHtml(slide.label)}</div>`;
    }
    layout.boxes.forEach((box, i) => {
        html += `<div class="box align-${box.align}" style="${verticalStyle(box)}">`
            + `<div class="t${slide.noWrap ? ' nw' : ''}" style="${textStyles[i]}">${textParts[i]}</div>`
            + '</div>';
    });
    if (layout.divider != null) html += `<div class="dv" style="top:${layout.divider}%"></div>`;

    element.innerHTML = html;
    return element;
}
