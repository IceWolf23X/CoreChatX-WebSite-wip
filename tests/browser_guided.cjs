/** Exercise both guided routes from the public landing page using only fictional settings. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const {expect}=require('playwright/test');
const site=process.argv[2]||path.resolve(__dirname,'..');
const base=/^http:\/\/127\.0\.0\.1:\d+\//.test(site)?site:pathToFileURL(path.resolve(site)+path.sep).href;
const output=process.argv[3],engine=process.argv[4]||'chromium';

/** Read the uncompressed local ZIP records without depending on the editor implementation. */
function unzip(bytes) {
  const entries=new Map();
  let pos=0;
  while (bytes.readUInt32LE(pos)===0x04034b50) {
    assert.equal(bytes.readUInt16LE(pos+8),0);
    const size=bytes.readUInt32LE(pos+18), nameSize=bytes.readUInt16LE(pos+26), extra=bytes.readUInt16LE(pos+28);
    const name=bytes.subarray(pos+30,pos+30+nameSize).toString('utf8');
    const start=pos+30+nameSize+extra;
    assert.ok(!entries.has(name));
    entries.set(name,bytes.subarray(start,start+size).toString('utf8'));
    pos=start+size;
  }
  assert.equal(bytes.readUInt32LE(pos),0x02014b50);
  return entries;
}

/** Verify both a minimal standalone setup and the proxy topology with guided group alignment. */
async function run(){
  const browser=await ({chromium,webkit})[engine].launch({headless:true});
  const errors=[],outside=[],records=[];
  try {
    const context=await browser.newContext({offline:base.startsWith('file:'),viewport:{width:1440,height:960},reducedMotion:'reduce'});
    await context.route(/^https?:/,route=>{
      const url=route.request().url();
      if(base.startsWith('http:')&&url.startsWith(base))return route.continue();
      outside.push(url);
      return route.abort();
    });
    const page=await context.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,160));});
    let accept=true;
    const confirmations=[];
    page.on('dialog',async dialog=>{
      confirmations.push(dialog.message().split('\n')[0]);
      if(accept)await dialog.accept();else await dialog.dismiss();
    });
    const byId=id=>page.locator('#'+id);
    const setting=name=>page.locator('[data-path="'+name+'"]');
    /** Take above-the-fold screenshots and check the whole layout at the requested width. */
    async function shot(name,width,height){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{window.scrollTo(0,0);if(document.activeElement!==document.body)document.activeElement.blur();});
      await page.mouse.move(1,1);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
      if(output)await page.screenshot({path:path.join(output,name+'.png')});
    }
    /** Save only explicitly downloaded fixture archives in the test evidence directory. */
    async function saveZip(label,expectedName){
      const [download]=await Promise.all([page.waitForEvent('download'),byId('bundle').click()]);
      if (expectedName) assert.equal(download.suggestedFilename(),expectedName);
      const data=await fs.readFile(await download.path());
      if(output)await fs.writeFile(path.join(output,label+'.zip'),data);
      return unzip(data);
    }
    await page.goto(base+'index.html');
    await page.getByRole('link',{name:'Config editor',exact:true}).click();
    await expect(byId('welcome')).toBeVisible();
    const defaults=await page.evaluate(()=>Object.fromEntries(Object.entries(COREX_CONFIG_FILES.files).map(([id,f])=>[id.replace(/^generated\//,'velocity/'),f.content])));
    await shot('welcome',1440,960);
    await shot('welcome-mobile',390,844);
    await byId('scratch').focus();await page.keyboard.press('Enter');
    await shot('setup-choice',1440,960);
    await byId('single').click();
    await expect(page.getByRole('combobox',{name:'How do players connect?'})).toHaveValue('STANDALONE');
    await expect(byId('advanced')).toHaveAttribute('aria-pressed','false');
    await expect(page.locator('#fields .technical:visible')).toHaveCount(0);
    await shot('paper-desktop',1440,960);await shot('paper-mobile',390,844);
    await expect(setting('deployment.mode')).toBeInViewport();
    await byId('theme').click();
    await shot('paper-dark',1440,960);
    await byId('theme').click();
    await byId('review').click();
    const plain=await saveZip('standalone-defaults');
    assert.equal(plain.size,15);
    for(const [id,text] of plain){assert.ok(id.startsWith('paper/'));assert.equal(text,defaults[id]);}
    await byId('return').click();
    await page.getByRole('textbox',{name:'Server name on the network',exact:true}).fill('lobby');
    await byId('next').click();
    await page.getByRole('textbox',{name:'Default chat line',exact:true}).fill('<gold>{player_nickname}</gold> | {message}');
    await expect(byId('chat')).toContainText('Sky |');
    await byId('previous').click();
    await expect(setting('deployment.server-id')).toHaveValue('lobby');
    await byId('next').click();
    await expect(setting('public-chat.format')).toHaveValue(/gold/);
    await byId('next').click();await byId('previous').click();
    await shot('chat-desktop',1440,960);
    // Keep an edit while returning to the topology page and resuming the same setup.
    await byId('previous').click();await byId('previous').click();await byId('single').click();
    await expect(setting('deployment.server-id')).toHaveValue('lobby');
    for(let i=0;i<15;i++){
      await expect(byId('step-label')).toHaveText('File '+(i+1)+' of 15');
      records.push('single '+await byId('filename').textContent());
      await byId('next').click();
    }
    await expect(byId('summary')).toBeVisible();
    const standalone=await saveZip('standalone-custom');
    assert.equal(standalone.size,15);
    assert.deepEqual([...standalone.keys()].filter(id=>defaults[id]!==standalone.get(id)).sort(),['paper/chat.yml','paper/config.yml']);
    assert.equal(standalone.get('paper/config.yml'),defaults['paper/config.yml'].replace('server-id: "paper-1"','server-id: "lobby"'));
    await byId('home').click();await byId('scratch').click();
    accept=false;
    await byId('network').click();
    await expect(byId('topology')).toBeVisible();
    assert.match(confirmations.at(-1),/Start over/);
    accept=true;
    await byId('network').click();
    await expect(setting('deployment.mode')).toHaveValue('PROXY');
    await expect(setting('deployment.network-features-allowed')).toBeChecked();
    await shot('velocity-desktop',1440,960);
    await shot('velocity-mobile',390,844);
    await byId('review').click();
    const initial=await saveZip('network-defaults');
    assert.equal(initial.size,20);
    const setup=defaults['paper/config.yml'].replace('mode: "STANDALONE"','mode: "PROXY"')
      .replace('network-features-allowed: false','network-features-allowed: true');
    for(const [id,text] of initial)assert.equal(text,id==='paper/config.yml'?setup:defaults[id],id);
    await byId('return').click();
    await setting('deployment.server-id').fill('survival-a');
    await setting('deployment.network-channel').fill('corechatx:survival');
    await expect(byId('context')).toContainText('Match the Paper network group');
    let scalars=0,nodes=0;
    for(let i=0;i<20;i++){
      await expect(byId('step-label')).toHaveText('File '+(i+1)+' of 20');
      const id=await byId('filename').textContent();
      records.push('network '+id);
      await expect(byId('visual')).toBeVisible();
      const coverage=await page.locator('#fields').evaluate(fields=>{
        const nodes=[...fields.querySelectorAll('[data-guide]')];
        const rows=nodes.filter(n=>n.classList.contains('field'));
        const bad=nodes.filter(n=>n.dataset.guide==='extension'||!n.querySelector(':scope > .explanation p')?.innerText.trim()||!n.querySelector(':scope > .explanation')?.getClientRects().length);
        const unbound=rows.filter(n=>!n.querySelector('.control [data-field][aria-label][aria-describedby], .control button'));
        return {total:nodes.length,rows:rows.length,bad:bad.length,unbound:unbound.length,overflow:document.documentElement.scrollWidth>innerWidth+1};
      });
      assert.equal(coverage.bad,0,id);assert.equal(coverage.unbound,0,id);assert.equal(coverage.overflow,false,id);
      scalars+=coverage.rows;nodes+=coverage.total;
      if(id==='paper/chat.yml'){
        const toggle=page.getByRole('switch',{name:'Recognize player names'});
        await toggle.focus();await page.keyboard.press('Space');await expect(toggle).not.toBeChecked();
        await byId('modes').getByText('Text',{exact:true}).click();
        assert.match(await byId('raw').inputValue(),/mentions:\s+enabled: false/);
        await byId('modes').getByText('Visual',{exact:true}).click();
        await expect(toggle).not.toBeChecked();
      }
      if(id==='paper/telegram.yml'){
        const master=setting('telegram.enabled');
        await expect(master).not.toBeChecked();
        await byId('fields').getByRole('button',{name:'Add reminder',exact:true}).click();
        await expect(master).not.toBeChecked();
        await byId('review').click();
        await expect(byId('review-notes')).toContainText('Telegram needs private bot setup');
        await byId('return').click();
        await byId('fields').getByRole('button',{name:'Remove reminder',exact:true}).click();
        await byId('advanced').click();await expect(master).toBeEnabled();await byId('advanced').click();
      }
      if(id==='velocity/velocity-config.properties'){
        await byId('context').getByRole('button',{name:'Use the Paper group here'}).click();
        await expect(setting('network-channel')).toHaveValue('corechatx:survival');
        await expect(byId('context')).not.toContainText('Match the Paper network group');
      }
      await byId('next').click();
    }
    assert.equal(nodes,904);assert.equal(scalars,694);
    assert.equal(new Set(records).size,35);
    await expect(byId('summary')).toBeVisible();
    await expect(byId('summary-info')).toContainText('3 of 20');
    await shot('review-mobile',390,844);
    await shot('review',1440,960);
    const final=await saveZip('network-custom');
    assert.equal(final.size,20);
    for(const [id,text] of final) {
      let expected=initial.get(id);
      if(id==='paper/config.yml')expected=expected.replace('server-id: "paper-1"','server-id: "survival-a"').replace('network-channel: "corechatx:main"','network-channel: "corechatx:survival"');
      if(id==='velocity/velocity-config.properties')expected=expected.replace('\nnetwork-channel=corechatx:main','\nnetwork-channel=corechatx:survival');
      if(id==='paper/chat.yml')expected=expected.replace('mentions:\n  enabled: true','mentions:\n  enabled: false');
      assert.equal(text,expected,id);
    }
    // Repeat the workflow with two groups. Each ZIP must preserve the shared proxy and contain one backend.
    await byId('file-summary').getByRole('button',{name:'Changes in paper/config.yml'}).click();
    await expect(byId('diff')).toContainText('survival-a');
    await byId('modes').getByText('Visual',{exact:true}).click();
    await page.setViewportSize({width:390,height:850});
    await byId('mobile-files').selectOption('paper/config.yml');
    await setting('deployment.server-id').fill('survival');
    await byId('mobile-files').selectOption('velocity/velocity-config.properties');
    await byId('modes').getByText('Text',{exact:true}).click();
    const groups='\nnetwork-channel=corechatx:main,corechatx:survival\nbackend-groups.lobby=corechatx:main\nbackend-groups.survival=corechatx:survival';
    const proxyText=defaults['velocity/velocity-config.properties'].replace('\nnetwork-channel=corechatx:main',groups);
    await byId('raw').fill(proxyText);
    await byId('modes').getByText('Visual',{exact:true}).click();
    await expect(page.locator('[data-guide=mapping]')).toHaveCount(2);
    await expect(page.getByRole('textbox',{name:'Network group for survival'})).toHaveValue('corechatx:survival');
    await expect(page.locator('[data-guide=mapping] .explanation').first()).toContainText('registered in Velocity');
    await expect(byId('context')).not.toContainText('mapping differs');
    await setting('backend-groups.survival').fill('corechatx:main');
    await expect(byId('context')).toContainText('mapping differs');
    await setting('backend-groups.survival').fill('corechatx:survival');
    await byId('review').click();
    const targets=byId('network-review');
    await expect(targets).toContainText('Paper · survival');
    await expect(targets).toContainText('Network group · corechatx:survival');
    await expect(targets).toContainText('plugins/CoreChatX/');
    await expect(targets).toContainText('plugins/corechatx/');
    await expect(targets).toContainText('one Paper backend at a time');
    await shot('survival-mobile',390,850);
    const survival=await saveZip('survival','CoreChatX-Paper-survival-Velocity.zip');
    await byId('another-backend').click();
    await expect(setting('deployment.server-id')).toBeFocused();
    await expect(setting('deployment.server-id')).toHaveValue('survival');
    await setting('deployment.server-id').fill('lobby');
    await setting('deployment.network-channel').fill('corechatx:main');
    await expect(byId('destination')).toContainText('Paper · lobby');
    await byId('review').click();
    await expect(targets).toContainText('Paper · lobby');
    await expect(targets).toContainText('Network group · corechatx:main');
    await shot('lobby-desktop',1440,960);
    const lobby=await saveZip('lobby','CoreChatX-Paper-lobby-Velocity.zip');
    assert.equal(survival.size,20);
    assert.equal(lobby.size,20);
    assert.equal(survival.get('velocity/velocity-config.properties'),proxyText);
    assert.equal(lobby.get('velocity/velocity-config.properties'),proxyText);
    assert.equal(survival.get('paper/config.yml'),setup.replace('server-id: "paper-1"','server-id: "survival"').replace('network-channel: "corechatx:main"','network-channel: "corechatx:survival"'));
    assert.equal(lobby.get('paper/config.yml'),setup.replace('server-id: "paper-1"','server-id: "lobby"'));
    for (const [id,text] of survival) if (id!=='paper/config.yml') assert.equal(lobby.get(id),text,id);

    // Check an explicit override in both views, the single download and the archive without a bot or token.
    await byId('return').click();
    await page.setViewportSize({width:390,height:850});
    await byId('mobile-files').selectOption('paper/telegram.yml');
    const master=setting('telegram.enabled');
    const notice=master.locator('xpath=ancestor::div[contains(@class,"field")][1]').locator('.finish-later');
    await expect(notice).toContainText('Off in this file and in the ZIP');
    await byId('advanced').click();await master.check();await byId('advanced').click();
    await expect(master).toBeChecked();
    await expect(notice).toBeVisible();
    await expect(notice).toContainText('On in this file and in the ZIP');
    await expect(notice).not.toContainText('stays off');
    await shot('activation-on',390,850);
    await byId('review').click();
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download paper/telegram.yml',exact:true}).click()]);
    assert.equal(download.suggestedFilename(),'telegram.yml');
    const enabled=defaults['paper/telegram.yml'].replace('  enabled: false','  enabled: true');
    assert.equal(await fs.readFile(await download.path(),'utf8'),enabled);
    const manual=await saveZip('manual-activation','CoreChatX-Paper-lobby-Velocity.zip');
    assert.equal(manual.get('paper/telegram.yml'),enabled);
    await byId('return').click();
    await byId('modes').getByText('Text',{exact:true}).click();
    await expect(byId('raw')).toHaveValue(enabled);
    await byId('raw').fill(defaults['paper/telegram.yml']);
    await byId('modes').getByText('Visual',{exact:true}).click();
    await expect(notice).toContainText('Off in this file and in the ZIP');
    await expect(master).not.toBeChecked();
    await byId('undo').click();
    await expect(notice).toContainText('On in this file and in the ZIP');
    await byId('reset').click();
    await expect(notice).toContainText('Off in this file and in the ZIP');
    // Java properties activation uses string booleans. Invalid drafts must not be reported as off.
    await byId('mobile-files').selectOption('generated/velocity-advancements.properties');
    await byId('modes').getByText('Text',{exact:true}).click();
    await byId('raw').fill('enabled=TRUE\nport=8767\nbackend.lobby.group=corechatx:main\n');
    await byId('modes').getByText('Visual',{exact:true}).click();
    await expect(page.locator('.finish-later')).toContainText('On in this file and in the ZIP');
    await expect(page.locator('[data-guide=mapping]')).toContainText('backend-groups.lobby');
    await byId('modes').getByText('Text',{exact:true}).click();
    await byId('raw').fill('enabled=maybe\nport=8767\n');
    await byId('modes').getByText('Visual',{exact:true}).click();
    // A malformed boolean uses a text input until the view is reopened. Check the note immediately.
    const correction=setting('enabled');
    const activationNote=page.locator('.finish-later');
    const invalid='enabled=maybe\nport=8767\n';
    const corrected='enabled=true\nport=8767\n';
    await expect(activationNote).toContainText('Unrecognized activation value');
    await correction.fill('true');
    await expect(correction).toBeFocused();
    await expect(correction).toHaveValue('true');
    await expect(byId('problem')).toBeHidden();
    await expect(activationNote).toContainText('On in this file and in the ZIP');
    const [fixedFile]=await Promise.all([page.waitForEvent('download'),byId('download').click()]);
    assert.equal(await fs.readFile(await fixedFile.path(),'utf8'),corrected);
    await byId('review').click();
    const fixedZip=await saveZip('corrected-activation','CoreChatX-Paper-lobby-Velocity.zip');
    assert.equal(fixedZip.get('velocity/velocity-advancements.properties'),corrected);
    await byId('return').click();
    await expect(correction).toBeChecked();
    await byId('undo').click();
    await expect(correction).toHaveValue('maybe');
    await expect(activationNote).toContainText('Unrecognized activation value');

    // Keep the text control mounted across valid and invalid intermediate input, including false.
    await correction.fill('false');
    await expect(correction).toBeFocused();
    await expect(correction).toBeEnabled();
    await expect(activationNote).toContainText('Off in this file and in the ZIP');
    await expect(byId('fields').getByRole('button',{name:'Add reminder',exact:true})).toBeVisible();
    await correction.fill('true');
    await expect(activationNote).toContainText('On in this file and in the ZIP');
    await correction.fill('maybe');
    await expect(correction).toBeFocused();
    await expect(correction).toHaveAttribute('aria-invalid','true');
    await expect(activationNote).toContainText('Unrecognized activation value');
    await expect(byId('discard')).toBeVisible();
    await byId('discard').click();
    await expect(activationNote).toContainText('On in this file and in the ZIP');
    await byId('modes').getByText('Text',{exact:true}).click();
    await expect(byId('raw')).toHaveValue(corrected);
    await byId('raw').fill(invalid);
    await byId('modes').getByText('Visual',{exact:true}).click();
    await expect(activationNote).toContainText('Unrecognized activation value');
    await correction.fill('true');
    await correction.fill('false');
    await expect(correction).toBeFocused();
    await expect(activationNote).toContainText('Off in this file and in the ZIP');
    await byId('modes').getByText('Text',{exact:true}).click();
    await expect(byId('raw')).toHaveValue('enabled=false\nport=8767\n');
    await byId('modes').getByText('Visual',{exact:true}).click();
    await byId('reset').click();
    await expect(activationNote).toContainText('Off in this file and in the ZIP');
    await expect(correction).not.toBeChecked();
    await byId('modes').getByText('Text',{exact:true}).click();
    await expect(byId('raw')).toHaveValue(defaults['velocity/velocity-advancements.properties']);
    await byId('modes').getByText('Visual',{exact:true}).click();
    await byId('review').click();
    await byId('file-summary').getByRole('button',{name:'Changes in paper/config.yml'}).click();
    await expect(byId('diff')).toContainText('lobby');
    await byId('home').click();
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),byId('bring').click()]);
    await chooser.setFiles([{name:'config.yml',mimeType:'text/plain',buffer:Buffer.from('deployment:\n  mode: "STANDALONE"\ncustom-setting: "hello" # keep\n')}]);
    await expect(setting('custom-setting')).toHaveValue('hello');
    await expect(page.locator('[data-guide=extension] .explanation').first()).toContainText('no default');
    await byId('home').click();await byId('scratch').click();
    accept=false;await byId('single').click();accept=true;
    await byId('start-back').click();await byId('resume').click();
    await expect(setting('custom-setting')).toHaveValue('hello');
    assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
    if(output)await fs.writeFile(path.join(output,'steps.json'),JSON.stringify(records,null,2));
    console.log(JSON.stringify({status:'PASS',engine,setupFiles:records.length,nodes,scalars,archives:8,booleanCorrection:true,backendCycle:true,activationParity:true,external:outside,errors}));
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
