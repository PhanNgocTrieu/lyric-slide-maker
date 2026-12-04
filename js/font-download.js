/* Tab "Tải font": chọn một hoặc nhiều font để tải về (.zip), tách riêng khỏi nút tải PowerPoint.

   File font nằm trong assets/fonts/<dir>/ (Regular + Bold + OFL.txt). JSZip đi kèm thư viện PptxGenJS
   nên được tải từ CDN khi bấm nút tải (loadPptxLibrary trong export-pptx.js). */

/** Font tải được (Regular + Bold, giấy phép OFL), cùng thứ tự với ô chọn font. */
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

/** Font có sẵn trên Windows / macOS → không cần tải. */
const BUILT_IN_FONTS = ['Arial'];

/** Câu mẫu hiển thị trên từng thẻ font (có đủ dấu tiếng Việt). */
const FONT_SAMPLE_VI = 'Ngợi ca Chúa từ ái, ban ơn lạ lùng';
const FONT_SAMPLE_EN = 'Amazing grace, how sweet the sound';

/** Font đang được đánh dấu để tải (giữ nguyên khi đổi tab / đổi ngôn ngữ). */
const selectedFonts = new Set();
let fontSelectionTouched = false;

/** Tab phía trên vùng xem trước: 'preview' | 'flow' | 'fonts'. */
function setMainTab(tab) {
    document.querySelectorAll('#mainTabs button').forEach((button) => {
        const active = button.dataset.tab === tab;
        button.classList.toggle('on', active);
        button.setAttribute('aria-selected', active);
    });
    $('previewPane').hidden = tab !== 'preview';
    $('previewInfo').hidden = tab !== 'preview';
    $('flowPane').hidden = tab !== 'flow';
    $('app').classList.toggle('flowmode', tab === 'flow'); // cột xem trước ghim bên phải (css)
    $('fontsPane').hidden = tab !== 'fonts';
    if (tab === 'fonts') renderFontList();
    if (tab === 'flow') renderFlowPreview();
}

/** Vẽ danh sách thẻ font: tên, câu mẫu bằng chính font đó, ô chọn, nhãn "Đang dùng". */
function renderFontList() {
    const current = $('font').value;
    // Lần đầu mở tab: chọn sẵn font đang dùng cho slide
    if (!fontSelectionTouched && FONT_FILES[current]) {
        selectedFonts.clear();
        selectedFonts.add(current);
    }

    const cards = [...Object.keys(FONT_FILES), ...BUILT_IN_FONTS].map((name) => {
        const builtIn = !FONT_FILES[name];
        const card = document.createElement('label');
        card.className = 'fontcard' + (builtIn ? ' builtin' : '');
        card.innerHTML = `
            <div class="fontcard-head">
                <input type="checkbox" ${builtIn ? 'disabled' : ''} ${selectedFonts.has(name) ? 'checked' : ''}>
                <b>${escapeHtml(name)}</b>
                ${name === current ? `<span class="fontcard-tag">${t('fontsInUse')}</span>` : ''}
                ${builtIn ? `<span class="fontcard-note">${t('fontsBuiltIn')}</span>` : ''}
            </div>
            <div class="fontcard-sample">
                <span>${escapeHtml(FONT_SAMPLE_VI)}</span>
                <span>${escapeHtml(FONT_SAMPLE_EN)}</span>
            </div>`;
        card.querySelector('.fontcard-sample').style.fontFamily = `'${name}', sans-serif`;
        if (!builtIn) {
            card.querySelector('input').addEventListener('change', (event) => {
                fontSelectionTouched = true;
                if (event.target.checked) selectedFonts.add(name);
                else selectedFonts.delete(name);
                updateFontDownloadButton();
            });
        }
        return card;
    });

    $('fontList').replaceChildren(...cards);
    updateFontDownloadButton();
}

function updateFontDownloadButton() {
    const count = selectedFonts.size;
    $('btnFontsDl').disabled = count === 0;
    $('fontsCount').textContent = count ? t('fontsCount', { n: count }) : t('fontsNone');
}

/** Chọn tất cả / bỏ chọn tất cả. */
function selectAllFonts(select) {
    fontSelectionTouched = true;
    selectedFonts.clear();
    if (select) Object.keys(FONT_FILES).forEach((name) => selectedFonts.add(name));
    renderFontList();
}

/** Tải các font đã chọn thành 1 file .zip: mỗi font 1 thư mục (2 file .ttf + OFL.txt) + hướng dẫn cài. */
async function downloadSelectedFonts() {
    const names = Object.keys(FONT_FILES).filter((name) => selectedFonts.has(name));
    if (!names.length) return;

    const button = $('btnFontsDl');
    button.disabled = true;
    let failedDir = null;
    try {
        await loadPptxLibrary(); // JSZip đi kèm PptxGenJS
        const zip = new JSZip();
        for (const name of names) {
            const font = FONT_FILES[name];
            failedDir = `assets/fonts/${font.dir}`;
            const folder = zip.folder(name);
            for (const file of [...font.files, 'OFL.txt']) {
                const response = await fetch(`${failedDir}/${file}`);
                if (!response.ok) throw new Error('HTTP ' + response.status);
                folder.file(file, await response.arrayBuffer());
            }
        }
        zip.file(t('fontReadmeName'), t('fontReadme', { font: names.join(', ') }));
        const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/zip' });
        const fileName = names.length === 1 ? `font-${names[0].replace(/\s+/g, '-')}.zip` : 'fonts-lyric-slides.zip';
        await saveFile(blob, fileName);
    } catch (err) {
        // Mở trang trực tiếp bằng file:// thì trình duyệt chặn đọc file font
        toast(failedDir ? t('fontDlFail', { dir: failedDir }) : (err.message || t('pptxErr')));
    } finally {
        updateFontDownloadButton();
    }
}

function initFontDownload() {
    document.querySelectorAll('#mainTabs button').forEach((button) => {
        button.onclick = () => setMainTab(button.dataset.tab);
    });
    $('fontsAll').onclick = () => selectAllFonts(true);
    $('fontsClear').onclick = () => selectAllFonts(false);
    $('btnFontsDl').onclick = downloadSelectedFonts;
    // Đổi font cho slide hoặc đổi ngôn ngữ → cập nhật nhãn "Đang dùng" / chữ trên thẻ
    $('font').addEventListener('input', () => { if (!$('fontsPane').hidden) renderFontList(); });
    document.addEventListener('langchange', () => { if (!$('fontsPane').hidden) renderFontList(); });
    setMainTab('preview');
}
