'use strict';
// Run against the official generated files in the unprivileged PR build job.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const buildSelector = '#buildInfoDetails';

async function checkEditorAccessibility(page, language, label) {
  const broken = ['empty.png', 'broken.png'].map(name => ({name, mimeType:'image/png', buffer:Buffer.alloc(0)}));
  await page.setInputFiles('#fileInput', broken);
  const error = page.locator('#imageImportError');
  await error.waitFor();
  for (const lang of [language, language === 'ja' ? 'en' : 'ja']) {
    const ja = lang === 'ja';
    assert.ok((await error.innerText()).includes(ja ? 'empty.png、broken.png' : 'empty.png, broken.png'), label);
    assert.equal(await page.locator('#autoSortSelect').getAttribute('aria-label'), ja ? '自動並び替え' : 'Sort automatically', label);
    assert.equal(await page.locator('#completionPreviewFrame').getAttribute('title'), ja ? 'アルバムのプレビュー' : 'Album preview', label);
    assert.equal(await page.locator('#appConfirmClose').getAttribute('aria-label'), ja ? '閉じる' : 'Close', label);
    await page.locator('#languageButton').click();
  }
  const png = await page.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1]);
  const name = 'preview.png';
  await page.setInputFiles('#fileInput', {name, mimeType:'image/png', buffer:Buffer.from(png, 'base64')});
  await page.locator('#goArrangeButton:enabled').waitFor();
  const ja = language === 'ja';
  await page.locator('.loaded-photo').click();
  const preview = page.getByRole('dialog', {name:ja ? 'プレビュー' : 'Preview', exact:true});
  assert.equal((await preview.ariaSnapshot()).split(name).length - 1, 1, label + ': single preview filename');
  await page.keyboard.press('Escape');
  await page.locator('input[name="processingMode"][value="webp"]').check();
  await page.selectOption('#maxDimensionPreset', 'custom');
  for (const [role, text] of [
    ['radiogroup', ja ? '画像の保存方法' : 'Image storage mode'],
    ['combobox', ja ? '画像の大きさ' : 'Image size'],
    ['spinbutton', ja ? '長辺の上限（ピクセル）' : 'Custom maximum long edge (pixels)'],
    ['slider', ja ? '画質' : 'WebP quality']
  ]) assert.ok(await page.getByRole(role, {name:text, exact:true}).isVisible(), label + ': ' + text);
  await page.locator('[data-mobile-tab="arrange"]').click();
  for (const size of ['small','medium','large']) {
    await page.locator('button[data-card-size="' + size + '"]').click();
    assert.equal(await page.locator('#imageGrid').getAttribute('data-card-size'), size, label);
    assert.ok(await page.locator('.image-card button, .card-size-button').evaluateAll(buttons =>
      buttons.length === 7 && buttons.every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44)
    ), label + ': touch targets in ' + size);
    assert.ok(await page.locator('.status-pill').evaluate(el => el.scrollWidth <= el.clientWidth), label + ': readable status');
  }
  await page.locator('[data-action="comment"]').click();
  assert.ok((await page.locator('#commentHelp').innerText()).includes(
    ja ? '「その他」→「設定」→「コメントを表示」' : 'More → Settings → Show comments'
  ), label + ': comment menu path');
  await page.keyboard.press('Escape');
}

async function main() {
  const results = path.resolve(__dirname, '..', 'test-results', 'mobile-help');
  fs.mkdirSync(results, { recursive: true });
  const browser = await chromium.launch(process.env.PLAYWRIGHT_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } : {});
  try {
    for (const file of ['dist/index.html', 'dist/index.self-extract.html', 'onefile-album.html']) {
      for (const language of ['ja', 'en']) {
        for (const [width, height] of [[1360, 900], [821, 640], [820, 640], [681, 568], [680, 568], [360, 640], [320, 568], [393, 252]]) {
          const context = await browser.newContext({ viewport: { width, height }, locale: language, reducedMotion: 'reduce' });
          const page = await context.newPage();
          const errors = [], requests = [];
          page.on('pageerror', error => errors.push(error.message));
          page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
          page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
          const label = `${file} ${language} ${width}x${height}`;
          try {
            await page.goto(pathToFileURL(path.resolve(__dirname, '..', file)).href);
            await page.locator('#helpButton').waitFor();
            if (await page.locator('html').getAttribute('lang') !== language) await page.locator('#languageButton').click();
            assert.equal(await page.locator('[data-i18n="localBadge"]').textContent(), language === 'en' ? 'Fully local processing' : '完全ローカル処理', label);
            const badge = page.locator('.local-badge');
            assert.equal(await badge.isVisible(), width > 820, label + ': local badge breakpoint');
            const brand = page.getByRole('heading', { name: 'OneFile Album', exact: true });
            assert.equal(await brand.count(), 1, label + ': unique app heading');
            assert.equal(await brand.evaluate(el => el.tagName), 'H1', label);
            if (width > 680) {
              assert.ok(await page.locator('.journey-step-copy strong').evaluateAll(labels =>
                labels.length === 5 && labels.every(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)
              ), label + ': step labels fit');
            }
            assert.equal(await page.locator('[data-i18n="lead"]').innerText(),
              language === 'ja' ? '写真を1つのHTMLにまとめられます。' : 'Save your photos in one HTML file.', label);
            assert.equal(await page.locator('#dropTitle').isVisible(), width > 680, label + ': drag hint is desktop-only');
            assert.equal(await page.locator('.mobile-drop-title').isVisible(), width <= 680, label);
            assert.equal(await page.locator('main #buildVersion').count(), 0, label);
            assert.equal(await page.locator('#versionBadge').count(), 0, label);
            const footer = page.locator('body>footer');
            assert.equal(await footer.isVisible(), page.viewportSize().width > 820, label);
            assert.equal(await footer.locator('a').getAttribute('href'), 'https://github.com/ttomohisa/htmlapps-onefile-album');
            const version = require('../app.config.json').version;
            assert.equal(await footer.locator('#footerVersion').textContent(), 'v' + version, label);
            assert.match(await footer.textContent(), /MIT License/, label);
            assert.equal(await page.locator('.mobile-tabbar').isVisible(), width <= 680, label + ': functional navigation preserved');

            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ': page width');

            if (width === 360) {
              for (const step of ['optimize','arrange','album','export']) {
                await page.locator(`[data-mobile-tab="${step}"]`).click();
                const panel = page.locator(`[data-mobile-page-panel="${step}"]`);
                await page.locator('#compactPickerNote').waitFor();
                assert.equal(await panel.isHidden(), true, label + ': no empty controls for ' + step);
                assert.ok(await page.locator('#dropzone').isVisible(), label + ': native photo picker remains');
                assert.ok(await page.locator('#openAlbumButton').isVisible(), label + ': saved HTML picker remains');
                await page.waitForFunction(() => document.querySelector('#addPanel').getBoundingClientRect().height < 145);
                assert.equal(await page.locator('#openAlbumLabel').evaluate(el => {
                  const range = document.createRange();
                  range.selectNodeContents(el);
                  return range.getClientRects().length;
                }), 1, label + ': saved HTML label stays on one line');
              }
              await page.locator('[data-mobile-tab="add"]').click();
              assert.ok(await page.locator('#compactPickerNote').isHidden(), label + ': Add keeps full picker');
            }

            await page.locator('#helpButton').click();
            const body = page.locator('#helpDialog .dialog-body');
            assert.ok(await body.evaluate(el => el.lastElementChild.contains(document.querySelector('#buildVersion'))), label + ': build is final body child');
            assert.equal(await page.locator(buildSelector).count(), 1, label);
            const about = page.locator(buildSelector);
            assert.ok(await about.isVisible(), label + ': app information is reachable on all widths');
            assert.equal(await about.locator('[data-i18n="buildInfo"]').textContent(), language === 'ja' ? 'アプリ情報' : 'About this app', label);
            for (const id of ['buildVersion', 'builtAt', 'appLicenseText']) assert.equal(await page.locator('#' + id).count(), 1, label);

            const limitsSummary = body.locator('summary[data-i18n="helpLimitsTitle"]');
            const limits = limitsSummary.locator('..');
            assert.equal(await limits.getAttribute('open'), null, label + ': limits start collapsed');
            await limitsSummary.click();
            assert.equal(await limits.getAttribute('open'), '', label + ': limits expand');

            const summary = about.locator(':scope > summary');
            await summary.focus();
            await page.keyboard.press('Enter');
            assert.equal(await about.getAttribute('open'), '', label);
            assert.equal(await page.locator('#buildVersion').innerText(), version, label);
            assert.match(await page.locator('#builtAt').innerText(), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/, label);
            assert.match(await about.locator('.about-list').innerText(), /MIT License/, label);
            const license = about.locator('.license-details');
            await license.locator('summary').click();
            assert.equal(await license.getAttribute('open'), '', label);
            const finalItem = page.locator('#appLicenseText');
            assert.equal((await finalItem.textContent()).trim(), fs.readFileSync(path.resolve(__dirname, '../LICENSE'), 'utf8').replace(/\r\n/g, '\n').trim(), label);
            await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
            const finalBox = await finalItem.evaluate(el => {
              el.scrollIntoView({block:'end'});
              const text = el.firstChild, range = document.createRange();
              range.setStart(text, text.textContent.length - 1); range.setEnd(text, text.textContent.length);
              const r = range.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height };
            }), bodyBox = await body.boundingBox();
            console.log('GEOMETRY ' + label + ' ' + JSON.stringify({ finalBox, bodyBox, viewportHeight: height }));
            assert.ok(finalBox && bodyBox && finalBox.y >= 0 && finalBox.y + finalBox.height <= height && finalBox.y >= bodyBox.y - 1 && finalBox.y + finalBox.height <= bodyBox.y + bodyBox.height + 1, label + ': final Help item reachable');
            assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': Help width');
            const headerBox = await page.locator('#helpDialog .dialog-header').boundingBox();
            assert.ok(headerBox && headerBox.x >= 0 && headerBox.x + headerBox.width <= width && headerBox.y >= 0 && headerBox.y + headerBox.height <= height, label + ': header visible');
            if (file === 'dist/index.html' && [1360, 320].includes(width)) {
              await page.screenshot({ path: path.join(results, `help-${language}-${width}.png`) });
            }
            const dialogBox = await page.locator('#helpDialog').boundingBox();
            assert.ok(finalBox.y >= dialogBox.y - 1 && finalBox.y + finalBox.height <= dialogBox.y + dialogBox.height + 1, label + ': final item inside dialog');
            assert.ok(dialogBox.y > 1, label + ': top coordinate is genuine backdrop');
            const beforeScroll = await page.evaluate(() => scrollY);
            await page.mouse.move(2, 1);
            await page.mouse.wheel(0, 400);
            await page.waitForTimeout(100);
            assert.equal(await page.evaluate(() => scrollY), beforeScroll, label + ': background locked');
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': Escape');
            await page.locator('#helpButton').click();
            await page.locator('#closeHelpButton').click();
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': reopen and Close');
            await page.locator('#helpButton').click();
            await page.mouse.click(2, 1);
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': backdrop');
            if (width === 320) await checkEditorAccessibility(page, language, label);
            if (width === 360) {
              await page.locator('[data-mobile-tab="optimize"]').click();
              const png = await page.evaluate(() => {
                const c = document.createElement('canvas'); c.width = 96; c.height = 64;
                return c.toDataURL('image/png').split(',')[1];
              });
              await page.setInputFiles('#fileInput', { name:'size-check.png', mimeType:'image/png', buffer:Buffer.from(png, 'base64') });
              await page.locator('#goArrangeButton:enabled').waitFor();
              assert.equal(await page.locator('body').getAttribute('data-mobile-page'), 'optimize');
              await page.locator('input[name="processingMode"][value="webp"]').check();
              const pending = language === 'ja' ? '未実行' : 'Not run yet';
              assert.equal(await page.locator('#webpTotal').innerText(), pending, label + ': do not show stale original bytes as optimized');
              assert.equal(await page.locator('#summaryOutputLabel').innerText(), language === 'ja' ? '軽量化後' : 'Optimized', label);
              assert.doesNotMatch(await page.locator('.summary-comparison').innerText(), /BEFORE|AFTER/, label);
              await page.locator('#convertButton').click();
              await page.waitForFunction(() => /[0-9]/.test(document.querySelector('#webpTotal').textContent));
              await page.locator('#quality').press('ArrowLeft');
              assert.equal(await page.locator('#webpTotal').innerText(), pending, label + ': settings require a fresh result');
            }

            // Original synthetic canvas image only; no private file or external request.
            if (language === 'en' && width === 1360 && file.startsWith('dist/')) {
              const png = await page.evaluate(() => {
                const c = document.createElement('canvas'); c.width = 3; c.height = 2;
                const g = c.getContext('2d'); g.fillStyle = '#16624f'; g.fillRect(0, 0, 3, 2);
                return c.toDataURL('image/png').split(',')[1];
              });
              await page.setInputFiles('#fileInput', { name:'synthetic-layout.png', mimeType:'image/png', buffer:Buffer.from(png, 'base64') });
              await page.locator('#addedThumbs img').waitFor();
              await page.locator('#optimizePanel').waitFor();
              await page.locator('input[name="processingMode"][value="original"]').check();
              await page.locator('#goArrangeButton').click();
              assert.equal(await page.locator('#imageGrid img').count(), 1, label + ': image imported');
              await page.locator('#goAlbumButton').click();
              await page.locator('#goExportStepButton').click();
              await page.locator('#outputFilename').fill('mobile-help-album');
              await page.locator('#outputFilename').blur();
              await page.locator('#previewViewerButton').click();
              const albumPreview = page.frameLocator('#completionPreviewFrame');
              await albumPreview.locator('#main').waitFor({ timeout: 5000 });
              await page.locator('#completionPreviewClose').click();
              const pending = page.waitForEvent('download'); await page.locator('#exportButton').click();
              const download = await pending;
              assert.equal(download.suggestedFilename(), 'mobile-help-album.html');
              const output = fs.readFileSync(await download.path(), 'utf8');
              assert.ok(output.includes('onefile-album-viewer:') && output.includes(png), label + ': original image embedded');
              const viewerPath = path.join(results, 'synthetic-viewer.html'); fs.writeFileSync(viewerPath, output);
              const viewer = await context.newPage();
              viewer.on('pageerror', error => errors.push(error.message));
              viewer.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
              await viewer.goto(pathToFileURL(viewerPath).href);
              await viewer.waitForFunction(() => [...document.images].some(image => image.complete && image.naturalWidth === 3 && image.naturalHeight === 2));
              assert.ok(await viewer.locator('.thumb span').evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 11), label);
              await viewer.close(); fs.unlinkSync(viewerPath);
            }
            assert.deepEqual(errors, [], label + ': console errors');
            assert.deepEqual(requests, [], label + ': external runtime requests');
            console.log('PASS ' + label);
          } catch (error) {
            await page.screenshot({ path: path.join(results, `failure-${file.replace(/[^a-z0-9]/gi, '-')}-${language}-${width}x${height}.png`) }).catch(() => {});
            throw error;
          } finally {
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
