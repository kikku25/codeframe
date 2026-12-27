# CodeFrame — GitHub Launch Kit

Copy-paste metadata, checklists, release notes, and launch posts ready for publishing `https://github.com/kikku25/codeframe`.

---

## 1. Repository Description (150 chars — under 160 limit)

```text
Free, zero-dependency code screenshot studio built on HTML5 Canvas 2D — Git +/- diffs, focus dimming, real-time Secret Shield blur, and 1:1 SVG export.
```

---

## 2. 15 High-Traffic GitHub Topics / Tags

Paste into **About → ⚙️ Settings → Topics**:

```text
code-screenshots
carbon-alternative
code-to-image
developer-tools
canvas
html5-canvas
vanilla-javascript
zero-dependencies
privacy-first
secret-redaction
git-diff
svg-export
syntax-highlighting
github-pages
open-source
```

---

## 3. GitHub Pages & Social Preview Checklist

1. **Create & Push Repository**
   - Create `codeframe` under `https://github.com/kikku25`.
   - Push `main` branch (`git remote add origin https://github.com/kikku25/codeframe.git && git push -u origin main`).
2. **Enable GitHub Pages**
   - Go to **Settings → Pages**.
   - Under **Build and deployment**, choose **Deploy from a branch** → Branch: `main`, Folder: `/ (root)` → **Save**.
   - Confirm the live URL loads at `https://kikku25.github.io/codeframe/`.
3. **Upload Social Preview Image**
   - Go to **Settings → General → Social preview → Edit → Upload an image...**
   - Upload `assets/og-banner.png` (`1200×630`).
4. **Update Website URL in Repo About Box**
   - Click the ⚙️ gear next to **About**.
   - Paste Description above, Website `https://kikku25.github.io/codeframe/`, and the 15 Topics.
5. **Custom Domain (Optional)**
   - Search the repo for `REPLACE_SITE_URL` (`index.html`, `robots.txt`, `sitemap.xml`) and replace `https://kikku25.github.io/codeframe/` with your custom domain.

---

## 4. `v1.0.0` Release Notes

```markdown
## CodeFrame v1.0.0 — Precision Zero-Dependency Code Image Studio

First public release of **CodeFrame**, a 100% static, privacy-first code screenshot generator built with pure HTML5, CSS3, and Vanilla JavaScript.

### Highlights
- **Direct HTML5 Canvas 2D Engine (`2×` / `3×` Retina):** Crisp typography, smart soft-wrapping, exact font metric locking, and zero DOM-screenshotting hacks (`html2canvas` / `dom-to-image` free).
- **1:1 XML-Safe SVG Export:** Identical geometry to Canvas, properly escaped for Chrome, Safari, and Figma.
- **Secret Shield ("Blur Secrets"):** Real-time local detection for API keys (`sk_live_`, `sk-`, `ghp_`, `github_pat_`, `AIza`, `AKIA`, `Bearer`), secret assignments (`PASSWORD=`, `API_KEY=`), emails, and IPv4 addresses — redacted characters are omitted from SVG source and `[REDACTED]` in copied Markdown.
- **Interactive 5-State Line Storytelling:** Click any line number to cycle **Normal → Highlight → Dim (`35%`) → Git Added (`+`) → Git Removed (`-`)**.
- **12 Curated Flat Themes:** 6 Dark and 6 Light high-contrast matte palettes, plus independent Day/Night workspace chrome (`Ctrl/Cmd + K`).
- **Multi-File Tabs & Drag-and-Drop Auto-Shield:** Up to 4 editable tabs; dropping a `.env` or `secret` file enables Secret Shield automatically.
- **Serverless Sharing:** Gzip-compressed `#s=` URL-hash links (with Base64url fallback) and accessible Alt Text + Markdown copy.
- **Built-In Asset Studio (`?assets=1`):** Export `og-banner.png` (`1200×630`) and studio screenshots directly from the live app.

### Zero-Build Deployment
Open `index.html` locally or deploy directly on GitHub Pages — zero `npm install`, zero build step, zero telemetry.
```

---

## 5. Launch Post Templates

### X / Twitter

```text
Built CodeFrame — a free, zero-dependency code screenshot studio that renders directly on HTML5 Canvas 2D (no html2canvas blur, zero server uploads).

Features I always wished Carbon had:
• Real-time Secret Shield (auto-blurs API keys, emails & IPs — omits them from SVG too)
• 5-state click-to-cycle lines: Highlight, Dim, Git +, Git -
• 12 flat matte themes + Day/Night studio mode
• gzip URL-hash share links (zero login)
• 2x/3x PNG + 1:1 SVG + Alt Text/Markdown export

Live: https://kikku25.github.io/codeframe/
Repo (MIT): https://github.com/kikku25/codeframe
```

### LinkedIn

```text
Sharing code screenshots shouldn't mean accidentally leaking an API key or relying on sluggish DOM-screenshot libraries.

I built CodeFrame — a free, open-source (MIT) code image studio running 100% locally in the browser with zero build step and zero telemetry:

- Direct HTML5 Canvas 2D rendering at 2× and 3× Retina + 1:1 XML-safe SVG export
- Built-in Secret Shield that detects and masks API keys, Bearer tokens, credentials, emails, and IPv4s (even auto-enabling when you drop a .env file)
- Interactive Git +/- diff markers and focus dimming for clear PR walkthroughs and docs
- Accessible Alt Text + Markdown export and serverless gzip share links

Try it live: https://kikku25.github.io/codeframe/
Source code: https://github.com/kikku25/codeframe
```

### Hacker News (`Show HN`)

- **Title:** `Show HN: CodeFrame – Zero-dependency Canvas 2D code screenshots with secret blur`
- **URL:** `https://kikku25.github.io/codeframe/`
- **First Comment:**
  ```text
  Hi HN, I built CodeFrame because I wanted a fast, static code screenshot tool without html2canvas font glitches, accounts, or accidental credential leaks.

  It's plain HTML, CSS, and Vanilla JS (zero build step, zero telemetry) deployed on GitHub Pages. A single computeSceneLayout() function feeds both the DPR-scaled Canvas 2D renderer (2x/3x PNG) and an XML-escaped SVG exporter so geometry matches 1:1.

  A few technical choices worth mentioning:
  - Highlight.js runs strictly for tokenization and its HTML is walked inside a detached DOMParser (never injected into innerHTML).
  - Secret Shield detects keys/tokens/assignments/emails/IPv4s client-side, draws mosaic pills on Canvas, and physically omits redacted text nodes from exported SVG source and Markdown.
  - Dropping a `.env` or `secret` file flips Secret Shield on automatically.
  - State sharing uses native CompressionStream('gzip') into `#s=gz....` with a Base64url fallback.

  Repo (MIT): https://github.com/kikku25/codeframe
  Feedback, edge-case snippets, and regex improvements are very welcome.
  ```
