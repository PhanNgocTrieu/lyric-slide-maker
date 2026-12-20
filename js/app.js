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
     font-download.js       mục "Tải font"
     flow.js                flow (thứ tự hát) của bài đang mở, bảng tên đoạn
     songs.js               tab bài hát: thêm / xoá / kéo đổi thứ tự
     example.js             lời ví dụ
     app.js                 (file này) */

const state = {
    slides: [],
    imageMode: 'static',                      // 'static' | 'dynamic'
    imageId: '',                              // ảnh nền đang dùng ('' = không ảnh)
    imageByMode: { static: '', dynamic: '' }, // ảnh đã chọn của từng chế độ
    songs: [],                                // các bài (tab), xem songs.js
    activeSong: 0,                            // tab bài đang mở
    view: 'editor',                           // mục đang mở: 'editor' | 'slides' | 'fonts' | 'help'
    songPanel: 'content',                     // phần đang mở trong khung bài: 'content' | 'props'
};

/* ---------- Tuỳ chọn ---------- */

/** Chế độ "Cố định (px)": số dòng tối đa mỗi slide (3 khi song ngữ, 4 khi 1 ngôn ngữ). */
const isBilingualInput = () => $('bilingual').checked; // bài đang mở
const maxLinesFor = (bilingual) => (bilingual ? FIXED_MAX_LINES.bilingual : FIXED_MAX_LINES.single);
const fixedMaxLines = () => maxLinesFor(isBilingualInput());
const FONT_PX_RANGE = { min: 24, max: 140, fallback: 72 };

function parseFontPx(value) {
    const px = Math.round(+value);
    if (!Number.isFinite(px) || px <= 0) return FONT_PX_RANGE.fallback;
    return Math.max(FONT_PX_RANGE.min, Math.min(FONT_PX_RANGE.max, px));
}
const readFontPx = () => parseFontPx($('fontPx').value);

function linesPerSlide(per, sizeMode, bilingual) {
    // per: 0 = cả đoạn
    if (sizeMode !== 'fixed') return per;
    const cap = maxLinesFor(bilingual);
    return per === 0 || per > cap ? cap : per;
}

/** Tuỳ chọn tạo slide của một bài, từ thuộc tính riêng của bài (song.props). */
function songOptions(song) {
    const fields = song.props.fields;
    const value = (id) => String(fields[id] ?? '');
    const checked = (id) => !!fields[id];
    const sizeMode = value('sizeMode') === 'fixed' ? 'fixed' : 'auto';
    const image = song.props.image;
    return {
        // Chia slide
        linesPerSlide: linesPerSlide(+value('per'), sizeMode, song.bilingual),
        repeat: checked('repeat'),
        titleSlide: checked('titleSlide'),
        endBlank: checked('endBlank'),
        showLabel: checked('showLabel'),
        labLang: value('labLang') || 'en',
        colorLyrics: checked('colorLyrics'),
        sectionColors: parseSectionColors(value('secColors') || '{}'), // màu riêng từng loại đoạn
        // Chữ
        fontName: value('font'),
        position: value('pos'),
        sizeMode,
        fontPx: parseFontPx(value('fontPx')),
        scale: +value('scale'),
        wrap: value('wrap'),
        bold: checked('bold'),
        upper: checked('upper'),
        sameSize: checked('sameSize'),
        textColor: value('fgc'),
        textColorEn: value('fgEn'),
        // Slide tựa đề: cỡ tối đa (px) và màu riêng (null = theo màu chữ / chữ phía dưới)
        titleSize: +value('titleSize') || BASE_SIZE.title,
        titleColor: checked('titleColorOn') ? value('titleColor') : null,
        titleColorEn: checked('titleColorOn') ? value('titleColorEn') : null,
        // Nền
        bgColor: value('bgc'),
        bgColor2: value('bg2'),
        gradient: checked('grad'),
        dim: +value('dim'),
        pptVideo: checked('pptVideo'),
        pptContinuous: checked('pptContinuous'),
        pptFade: +value('pptFade'),
        imageId: image.byMode[image.mode] || '',
    };
}

/** Tuỳ chọn để tạo slide: songs = các bài (mỗi bài có .opts riêng);
        các khoá còn lại là tuỳ chọn của bài đang mở (cho phần giao diện: nhãn, cảnh báo cỡ chữ…). */
function readOptions() {
    storeActiveSong();
    const songs = state.songs.map((song) => ({
        title: cleanTitle(song.title),
        // 1 ngôn ngữ: bỏ qua tên / lời phía dưới (vẫn giữ trong bài, bật lại song ngữ là có)
        titleEn: song.bilingual ? cleanTitle(song.titleEn) : '',
        artist: cleanControlChars(song.artist).trim(),
        lyrics: song.lyrics,
        lyricsEn: song.bilingual ? song.lyricsEn : '',
        // Tắt "Dùng flow": bỏ qua flow (vẫn giữ chữ trong ô flow)
        flow: song.useFlow ? song.flow : '',
        bilingual: song.bilingual,
        opts: songOptions(song),
    }));
    return {
        ...songs[state.activeSong].opts,
        songs,
        activeSong: state.activeSong,
        // Tên các bài, mỗi bài 1 dòng (tên file .pptx)
        title: songs.map((song) => song.title.split('\n')[0]).filter(Boolean).join('\n'),
    };
}

/** Số hiện cạnh các thanh kéo của bài đang mở. (Biến CSS của slide — màu chữ, font… — gắn trên
        từng slide theo bài của nó: applySlideVars trong slides.js.) */
function applyCssVariables(options) {
    $('scaleVal').textContent = options.scale + '%';
    $('fontPxVal').textContent = t('fontPxVal', { px: options.fontPx, pt: Math.max(8, Math.round(options.fontPx * 0.75)) });
    $('dimVal').textContent = options.dim + '%';
    $('titleSizeVal').textContent = t('titleSizeVal', { px: options.titleSize, pt: Math.round(options.titleSize * 0.75) });
    $('pptFadeVal').textContent = t('secondsVal', { s: (options.pptFade / 1000).toLocaleString(currentLang === 'en' ? 'en' : 'vi') });
    $('animOpts').hidden = !options.pptContinuous;
    $('titleColors').hidden = !$('titleColorOn').checked;
}

/* ---------- Vẽ lại ---------- */

let renderToken = 0;

async function render() {
    const token = ++renderToken;
    syncSizeModeUi();
    const options = readOptions();
    applyCssVariables(options);

    // Chờ font và ảnh nền của mọi bài nạp xong thì đo chữ mới đúng
    const fonts = new Set(options.songs.map(({ opts }) => `${opts.bold ? 700 : 500} 64px '${opts.fontName}'`));
    const images = new Set(options.songs.map(({ opts }) => opts.imageId).filter((id) => id && IMAGES.has(id)));
    await Promise.all([
        ...[...fonts].map((font) => document.fonts.load(font).catch(() => {})),
        ...[...images].map((id) => loadImage(id).catch(() => {})),
    ]);
    if (token !== renderToken) return; // đã có lần vẽ mới hơn trong lúc chờ

    const slides = buildSlides(options);

    // Nền: mỗi bài một nền (bài cùng thuộc tính nền dùng chung — getBackground có cache)
    const backgrounds = options.songs.map(({ opts }) => getBackground({
        bgColor: opts.bgColor,
        bgColor2: opts.bgColor2,
        gradient: opts.gradient,
        dim: opts.dim,
        imageId: opts.imageId,
    }));
    for (const slide of slides) {
        if (slide.type !== 'blank') slide.background = backgrounds[slide.songIndex];
    }
    syncBackgroundCss([...new Set(slides.map((slide) => slide.background).filter(Boolean))]);
    syncSectionColorsUi(options, backgrounds[options.activeSong]);

    // Đo cỡ chữ theo từng bài (font, cỡ, vị trí… của bài đó)
    options.songs.forEach((song, songIndex) => {
        const songSlides = slides.filter((slide) => slide.songIndex === songIndex);
        if (!songSlides.length) return;
        applySlideVars($('meas'), song.opts);
        sizeSlides(songSlides, song.opts);
    });
    state.slides = slides;
    renderThumbnails(slides, options);
    renderFitWarnings(slides, options);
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

/** Một ô slide thu nhỏ (bấm để trình chiếu từ slide đó). Dùng cho tab Xem trước và cột xem trước của tab Flow. */
function createThumbnail(slide, index, options) {
    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    // Màu riêng của loại đoạn (bài của slide đang bật tô màu và đã đổi màu) → vạch / nhãn cùng màu với slide
    const song = options && options.songs && options.songs[slide.songIndex];
    const custom = song && song.opts.colorLyrics && song.opts.sectionColors[slide.kind];
    const color = custom || sectionColor(slide.kind, false);
    if (color) {
        thumb.style.setProperty('--sc', color);      // vạch màu bên trái + nền nhãn
        thumb.style.setProperty('--sct', '#141414'); // chữ nhãn
    }
    thumb.innerHTML = `<span class="num">${index + 1}</span>` + thumbnailTag(slide);
    if (slide.fit === 'warn' || slide.fit === 'over') {
        thumb.classList.add('fit-' + slide.fit);
        thumb.insertAdjacentHTML('beforeend', `<span class="fitbadge">${slide.fit === 'over' ? '⛔' : '⚠'} ${Math.round(slide.fill * 100)}%</span>`);
    }
    thumb.appendChild(createSlideElement(slide, options));
    thumb.onclick = () => openPresenter(index);
    return thumb;
}

/** Dòng ngăn giữa các bài trong vùng xem trước: "2 · Tên bài". */
function songSeparator(options, songIndex) {
    const element = document.createElement('div');
    element.className = 'songsep';
    const song = options.songs[songIndex];
    element.innerHTML = `<span class="songnum">${songIndex + 1}</span>${escapeHtml(songTabName(song, songIndex))}`;
    element.onclick = () => {
        setView('editor');
        selectSong(songIndex);
    };
    return element;
}

function renderThumbnails(slides, options) {
    const grid = $('grid');
    grid.innerHTML = '';
    const manySongs = options.songs.length > 1;
    let lastSong = -1;
    slides.forEach((slide, index) => {
        if (manySongs && slide.songIndex !== undefined && slide.songIndex !== lastSong) {
            lastSong = slide.songIndex;
            grid.appendChild(songSeparator(options, slide.songIndex));
        }
        grid.appendChild(createThumbnail(slide, index, options));
    });
    $('empty').hidden = slides.length > 0;
    $('count').textContent = slides.length ? t('count', { n: slides.length }) : '';
}

/* ---------- Màu chữ từng đoạn (khi bật "Tô màu lời theo đoạn") ---------- */

/** Tạo các ô màu (1 ô / loại đoạn) trong bảng "Màu chữ từng đoạn". */
function buildSectionColorsGrid() {
    $('secColorsGrid').innerHTML = SECTION_COLOR_KINDS.map((kind) => (
        `<label class="seccolor"><input type="color" data-kind="${kind}"><span class="seccolor-name"></span></label>`
    )).join('');
}

/** Đồng bộ bảng màu với bài đang mở: ẩn khi tắt tô màu; ô chưa đổi hiện màu mặc định theo nền của bài. */
function syncSectionColorsUi(options, background) {
    $('secColorsPanel').hidden = !options.colorLyrics;
    if (!options.colorLyrics) return;
    const isLight = !!(background && background.isLight);
    const custom = options.sectionColors;
    $('secColorsGrid').querySelectorAll('.seccolor').forEach((label) => {
        const input = label.querySelector('input');
        const kind = input.dataset.kind;
        const name = sectionLabel(kind, '', currentLang);
        const color = custom[kind] || sectionColor(kind, isLight);
        if (document.activeElement !== input) input.value = color;
        label.classList.toggle('custom', kind in custom);
        label.title = t('tipSecColor', { name }) + (kind in custom ? ' ' + t('secColorCustom') : '');
        label.querySelector('.seccolor-name').textContent = name;
    });
    $('secColorsReset').disabled = !Object.keys(custom).length;
}

/** Đổi màu một loại đoạn → ghi vào ô ẩn secColors (được lưu theo bài như các thuộc tính khác). */
function setSectionColor(kind, color) {
    const colors = parseSectionColors($('secColors').value);
    colors[kind] = color;
    $('secColors').value = JSON.stringify(parseSectionColors(JSON.stringify(colors)));
}

function initSectionColors() {
    buildSectionColorsGrid();
    // Ô màu nằm trong #editorPane nên bộ lắng nghe chung (initControls) đã tự vẽ lại sau khi đổi
    $('secColorsGrid').addEventListener('input', (event) => {
        const input = event.target;
        if (input.dataset && input.dataset.kind) setSectionColor(input.dataset.kind, input.value);
    });
    $('secColorsReset').onclick = () => {
        $('secColors').value = '{}';
        render();
    };
}

/* ---------- Chế độ cỡ chữ: Tự động / Cố định (px) ---------- */

/** Đồng bộ tab bar, panel, ô "Số dòng mỗi slide" với chế độ cỡ chữ đang chọn. */
function syncSizeModeUi() {
    const fixed = $('sizeMode').value === 'fixed';
    document.querySelectorAll('#sizeModeTabs button').forEach((button) => {
        const active = (button.dataset.mode === 'fixed') === fixed;
        button.classList.toggle('on', active);
        button.setAttribute('aria-selected', active);
    });
    $('sizeAutoPanel').hidden = fixed;
    $('sizeFixedPanel').hidden = !fixed;
    $('sameSizeWrap').hidden = fixed; // cỡ cố định thì mọi slide vốn đã cùng cỡ
    if (document.activeElement !== $('fontPxRange')) $('fontPxRange').value = readFontPx();

    // Cố định: tối đa 3 dòng (song ngữ) / 4 dòng (1 ngôn ngữ) mỗi slide
    const cap = fixedMaxLines();
    for (const option of $('per').options) {
        const lines = +option.value;
        option.disabled = fixed && (lines === 0 || lines > cap);
    }
    // (không đổi giá trị đã chọn: về lại chế độ Tự động vẫn giữ lựa chọn cũ; readLinesPerSlide tự giới hạn)
    $('fixedHint').textContent = t('fixedHint', {
        n: cap,
        mode: t(isBilingualInput() ? 'fixedModeBi' : 'fixedModeSingle'),
    });
}

function setSizeMode(mode) {
    $('sizeMode').value = mode;
    render();
}

/** Ô px và thanh kéo luôn cùng giá trị. */
function setFontPx(px, fromField) {
    if (fromField !== 'number') $('fontPx').value = px;
    if (fromField !== 'range') $('fontPxRange').value = px;
    scheduleRender();
}

/** Chế độ Cố định: cảnh báo slide sắp đầy / bị tràn khung chữ + gợi ý cỡ lớn nhất còn vừa. */
function renderFitWarnings(slides, options) {
    const box = $('fitWarn');
    const summary = $('fitSum');

    // Tóm tắt ở cột xem trước: mọi bài
    const countFit = (fit) => slides.filter((slide) => slide.fit === fit).length;
    const overAll = countFit('over');
    const warnAll = countFit('warn');
    summary.hidden = !overAll && !warnAll;
    summary.classList.toggle('over', overAll > 0);
    summary.textContent = overAll ? t('fitSumOver', { n: overAll }) : t('fitSumWarn', { n: warnAll });

    // Khung cảnh báo + gợi ý cỡ (trong Thuộc tính slide): bài đang mở
    const lyricSlides = [];
    slides.forEach((slide, index) => {
        if (slide.type === 'lyric' && slide.songIndex === options.activeSong) lyricSlides.push({ slide, number: index + 1 });
    });
    if (options.sizeMode !== 'fixed' || !lyricSlides.length) {
        box.hidden = true;
        $('fixedHint').querySelector('.fitmax')?.remove();
        return;
    }

    const numbers = (fit) => lyricSlides.filter(({ slide }) => slide.fit === fit).map(({ number }) => '#' + number);
    const over = numbers('over');
    const warn = numbers('warn');
    const shortList = (list) => list.slice(0, 8).join(', ') + (list.length > 8 ? '…' : '');

    const messages = [];
    if (over.length) messages.push(t('fitOverMsg', { n: over.length, list: shortList(over) }));
    if (warn.length) messages.push(t('fitWarnMsg', { n: warn.length, list: shortList(warn) }));
    box.hidden = !messages.length;
    box.classList.toggle('over', over.length > 0);
    box.textContent = messages.join(' ');

    // Gợi ý cỡ lớn nhất mà mọi slide còn vừa (bấm để dùng)
    const maxFit = Math.max(FONT_PX_RANGE.min, Math.min(FONT_PX_RANGE.max, ...lyricSlides.map(({ slide }) => slide.maxFit)));
    const maxFitEven = maxFit - (maxFit % 2);
    const hint = $('fixedHint');
    hint.querySelector('.fitmax')?.remove();
    const line = document.createElement('span');
    line.className = 'fitmax';
    line.innerHTML = `<br>${t('fitMax', { n: maxFitEven })} · <a href="#">${t('fitUse')}</a>`;
    line.querySelector('a').onclick = (event) => {
        event.preventDefault();
        setFontPx(maxFitEven);
    };
    hint.appendChild(line);
}

/* ---------- Lưu bản nháp (localStorage) ---------- */

const DRAFT_STORAGE_KEY = 'lyricSlides.v1';
/* Bản nháp: { songs: [bài + thuộc tính riêng — xem serializeSongs], activeSong, songPanel }. */

function saveDraft() {
    try {
        const data = {
            songs: serializeSongs(),
            activeSong: state.activeSong,
            songPanel: state.songPanel,
        };
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
    } catch (err) { /* localStorage đầy hoặc bị chặn */ }
}

/** defaultProps: thuộc tính đang có trên các ô tuỳ chọn (giá trị mặc định trong index.html). */
function restoreDraft() {
    const defaultProps = readPropsFromDom();
    try {
        restoreSongs(JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || 'null'), defaultProps);
    } catch (err) {
        restoreSongs(null, defaultProps); // bản lưu hỏng — bắt đầu lại
    }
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
/** Ô tên bài cao vừa nội dung. Ô đang ẩn (tab Thuộc tính, mục khác, tắt song ngữ) thì bỏ qua —
        đo lúc ẩn được 0px làm ô bị bẹp; ô hiện lại thì gọi lại hàm này. */
function growTitleFields() {
    for (const id of ['title', 'titleEn']) {
        const field = $(id);
        if (!field.getClientRects().length) continue;
        field.style.height = 'auto';
        field.style.height = field.scrollHeight + 2 + 'px';
    }
}

/* ---------- Nút "Xoá hợp âm" ----------
   Làm sạch chữ ngay trong ô lời của bài đang mở (cả ô phía dưới khi bật song ngữ), rồi cho hoàn tác. */

/** Chữ trước khi xoá hợp âm (để hoàn tác): { song, values: { id ô: chữ cũ } } — null khi không còn hoàn tác được. */
let chordUndo = null;

function setChordStatus(html) {
    const status = $('chordStatus');
    status.hidden = !html;
    status.innerHTML = html || '';
}

function stripChordsInLyrics() {
    const ids = $('bilingual').checked ? ['lyrics', 'lyricsEn'] : ['lyrics'];
    const values = {};
    let removed = 0;
    for (const id of ids) {
        const result = stripChordsFromText($(id).value);
        if (!result.removed) continue;
        values[id] = $(id).value;
        $(id).value = result.text;
        removed += result.removed;
    }
    if (!removed) {
        chordUndo = null;
        setChordStatus(t('chordsNone'));
        return;
    }
    chordUndo = { song: state.activeSong, values };
    setChordStatus(`${t('chordsRemoved', { n: removed })} · <a href="#" class="lnk">${t('chordsUndo')}</a>`);
    $('chordStatus').querySelector('a').onclick = undoStripChords;
    render();
}

function undoStripChords(event) {
    event.preventDefault();
    if (!chordUndo || chordUndo.song !== state.activeSong) return;
    for (const [id, value] of Object.entries(chordUndo.values)) $(id).value = value;
    chordUndo = null;
    setChordStatus('');
    render();
}

/** Gõ tiếp vào ô lời hoặc đổi bài → không hoàn tác nữa (tránh ghi đè chữ mới). */
function clearChordUndo() {
    if (!chordUndo && $('chordStatus').hidden) return;
    chordUndo = null;
    setChordStatus('');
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
    $('bilingual').checked = true;
    syncBilingualUi();
    if (!$('title').value) $('title').value = EXAMPLE_TITLE;
    if (!$('titleEn').value) $('titleEn').value = EXAMPLE_TITLE_EN;
    growTitleFields();
    render();
}

function initControls() {
    // Mọi ô tuỳ chọn bên trái → vẽ lại (trừ ô chọn file ảnh — xử lý trong background-picker.js)
    const BACKGROUND_FIELDS = ['bgc', 'bg2', 'grad', 'dim'];
    const COLOR_FIELDS = ['bgc', 'bg2', 'fgc'];
    document.querySelectorAll('#editorPane input, #editorPane select, #editorPane textarea').forEach((field) => {
        if (field.id === 'bgFile') return;
        field.addEventListener('input', () => {
            if (COLOR_FIELDS.includes(field.id)) highlightColorTheme();
            scheduleRender(BACKGROUND_FIELDS.includes(field.id));
        });
    });

    document.querySelectorAll('#themes .theme').forEach((button) => {
        button.onclick = () => applyColorTheme(button);
    });

    // Cỡ chữ: tab Tự động / Cố định (px); ô px ↔ thanh kéo
    document.querySelectorAll('#sizeModeTabs button').forEach((button) => {
        button.onclick = () => setSizeMode(button.dataset.mode);
    });
    $('fontPxRange').addEventListener('input', () => setFontPx($('fontPxRange').value, 'range'));
    $('fontPx').addEventListener('change', () => setFontPx(readFontPx()));
    for (const id of ['title', 'titleEn']) $(id).addEventListener('input', growTitleFields);
    document.querySelectorAll('#nav button').forEach((button) => {
        button.onclick = () => setView(button.dataset.view);
    });

    $('loadEx').onclick = loadExample;
    $('stripChords').onclick = stripChordsInLyrics;
    for (const id of ['lyrics', 'lyricsEn']) $(id).addEventListener('input', clearChordUndo);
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

/* ---------- Mục đang mở (thanh điều hướng bên trái) ---------- */

/** 'editor' (soạn lời) | 'slides' (mọi slide dạng lưới ở giữa, ẩn cột xem trước) | 'fonts' | 'help'. */
function setView(view) {
    state.view = view;
    document.querySelectorAll('#nav button').forEach((button) => {
        const active = button.dataset.view === view;
        button.classList.toggle('on', active);
        button.setAttribute('aria-current', active ? 'page' : 'false');
    });
    $('editorPane').hidden = view !== 'editor';
    $('fontsPane').hidden = view !== 'fonts';
    $('helpPane').hidden = view !== 'help';
    $('app').classList.toggle('slidesview', view === 'slides');
    if (view === 'editor') growTitleFields(); // ô tên bài vừa hiện lại
    if (view === 'fonts') renderFontList();
}

/* ---------- Thanh kéo đổi độ rộng cột xem trước (bên phải) ---------- */

function initSplitter() {
    const splitter = $('split');
    const app = $('app');
    const STORAGE_KEY = 'lyricSlides.previewW';
    const DEFAULT_WIDTH = 380;
    const MIN_WIDTH = 240;
    const MIN_CENTER_WIDTH = 420; // phần giữa (soạn lời) không hẹp hơn mức này
    const navWidth = () => $('nav').getBoundingClientRect().width;

    let width = DEFAULT_WIDTH;
    const clamp = (w) => Math.round(Math.max(MIN_WIDTH, Math.min(w, window.innerWidth - navWidth() - MIN_CENTER_WIDTH)));
    const setWidth = (w, remember) => {
        width = clamp(w);
        app.style.setProperty('--preview-w', width + 'px');
        splitter.setAttribute('aria-valuenow', width);
        if (remember) {
            try { localStorage.setItem(STORAGE_KEY, width); } catch (err) { /* bỏ qua */ }
        }
    };

    try {
        const saved = +localStorage.getItem(STORAGE_KEY);
        if (saved) setWidth(saved);
    } catch (err) { /* bỏ qua */ }

    // Kéo chuột / ngón tay: kéo sang trái = cột xem trước rộng ra
    splitter.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        try { splitter.setPointerCapture(event.pointerId); } catch (err) { /* bỏ qua */ }
        const startX = event.clientX;
        const startWidth = width;
        splitter.classList.add('drag');
        document.body.classList.add('resizing');

        const onMove = (moveEvent) => setWidth(startWidth - (moveEvent.clientX - startX));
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

    // Nhấp đúp: chuyển giữa độ rộng mặc định và cột xem trước rộng (~45% màn hình)
    splitter.addEventListener('dblclick', () => {
        setWidth(width > DEFAULT_WIDTH + 40 ? DEFAULT_WIDTH : window.innerWidth * 0.45, true);
    });

    // Bàn phím: ← → (giữ Shift = bước lớn), Home / End
    splitter.addEventListener('keydown', (event) => {
        const step = { ArrowLeft: 24, ArrowRight: -24 }[event.key];
        if (step) {
            event.preventDefault();
            setWidth(width + (event.shiftKey ? step * 4 : step), true);
        } else if (event.key === 'Home') {
            event.preventDefault();
            setWidth(window.innerWidth, true);
        } else if (event.key === 'End') {
            event.preventDefault();
            setWidth(MIN_WIDTH, true);
        }
    });

    window.addEventListener('resize', () => setWidth(width));
}

/* ---------- Khởi động ---------- */

applyI18n();
initBackgroundPicker(); // đăng ký ảnh có sẵn trước khi khôi phục lựa chọn đã lưu
restoreDraft();
updateImageModeUi();
initSectionColors();
initSongs();
initControls();
initPresenter();
initSplitter();
initDownloads();
initFontDownload();
initFlow();
setView('editor');
growTitleFields();
highlightColorTheme();
render();
// Font web nạp xong thì đo lại chữ
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => render());
