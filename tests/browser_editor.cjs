/** Exercise the real offline editor from the landing page, wiki and full reference. */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const { chromium, firefox, webkit } = require('playwright');
const { expect } = require('playwright/test');
const site = process.argv[2] || path.join(__dirname, '..');
const base = /^http:\/\/127\.0\.0\.1:\d+\//.test(site) ? site : pathToFileURL(path.resolve(site) + path.sep).href;
const output = process.argv[3];
const engine = process.argv[4] || 'chromium';

/** Capture only fictional test data when an output directory is explicitly supplied. */
async function capture(page, name) {
  if (output) await page.screenshot({path: path.join(output, name + '.png')});
}

/** Assert that neither the root page nor its header causes horizontal scrolling. */
async function fits(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const size = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  if (size[0] > size[1] + 1) console.error(await page.evaluate(() => [location.pathname, ...[...document.querySelectorAll('body *')].filter(n => n.getBoundingClientRect().right > innerWidth + 2).slice(0, 6).map(n => [n.tagName, n.className, n.getBoundingClientRect().right])]));
  assert.ok(size[0] <= size[1] + 1, 'Overflow at ' + size);
}

/** Wait for the browser's real download and read the exact resulting bytes. */
async function download(page, selector) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator(selector).click()]);
  return fs.readFile(await file.path());
}

/** Exercise only the local static site. Block and record all outside requests. */
async function run() {
  const browser = await ({chromium, firefox, webkit})[engine].launch({headless:true});
  try {
    const context = await browser.newContext({offline: base.startsWith('file:'), viewport:{width:1440,height:960}, reducedMotion:'reduce'});
    const errors = [], external = [], requests = [];
    // Only the explicit loopback base can serve the packaged site.
    await context.route(/^https?:/, route => {
      const url = route.request().url();
      requests.push(url);
      if (base.startsWith('http:') && url.startsWith(base)) return route.continue();
      external.push(url);
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text().slice(0, 180)); });
    let accept = true;
    page.on('dialog', async dialog => { if (accept) await dialog.accept(); else await dialog.dismiss(); });
    const use = id => page.locator('#' + id);
    const field = name => page.locator('[data-path="'+name+'"]');
    const mode = name => page.locator('[data-mode="' + name + '"]').click();
    const choose = id => page.locator('#mobile-files').evaluate((select, value) => {
      select.value = value;
      select.dispatchEvent(new Event('change'));
    }, id);

    await page.goto(base + 'index.html');
    for (const width of [801, 850, 1024, 1440]) {
      await page.setViewportSize({width,height:960});
      await fits(page);
    }
    await page.getByRole('link', {name:'Config editor',exact:true}).click();
    await expect(use('welcome')).toBeVisible();
    await use('browse').click();
    await expect(use('filename')).toHaveText('paper/config.yml');
    await choose('paper/chat.yml');
    await expect(use('chat')).toContainText('Sky');
    await expect(use('effects')).toContainText('Nova');
    assert.ok(await page.locator('#chat .gradient').count() >= 2);
    await capture(page, 'desktop');
    await use('theme').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
    await capture(page, 'dark');
    const before = requests.length;
    const ids = await page.evaluate(() => Object.keys(window.COREX_CONFIG_FILES.files));
    assert.equal(ids.length, 20);
    for (const id of ids) {
      await choose(id);
      await expect(use('problem')).toBeHidden();
      await expect(use('visual')).toBeVisible();
      assert.ok(await page.locator('#fields [data-field]').count() > 0);
      await mode('text');
      const text = await page.evaluate(key => window.COREX_CONFIG_FILES.files[key].content, id);
      assert.equal(await use('raw').inputValue(), text);
      await mode('visual');
      await mode('diff');
      await expect(use('diff')).toContainText('matches');
      await mode('visual');
    }
    await use('search').fill('public-chat.format');
    await page.locator('#results button').first().click();
    await expect(field('public-chat.format')).toBeFocused();
    await field('public-chat.format').fill('<gold>Sample</gold> {player_nickname} {message}');
    await expect(use('chat')).toContainText('Sample Sky');
    await field('public-chat.format').evaluate(node => node.setSelectionRange(6, 12));
    await page.getByRole('button',{name:'Style public-chat.format',exact:true}).click();
    await expect(use('fragment')).toHaveValue('Sample');
    await use('style').getByRole('button',{name:'Apply style'}).click();
    await expect(field('public-chat.format')).toHaveValue(/<gradient:#79d6b8:#5aa9ff>Sample<\/gradient>/);
    await expect(use('chat')).toContainText('Sample Sky');
    await use('group').selectOption('vip');
    await expect(use('effective')).toContainText('VIP chat line');
    await expect(use('effective').locator('button')).toHaveAttribute('title','public-chat.group-formats.vip');
    await expect(use('chat')).not.toContainText('Sample');
    await use('channel').selectOption('local');
    await choose('paper/channels.yml');
    await field('channels.local.format').fill('Local {message}');
    await expect(use('chat')).toContainText('Local');
    await expect(use('effective').locator('button')).toHaveAttribute('title','channels.local.format');
    await page.locator('#chat [data-tip]').first().focus();
    await expect(use('tip')).toHaveText('Click to read the rules');
    await use('permissions').uncheck();
    await expect(use('effects')).toContainText('corechatx.ping.use.staff');
    await use('permissions').check();
    await use('message').fill('<img src=x onerror=alert(1)> [rules] @Nova');
    assert.equal(await page.locator('.canvas img,.canvas a,.canvas script').count(),0);
    await expect(use('chat')).toContainText('<img');
    await use('message').fill('@Nova [rules] @staff');
    await mode('diff');
    await expect(use('diff')).toContainText('Local {message}');
    await mode('visual');
    await use('advanced').click();
    await page.getByRole('button',{name:'Reset channels.local.format',exact:true}).click();
    await expect(field('channels.local.format')).toHaveValue('');
    await choose('paper/chat.yml');
    await expect(field('public-chat.format')).toHaveValue(/Sample/);
    await field('cooldowns.public.seconds').fill('-');
    await mode('text');
    await expect(use('visual')).toBeVisible();
    await expect(use('discard')).toBeVisible();
    await use('discard').click();
    await expect(field('cooldowns.public.seconds')).toHaveValue('2');
    accept = false;
    await use('reset').click();
    await expect(field('public-chat.format')).toHaveValue(/Sample/);
    accept = true;
    await use('reset').click();
    await expect(field('public-chat.format')).not.toHaveValue(/Sample/);
    await use('undo').click();
    await expect(field('public-chat.format')).toHaveValue(/Sample/);
    await mode('text');
    const broken = '# note\nname: [1, 2\n';
    await use('raw').fill(broken);
    await expect(use('problem')).toContainText('Line 2');
    await mode('visual');
    await expect(use('raw')).toHaveValue(broken);
    await choose('paper/config.yml');
    await choose('paper/chat.yml');
    await expect(use('raw')).toHaveValue(broken);
    await use('problem').click();
    assert.equal(await use('raw').evaluate(node => node.selectionStart), 7);
    await use('reset').click();
    await mode('visual');

    const fixture = '\uFEFF# comment\r\nextra:\r\n  - name: \'one\' # keep\r\n    tags: [a, "b"]\r\nnote: "<img src=x onerror=alert(2)>"';
    const local = (name, value) => ({name, mimeType:'text/plain', buffer:Buffer.from(value)});
    // The real picker handler stages copies and preserves line endings and unknown extensions.
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), use('import').click()]);
    await chooser.setFiles([local('chat (1).yml', fixture), local('velocity-config.properties','! keep\r\nupdate-check.enabled=true\r\ncustom\\ key=two')]);
    await expect(field('extra.0.name')).toHaveValue('one');
    await field('extra.0.name').fill("O'Neil");
    await page.getByRole('button',{name:'Add to extra.0.tags',exact:true}).click();
    await use('new-value').fill('false');
    await use('add').getByRole('button',{name:'Add',exact:true}).click();
    await expect(field('extra.0.tags.2')).toHaveValue('false');
    await page.getByRole('button',{name:'Remove extra.0.tags.2',exact:true}).click();
    const expected = fixture.replace("'one'", "'O''Neil'");
    assert.deepEqual(await download(page,'#download'), Buffer.from(expected));
    await mode('text');
    await use('raw').fill(expected.slice(1).replaceAll('\r\n','\n').replace('note:', 'note2:'));
    await mode('visual');
    assert.deepEqual(await download(page,'#download'), Buffer.from(expected.replace('note:', 'note2:')));
    await use('picker').setInputFiles([local('chat.yml','lost: true'),local('chat (1).yml','lost: true')]);
    await expect(use('toast')).toContainText('Two files');
    await expect(field('extra.0.name')).toHaveValue("O'Neil");
    await choose('velocity/velocity-config.properties');
    await field('update-check.enabled').uncheck();
    assert.equal((await download(page,'#download')).toString(),'! keep\r\nupdate-check.enabled=false\r\ncustom\\ key=two');
    const archive = await download(page,'#zip');
    assert.ok(archive.includes(Buffer.from(expected.replace('note:', 'note2:'))));
    if (output) await fs.writeFile(path.join(output, 'fixture-export.zip'), archive);
    assert.equal(requests.length, before, 'Editor interactions triggered HTTP');
    const storage = await page.evaluate(() => {
      try { return JSON.stringify([localStorage, sessionStorage]); } catch { return 'denied'; }
    });
    assert.doesNotMatch(storage,/O''Neil|note2|extra|custom\\ key/);
    await page.reload();
    await expect(use('welcome')).toBeVisible();
    await use('browse').click();
    await choose('paper/chat.yml');
    await expect(use('filename')).toHaveText('paper/chat.yml');
    await expect(field('public-chat.format')).not.toHaveValue(/Sample/);

    await page.goto(base + 'index.html#/docs/paper/keywords-yml');
    await page.locator('#article-body a[href="editor.html#paper/keywords.yml"]').click();
    await expect(use('filename')).toHaveText('paper/keywords.yml');
    await use('advanced').click();
    await use('add-root').click();
    await use('new-key').fill('custom');
    await use('new-type').selectOption('map');
    await use('add').getByRole('button',{name:'Add',exact:true}).click();
    await page.getByRole('button',{name:'Add to custom',exact:true}).click();
    await use('new-key').fill('role');
    await use('new-value').fill('blue');
    await use('add').getByRole('button',{name:'Add',exact:true}).click();
    await expect(field('custom.role')).toHaveValue('blue');
    await page.goto(base + 'reference.html');
    await page.locator('a[href="editor.html#velocity/velocity-config.properties"]').first().click();
    await expect(use('filename')).toHaveText('velocity/velocity-config.properties');
    await mode('text');
    await use('raw').fill('update-check.enabled=maybe\nupdate-check.interval-hours=500\n');
    await expect(use('warnings')).toBeVisible();
    await use('warnings').locator('summary').click();
    await expect(use('warning-list').locator('button')).toHaveCount(2);
    await page.goto(base + 'editor.html');
    await page.reload();
    await use('browse').click();
    for (const width of [3440,1280,1051,1024,800,790,390,360,320]) {
      await page.setViewportSize({width,height:width>1400?1000:844});
      await fits(page);
      if (width === 3440) await capture(page,'ultrawide');
      if (width === 390) {
        await capture(page,'mobile');
        await use('mobile-files').selectOption('paper/chatitems.yml');
        await fits(page);
        await mode('text');
        await fits(page);
        await capture(page,'mobile-text');
        await mode('visual');
        await use('mobile-files').selectOption('paper/chat.yml');
        await field('public-chat.enabled').uncheck();
        await expect(use('chat')).toContainText('disabled');
        await use('reset').click();
      }
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    console.log(JSON.stringify({engine, mode:base.startsWith('file:')?'offline':'WIP subpath', files:ids.length, external,errors,archive:archive.length, status:'PASS'}));
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
