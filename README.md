# OneFile Album

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-onefile-album/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-onefile-album/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-onefile-album/)

[日本語版 README](README.ja.md)

Save your photos in one HTML file. Open the album in a browser, even offline.

## 🚀 Live demo

### [Open OneFile Album on GitHub Pages](https://ttomohisa.github.io/htmlapps-onefile-album/)

GitHub Pages serves the initial application HTML. After it loads, image reading, WebP optimization, sorting, chapters, comments, preview, album generation, and saved-album re-editing are processed locally on your device. The images you select are not uploaded by the app.

[![OneFile Album screenshot](assets/screenshot-en.png)](https://ttomohisa.github.io/htmlapps-onefile-album/)

Find the editor version, UTC build time and MIT license under **How to use & notes → About this app**. Above 820 CSS pixels, the footer also shows the version, license and GitHub link, and the introduction shows **Fully local processing**. At 820 pixels or less, both the footer and the badge are hidden. The bottom tabs appear at 680 pixels or less.

## Features

- Verify imported photos with thumbnails and filenames. Saved albums use Play, Fullscreen and More controls. Zoom with the toolbar slider, Ctrl + scroll over the image, or pinch on a touch screen. On a computer, drag the divider to resize the thumbnail panel.

- A quieter light editor with clearer text, visible keyboard focus, and larger mobile actions.

- **Turn many images into one portable album** — Package JPEG / PNG / WebP images together with the viewer into one HTML file that can be opened directly later.
- **Keep originals or make the album lighter** — Preserve the source image bytes, or resize and re-encode them to WebP with a clear Original → Optimized size comparison.
- **Organize without breaking your flow** — Sort by file name or EXIF capture time, reorder by drag and drop, move multiple selected images together, and change the card size when needed.
- **Add structure and context** — Insert chapter dividers, collapse large chapters while editing, and attach comments to individual images.
- **Re-edit saved albums** — Open a previously generated OneFile Album HTML, restore its embedded images and editing metadata, then revise and create a new file.
- **Preview before creating the file** — Open the same generated viewer in a final preview before saving the album.
- **A viewer that travels with the images** — Thumbnails, previous / next navigation, swipe, pinch zoom, fullscreen, slideshow, search, viewer settings, and extraction of the current embedded image are all included. **More → About this album** shows the editor link, re-edit instructions, and the creation time.
- **Private, single-HTML operation** — No runtime network requests, no account, Japanese / English UI, and no server required for the generated album.

## Quick start

### Use the web demo

Just [open the demo](https://ttomohisa.github.io/htmlapps-onefile-album/). No installation or account is required.

### Use the download file

1. Download the standalone HTML from the [latest GitHub Release](https://github.com/ttomohisa/htmlapps-onefile-album/releases/latest), or unzip the release ZIP and open `index.html`.
2. Use a current Chromium-based browser, Firefox, or Safari.
3. Add your images and create the album.

The application itself and the generated album both work directly from `file://`; a local web server is not required.

### Build it fully offline (advanced)

1. Download or clone this repository.
2. Double-click `build-standalone.bat` on Windows.
3. Copy the generated `dist/index.html` wherever you need it.
4. Open that single file later without an internet connection.

Python, Node.js, and a local web server are not required. The builder uses Windows PowerShell and the built-in `tar.exe`. The current app has no bundled third-party runtime library dependency.

## Usage

Follow **Add images → Choose image size → Check photo order → Album settings → Save HTML**. Conversion and edits are optional; use Next to keep the defaults.

1. **Add images** — select or drop JPEG / PNG / WebP files. The add area shrinks and **step 2: Reduce file size** opens.
2. **Reduce file size** — choose **Continue with originals** for unchanged quality, or select WebP and **Optimize & continue**. Use **Optimize and check size** to see the percentage saved. If the images get larger, the summary shows **Increase**.
3. **Order, chapters & comments (optional)** — Sort automatically, drag cards into a new order, create chapter dividers, collapse chapters, or add comments.
4. **Album settings (optional)** — Set the album title, choose or create a favicon, and configure the generated viewer.
5. **Create HTML** — Follow the simplified **filename → size check → save** flow. Final preview is a secondary action when it is useful.

You can keep editing while HTML is being created. Changing images, order, comments, or settings stops the outdated creation; run Create HTML or Final preview again after editing. Existing final previews close when their album changes. A cancelled confirmation or failed generation can be retried.

On mobile, the same five stages are available as fixed bottom tabs: **Add / Optimize / Organize / Album / Export**. If images are loaded, going back, reloading, or closing the tab triggers the browser's unsaved-work confirmation because the edit session is held in memory. Card sorting starts with a short long-press so a normal vertical swipe can still scroll the page.

### Re-edit a saved album

Choose **Open saved HTML** in the first stage and select a OneFile Album HTML that you generated earlier. The editor restores the embedded images, chapters, comments, album title, favicon, viewer settings, and supported editor settings, so the HTML itself can act as the saved album format.

For files over 250 MB, the editor asks before reading the whole file into memory. Save any current work first. The editor checks that each embedded photo and thumbnail can be decoded, then asks before replacing unsaved edits. Cancelling or opening a damaged or unsupported album leaves your current work intact. Supported photo formats are JPEG, PNG and WebP.

### Keep originals or optimize with WebP

**Keep originals** embeds the JPEG / PNG / WebP source bytes as the full-image payload. This avoids full-image re-encoding, keeps metadata already present in those bytes, and allows the viewer to extract the embedded image again in its original format.

**WebP optimization** uses browser-native decoding and Canvas APIs. The default maximum long edge is the original size, with 3840 / 2560 / 1920 / 1280 px presets and validated custom input from 320 to 16384 px. WebP re-encoding does not guarantee preservation of the source EXIF / GPS metadata.

On memory-constrained environments such as Android phones, OneFile Album removes Ultra HDR gain-map data when possible, decodes toward the target size, prefers `OffscreenCanvas`, and retries at progressively smaller pixel budgets. If an image still cannot be converted safely, only that image is kept as its original bytes and album creation continues. Before sharing, check the warning on the save step: these originals can still contain location and other EXIF data. If **Optimize & create HTML** has to keep originals, it stops at that warning. Choose **Save HTML** explicitly to include them.

### Selecting and reordering images

- Use the selection control in the upper-right corner of a card to select or clear that image. With the keyboard, Space toggles selection without moving focus.
- Use **Select all** or **Clear selection** for bulk selection changes.
- Drag any non-interactive part of a card to reorder it.
- If multiple images are selected, dragging one selected card moves the selected group together while preserving relative order.
- On mobile, briefly hold a card before moving it. The insertion marker is horizontal in the single-column layout.
- Bulk removal and removing all images require confirmation.

### Chapters and comments

A chapter marks the start of a group of images. Chapter boundaries stay stable when images are moved across them, and large chapters can be collapsed in the editor while keeping the image count visible. Add an optional comment to each photo. In the saved album, choose **More → Settings → Show comments** to show or hide them. Hidden comments remain in the HTML file.

## Generated viewer

The generated HTML contains both the image payloads and the viewer. It works without OneFile Album being installed and without a server.

The viewer includes:

- Thumbnail navigation and previous / next buttons
- Keyboard left / right navigation and Home / End jumps to the first / last search result
- Touch swipe navigation while not zoomed
- Zoom buttons, double-click zoom, pinch zoom, and pan to the edges of a zoomed or actual-size photo
- Fullscreen with optional automatic control-bar hiding
- Slideshow with 2 / 3 / 5 / 8 / 10 second intervals and optional looping
- Search across file names, chapter titles, and comments
- Viewer options for file-name / chapter / comment visibility, initial fit / actual-size display, background, thumbnail size, slideshow UI auto-hide, and fullscreen UI auto-hide
- Extraction of the currently displayed embedded image

### Keyboard shortcuts in the generated viewer

| Shortcut | Action |
| --- | --- |
| `←` / `→` | Previous / next image |
| `Home` / `End` | First / last image in the current search results, or the whole album |
| `+` / `-` | Zoom in / out |
| `0` | Reset view |
| `Space` | Start / stop slideshow |
| `Ctrl` / `⌘` + `S` | Save the current embedded image |
| `Esc` | Close the active search field or dialog where applicable |

Home / End works without modifier keys, outside editable fields and dialogs. It preserves zoom when already on the requested image. Search with no matches leaves the current image unchanged. Manual navigation keeps the current slideshow running. Interrupted touch gestures do not advance the album.

Previously exported albums contain their own viewer: open the saved HTML in the updated editor and create it again to get these changes.

## Large HTML files

Because the images are embedded into the HTML, output size can become large. There is no single universal browser limit: practical behavior depends on image dimensions, browser, device memory, and the generated file size.

OneFile Album shows practical guidance instead of claiming a hard maximum:

| Estimated HTML size | Guidance |
| --- | --- |
| Under 50 MB | Light |
| 50–120 MB | Normal |
| 120–250 MB | Use caution on phones |
| Above 250 MB | Splitting into multiple albums is recommended |

The generated viewer uses small thumbnails for browsing and creates full-image Blob URLs only around the current image instead of decoding every full image at once.

## Publish with GitHub Pages

The repository includes a workflow that builds the standalone HTML, verifies it, and deploys `dist` to GitHub Pages automatically.

1. Push the repository to GitHub as `htmlapps-onefile-album`.
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Push to `main`, or manually run **Deploy standalone app to GitHub Pages** from the Actions tab.
4. GitHub Pages publishes this repository's `dist` at [OneFile Album](https://ttomohisa.github.io/htmlapps-onefile-album/).

Each push to `main` runs the repository checks, rebuilds the standalone HTML, verifies offline constraints, and publishes the `dist` directory when GitHub Pages is enabled.

A version change in `app.config.json` merged into `main` also creates a matching Git tag and GitHub Release after verification. The release contains the readable HTML, the self-extracting HTML, a ZIP with documentation, and SHA-256 checksums.

## Development and build layout

```text
.
├─ src/index.template.html       # Application template
├─ app.config.json               # App metadata and build settings
├─ dependencies.json             # Optional embedded dependency definitions
├─ build-standalone.bat          # Windows build entry point
├─ build-standalone.ps1          # Standalone HTML builder
├─ scripts/
│  ├─ check-repository.ps1       # Repository validation entry point
│  ├─ verify-standalone.ps1      # Standalone / offline verification
│  └─ build-self-extract.ps1     # Self-extracting HTML builder
├─ dist/
│  ├─ index.html                 # Readable standalone application
│  └─ index.self-extract.html    # Smaller self-extracting standalone build
└─ .github/workflows/
   ├─ build-standalone.yml       # Pull request build validation
   └─ deploy-pages.yml           # Automatic Pages deployment from main
```

### Build locally

Repository validation requires PowerShell and Node.js 22 or newer. Run `scripts/check-repository.ps1` to build both variants and run the dependency-free export ownership and generated-viewer navigation tests against source, readable, tracked-root, and decompressed self-extract HTML. These controlled Node tests do not substitute for interactive browser validation. Custom `-OutputPath` builds leave the tracked root unchanged.

Run:

```bat
build-standalone.bat
```

The build process:

- Loads application metadata from `app.config.json`
- Embeds configured assets from `dependencies.json` when dependencies are present
- Replaces build placeholders in `src/index.template.html`
- Generates `dist/index.html` and synchronizes the tracked `onefile-album.html` entry point on a default build
- Verifies standalone / offline requirements
- Generates the smaller `dist/index.self-extract.html`
- Writes build-size and dependency manifests under `dist/`

The current `dependencies.json` contains no runtime third-party libraries, so OneFile Album uses browser APIs directly for image decoding, Canvas processing, drag interactions, fullscreen, and file generation.

## Privacy and runtime network protection

The generated application and generated albums use a Content Security Policy containing `connect-src 'none'`. Selected image data stays in browser memory and is not uploaded by the application.

The GitHub Pages version requires the initial HTML request to load the app, but image processing and album creation are local. For use with the network completely disconnected, open the downloaded HTML locally.

Saved viewer preferences may use browser-local storage when available, but source image bytes are not persisted there by the editor.

## Limitations

- Input formats are JPEG / PNG / WebP.
- HEIC / HEIF is not supported.
- Animated images may be treated as still images when WebP optimization is used.
- WebP conversion does not carry over the source EXIF / GPS metadata. Images kept as originals, including images the browser could not convert, retain their metadata.
- Extremely large image dimensions can exceed browser Canvas or device-memory limits. The app retries safer decode / scaled paths where possible, but every image cannot be guaranteed to convert on every device.
- Very large generated HTML files may be slow to open or difficult to share on memory-constrained phones.
- For very large photo archives, multiple smaller albums are usually more practical than one enormous HTML file.

## Dependencies

OneFile Album has **no bundled third-party runtime library dependency**. Browser APIs and system fonts are used directly.

Drag and drop is implemented with Pointer Events and does not require a drag library. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for repository policy and notices.

## Contributing

Bug reports and feature proposals are welcome through GitHub Issues. See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance.

## License

Copyright © 2026 ttomohisa

Licensed under the [MIT License](LICENSE).

### Help scrolling

While Help is open, scroll inside Help; closing it restores normal page scrolling.

### Focus after editing

Saving a comment or chapter returns keyboard focus to its visible action. Removing an image moves focus to the next remaining image action, or a preceding one. If unavailable, and after Clear, focus prefers the current visible mobile tab, then the image input, without switching panels; the browser can scroll the focused control into view. A newer dialog or focused control keeps focus. Cancel/Escape and the existing five-second Remove/Clear Undo remain unchanged.

## Version and licensing

In Help, open **About this app** for the version, UTC build time, full app license and source address. This works even in a saved HTML file with no connection. **Copy version info** copies only public build details. Input and filenames stay out of the clipboard. The exported HTML includes the license for the viewer code. The original rights holders retain their rights in the supplied content.

## v1.1.2

Import identifies unreadable images by name. Keep just the readable photos or cancel the batch without changing the existing album. The step bar stays below the sticky header on keyboard navigation and follows the interface language.

After building, run `node scripts/verify-ux.cjs` with Playwright available to check desktop and phone widths.

## v1.1.3

The app name stays available as the main heading while you work. The photo preview button announces the file name only once.

After building, run `node scripts/verify-ux.cjs` with Playwright available to check desktop and phone widths.
