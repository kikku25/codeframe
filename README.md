<div align="center">

<img src="assets/favicon.svg" alt="CodeFrame Logo" width="76" height="76">

# CodeFrame

**Zero-dependency code screenshot studio built on direct HTML5 Canvas 2D — with Git +/- diffs, focus dimming, real-time Secret Shield redaction, and 1:1 SVG export.**

<p>
  <a href="https://kikku25.github.io/codeframe/"><img src="https://img.shields.io/badge/Live_Demo-Launch_Studio-2563eb?style=flat-square" alt="Live Demo"></a>
  <img src="https://img.shields.io/badge/Dependencies-Zero-16a34a?style=flat-square" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/License-MIT-475569?style=flat-square" alt="MIT License">
  <img src="https://img.shields.io/badge/Privacy-100%25_Local-0f766e?style=flat-square" alt="100% Local Privacy">
</p>

<p>
  <a href="https://kikku25.github.io/codeframe/"><strong>Try Live Demo →</strong></a>
  &nbsp;·&nbsp;
  <a href="#why-codeframe">Why CodeFrame?</a>
  &nbsp;·&nbsp;
  <a href="#self-hosting-in-60-seconds">Self-Host</a>
  &nbsp;·&nbsp;
  <a href="#keyboard-shortcuts">Shortcuts</a>
</p>

</div>

---

![CodeFrame Studio Preview — Dark Mode](assets/hero-dark.png)

## Why CodeFrame?

Most code screenshot tools rely on DOM-screenshotting hacks (`html2canvas`, `dom-to-image`) that blur fonts, clip wrapped lines, or push your snippets through cloud servers. **CodeFrame** renders every pixel directly onto a DPR-scaled HTML5 `<canvas>` with 1:1 XML-safe SVG parity — straight in your browser.

| Feature | **CodeFrame** | Carbon | Paid SaaS Tools |
| :--- | :---: | :---: | :---: |
| **Rendering Engine** | Direct Canvas 2D (`2×`/`3×`) + 1:1 SVG | DOM screenshot (`html2canvas`) | Cloud / WebKit capture |
| **Git `+/-` Diffs & Line Focus** | 5-state click-to-cycle gutter | No | Often paywalled |
| **Automatic Secret Redaction** | **Built-in Secret Shield** (omitted in SVG!) | No | Rare / manual blur |
| **Zero-Build / Works Offline** | Static HTML/CSS/JS, 0 dependencies | Heavy JS bundle | Account required |
| **Serverless Link Sharing** | Native gzip `#s=` URL hash | External URL storage | Server DB |
| **Day / Night Workspace** | Independent UI & card themes | Fixed chrome | Varies |
| **Price** | **Free forever (MIT)** | Free | \$8–\$19 / month |

---

## Built for Real Engineering Storytelling

### Git `+/-` Diffs + Automatic Secret Shield

Click any line number in the editor gutter to cycle through **Normal → Highlight → Dim (`35%`) → Git Added (`+`) → Git Removed (`-`)**. Meanwhile, **Secret Shield** scans your snippet locally for API keys (`sk_live_`, `ghp_`, `AIza`, `AKIA`, `Bearer`), secret assignments (`PASSWORD=`, `API_KEY=`), email addresses, and IPv4 addresses — drawing crisp mosaic redaction pills on Canvas and **physically omitting redacted characters** from SVG exports and Markdown copies.

![CodeFrame Git Diff Markers and Secret Shield Redaction](assets/diff-and-blur.png)

### Independent Day & Night Studio + 12 Flat Curated Themes

Switch between **Night** and **Day** studio chrome anytime (`Ctrl/Cmd + K`) without touching your code card theme. Choose from 12 high-contrast, matte flat themes (6 Dark, 6 Light), 4 aspect ratios (`Auto`, `16:9`, `4:5`, `1:1`), up to **4 multi-file tabs**, `JetBrains Mono` / `Fira Code` / `System Mono`, and clean soft-wrapping for 120+ character lines.

![CodeFrame Studio Preview — Light Workspace](assets/light-workspace.png)

---

## More Highlights

- **Drag-and-Drop Auto-Shield:** Drop any source file (`.js`, `.ts`, `.py`, `.go`, `.rs`, `.sql`, `.yaml`, `.env`, etc.) anywhere on the window. Filenames containing `.env` or `secret` flip **Blur Secrets** ON automatically.
- **Zero-Login Share Links:** Serializes active tabs, code, language, line marks, and theme into compact gzip-compressed URL-safe Base64 inside `#s=` (with automatic uncompressed fallback).
- **Accessible Sharing:** One-click **Copy Alt + Markdown** produces a clean screen-reader description and fenced code block with secrets replaced by `[REDACTED]`.
- **Built-In Asset Studio (`?assets=1`):** Append `?assets=1` to the URL to export the repository's `og-banner.png` (`1200×630`) and showcase screenshots directly from the live app.

---

## Keyboard Shortcuts

| Action | Shortcut |
| :--- | :--- |
| Download PNG (`2×` or `3×` active scale) | `Ctrl / Cmd + S` |
| Copy PNG image to clipboard | `Ctrl / Cmd + Shift + C` |
| Toggle Day / Night workspace theme | `Ctrl / Cmd + K` |
| Indent selection in editor (2 spaces) | `Tab` |
| Leave code editor focus | `Esc` |

---

## Self-Hosting in 60 Seconds

Zero `npm install`. Zero bundlers. Zero build step.

### Option 1: Run Locally
```bash
git clone https://github.com/kikku25/codeframe.git
cd codeframe
# Open index.html directly in any browser — or serve locally:
python3 -m http.server 8080
```

### Option 2: Deploy to GitHub Pages (3 Clicks)
1. Push this repository to GitHub.
2. Go to **Settings → Pages → Build and deployment**.
3. Select **Deploy from a branch** → `main` / `(root)` → **Save**.

Your studio will be live at `https://kikku25.github.io/codeframe/` within a minute.

### Regenerate Screenshots Automatically
```bash
npm install --no-save playwright
node scripts/capture-screenshots.mjs
```

---

## Architecture & Privacy Guarantee

```text
User Input / Drop / #s= Hash
        │
        ├──► Secret Shield Engine (local regex span detection)
        └──► Safe Token Parser (Highlight.js → detached DOMParser)
                        │
                        ▼
             computeSceneLayout()   ◄── Single Source of Truth
               ├──► Canvas 2D Renderer (2x / 3x Retina PNG)
               └──► XML-Escaped SVG Exporter (redacted text omitted)
```

- **Zero Telemetry:** CodeFrame makes zero API calls, loads zero analytics scripts, and never uploads code anywhere. Preferences stay exclusively in `localStorage`.
- **XSS-Safe Rendering:** Highlight.js output is parsed strictly in an inert `DOMParser` document and rendered onto Canvas as plain strings or XML-escaped SVG `<text>` nodes — never injected into live `innerHTML`.
- **Font Metric Lock:** Awaits `document.fonts.ready` before drawing so line wrapping, gutter alignment, and redaction pills stay pixel-exact across scales.
- **Note on External Assets:** Google Fonts and Highlight.js load via CDN with preconnects and SRI integrity. If offline, CodeFrame falls back gracefully to `ui-monospace` and plain-text rendering.

---

## Roadmap

- [ ] Optional custom background presets (solid + subtle grid patterns)
- [ ] Side-by-side split diff view mode
- [ ] Batch export for all open multi-file tabs
- [ ] Optional Service Worker for full offline PWA caching

## Contributing

Contributions, theme proposals, and bug reports are welcome! Fork the repo, keep changes zero-dependency and build-free, and open a pull request.

## License

Released under the [MIT License](LICENSE) © 2026 [kikku25](https://github.com/kikku25).
