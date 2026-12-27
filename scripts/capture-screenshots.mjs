/**
 * CodeFrame — Automated Real-App Screenshot Capture Script
 *
 * Serves the static repo locally, opens CodeFrame in headless Chromium via
 * Playwright, and captures all 4 high-DPI PNG assets directly into /assets:
 *   1. assets/hero-dark.png        (Full studio, Dark workspace)
 *   2. assets/diff-and-blur.png    (Tight showcase of Git +/- diffs + Secret Shield)
 *   3. assets/light-workspace.png  (Full studio, Light workspace + Paper White card)
 *   4. assets/og-banner.png        (Exact 1200x630 Open Graph social preview card)
 *
 * Usage:
 *   npm install --no-save playwright
 *   node scripts/capture-screenshots.mjs
 *
 * Optional: set CHROME_PATH to reuse an existing Chrome/Edge binary with playwright-core.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fullPath = path.resolve(ROOT, rel);

      // Guard against directory traversal
      if (!fullPath.startsWith(ROOT)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      fs.readFile(fullPath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(data);
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function loadPlaywright() {
  if (process.env.PLAYWRIGHT_MODULE) {
    const req = createRequire(import.meta.url);
    return req(process.env.PLAYWRIGHT_MODULE);
  }
  try {
    return await import('playwright');
  } catch {
    return await import('playwright-core');
  }
}

async function waitForStudioReady(page) {
  await page.waitForSelector('#previewCanvas');
  await page.waitForFunction(() => typeof window.__codeframeAssets === 'object');
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2000))]);
    }
  });
  await page.waitForTimeout(350);
}

async function main() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const { chromium } = await loadPlaywright();
  const { server, url } = await startStaticServer();

  const launchOpts = { headless: true };
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    launchOpts.executablePath = process.env.CHROME_PATH;
  }

  let browser;
  try {
    browser = await chromium.launch(launchOpts);
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2
    });
    const page = await context.newPage();

    await page.goto(`${url}/?assets=1`, { waitUntil: 'networkidle' });
    await waitForStudioReady(page);

    // Hide the developer Asset Studio bar during product screenshots
    await page.evaluate(() => {
      const bar = document.getElementById('assetStudioBar');
      if (bar) bar.hidden = true;
    });

    // 1. Hero Dark Workspace Screenshot
    await page.evaluate(() => window.__codeframeAssets.applyPreset('hero'));
    await page.waitForTimeout(250);
    await page.screenshot({
      path: path.join(ASSETS_DIR, 'hero-dark.png'),
      fullPage: false
    });
    console.log('Saved assets/hero-dark.png');

    // 2. Close-up: Git +/- Diffs + Secret Shield Active
    await page.evaluate(() => window.__codeframeAssets.applyPreset('diff'));
    await page.waitForTimeout(250);
    const canvasFrame = page.locator('#previewCanvas');
    await canvasFrame.screenshot({
      path: path.join(ASSETS_DIR, 'diff-and-blur.png')
    });
    console.log('Saved assets/diff-and-blur.png');

    // 3. Light Workspace Screenshot
    await page.evaluate(() => window.__codeframeAssets.applyPreset('light'));
    await page.waitForTimeout(250);
    await page.screenshot({
      path: path.join(ASSETS_DIR, 'light-workspace.png'),
      fullPage: false
    });
    console.log('Saved assets/light-workspace.png');

    // 4. Open Graph Social Preview Banner (exact 1200x630)
    const ogDataUrl = await page.evaluate(() => window.__codeframeAssets.renderOgBannerDataUrl());
    const base64 = ogDataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(path.join(ASSETS_DIR, 'og-banner.png'), Buffer.from(base64, 'base64'));
    console.log('Saved assets/og-banner.png');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
