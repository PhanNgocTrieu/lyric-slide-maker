# Lyric Slide Maker

Turn pasted song lyrics into presentation slides — ready to project full-screen in the browser or download as a PowerPoint (`.pptx`) file.

Built for worship teams, choirs and livestreams: section names (Verse, Chorus, Bridge…) are detected automatically, choruses are repeated for you, and Vietnamese / English lyrics can be shown together on bilingual slides.

No build step, no backend, no account — it is a static web page that runs entirely in the browser.

---

## Contents

- [Features](#features)
- [Quick start](#quick-start)
- [Usage](#usage)
  - [Layout](#layout)
  - [Several songs](#several-songs)
  - [Writing lyrics](#writing-lyrics)
  - [Song flow](#song-flow)
  - [Bilingual slides](#bilingual-slides)
  - [Backgrounds](#backgrounds)
  - [Presenting](#presenting)
  - [Exporting to PowerPoint](#exporting-to-powerpoint)
- [Adding preset backgrounds](#adding-preset-backgrounds)
- [Development](#development)
  - [Project structure](#project-structure)
  - [Architecture](#architecture)
  - [Automated check](#automated-check)
  - [Translating the interface](#translating-the-interface)
- [Deployment](#deployment)
- [Browser support](#browser-support)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Features

- **Automatic slide splitting** — choose 1, 2, 3, 4 or 6 lines per slide, or a whole section per slide. Lines are split evenly (5 lines at max 4 → 3 + 2, never 4 + 1).
- **Section detection** — recognises Vietnamese and English section names (`ĐK`, `Lời 1`, `Phiên khúc`, `[Chorus]`, `Verse 2:`, `(Bridge)`…) and shows them at the top of each slide in English, Vietnamese or both, with one colour per section type. With **Color lyrics by section** on, a **Text color per section** panel lets you pick your own colour for each section type (Verse, Chorus, Bridge…); it is used for the section name and the lyrics in the preview, presenter and PowerPoint, saved per song, and **Default colors** restores the built-in palette.
- **Chorus auto-repeat** — write `ĐK` / `Chorus` alone on a line and the chorus lyrics are inserted again.
- **Remove chords button** — 🎸 *Remove chords* (above the lyrics box) cleans the pasted lyrics in place: chord-only lines (`C  G  Am  F`), bracketed chords (`Hello [Am]world`), chords between words (`vang Fm đón mừng Db đêm`), chords stuck to punctuation (`Ab.Tiếng`) or to a word (`Abca` → `ca`, `Fmchế` → `chế`), chords inside a hyphenated word (`Jê-Db sus` → `Jê-sus`). Words that look like chords (`A` in English, `Em` in Vietnamese) are kept unless the line clearly has chords. Shows how many were removed, with **Undo**.
- **Double-spaced lyrics fix** — lyrics copied from websites with a blank line between every line are detected and cleaned up.
- **Bilingual slides** — the *above-line* lyrics fill the top half and the *below-line* lyrics the bottom half, matched by section name rather than order. Either language can go on top (e.g. English above, Vietnamese below).
- **Several songs at once** — one tab per song (+ to add, press-and-hold to drag into a new order); slides follow the tab order. Each song has its own **slide properties** (lines per slide, font, colours, background — e.g. song 1 on a blue background, song 2 on an image). `title` commands inside one lyrics box still work too.
- **Text options** — font (9 choices, all with full Vietnamese support: Be Vietnam Pro, Montserrat, Roboto Condensed, Noto Serif, Nunito, Oswald, Playfair Display, Dancing Script, Arial), bold, uppercase and position: centre, top (always below the section name; lyrics stack downwards from there and only overflow when they reach the bottom of the slide, so text keeps the same size as centred) or bottom (for livestream overlays). Position applies to lyric slides only; title slides always stay centred. Title slides have their own **Max title size** (40–200 px, default 100; long titles still shrink to fit) and an optional **Custom title color** (title and below-line title), saved per song and used in the preview, presenter and PowerPoint.
- **Two font-size modes** — *Auto fit* shrinks text to fit each slide (maximum size, uniform size, line-break preference); *Fixed (px)* uses one size on every slide, always wraps long lines, limits slides to 3 lines (bilingual) / 4 lines, and warns when a slide is almost full or overflowing.
- **Smart line breaks** — long lines wrap onto balanced lines, preferring breaks after commas, instead of shrinking the whole slide.
- **Backgrounds** — colour themes and gradients, plus a **Static** mode (still images) and a **Dynamic** mode (animated GIFs and looping MP4 / WebM videos).
- **Full-screen presenter** with keyboard, click and swipe controls and a black-screen toggle.
- **PowerPoint export** with real text boxes, one PowerPoint *section* per song section, and embedded looping video backgrounds.
- **Song flow** — each song can have a flow (turn on **Use flow**), the order the sections are sung (`Verse 1 -> Chorus -> Chorus`); slides follow that order, reusing each section's lyrics, so a repeated chorus is written only once.
- **Download fonts** — from the left bar: preview every font with Vietnamese and English sample text, tick one or more and download them as one `.zip` (Regular + Bold `.ttf`, OFL licence, install steps).
- **Interface in English or Vietnamese**, light or dark mode.
- **Drafts are saved automatically** in the browser (`localStorage`).

## Quick start

**Option 1 — open the file.** Double-click `index.html`. Everything works from `file://`.

**Option 2 — local server** (opens the browser for you):

```bash
./run.sh          # or: npm start — port 8000, or the next free port
./run.sh 3000     # choose a port
```

`run.sh` uses Python 3 (falls back to `npx http-server` if Python is missing) and sends `Cache-Control: no-store`, so a normal refresh always loads the latest code.

Requirements: a modern browser. An internet connection is needed only for Google Fonts and, when exporting, the PptxGenJS library from a CDN.

## Usage

### Layout

The page has three columns:

| Column | Content |
|---|---|
| **Left** (fixed) | Navigation: ✏️ **Lyrics** (the editor, default) · ▦ **Slides** (every slide in a grid in the middle; the right column is hidden) · 🔤 **Fonts** (download fonts) · ❓ **Help** (section names, flow syntax, several songs, bilingual slides) |
| **Middle** | The selected page. The editor has one **tab per song** (title, artist, lyrics above / below, flow), then the *Split*, *Text* and *Background* option cards. |
| **Right** (fixed) | The live preview: slides top to bottom with their own scroll bar, a name row between songs. Drag the bar on its left edge to resize it (double-click to reset). Click a slide to present from it. |

### Several songs

Click **+ Add song** to add a tab. Each song card has two tabs:

- **Slide content** — title, flow, then the lyrics. The **Bilingual** switch shows the *below-line* title and lyrics; off, there is one **Lyrics** box (below-line text is kept but ignored).
- **Slide properties** — the *Split*, *Text* and *Background* settings **for this song only**. A new song copies the properties of the open song; **Apply to all songs** copies them to every song.

Slides are made **in tab order** (song 1 → song 2 → …), each with its own title slide and, when *Black slide after song* is on for that song, a black slide after it. In PowerPoint each different background video is embedded once and shared by the slides that use it. Press and hold a tab for a moment, then drag it to reorder; × removes a song (asks first if it has content). The songs, their order and the open tab are saved with the draft. Drafts from before this change open as one song.

### Writing lyrics

Paste lyrics into the **Lyrics** box. A blank line starts a new section.

```text
Verse 1:
First line of the verse
Second line of the verse

Chorus:
Chorus line one
Chorus line two

Verse 2:
…

Chorus
```

The final `Chorus` on its own line repeats the chorus (turn this off with **Auto-repeat chorus**). Click **See example** in the app for a complete sample.

**Recognised section names** (case-insensitive, optional number, optional `[ ]` / `( )`, optional `:` `.` `-`):

| Type | Vietnamese | English |
|---|---|---|
| Verse | `Lời`, `Phiên khúc`, `PK`, `Câu` | `Verse` |
| Chorus | `ĐK`, `DK`, `Điệp khúc` | `Chorus`, `Refrain` |
| Pre-chorus | `Tiền điệp khúc` | `Pre-Chorus` |
| Bridge | `Cầu nối` | `Bridge` |
| Intro | `Dạo đầu` | `Intro` |
| Interlude | `Gian tấu` | `Interlude` |
| Outro | `Kết`, `Đoạn kết` | `Outro`, `Ending`, `Coda` |
| Tag / Hook | — | `Tag`, `Hook` |

**Commands** — on a line of their own:

| Command | Result |
|---|---|
| `title` / `tựa đề` | Title slide for the song at this point. If the lyrics start with it, no automatic title slide is added. |
| `title: Above title \| Below title` | Title slide with a custom title — e.g. the second song of a mashup. |
| `empty` / `trống` | Empty slide (background only, no text) — unlike the black slide at the end. |

For multiple song titles on the title slide, press **Enter** in the title field to put each title on its own line.

### Song flow

Write the order the sections are sung in the **Flow** box of the song (between the title and the lyrics; turn on **Use flow** first). Each section's lyrics are written once in the lyrics box; the flow decides which slides are made and in what order. Every song has its own flow, which only looks in that song's lyrics.

```text
Câu 1 (verse 1) -> ĐK -> ĐK
```

With the lyrics `Câu 1` + `Điệp khúc` this makes the Verse 1 slides followed by the Chorus slides twice (the second time marked ↻).

- Steps are separated by `->`, `→`, `>`, `-` (also `–` / `—`), `,`, `;` or new lines — e.g. `Verse 1 - Chorus - Verse 2`. Hyphenated section names such as `Pre-chorus` stay whole.
- The **Use flow** switch (per song) turns the flow on or off. Off, slides follow the order of the lyrics box; the flow text is kept for later. Old drafts with a flow open with the switch on.
- Each step is a section name, written the same way as in the lyrics (`Câu 1`, `Lời 2`, `Verse 1`, `ĐK`, `Điệp khúc`, `Chorus`, `Bridge`…). Vietnamese and English names are interchangeable — `Câu 1` matches `Verse 1`. Text in brackets is ignored when the part before it is a section name.
- A step without a number (`ĐK`) uses the first section of that type; `Câu 2` needs a `Câu 2` / `Verse 2` in the lyrics.
- `ĐK x2` repeats a step; `title` / `empty` insert a title slide / empty slide.
- The **Section names you can use** table (**Help** page, or the *Section names* link next to the Flow box) lists every accepted name per section type (built from the same keyword list the lyrics parser uses). Other abbreviations such as `L1`, `V1` or `C` are not recognised.
- Steps that match no section are shown in red under the Flow box and skipped.
- Click a section button to append it, or **Use lyrics order** to start from the order of the lyrics box. Clear the flow to go back to the lyrics order. A 🔀 on the song tab shows the song has a flow.
- The below-line lyrics follow the same flow automatically.
- **Several songs in one lyrics box.** (Using one tab per song is simpler.) When the lyrics are split into songs by `title` lines, each step looks for its section in the *current song*, so `Verse 1` after `title: Song B` means Song B's Verse 1, not Song A's.
  - `title: Song name` switches to the song with that title (a partial name is enough) and adds its title slide.
  - `title` without a name switches to the next song (or is the title slide of the current song if nothing of it has been sung yet).
  - `Bài 2` / `Song 2` switches to song 2 without a title slide.
  - The quick-add buttons are grouped by song and insert the switch step for you. Each step shows which song its lyrics come from; a step that had to take a section from another song is marked with a warning.

  ```text
  Verse 1 -> Chorus -> title: Song B -> Verse 1 -> Chorus -> Chorus
  ```

### Bilingual slides

Turn on the **Bilingual** switch of the song, then paste the lyrics for the top half into **Above-line lyrics** and the second language into **Below-line lyrics**. Either language can go on top — e.g. English above and Vietnamese below when a song is sung that way. Sections are paired **by name**, not by order:

- `Lời 1` / `Phiên khúc 1` ↔ `Verse 1`, `ĐK` ↔ `Chorus`, `Cầu nối` ↔ `Bridge`, and so on.
- A chorus repeated several times in the above-line box only needs to be written once in the below-line box.
- The same section name can appear more than once: the 1st `Verse 1` above pairs with the 1st `Verse 1` below, the 2nd with the 2nd, and so on. This handles songs sung in one language and then the other (above: `Câu 1`, `Điệp khúc`, `Verse 1`, `Chorus` — below: `Verse 1`, `Chorus`, `Câu 1`, `Điệp khúc`).
- If neither side has section names, sections are paired in order.
- In a mashup, write `title` in both boxes to pair sections within each song.
- Within a section, below-line lines are distributed in proportion to the above-line lines on each slide.

Sections that cannot be paired are listed in a warning under the below-line box. Below-line text is drawn 2 pt smaller, in its own colour (*Below-line text*), below a divider. The two title fields work the same way: *Title (above)* and *Title (below)*.

### Backgrounds

- **Themes / colours** — pick a preset theme or set background, second background (gradient), text and below-line text colours.
- **Background image → Static** — preset images from `assets/images/`, your own `.jpg` / `.png` / `.webp`, or paste any copied image with **Ctrl+V**.
- **Background image → Dynamic (GIF, video)** — preset GIFs from `assets/gifs/`, preset videos from `assets/mp4/`, or your own `.gif` / `.mp4` / `.webm`.
  - **GIFs** animate in the preview, in the presenter and in PowerPoint slideshows.
  - **Videos** play muted and looped in the **presenter**, and keep playing across slide changes instead of restarting. The preview thumbnails show a still frame. **Embed video in PowerPoint** (on by default) puts the video in the `.pptx`; turn it off to use a still frame instead.
- Each mode only accepts its own file type and remembers its own selection. Click the selected preset again to remove it.
- **Darken background image** adds a black overlay so text stays readable.

Preset selections are restored on reload; uploaded or pasted images are not saved (too large for `localStorage`).

### Presenting

Click **Present** or any slide thumbnail.

| Action | Keys / gesture |
|---|---|
| Next slide | `→` `↓` `Space` `Enter` `Page Down`, click the right two-thirds, swipe left |
| Previous slide | `←` `↑` `Backspace` `Page Up`, click the left third, swipe right |
| First / last slide | `Home` / `End` |
| Black screen | `B` or `.` |
| Exit | `Esc` |

### Exporting to PowerPoint

Click **Download PowerPoint**. The file is named `worship_<YYYYMMDD>.pptx` after the day it is exported (e.g. `worship_20261205.pptx`; the browser adds `(1)`, `(2)`… if you export again the same day). It uses the same layout, font sizes and backgrounds as the preview, in 16:9 widescreen.

- Text stays editable in PowerPoint; section names are separate coloured text boxes.
- Slides are grouped into PowerPoint sections (`Verse 1`, `Chorus`, `Chorus (2)`…).
- Animated GIF backgrounds are placed behind the text and animate during the slideshow.
- MP4 / MOV video backgrounds are embedded **once** and shared by every slide; they autoplay, loop and are muted in the slideshow, and restart on each slide. WebM cannot play in PowerPoint, so a still frame is used. Embedding needs the page served over http (`run.sh`); from `file://` a still frame is used.
- **Animated slide** section (Slide properties → *Animated slide*; *Continuous video (1 slide per song)*, off by default, plus *Lyric transition time* 0.1–2 s, default 0.4 s): PowerPoint restarts a video on every slide, so this mode puts a whole song on ONE slide. The video plays through without restarting; each **Next** click fades the current lyrics out and the next ones in. Trade-off: no separate lyric slides to edit or sort, and one PowerPoint section per song instead of per verse/chorus. Slides in a row that share the same video are merged (`buildPresentation` / `lyricSteps` / `videoTimingXml` in `export-pptx.js`).
- WPS Office may hide text over a playing video — untick **Embed video in PowerPoint** when presenting with WPS.
- PowerPoint uses fonts installed on the presenting computer. Open **Fonts** in the left bar to download the fonts you need as a `.zip` (Regular + Bold `.ttf` from `assets/fonts/`, OFL licence, install steps). The font in use is ticked by default; **Arial** needs no download. Downloading needs the page served over http (`run.sh`).

## Adding preset backgrounds

| Folder | Files | Mode |
|---|---|---|
| `assets/images/` | `.jpg`, `.jpeg`, `.png`, `.webp` | Static |
| `assets/gifs/` | `.gif` | Dynamic |
| `assets/mp4/` | `.mp4`, `.webm` (H.264 / VP9, 1920×1080 recommended, seamless loop) | Dynamic |

1. Drop the files into the matching folder. Use `snake_case` English names; the name becomes the preset's ID and tooltip (a trailing `_1920x1080_…` suffix is hidden).
2. Rebuild the preset bundle (requires Node.js with the dev dependencies installed, and [Pillow](https://pypi.org/project/pillow/)):

   ```bash
   npm run build:backgrounds
   ```

   This runs two steps:
   - `tools/build-video-posters.mjs` extracts a still frame from each new video into `assets/mp4/posters/` using Playwright's Chromium (no ffmpeg needed). Add `--force` to regenerate all posters.
   - `tools/build-backgrounds.py` writes `js/preset-backgrounds.js`.

Images and GIFs are embedded as data URIs so the app keeps working from `file://` (browsers block canvas access to images loaded from `file://` paths). Still images wider than 1920 px are downscaled; GIFs are kept byte-for-byte so they still animate. Videos are too large to embed: the bundle stores their **relative path** plus a thumbnail and poster frame, so the `assets/mp4/` folder must be deployed next to `index.html`. **Do not edit `js/preset-backgrounds.js` by hand.**

## Security

- **Content-Security-Policy** (meta tag in `index.html`): only the page's own scripts, the theme script (by hash) and PptxGenJS from jsDelivr / unpkg may run; inline event handlers, `eval` and `javascript:` URLs are blocked.
- **Subresource Integrity**: PptxGenJS is loaded with a pinned `sha384` hash — a modified file on the CDN is refused.
- **Drafts** read back from `localStorage` are type-checked (checkboxes, select options, `#rrggbb` colours, numbers in range) before use, and all lyric text is HTML-escaped.
- Everything runs in the browser: lyrics, images and videos are never uploaded anywhere. The only outside requests are Google Fonts (CSS + font files) and the PptxGenJS library when exporting.

## Development

### Project structure

```text
index.html                 Page markup
css/style.css              All styles (interface, slides, presenter)
js/utils.js                Shared helpers: $, escapeHtml, toast
js/i18n.js                 Interface strings (vi / en), t(), light / dark mode
js/preset-backgrounds.js   Preset backgrounds — GENERATED by tools/build-backgrounds.py
js/parser.js               Lyrics → sections: section names, chords, chorus repeat,
                           Vietnamese ↔ English pairing, even line splitting
js/background.js           Image / GIF / video store and slide background rendering (canvas)
js/background-picker.js    "Background image" panel: Static / Dynamic, presets, upload, paste
js/slides.js               Slide list, layout (computeLayout), font fitting, slide elements
js/presenter.js            Full-screen presenter (persistent video layer for video backgrounds)
js/export-pptx.js          PowerPoint export via PptxGenJS (loaded from a CDN on demand)
js/font-download.js        "Download fonts" tab: font cards, .zip of the selected fonts (FONT_FILES)
js/flow.js                 Flow of the open song: quick-add buttons, step → section list; section-name table (Help)
js/songs.js                Song tabs: add / remove / select / press-and-hold drag to reorder, draft migration
js/example.js              Example lyrics
js/app.js                  Entry point: options, render loop, draft saving, event wiring
assets/images/             Source still backgrounds
assets/gifs/               Source animated backgrounds
assets/mp4/                Video backgrounds (served by path, not embedded)
assets/mp4/posters/        Still frames of the videos — GENERATED by tools/build-video-posters.mjs
assets/fonts/              Fonts offered in the Download fonts tab (Regular + Bold .ttf, OFL)
tools/build-video-posters.mjs  Extracts poster frames from videos (Playwright)
tools/build-backgrounds.py Builds js/preset-backgrounds.js from assets/
tools/check.mjs            Headless end-to-end check (Playwright)
tools/samples/             Sample lyrics used for testing
run.sh                     Local static server without caching
```

### Architecture

The scripts are classic `<script>` files, not ES modules, so the page works when opened directly from disk. They share the global scope and are loaded in the order listed above. Every file only declares constants and functions; `app.js` loads last and calls the `init…()` functions to start the app.

Rendering pipeline — runs whenever an option changes (debounced):

```text
render()                    app.js        read options, wait for fonts / background image
 └─ buildSlides()           slides.js     buildSongSlides() for each song tab, in order:
                                          parseLyrics() + matchSections(), parseFlow() + resolveFlow()
 └─ getBackground()         background.js draw the background once to a 1920×1080 JPEG (cached)
 └─ sizeSlides()            slides.js     computeLayout() + fitFontSize() for every slide
 └─ renderThumbnails()      app.js        createThumbnail() for each slide, songSeparator() between songs
```

The presenter and the PowerPoint export reuse the computed `state.slides`, so all three outputs always match.

- **Layout** — `computeLayout()` returns the section label, text boxes and divider positions as percentages of the slide height.
- **Font fitting** — *Auto fit*: `fitFontSize()` measures text on a hidden 1280×720 slide using binary search, both on one line and wrapped, and wraps a line when that keeps the text larger (or, with *Prefer one line*, only below 44 px). *Fixed (px)*: `sizeLyricSlideFixed()` keeps the chosen size and `measureFixed()` reports how full each text box is (warning at 90 %). Slides are displayed with `cqw` units, so thumbnails and the presenter scale exactly. PowerPoint sizes use `pt = px × 0.75`.
- **Text cleaning** — control characters that are invalid in XML (e.g. `\v` from Shift+Enter in Word / Pages) are removed from lyrics, titles and artist (`cleanControlChars()` in `utils.js`; odd line breaks become normal ones). They made PowerPoint ask to *Repair* the file.
- **PowerPoint post-processing** — `finalizePptx()` edits the PptxGenJS output with JSZip: removes `viewProps.xml`, drops `[Content_Types].xml` overrides for parts that do not exist (PptxGenJS declares one slide master per slide), and adds the shared background video with autoplay / loop timing.
- **Backgrounds** — each background becomes one CSS class in `<style id="bgRules">`, so the large data URI appears once no matter how many slides use it. GIFs are a separate CSS layer above the JPEG so they keep animating. Videos are drawn into the JPEG as their poster frame; the presenter adds a single `<video>` element under the slides, so the video keeps playing when the slide changes.

### Automated check

One-time setup:

```bash
npm install
npx playwright install chromium
```

Run:

```bash
npm run check                                     # built-in example lyrics
npm run check -- lyrics.txt                       # lyrics from a file
npm run check -- vi.txt --en=en.txt               # bilingual
npm run check -- --lang=vi --per=4 --pos=bottom   # section-name language, lines per slide, position
npm run check -- --bg=assets/gifs/_christmas_01.gif  # background (.gif / .mp4 / .webm switch to Dynamic mode)
npm run check -- --ui=en --theme=light            # interface language and theme
```

Without `npm`, run the scripts directly: `node tools/check.mjs …`.

`tools/check.mjs` opens the page in headless Chromium, prints every slide (section, lyrics, font size), takes screenshots of the page and of each slide, exports a `.pptx` and reads its contents back, and reports any JavaScript, console or network errors. Output goes to `tools/out/` (git-ignored). The process exits with code `1` if any error is found, so it can run in CI.

### Translating the interface

All interface text lives in `js/i18n.js`, in two tables: `I18N.vi` and `I18N.en`.

- In HTML, attach strings with `data-i18n` (text), `data-i18n-html` (text with markup), `data-i18n-ph` (placeholder), `data-i18n-title` (tooltip) or `data-i18n-aria` (`aria-label`).
- In JavaScript, use `t('key')` or `t('key', { n: 5 })` for strings with `{n}` placeholders.
- **Add every new key to both tables.** Missing English keys fall back to Vietnamese.

Interface language only affects the app's own text. Lyrics and section names on the slides follow the **Section name language** option.

## Deployment

The app is fully static. Deploy the repository root to any static host — GitHub Pages, Netlify, Vercel, Cloudflare Pages, S3, or any web server. Files that are not needed in production: `tools/`, `node_modules/`, `package*.json`, `run.sh`, `assets/mp4/posters/` (already embedded in the bundle). `assets/mp4/` **is** needed if you use the preset videos — about 12 MB per video, so consider a CDN or Git LFS for large collections.

For GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / root**.

## Browser support

Current versions of Chrome, Edge, Firefox and Safari. The app relies on CSS container queries (`cqw`), `:has()`, `color-scheme`, the Clipboard API (for the **Paste** button) and the Fullscreen API.

## Troubleshooting

| Problem | Fix |
|---|---|
| No slides appear after updating the code | The browser is mixing cached old scripts with new ones. Press **Ctrl+Shift+R** (**Cmd+Shift+R** on macOS) to hard-reload. `run.sh` disables caching to prevent this. |
| **Paste** button says clipboard access is blocked | Press **Ctrl+V** anywhere on the page instead. |
| Download fails with "Couldn't load the PowerPoint library" | The export needs internet access to load PptxGenJS from jsDelivr or unpkg. |
| Video background shows only a still image | Videos play in the **presenter** only; thumbnails and PowerPoint use a still frame. If the presenter is still static, the browser may not support the video codec — use H.264 MP4 or VP9 WebM. |
| Fonts look different in PowerPoint | Install the font on the presenting computer, or choose **Arial**. |
| Below-line lyrics are on the wrong slides | Give sections matching names on both sides; the warning under the below-line box lists unmatched sections. |

## License

No license has been chosen yet. Until a `LICENSE` file is added, all rights are reserved by the author.
