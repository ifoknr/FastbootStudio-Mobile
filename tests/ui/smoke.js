'use strict';
// A smoke test of the web page: it runs the page with demo.js (the pretend phone) in headless
// Chromium, in Arabic and in English, through the flows that guard a write. Nothing here reaches a
// phone. Run: npm i playwright && npx playwright install chromium && node tests/ui/smoke.js
// Screenshots of a failed check go to SMOKE_SHOTS when it is set.

const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');

const UI = pathToFileURL(path.join(__dirname, '../../src/FastbootStudio.Mobile/ui/index.html')).href;
const SHOTS = process.env.SMOKE_SHOTS;
let browser, failed = 0, passed = 0;

async function open(q) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, hasTouch: true });
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); });
  await p.goto(`${UI}?${q}`);
  await p.waitForSelector('nav.ltabs');
  await p.waitForTimeout(800);
  return p;
}
const wait = (p, ms) => p.waitForTimeout(ms);
const act = async (p, a, v) => { await p.click(`[data-act="${a}"]${v != null ? `[data-v="${v}"]` : ''}`); await wait(p, 500); };
const text = p => p.evaluate(() => document.body.innerText);
const sheetText = p => p.evaluate(() => (document.querySelector('.sheet') || {}).innerText || '');
// Slide to Confirm from the keyboard: the name first when the sheet asks for it, then End.
async function slide(p, typed) {
  if (typed && await p.$('[data-in="typed"]')) { await p.fill('[data-in="typed"]', typed); await wait(p, 200); }
  await p.focus('.sheet .slide .knob'); await p.keyboard.press('End'); await wait(p, 800);
}
const ok = (cond, what) => { if (!cond) throw new Error(what); };

async function check(lang, name, q, fn) {
  const p = await open(`lang=${lang}&${q}`);
  try {
    await fn(p);
    ok(!p.errs.length, 'page errors: ' + p.errs.join(' | '));
    passed++;
    console.log(`ok   ${lang} ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${lang} ${name}: ${e.message}`);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${lang}-${name.replace(/\W+/g, '-')}.png`), fullPage: true }).catch(() => {});
  } finally {
    await p.context().close();
  }
}

const flows = [
  ['device page', '', async p => {
    ok(await p.$('main'), 'no page');
    ok(/KernelSU|Magisk/.test(await text(p)), 'no root shown');
  }],

  ['flash: the name is typed, a tap alone does not confirm', 'pick=boot.img', async p => {
    await act(p, 'tab', 'flash'); await act(p, 'pickFile'); await wait(p, 700);
    await act(p, 'flash'); await wait(p, 500);
    ok(await p.$('.sheet .slide .knob[disabled]'), 'slide not locked before the name is typed');
    await p.fill('[data-in="typed"]', 'boot'); await wait(p, 200);
    await p.tap('.sheet .slide .knob'); await wait(p, 800);
    ok(await p.$('.sheet'), 'a tap confirmed');
    await slide(p); await wait(p, 6000);
    ok(!(await p.$('.sheet')), 'sheet still open');
    ok(/written|انكتب/.test(await text(p)), 'not written');
  }],

  ['flash: the file name names another partition', 'pick=init_boot.img', async p => {
    await act(p, 'tab', 'flash'); await act(p, 'pickFile'); await wait(p, 600);
    await act(p, 'base', 'boot'); await wait(p, 800);
    ok(/The file name says init_boot, not boot|اسم الملف يقول init_boot، مو boot/.test(await text(p)), 'no name warning');
  }],

  ['flash fails: putting the copy back is a rollback', 'pick=boot.img&ffail=1', async p => {
    await act(p, 'tab', 'flash'); await act(p, 'pickFile'); await wait(p, 700);
    await act(p, 'flash'); await wait(p, 500);
    await slide(p, 'boot'); await wait(p, 6000);
    ok(/Put the previous copy back|رجّع النسخة القديمة/.test(await text(p)), 'no put-back on the failed page');
    await act(p, 'restoreFrom'); await wait(p, 1200);
    await act(p, 'flash'); await wait(p, 600);
    const s = await sheetText(p);
    ok(/undoes it|يلغي اللي صار/.test(s), 'no rollback note');
    ok(!/after a backup|بعد نسخة احتياطية/.test(s), 'rollback says a backup is taken first');
  }],

  ['restore fails: put everything back', 'rfail=1', async p => {
    const bk = '23078PND5G_a1b2c3d4_20261015-221804';
    await act(p, 'tab', 'backup'); await act(p, 'bkOpen', bk);
    await act(p, 'bkRestoreAll', bk); await wait(p, 1500);
    await act(p, 'planGo'); await wait(p, 400);
    await slide(p); await wait(p, 5000);
    ok(/Put everything back as it was|رجّع كل شي مثل ما كان/.test(await text(p)), 'no put-all-back');
    await p.click('[data-act="restoreFrom"][data-all]'); await wait(p, 2000);
    const ticks = await p.$$eval('.sheet [data-act="planTick"]', els => els.filter(e => e.getAttribute('aria-checked') === 'true').map(e => e.dataset.v));
    ok(ticks.includes('boot_a.img') && ticks.includes('dtbo_a.img'), 'written and failed not ticked: ' + ticks);
  }],

  ['a stopped job: banner, put back, dismiss', 'stopped=1', async p => {
    ok(await p.$('.banner[role=alert]'), 'no banner');
    await p.click('[data-act="restoreFrom"][data-all]'); await wait(p, 2000);
    ok(/undoes it|يلغي اللي صار/.test(await sheetText(p)), 'no rollback note');
    await act(p, 'sheetClose'); await act(p, 'tab', 'device');
    await act(p, 'jobDismiss');
    ok(!(await p.$('.banner[role=alert]')), 'banner still there');
  }],

  ['OTG: a failure after flash: was sent', 'otg=1&ofail=flash&pick=boot.img', async p => {
    await act(p, 'tab', 'otg'); await p.click('[data-act="otgConnect"]'); await wait(p, 1500);
    await act(p, 'otgPickFile'); await wait(p, 1000);
    await act(p, 'otgFlash'); await wait(p, 600);
    await slide(p, 'boot'); await wait(p, 3500);
    ok(/may have written|ممكن كتب/.test(await p.$eval('.banner.bad', e => e.innerText)), 'does not say it may be partly written');
  }],

  ['a picked file is copied with progress', 'copy=slow&pick=lineage-21.0-ota.img', async p => {
    await act(p, 'tab', 'flash'); await p.click('[data-act="pickFile"]'); await wait(p, 1200);
    ok(/Copying|ينسخ/.test(await p.$eval('.toast', e => e.innerText).catch(() => '')), 'no copying toast');
  }],

  ['a picked file is refused without room for its copy', 'copy=full', async p => {
    await act(p, 'tab', 'flash'); await act(p, 'pickFile');
    ok(/Not enough room|ما فيه مساحة كافية/.test(await p.$eval('.toast', e => e.innerText).catch(() => '')), 'no room message');
  }],

  ['the sheet keeps the focus and the typed name', 'pick=boot.img', async p => {
    await act(p, 'tab', 'flash'); await act(p, 'pickFile'); await wait(p, 700);
    await p.focus('[data-act="flash"]'); await p.keyboard.press('Enter'); await wait(p, 700);
    ok(await p.evaluate(() => document.querySelector('.lay[data-l=page]').inert), 'page behind the sheet is not inert');
    await p.focus('[data-in="typed"]'); await p.keyboard.type('bo');
    await p.evaluate(() => { for (let i = 0; i < 5; i++) { st.toast = 'x' + i; render(); } });
    await wait(p, 300);
    ok(await p.evaluate(() => document.activeElement.dataset.in === 'typed' && document.activeElement.value === 'bo'), 'typed name or focus lost');
    for (let i = 0; i < 8; i++) {
      await p.keyboard.press('Tab');
      ok(await p.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('.sheet')), 'focus left the sheet');
    }
    await p.fill('[data-in="typed"]', 'boot'); await wait(p, 200);
    await p.focus('.sheet .slide .knob');
    for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowUp');
    ok(await p.$('.sheet'), 'three steps up confirmed');
    // A click with no finger before it (a screen reader's activate) confirms.
    await p.evaluate(() => document.querySelector('.slide .knob').click()); await wait(p, 1200);
    ok(!(await p.$('.sheet')), 'a click with no pointer did not confirm');
  }],
];

(async () => {
  browser = await chromium.launch({ args: process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [] });
  for (const lang of ['ar', 'en'])
    for (const [name, q, fn] of flows) await check(lang, name, q, fn);
  await browser.close();
  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
