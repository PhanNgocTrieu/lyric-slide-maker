// Tự chạy trang bằng Chromium headless và kiểm tra:
//   - lỗi JS / console
//   - danh sách slide (tên đoạn, lời, cỡ chữ)
//   - ảnh chụp: toàn trang + từng slide ở 1280×720
//   - xuất .pptx và đọc lại nội dung từng slide
// Chạy: npm run check            (dùng lời ví dụ có sẵn)
//       npm run check -- file.txt (dùng lời trong file)
//       npm run check -- --lang=vi --per=4 --pos=bottom
//       npm run check -- vi.txt --en=en.txt   (song ngữ)
//       npm run check -- --bg=nen.gif         (ảnh/GIF/video làm nền chung; .gif/.mp4/.webm tự chuyển sang chế độ Động)
//       npm run check -- --ui=en --theme=light (ngôn ngữ giao diện, chế độ sáng/tối)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'tools', 'out');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const args = process.argv.slice(2);
const flag = (k) => args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
const lyricsFile = args.find((a) => !a.startsWith('--'));

const errors = [];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`console.${m.type()}: ${m.text()}`); });
page.on('requestfailed', (r) => {
    // Trình duyệt tự huỷ phần tải còn lại của video khi không cần nữa — không phải lỗi
    if (r.resourceType() === 'media' && r.failure()?.errorText === 'net::ERR_ABORTED') return;
    errors.push(`requestfailed: ${r.url()} (${r.failure()?.errorText})`);
});

if (flag('ui') || flag('theme')) await ctx.addInitScript(([ui, th]) => {
    if (ui) localStorage.setItem('lyricSlides.lang', ui);
    if (th) localStorage.setItem('lyricSlides.theme', th);
}, [flag('ui'), flag('theme')]);
await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
await page.waitForLoadState('networkidle').catch(() => {});

// Thiết lập tuỳ chọn
const setVal = (id, v) => page.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, [id, v]);
if (flag('lang')) await setVal('labLang', flag('lang'));
if (flag('per')) await setVal('per', flag('per'));
if (flag('pos')) await setVal('pos', flag('pos'));

if (lyricsFile) {
    await setVal('title', path.basename(lyricsFile, path.extname(lyricsFile)));
    await setVal('lyrics', readFileSync(lyricsFile, 'utf8'));
} else {
    await page.click('#loadEx');
}
if (flag('en')) await setVal('lyricsEn', readFileSync(flag('en'), 'utf8'));
await page.waitForTimeout(800); // debounce + fit

// Ảnh / GIF làm nền (--bg=file)
if (flag('bg')) {
    await page.click(`#bgMode [data-mode=${/\.(gif|mp4|webm)$/i.test(flag('bg')) ? 'dynamic' : 'static'}]`);
    await page.setInputFiles('#bgFile', flag('bg')); await page.waitForTimeout(800); }

// Danh sách slide
const slides = await page.evaluate(() => state.slides.map((s) => ({ type: s.type, label: s.label || '', rep: !!s.repeated, lines: s.lines || [], en: s.linesEn || [], fs: s.fontSize, bg: s.background && s.background.gif ? 'GIF' : s.background && s.background.video ? 'VIDEO' : '' })));
console.log(`\n== ${slides.length} slide ==`);
slides.forEach((s, i) => {
    const head = s.type === 'lyric' ? `[${s.label || '—'}${s.rep ? ' ↻' : ''}]` : `(${s.type})`;
    console.log(`${String(i + 1).padStart(2)}. ${head} fs=${s.fs}px${s.bg ? ` nền=${s.bg}` : ''}  ${s.lines.join(' / ')}${s.en.length ? `  ‖ ${s.en.join(' / ')}` : ''}`);
});

// Ảnh chụp
await page.screenshot({ path: path.join(out, 'page.png'), fullPage: true });
await page.setViewportSize({ width: 1280, height: 720 });
for (let i = 0; i < slides.length; i++) {
    await page.evaluate((i) => { openPresenter(i); }, i);
    await page.waitForTimeout(80);
    await page.locator('#stage .slide').screenshot({ path: path.join(out, `slide-${String(i + 1).padStart(2, '0')}.png`) });
}
await page.evaluate(() => closePresenter());
await page.setViewportSize({ width: 1400, height: 1000 });

// Xuất PPTX
let pptxPath = null;
try {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#btnPptx')]);
    pptxPath = path.join(out, 'export.pptx');
    await dl.saveAs(pptxPath);
} catch (e) {
    const info = await page.evaluate(() => ({
        toast: document.getElementById('toast').textContent,
        btnDisabled: document.getElementById('btnPptx').disabled,
        lib: !!window.PptxGenJS,
    })).catch(() => ({}));
    errors.push(`pptx: không nhận được file tải về (${e.message.split('\n')[0]}) — toast="${info.toast}", nút đang chờ=${info.btnDisabled}, đã nạp PptxGenJS=${info.lib}`);
}
await browser.close();

if (pptxPath) {
    const py = `
import sys, zipfile, re
z = zipfile.ZipFile(sys.argv[1])
names = sorted([n for n in z.namelist() if re.match(r'ppt/slides/slide\\d+\\.xml$', n)], key=lambda n: int(re.findall(r'\\d+', n)[0]))
print(f"\\n== PPTX: {len(names)} slide ==")
for n in names:
    x = z.read(n).decode('utf8')
    runs = re.findall(r'<a:rPr([^>]*)>.*?<a:t>([^<]*)</a:t>', x, re.S)
    parts = []
    for attrs, t in runs:
        sz = re.search(r'sz="(\\d+)"', attrs)
        parts.append(f"{t}" + (f" ({int(sz.group(1))//100}pt)" if sz else ""))
    rels = z.read(n.replace('slides/', 'slides/_rels/') + '.rels').decode('utf8')
    gif = ' [GIF]' if re.search(r'Target="[^"]*\\.gif"', rels) else ''
    print(f"{re.findall(r'\\d+', n)[0]:>2}.{gif} " + (" / ".join(parts) or "(trống)"))
`;
    console.log(execFileSync('python3', ['-I', '-c', py, pptxPath], { encoding: 'utf8' }).trimEnd());
}

console.log(`\n== Lỗi: ${errors.length} ==`);
errors.forEach((e) => console.log('  ' + e));
console.log(`\nẢnh & file: ${path.relative(root, out)}/`);
process.exitCode = errors.length ? 1 : 0;
