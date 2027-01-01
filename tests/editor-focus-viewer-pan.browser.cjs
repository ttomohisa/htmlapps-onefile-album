// Run after a build with Playwright installed:
// node tests/editor-focus-viewer-pan.browser.cjs [HTML path] [chromium|firefox|webkit]
// Optional: BROWSER_EXECUTABLE points to a local build of the selected engine.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const playwright = require('playwright');

async function checkEditor(page, html, directory, mobile) {
  await page.goto(pathToFileURL(html).href, {waitUntil:'commit'});
  await page.waitForFunction(() => Boolean(document.querySelector('#fileInput') && window.AppToast));
  const png = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1800; canvas.height = 2400;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1680af'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png').split(',')[1];
  }), 'base64');
  await page.locator('#fileInput').setInputFiles(['portrait.png','second.png'].map(name => ({
    name, mimeType: 'image/png', buffer: png
  })));
  await page.locator('#goArrangeButton').click();
  // Wait for the stage's scheduled focus handoff before simulating a keyboard user.
  await page.waitForFunction(() => document.activeElement.id === 'arrangeTitle');
  const select = page.locator('#imageGrid [data-action=select]').nth(1);
  const focused = locator => locator.evaluate(el => el === document.activeElement);
  await select.focus();
  for (const value of ['true','false']) {
    await page.keyboard.press('Space');
    assert.equal(await select.getAttribute('aria-pressed'), value);
    assert(await focused(select), 'select toggle keeps focus on the same photo');
  }
  const all = page.locator('#selectAllButton'), clear = page.locator('#clearSelectionButton');
  await all.focus(); await page.keyboard.press('Enter');
  assert(await all.isDisabled() && await focused(clear), 'Select all moves focus to enabled Clear');
  await page.keyboard.press('Enter');
  assert(await clear.isDisabled() && await focused(all), 'Clear returns focus to enabled Select all');

  await page.locator('#addChapterButton').click();
  await page.locator('#chapterTitleInput').fill('First chapter');
  await page.locator('#chapterSaveButton').click();
  const fold = page.locator('[data-chapter-item-id] [data-action=collapse]').first();
  await fold.focus();
  for (const value of ['false','true']) {
    await page.keyboard.press('Enter');
    assert.equal(await fold.getAttribute('aria-expanded'), value);
    assert(await focused(fold), 'chapter collapse/expand keeps focus on the chapter');
  }

  await page.locator(mobile ? '[data-mobile-tab=export]' : '[data-journey-target=export]').click();
  const result = page.waitForEvent('download');
  await page.locator('#exportButton').click();
  const album = path.join(directory, mobile ? 'mobile.html' : 'desktop.html');
  await (await result).saveAs(album);
  return album;
}

async function checkViewer(viewer, album) {
  await viewer.goto(pathToFileURL(album).href);
  const photo = viewer.locator('#main');
  await viewer.waitForFunction(() => document.querySelector('#main').naturalWidth === 1800);
  const stage = viewer.locator('#stage');
  const bounds = () => stage.evaluate(el => {
    const s = el.getBoundingClientRect(), p = document.querySelector('#main').getBoundingClientRect();
    const next = document.querySelector('#next').getBoundingClientRect();
    return { width: s.width, height: s.height, x: s.x, y: s.y,
      left: s.left - p.left, right: p.right - s.right,
      top: s.top - p.top, bottom: p.bottom - s.bottom,
      stageInView: s.top >= 0 && s.bottom <= innerHeight + 1,
      navInView: next.top >= 0 && next.bottom <= innerHeight };
  });
  let box = await bounds();
  assert(box.left <= 1 && box.top <= 1 && box.right <= 1 && box.bottom <= 1, 'fit image stays in its stage');
  await viewer.locator('#more').click();
  await viewer.locator('#settings').click();
  await viewer.locator('#initialView').selectOption('actual');
  await viewer.locator('#settingsClose').click();
  box = await bounds();
  assert(await photo.evaluate(el => el.clientWidth === 1800 && el.clientHeight === 2400));
  assert(box.stageInView && box.navInView, 'actual-size photo does not enlarge the stage or displace navigation');
  assert(Math.abs(box.left-box.right) <= 1 && Math.abs(box.top-box.bottom) <= 1, 'photo centered in both axes');

  // Repeated drags stay within the stage, so they also work on a narrow viewport.
  for (const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
    for (let step = 0; step < 30; step++) {
      if (Math.abs(box[dx < 0 ? 'right' : 'left']) <= 1 && Math.abs(box[dy < 0 ? 'bottom' : 'top']) <= 1) break;
      const x = box.x + box.width*(dx < 0 ? .7 : .3), y = box.y + box.height*(dy < 0 ? .7 : .3);
      await viewer.mouse.move(x,y);
      await viewer.mouse.down();
      await viewer.mouse.move(x + dx*box.width*.4, y + dy*box.height*.4, {steps:2});
      await viewer.mouse.up();
      box = await bounds();
    }
    assert(Math.abs(box[dx < 0 ? 'right' : 'left']) <= 1 && Math.abs(box[dy < 0 ? 'bottom' : 'top']) <= 1,
      'all four corners reachable: '+JSON.stringify({dx,dy,box}));
  }
}

(async () => {
  const html = path.resolve(process.argv[2] || 'dist/index.html'), engine = process.argv[3] || 'chromium';
  const browser = await playwright[engine].launch({executablePath: process.env.BROWSER_EXECUTABLE || undefined});
  const directory = await fs.mkdtemp(path.join(os.tmpdir(),'album-pan-focus-'));
  try {
    for (const {width,height,locale} of [{width:1100,height:700,locale:'en-US'},{width:390,height:844,locale:'ja-JP'}]) {
      const context = await browser.newContext({locale,viewport:{width,height},offline:engine !== 'webkit'});
      try {
        const errors = [];
        // WebKit's network-offline emulation also rejects file:// navigation.
        // Block HTTP(S) explicitly in every engine and fail on any attempted request.
        await context.route(/^https?:\/\//, async route => { errors.push('Network request: '+route.request().url()); await route.abort(); });
        context.on('page', page => page.on('pageerror', err => errors.push(err.message)));
        const album = await checkEditor(await context.newPage(),html,directory,width < 681);
        await checkViewer(await context.newPage(),album);
        assert.deepEqual(errors,[]);
        console.log('PASS',engine,width+'x'+height,locale);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); await fs.rm(directory,{recursive:true,force:true}); }
})().catch(err => { console.error(err); process.exitCode=1; });
