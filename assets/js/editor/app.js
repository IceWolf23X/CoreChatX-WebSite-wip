/* Offline editor controller. The catalog is immutable and all working copies live only in this page. */
(function () {
  'use strict';
  const M = window.CCX_Model, F = window.CCX_Files, P = window.CCX_Preview;
  const catalog = window.COREX_CONFIG_FILES.files;
  const ids = Object.keys(catalog);
  const files = new Map(), rows = new Map();
  let active, mode = 'visual', pending, adding, timer, importing = false, selected, styling;
  let changes = 0, guided = null, returningToSetup = false;
  const G = window.CCX_Guide, visited = new Set();

  /** Return the file order and export scope for this session. Keep edited proxy files accessible. */
  function itinerary() {
    const order = Object.keys(G.files);
    if (guided !== 'single') return order;
    return order.filter(id => id.startsWith('paper/') || files.get(id).text !== files.get(id).defaults.text);
  }

  /** Move between the entry screen, setup choice and editor without unloading the working copies. */
  function screen(id) {
    for (const page of ['welcome','topology','workspace']) el(page).hidden = page !== id;
    el('home').hidden = id !== 'workspace';
    el('resume').hidden = !active;
    el('start-back').textContent=returningToSetup?'← Back to editing':'← Back to start';
    if (id !== 'workspace' && document.activeElement !== document.body) el(id).querySelector('h1').focus({ preventScroll:true });
    window.scrollTo(0,0);
  }

  /** Start from verified defaults only after the user explicitly accepts replacing existing work. */
  function begin(topology) {
    if (!ready()) return;
    if (returningToSetup && active && guided && topology === guided) { open(active.id); return; }
    const dirty = [...files.values()].filter(file => file.imported || file.history.length || file.deferred.size || file.text !== file.defaults.text);
    if (dirty.length && !confirm('Start over? This replaces every working copy and its undo history, including ' +
      dirty.length + ' imported or changed file(s). Download anything you need first.')) return;
    guided = topology;
    visited.clear();
    active = null;
    for (const file of files.values()) {
      file.imported = false;
      file.deferred.clear();
      file.history = [];
      file.last = null;
      file.closed.clear();
      let doc = file.defaults;
      if (guided === 'network' && file.id === 'paper/config.yml') {
        // Only these two existing settings differ in the documented single-group network example.
        for (const [key,type,value] of [['mode','string','PROXY'],['network-features-allowed','boolean','true']]) {
          doc = M.change(doc, doc.index.get(JSON.stringify(['deployment',key])), type, value);
        }
      }
      analyze(file,doc.text,doc);
    }
    changes++;
    mode = 'visual';
    setAdvanced(false);
    open('paper/config.yml');
  }

  /** Show the advanced layer without rebuilding controls, replacing drafts or losing the caret. */
  function setAdvanced(on) {
    el('advanced').setAttribute('aria-pressed',String(on));
    el('visual').classList.toggle('expert',on);
    el('add-root').hidden = !on;
    el('expert-note').hidden = !on;
    for (const control of el('fields').querySelectorAll('.plan-service input[type=checkbox]')) control.disabled = !on;
  }

  /** Guide navigation keeps each file in memory and never resets an edited step when skipped. */
  function travel(delta) {
    if (!ready()) return;
    const steps = itinerary();
    const index = steps.indexOf(active.id);
    if (index + delta < 0) { returningToSetup = true; screen('topology'); return; }
    if (index + delta >= steps.length) { review(); return; }
    mode = 'visual';
    open(steps[index + delta]);
  }

  /** Keep checklist, mobile selector and sticky navigation in the same order as the working set. */
  function progress() {
    const steps = itinerary();
    const n = steps.indexOf(active.id);
    const count = steps.filter(id => visited.has(id)).length;
    el('session-name').textContent = guided === 'network' ? 'Velocity network' : guided ? 'Standalone Paper' : 'Configuration editor';
    el('progress-label').textContent = !el('summary').hidden ? 'Review changed files and anything left to finish.' :
      guided ? count + ' of ' + steps.length + ' visited · Next keeps your current settings' : 'Choose a file, edit its settings, then review and download.';
    el('progress').hidden = !guided;
    el('progress').max = steps.length;
    el('progress').value = count;
    el('journey').hidden = !guided || !el('summary').hidden;
    el('step-label').textContent = 'File ' + (n + 1) + ' of ' + steps.length;
    el('previous').textContent = n === 0 ? '← Setup' : '← Back';
    el('next').textContent = n < steps.length - 1 ? 'Next file →' : 'Review →';
    el('next').title = n < steps.length - 1 ? 'Continue to '+G.files[steps[n+1]][0]+' with the current values' : 'Review all files';
    el('zip').hidden = !!guided;
    el('review').hidden = !el('summary').hidden;
    el('download').hidden = !el('summary').hidden;
    el('velocity-label').hidden = !steps.some(id => catalog[id].platform === 'Velocity');
    for (const [id,row] of rows) {
      row.hidden = !steps.includes(id);
      files.get(id).option.hidden = row.hidden;
      row.classList.toggle('visited',!!guided && visited.has(id));
    }
  }

  /** Read an exact path without evaluating templates, commands or imported object properties. */
  function setting(id,...path) {
    return files.get(id).doc?.index.get(JSON.stringify(path))?.value;
  }

  /** Derive the archive label only from the current Paper identity, never from a path or credential. */
  function networkExport() {
    const network = guided ? guided==='network' : setting('paper/config.yml','deployment','mode')==='PROXY';
    if (!network) return null;
    const value=setting('paper/config.yml','deployment','server-id');
    const group=setting('paper/config.yml','deployment','network-channel');
    const server=typeof value==='string' && value.trim() ? value.trim() : '';
    const slug=/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(server) ? server : 'check-name';
    return {
      server:server || 'Name missing',
      group:typeof group==='string' && group.trim() ? group.trim() : 'Group missing',
      archive:'CoreChatX-Paper-'+slug+'-Velocity.zip',
      fallback:slug!==server
    };
  }

  /** Tell the operator which file set is shared and how to save a second backend without resetting this session. */
  function networkReview(info) {
    const panel=el('network-review');
    panel.replaceChildren();
    panel.hidden=!info;
    if (!info) return;
    const targets=create('div',undefined,'network-targets');
    const backend=create('div');
    backend.append(create('h3','Paper · '+info.server),create('p','Network group · '+info.group),
      create('p','Copy the contents of paper/ to plugins/CoreChatX/ on this backend only.'));
    const proxy=create('div');
    proxy.append(create('h3','Velocity · shared proxy'),create('p','One configuration for the network'),
      create('p','Copy the contents of velocity/ to plugins/corechatx/ on the proxy once. Use the final reviewed copy.'));
    targets.append(backend,proxy);
    panel.append(targets,create('p','ZIP · '+info.archive,'archive-name'));
    if (info.fallback) panel.append(create('p','Check the server name. The ZIP uses a fallback filename. Save each download under a distinct name.','warn'));
    const steps=create('ol');
    for (const step of [
      'Download this ZIP first and verify that it was saved. This tab edits one Paper backend at a time and does not keep separate backend profiles.',
      'Choose “Edit next backend” to reuse the current settings. Change the server name to the next registered Velocity backend and set its assigned network group. Review any backend-specific settings.',
      'Keep the shared Velocity files in this tab. In Network setup, check every backend mapping when using multiple groups. Advancement sync also requires explicit mappings.',
      'Review and download a separate ZIP for each backend. Keep the earlier ZIPs. If you need a previous copy, extract it and import its Paper files only.'
    ]) steps.append(create('li',step));
    const another=button('Edit next backend',()=>{
      mode='visual';
      open('paper/config.yml',JSON.stringify(['deployment','server-id']));
    });
    another.id='another-backend';
    another.title='Return to the current Paper settings without changing any values';
    panel.append(create('h3','Configuring another backend?'),steps,another);
  }

  /** Check only the current backend against explicit Velocity mapping rows, without inferring the network inventory. */
  function mappingReminder(server,group,groups) {
    const id='velocity/velocity-config.properties';
    const doc=files.get(id).doc;
    if (!doc || typeof server!=='string' || !server.trim()) return '';
    const key='backend-groups.'+server.trim().toLowerCase();
    const pins=doc.tree.children.filter(row=>row.key.toLowerCase()===key);
    const sync=setting('paper/config.yml','advancement-sync','enabled')===true ||
      String(setting('generated/velocity-advancements.properties','enabled')).toLowerCase()==='true';
    if (pins.length>1) return 'Multiple mappings match this backend. Check the registered name and keep one unambiguous group mapping.';
    if (pins.length===1 && pins[0].value.trim()!==group) return 'The current backend mapping differs from the Paper network group. Review both before using these files.';
    if (!pins.length && (groups.length>1 || sync)) return 'The current Paper backend needs an explicit mapping. In Network setup use Advanced → + Key or Text to add backend-groups.<server> with the matching Paper group.';
    return '';
  }

  /** Explain remaining setup work independently of the actual activation value. */
  function activation(id,key) {
    if (!guided) return '';
    if (['paper/discord.yml','velocity/velocity-discord.yml'].includes(id) &&
        ['discord.enabled','discord.console.enabled','account-linking.enabled'].includes(key) && !setting(id,'discord','bot-token')) {
      return 'Discord needs private bot setup. Verify the bot credential, destinations and access on the server before use.';
    }
    if (id==='paper/telegram.yml' && key==='telegram.enabled' && !setting(id,'telegram','bot-token')) {
      return 'Telegram needs private bot setup. Verify the bot credential and routes on Paper before use.';
    }
    if ((id==='paper/config.yml' && key==='advancement-sync.enabled') || (id==='generated/velocity-advancements.properties' && key==='enabled')) {
      return 'Advancement sync needs matching backend credentials and group assignments. Verify both sides privately before use.';
    }
    return '';
  }

  /** Describe the parsed export value, including explicit overrides and invalid property drafts. */
  function activationText(node,task) {
    const value=String(node.value).toLowerCase();
    if (value==='true') return 'On in this file and in the ZIP. '+task+' This editor does not verify connectivity.';
    if (value==='false') return 'Off in this file and in the ZIP. '+task+' Use Advanced to edit activation directly.';
    return 'Unrecognized activation value. Check the original text before exporting this draft.';
  }

  /** Highlight dependencies without changing unrelated files or inferring that credentials work. */
  function reminders() {
    const notes = [];
    const paper = 'paper/config.yml', velocity = 'velocity/velocity-config.properties';
    const proxy = setting(paper,'deployment','mode') === 'PROXY';
    const transport = setting(paper,'deployment','network-features-allowed');
    const group = setting(paper,'deployment','network-channel');
    const server = setting(paper,'deployment','server-id');
    const groups = String(setting(velocity,'network-channel') ?? '').split(',').map(value => value.trim());
    if (guided && (guided === 'network') !== proxy) notes.push([paper,'The server mode differs from the selected setup. Check the mode before using this bundle.']);
    if (guided && !setting(paper,'deployment','mode')) notes.push([paper,'The deployment mode is missing or unreadable. Check Server setup before use.']);
    if (proxy) {
      if (!transport) notes.push([paper,'Paper is in proxy mode with network communication off. Shared messages and data will not travel.']);
      if (!String(server ?? '').trim()) notes.push([paper,'Enter the backend name registered on Velocity.']);
      if (!group || !groups.includes(group)) notes.push([velocity,'Match the Paper network group to a group listed on Velocity.']);
      const warning=mappingReminder(server,group,groups);
      if (warning) notes.push([velocity,warning]);
      if (groups.length > 1) notes.push([velocity,'Check all participating servers in Network setup. Each backend-groups.<server> value must match a listed group and that server’s Paper network group.']);
    }
    for (const id of itinerary()) {
      for (const [key,message] of files.get(id).deferred) {
        if (String(setting(id,...key.split('.')))==='false') notes.push([id,message+' Still off in this file.']);
      }
      if (setting(id,'storage','backend') === 'MYSQL') notes.push([id,'MySQL selected. Verify the final JDBC driver, TLS, backups and any data migration before use. This editor cannot test a connection.']);
      if (setting(id,'discord','enabled')===true || setting(id,'discord','console','enabled')===true || setting(id,'account-linking','enabled')===true) {
        notes.push([id,'Discord features selected. Check the owning platform, bot credentials, restricted access and channel routes privately on the server.']);
      }
      if (setting(id,'telegram','enabled')===true) notes.push([id,'Telegram selected. Complete the private bot and route setup on Paper.']);
      if (setting(id,'advancement-sync','enabled')===true || (id.startsWith('generated/') && String(setting(id,'enabled')).toLowerCase() === 'true')) {
        notes.push([id,'Verify the advancement service on both platforms, backend group assignments and matching credential references.']);
      }
    }
    return notes;
  }

  /** Explain the next action in context. No imported value is echoed into guidance. */
  function context() {
    const box = el('context');
    box.replaceChildren();
    const id = active.id;
    if (id === 'paper/config.yml' && guided === 'network' && setting(id,'deployment','mode') === 'PROXY') {
      el('file-purpose').textContent='Use one copy per Paper backend. Match its server name and network group to Velocity.';
    }
    if (id === 'paper/config.yml' && setting(id,'deployment','mode') !== 'PROXY') el('file-purpose').textContent=G.files[id][1];
    if (id==='paper/config.yml' && guided==='single' && setting(id,'deployment','mode')==='PROXY') {
      // Changing mode by hand may require proxy files. Keep the existing Paper draft intact.
      box.append(button('Include Velocity files in this setup',()=>{
        if (!ready()) return;
        guided='network';
        status();
      }));
    }
    if (id === 'velocity/velocity-config.properties') {
      box.append(create('p','This file goes on the proxy. Use the same group as the Paper server in Server setup.'));
      const group = setting('paper/config.yml','deployment','network-channel');
      const current = setting(id,'network-channel');
      if (guided==='network' && typeof group==='string' && group.trim() && typeof current==='string' &&
          group!==current && !current.includes(',') && !group.includes(',')) {
        // Copy only the one named group and keep it undoable. Never rewrite a list of group mappings.
        box.append(button('Use the Paper group here',()=>{
          if (!ready() || !confirm('Replace the single Velocity group with the Paper group? Check all other backends before use.')) return;
          const original=active.doc;
          const target=original.index.get('["network-channel"]');
          try { rewrite(()=>M.change(original,target,'string',group),target.id); }
          catch (error) { tell(error.message); }
        }));
      }
    }
    if (id === 'paper/storage.yml' && guided === 'network') box.append(create('p','This file stays on the backend. Set shared player storage later in Network storage.'));
    for (const [file,note] of reminders()) {
      if (file === id || (id === 'paper/config.yml' && file === 'velocity/velocity-config.properties')) box.append(create('p',note,'warn'));
    }
    box.hidden = !box.childElementCount;
  }

  /** Show the exact export set and differences without exposing any sensitive values. */
  function review() {
    if (!ready()) return;
    const steps = itinerary();
    el('layout').hidden = true;
    el('summary').hidden = false;
    progress();
    const changed = steps.filter(id => files.get(id).text !== files.get(id).defaults.text);
    const untouched = steps.filter(id => !visited.has(id)).length;
    el('summary-info').textContent = changed.length + ' of ' + steps.length + ' files differ from the defaults. ' +
      (untouched ? untouched+' not visited. ' : '') + 'The ZIP includes unchanged files too. Back up your server and install only the files you intend to change.';
    const notes = el('review-notes');
    notes.replaceChildren(create('p','WIP preview. Wait for the final 2026.3.7 JARs and verify compatibility before deployment. No connections have been tested.'));
    const network=networkExport();
    networkReview(network);
    if (network) notes.append(create('p','This download contains one backend and the shared proxy settings. Save each backend before editing the next.'));
    if (guided === 'single') notes.append(create('p','The paper folder maps to plugins/CoreChatX/ on your standalone server. Keep locales/en_us.yml inside its locales folder.'));
    for (const [id,note] of reminders()) {
      const destination=steps.includes(id) ? id : 'paper/config.yml';
      notes.append(button(note+' Review →',() => open(destination),'Review '+G.files[destination][0]+'. '+note));
    }
    const list = el('file-summary');
    list.replaceChildren();
    let platform;
    for (const id of steps) {
      const file = files.get(id);
      if (catalog[id].platform !== platform) {
        platform = catalog[id].platform;
        const target=network && (platform==='Paper'?'Paper · '+network.server:'Velocity · shared proxy');
        list.append(create('h3',target || platform));
      }
      const row = create('div',undefined,'review-row');
      const name = button(G.files[id][0],() => { mode='visual'; open(id); });
      name.append(create('small',id.split('/').at(-1)));
      if (changed.includes(id) && file.doc) {
        const labels = new Set();
        for (const base of file.defaults.index.values()) {
          if (base.children) continue;
          const node = file.doc.index.get(base.id);
          if (!node || base.type !== node.type || base.value !== node.value) labels.add(G.describe(id,base,file.defaults).title);
        }
        const sample = [...labels].slice(0,3).join(' · ');
        name.append(create('small',sample ? sample+(labels.size>3?' + more':'') : 'Custom keys or source text changed','review-detail'));
      }
      const issue = file.error || file.problems.length;
      const diff = changed.includes(id) ? M.diff(file.defaults.text,file.text) : [];
      const added = diff.filter(line => line.sign === '+').length;
      const text = diff.length ? '+'+added+' / −'+(diff.length-added)+' lines' : 'Default';
      row.append(name,create('span',issue ? 'Check file' : text,issue?'warn':'muted'));
      if (diff.length) row.append(button('Changes',() => { mode='diff'; open(id); },'Changes in '+id));
      row.append(button('Text',() => { mode='text'; open(id); },'View text of '+id));
      row.append(button('Download',() => exportFiles(false,file),'Download '+id));
      list.append(row);
    }
    el('bundle').textContent=network ? 'Download ZIP · '+network.server+' + Velocity' : 'Download ZIP · '+steps.length+' files';
    el('summary-title').focus({preventScroll:true});
    window.scrollTo(0,0);
  }



  /** Select only fixed UI ids, never user-controlled selectors. */
  function el(id) { return document.getElementById(id); }

  /** Render untrusted labels and data with text nodes exclusively. */
  function create(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  /** Create a keyboard-operable action with an optional accessible label. */
  function button(text, action, label) {
    const node = create('button', text, 'subtle');
    node.type = 'button';
    node.onclick = action;
    if (label) { node.title = label; node.setAttribute('aria-label', label); }
    return node;
  }

  /** Announce file operations without echoing sensitive values. */
  function tell(message) {
    clearTimeout(timer);
    el('toast').textContent = message;
    el('toast').classList.add('visible');
    timer = setTimeout(() => el('toast').classList.remove('visible'), 4500);
  }

  /** Retain the exact source even if the visual parser cannot consume it. */
  function analyze(file, text, parsed) {
    file.text = text;
    file.error = null;
    file.problems = [];
    try {
      file.doc = parsed || M.parse(text, file.format);
      file.problems = M.issues(file.id, file.doc, file.defaults);
    } catch (error) {
      file.doc = null;
      file.error = error;
    }
  }

  /** Preserve a bounded, per-file undo history. Coalesce only contiguous input in one control. */
  function commit(text, parsed, input) {
    if (text === active.text) return;
    if (!input || input !== active.last || Date.now() - active.when > 1200) {
      active.history.push(active.text);
      if (active.history.length > 12) active.history.shift();
    }
    active.last = input;
    active.when = Date.now();
    changes++;
    analyze(active, text, parsed);
    status();
    preview();
  }

  /** An incomplete numeric draft stays visible until explicitly resolved or discarded. */
  function ready() {
    if (pending) {
      pending.control.focus();
      tell('Finish or discard the highlighted draft first.');
      return false;
    }
    return !importing;
  }

  /** Keep selection, dirty indicators and validation in sync across all views. */
  function status() {
    for (const [id, file] of files) {
      const row = rows.get(id);
      const changed = file.text !== file.defaults.text;
      const invalid = !!file.error || !!file.problems.length;
      row.setAttribute('aria-current', String(file === active));
      row.classList.toggle('changed', changed);
      row.classList.toggle('invalid', invalid);
      row.title = id + (changed ? ' · Modified' : '') + (invalid ? ' · Review' : '');
      file.option.textContent = G.files[id][0]+' · '+row.title;
    }
    const error = pending || active.error || active.problems[0];
    const label = active.text === active.defaults.text ? 'Default' : 'Modified';
    el('advanced').hidden = mode !== 'visual';
    el('undo').disabled = !active.history.length;
    el('reset').disabled = active.text === active.defaults.text && !active.deferred.size;
    el('discard').hidden = !pending;
    el('state').textContent = error ? label + ' · ' + (pending ? 'Draft' : active.error ? 'Text only' : active.problems.length + ' warning(s)') :
      label + (mode==='visual' ? '' : ' · '+(active.doc.index.size - 1)+' entries · '+(active.doc.eol === '\n' ? 'LF' : 'CRLF')) +
      (active.id.startsWith('generated/') ? ' · Runtime template' : '');
    el('problem').hidden = !error;
    if (error) el('problem').textContent = 'Line ' + (error.line || 1) + ' · ' + error.message;
    el('state').classList.toggle('warn', !!error);
    el('warnings').hidden = active.problems.length < 2;
    el('warning-list').replaceChildren();
    if (active.problems.length > 1) {
      for (const issue of active.problems.slice(0, 100)) {
        el('warning-list').append(button('Line ' + issue.line + ' · ' + issue.message, () => go(issue.line)));
      }
      if (active.problems.length > 100) el('warning-list').append(create('p', 'Only the first 100 warnings are shown.'));
    }
    el('mobile-files').value = active.id;
    progress();
    context();
    const network=networkExport();
    const destination=el('destination');
    destination.hidden=!network;
    if (network) destination.textContent=catalog[active.id].platform==='Paper' ?
      'Paper · '+network.server+' → plugins/CoreChatX/'+active.id.slice(6) :
      'Shared Velocity proxy → plugins/corechatx/'+active.id.split('/').at(-1);
  }

  /** Resolve names and key paths across all open files without searching secret values. */
  function search() {
    const query = el('search').value.toLowerCase().trim();
    const results = el('results');
    results.replaceChildren();
    results.hidden = !query;
    el('files').hidden = !!query;
    if (!query) return;
    let count = 0;
    for (const [id, file] of files) {
      if (!itinerary().includes(id)) continue;
      if (id.includes(query) || G.files[id][0].toLowerCase().includes(query)) {
        results.append(button(G.files[id][0]+' · '+id, () => open(id)));
        count++;
      }
      for (const field of file.doc?.index.values() || []) {
        const path = field.path.join('.');
        if (!field.path.length) continue;
        const guide=G.describe(id,field,file.defaults);
        if (![path,guide.title,guide.description].some(text=>text.toLowerCase().includes(query))) continue;
        const result = button(guide.title, () => open(id, field.id));
        result.append(create('small', id.split('/').at(-1) + ' · ' + field.line));
        results.append(result);
        if (++count >= 80) { results.append(create('p', 'Refine your search to see more.')); return; }
      }
    }
    if (!count) results.append(create('p', 'No matching file or key.'));
  }

  /** Switch the active file without replacing its source, including text-only drafts. */
  function open(id, key) {
    if (!ready()) { el('mobile-files').value = active.id; return; }
    active = files.get(id);
    el('layout').hidden = false;
    el('summary').hidden = true;
    screen('workspace');
    visited.add(id);
    el('file-heading').textContent=G.files[id][0];
    el('file-purpose').textContent=G.files[id][1];
    el('apply-note').textContent=G.applyNote(id);
    selected = null;
    el('search').value = '';
    search();
    el('filename').textContent = active.id.replace(/^generated\//, 'velocity/');
    el('guide').href = 'index.html#/docs/' + catalog[id].article;
    view(active.doc ? (key ? 'visual' : mode) : 'text');
    el('file-heading').focus({ preventScroll:true });
    if (key) reveal(key);
    else {
      window.scrollTo(0,0);
      const nav=el('files').parentElement;
      const row=rows.get(id);
      if (row.offsetTop < nav.scrollTop || row.offsetTop+row.offsetHeight > nav.scrollTop+nav.clientHeight) nav.scrollTop = row.offsetTop-80;
    }
  }

  /** Select an actual physical line in the normalized textarea. */
  function go(line) {
    if (!ready()) return;
    if (mode !== 'text') view('text');
    const raw = el('raw'), lines = raw.value.split('\n');
    const n = Math.min(lines.length, Math.max(1, Math.trunc(Number(line)) || 1));
    const offset = n === 1 ? 0 : lines.slice(0, n - 1).join('\n').length + 1;
    raw.focus();
    raw.setSelectionRange(offset, offset + lines[n - 1].length);
    raw.scrollTop = Math.max(0, (n - 2) * parseFloat(getComputedStyle(raw).lineHeight));
    raw.scrollLeft = 0;
    position();
  }

  /** Update the gutter and line status without reassigning the textarea during typing. */
  function position() {
    const raw = el('raw'), parts = raw.value.slice(0, raw.selectionStart).split('\n');
    el('position').textContent = 'Ln ' + parts.length + ', Col ' + (parts.at(-1).length + 1);
    el('numbers').scrollTop = raw.scrollTop;
  }

  /** Draw physical line numbers alongside the raw, unwrapped source. */
  function gutter() {
    const count = el('raw').value.split('\n').length;
    el('numbers').textContent = Array.from({ length: Math.min(count, 10000) }, (_, i) => i + 1).join('\n');
    el('line').max = count;
    position();
  }

  /** Display line changes, including invisible newline and BOM differences. */
  function diff() {
    const wrap = el('diff');
    wrap.replaceChildren();
    const lines = M.diff(active.defaults.text, active.text);
    if (!lines.length) { wrap.append(create('p', 'This file matches the bundled default.')); return; }
    wrap.append(create('p', '− Default  /  + Working copy. Sensitive text may be visible.'));
    for (const line of lines.slice(0, 1000)) {
      const text = line.text.replace(/^\uFEFF/, '[BOM]').replace(/\r\n$/, ' ␍\n').replace(/\n$/, '');
      const label = line.sign + ' ' + line.line + '   ' + text + (line.text.endsWith('\n') ? '' : ' [no newline]');
      const item = line.sign === '+' ? button(label, () => go(line.line)) : create('pre', label);
      item.className = line.sign === '+' ? 'plus' : 'minus';
      wrap.append(item);
    }
    if (lines.length > 1000) wrap.append(create('p', 'Showing the first 1,000 changes. See Text for the complete file.'));
  }

  /** Recreate only the requested mode from the same authoritative working copy. */
  function view(next) {
    if (!ready()) return;
    if (next === 'visual' && !active.doc) { tell('Resolve the line error in Text to use Visual.'); next = 'text'; }
    mode = next;
    active.last = null;
    for (const tab of el('modes').children) {
      el(tab.dataset.mode).hidden = tab.dataset.mode !== mode;
      tab.setAttribute('aria-pressed', String(tab.dataset.mode === mode));
    }
    if (mode === 'visual') visual();
    if (mode === 'text') {
      el('raw').value = active.text.replace(/^\uFEFF/, '');
      el('raw').setSelectionRange(0, 0);
      el('raw').scrollTop = 0;
      el('raw').scrollLeft = 0;
      gutter();
    }
    if (mode === 'diff') diff();
    status();
    preview();
  }

  /** Expand the target's ancestors before moving keyboard focus to a field or section. */
  function reveal(id) {
    const row = active.rendered?.get(id);
    if (!row) return;
    for (let node = row; node; node = node.parentElement) if (node.tagName === 'DETAILS') node.open = true;
    const target = row.querySelector(':scope > summary, [data-field]') || row.querySelector('.control button, .explanation button, :scope > button') || row;
    target.focus({ preventScroll: true });
    row.scrollIntoView({ block: 'center' });
  }

  /** Apply structural operations atomically and retain expansion for existing sections. */
  function rewrite(action, focus) {
    if (!ready()) return;
    const parsed = action();
    commit(parsed.text, parsed);
    view('visual');
    if (focus) reveal(focus);
  }

  /** Derive reset availability from token bytes including quoting, not lossy value comparisons. */
  function mark(row, field, reset) {
    const base = active.defaults.index.get(field.id);
    const changed = !base || base.children || active.doc.text.slice(field.start, field.end) !== active.defaults.text.slice(base.start, base.end);
    row.classList.toggle('modified', !!changed);
    if (reset) reset.disabled = !changed;
  }

  /** Display the exact supplied default separately from user edits, never a secret or imported comment. */
  function defaultText(node, guide) {
    const base=active.defaults.index.get(node.id);
    if (!base) return guide.source==='mapping' ? 'Backend mapping · no bundled default' : 'Custom entry · no bundled default';
    if (base.children) return base.children.length ? '' : 'Default · empty';
    if (M.sensitive(node.path)) return base.value ? 'Default · environment reference' : 'Default · blank';
    const value=String(base.value ?? '');
    const option=guide.options && Object.hasOwn(guide.options,value) && guide.options[value];
    const type=M.kind(active.defaults,base,active.defaults);
    const shown=option ? option[0] : type==='boolean' ? (value==='true'?'On':'Off') :
      base.type==='null' ? 'not configured' : value==='' ? 'blank' : value;
    return 'Default · '+shown;
  }

  /** Decorate a user-facing control with its accessible label and contextual explanation. */
  function labelControl(control,node,guide,description) {
    control.setAttribute('aria-label',guide.title);
    control.setAttribute('aria-describedby',description.id);
    control.dataset.field=node.id;
    control.dataset.path=node.path.join('.');
    control.onfocus=()=>{ selected=M.sensitive(node.path)?null:node.id; inspect(); };
  }

  /** Build a visual scalar, retaining the exact values understood by the source model. */
  function controlFor(node,row,reset,guide,description) {
    const type=M.kind(active.doc,node,active.defaults);
    const {min,max}=M.rules(active.id,node.path);
    const value=String(node.value ?? '');
    const sensitive=M.sensitive(node.path);
    const choices=type==='string' ? guide.options : null;
    const toggle=type==='boolean' && /^(true|false)$/i.test(value);
    const slot=create('div',undefined,'control');
    let control, state;
    if (toggle) {
      control=create('input');
      control.type='checkbox';
      control.setAttribute('role','switch');
      control.checked=value.toLowerCase()==='true';
      state=create('span',control.checked?'On':'Off');
      const wrap=create('label',undefined,'toggle');
      wrap.append(control,state);
      slot.append(wrap);
      row.classList.add('boolean');
    } else if (choices) {
      control=create('select');
      for (const [key,[label]] of Object.entries(choices)) control.add(new Option(label,key));
      if (!Object.hasOwn(choices,value)) control.add(new Option('Custom value · '+value,value));
      control.value=value;
      state=create('p',Object.hasOwn(choices,value)?choices[value][1]:'Check this imported value in Text.','choice-help');
      slot.append(control,state);
    } else {
      control=create(type==='string' && !sensitive?'textarea':'input');
      if (sensitive) control.type='password';
      else if (type==='string') control.rows=Math.min(7,Math.max(1,Math.ceil(value.length/58),value.split('\n').length));
      else if (type==='decimal' || type==='integer') control.inputMode='decimal';
      control.value=value;
      slot.append(control);
      const key=guide.key;
      if (guide.source!=='extension' && (type==='integer' || type==='decimal')) {
        const unit=key.endsWith('-ms')?'ms':key.endsWith('-seconds')||key.endsWith('.seconds')?'seconds':
          key.endsWith('-minutes')?'minutes':key.endsWith('-hours')?'hours':key.endsWith('-bytes')?'bytes':
          key.endsWith('-ticks')||key==='ticks-per-character'?'ticks':key.endsWith('.radius')?'blocks':'';
        const hints=[unit,min===undefined?'':min+'–'+max].filter(Boolean);
        slot.classList.add('number');
        if (hints.length) slot.append(create('span',hints.join(' · '),'muted'));
      }
    }
    control.spellcheck=false;
    control.autocomplete='off';
    labelControl(control,node,guide,description);
    if (state && choices) {
      state.id=description.id+'-choice';
      control.setAttribute('aria-describedby',description.id+' '+state.id);
    }
    // A boolean typo is edited as text. Keep that input mounted so a correction preserves focus.
    const note=description.querySelector('.finish-later');
    // Validate before committing. A second field must not displace an incomplete draft.
    control.oninput=()=>{
      const current=active.doc.index.get(node.id);
      if (pending && pending.control!==control) {
        if (toggle) control.checked=String(current.value).toLowerCase()==='true';
        else control.value=current.value;
        ready();
        return;
      }
      const input=toggle?String(control.checked):control.value;
      try {
        const next=M.change(active.doc,current,type,input);
        pending=null;
        control.removeAttribute('aria-invalid');
        active.deferred.delete(guide.key);
        commit(next.text,next,control);
        const updated=active.doc.index.get(node.id);
        if (toggle) state.textContent=control.checked?'On':'Off';
        if (note) {
          note.textContent=activationText(updated,activation(active.id,guide.key));
          const off=String(updated.value).toLowerCase()==='false';
          row.classList.toggle('plan-service',off);
          if (toggle) control.disabled=off && !el('visual').classList.contains('expert');
          description.querySelector('.plan-action').textContent='Add reminder';
        }
        if (choices) state.textContent=Object.hasOwn(choices,input)?choices[input][1]:'Check this imported value in Text.';
        mark(row,updated,reset);
      } catch (error) {
        pending={control,line:current.line,message:error.message};
        control.setAttribute('aria-invalid','true');
        if (note) {
          note.textContent='Unrecognized activation value. Correct or discard this draft before exporting.';
          row.classList.remove('plan-service');
        }
      }
      status();
    };
    return slot;
  }

  /** Remove one subtree with its inline comments only after explicit confirmation. */
  function removeButton(node) {
    return button('Remove', () => {
      if (!ready() || !confirm('Remove ' + node.path.join('.') + ' and its contents, including any inline comments?')) return;
      try { rewrite(() => M.remove(active.doc, active.doc.index.get(node.id)), JSON.stringify(node.path.slice(0, -1))); }
      catch (error) { tell(error.message); }
    }, 'Remove ' + node.path.join('.'));
  }

  /** Confirm the exact reset scope before restoring one default entry. */
  function resetButton(node) {
    const base = active.defaults.index.get(node.id);
    if (!base) return null;
    return button('Reset', () => {
      const detail = node.children || base.children || base.implicit ? ' This replaces the whole entry, including custom keys and comments inside it.' : '';
      if (!ready() || !confirm('Reset ' + node.path.join('.') + ' to the bundled value?' + detail)) return;
      try { rewrite(() => M.restore(active.doc, active.doc.index.get(node.id), active.defaults), node.id); }
      catch (error) { tell(error.message); }
    }, 'Reset ' + node.path.join('.'));
  }

  /** Offer a structured collection for template slots left intentionally empty by the plugin. */
  function initialize(node, type) {
    const current = active.doc.index.get(node.id);
    try {
      rewrite(() => M.change(active.doc, current, type, ''), node.id);
    } catch (error) { tell(error.message); }
  }

  /** Put all source-oriented actions behind the single Advanced disclosure. */
  function advancedTools(node, reset) {
    const path=node.path.join('.');
    const tools=create('div',undefined,'row-tools technical');
    tools.append(create('code',path+' · '+M.kind(active.doc,node,active.defaults)));
    if (node.children) tools.append(button(node.type==='list'?'+ Item':'+ Key',()=>add(node.id),'Add to '+path));
    tools.append(button('Line '+node.line,()=>go(node.line),'Go to line '+node.line+' for '+path));
    if (reset) tools.append(reset);
    if (node.children || !reset || typeof node.key==='number') tools.append(removeButton(node));
    if (node.help) {
      const details=create('details',undefined,'help');
      details.append(create('summary','Source notes'),create('p',node.help));
      tools.append(details);
    }
    return tools;
  }

  /** Keep each practical explanation visible next to the setting and link extensions to their own source. */
  function explain(node,guide) {
    const description=create('div',undefined,'explanation');
    description.id='explain-'+active.rendered.size;
    description.append(create('p',guide.description));
    const label=defaultText(node,guide);
    if (label) {
      const value=create('span',label,'default-value');
      if (label.length>65) value.classList.add('long-default');
      description.append(value);
    }
    if (guide.lifecycle) description.append(create('span',guide.lifecycle,'lifecycle'));
    const task=guide.source==='extension'?'':activation(active.id,guide.key);
    if (task && M.kind(active.doc,node,active.defaults)==='boolean') {
      const key=guide.key;
      const note=create('p',activationText(node,task),'finish-later');
      note.setAttribute('aria-live','polite');
      description.append(note);
      // Record an explicit reminder separately from the configuration value and never export it.
      const action=button(active.deferred.has(key)?'Remove reminder':'Add reminder',()=>{
        if (!ready()) return;
        if (active.deferred.has(key)) active.deferred.delete(key);
        else active.deferred.set(key,task);
        action.textContent=active.deferred.has(key)?'Remove reminder':'Add reminder';
        status();
      });
      action.classList.add('plan-action');
      description.append(action);
    }
    if (guide.source==='extension') description.append(button('View '+guide.key+' on line '+node.line,()=>go(node.line)));
    if (guide.tokens?.length && !node.children && label.length>65) {
      description.append(create('span','Placeholders · '+guide.tokens.join(' '),'tokens'));
    }
    return description;
  }

  /** Present editable settings with useful names while preserving exact source identities. */
  function fieldView(node) {
    const guide=G.describe(active.id,node,active.defaults);
    const row=create(node.children?'details':'div',undefined,node.children?'group':'field');
    row.dataset.guide=guide.source;
    row.dataset.node=node.id;
    active.rendered.set(node.id,row);
    const description=explain(node,guide);
    const reset=resetButton(node);
    const tools=advancedTools(node,reset);
    if (node.children) {
      const heading=create('summary');
      heading.append(create('strong',guide.title));
      row.open=!active.closed.has(node.id);
      const owner=active;
      // Remember section choices only while their document is still mounted.
      row.ontoggle=()=>{
        if (!row.isConnected) return;
        if (row.open) owner.closed.delete(node.id);
        else owner.closed.add(node.id);
        el('fold').textContent=el('fields').querySelector('.group[open]')?'Collapse all':'Expand all';
      };
      row.append(heading,description,tools);
      for (const child of node.children) row.append(fieldView(child));
      return row;
    }
    const head=create('div',undefined,'field-head');
    const label=create('label',guide.title);
    head.append(label);
    row.append(head,description);
    const type=M.kind(active.doc,node,active.defaults);
    if (type==='null') {
      const actions=create('div',undefined,'control');
      if (guide.source==='extension') {
        actions.append(button('Create map',()=>initialize(node,'map')),button('Create list',()=>initialize(node,'list')));
      } else {
        const structure=node.key==='entries'?'list':'map';
        actions.append(button('Create '+structure,()=>initialize(node,structure)));
      }
      row.append(actions);
    } else if (type==='string' && (node.value.includes('\r') || (M.sensitive(node.path) && node.value.includes('\n')))) {
      row.append(button('Edit escaped line breaks in Text',()=>go(node.line)));
    } else {
      const slot=controlFor(node,row,reset,guide,description);
      const control=slot.querySelector('[data-field]');
      control.id='field-'+active.rendered.size;
      label.htmlFor=control.id;
      if (type==='boolean' && String(node.value).toLowerCase()==='false' && description.querySelector('.plan-action')) {
        row.classList.add('plan-service');
        control.disabled=!el('visual').classList.contains('expert');
      }
      row.append(slot);
      const format=/format|renderer|prefix|template|message|hover|nickname/.test(guide.key) || /[<{]/.test(node.value);
      if (format && control.tagName==='TEXTAREA') head.append(button('Style',()=>style(control),'Style '+guide.key));
    }
    row.append(tools);
    mark(row,node,reset);
    return row;
  }

  /** Use explanatory titles for section navigation without changing file order. */
  function visual() {
    active.rendered=new Map();
    el('jump').replaceChildren(new Option('Jump to setting',''));
    el('fields').replaceChildren();
    for (const child of active.doc.tree.children) el('fields').append(fieldView(child));
    // Include nested groups such as Discord routes, so users can skip unrelated sections.
    for (const node of active.doc.index.values()) {
      if (!node.path.length || (node.path.length>1 && !node.children)) continue;
      const guide=G.describe(active.id,node,active.defaults);
      const parent=active.doc.index.get(JSON.stringify(node.path.slice(0,-1)));
      const prefix=node.path.length>1 ? G.describe(active.id,parent,active.defaults).title+' / ' : '';
      el('jump').add(new Option(prefix+guide.title,node.id));
    }
    if (!active.doc.tree.children.length) el('fields').append(create('p','Empty file. Use Advanced to add a key, or paste your configuration in Text.'));
    el('fold').hidden=!el('fields').querySelector('.group');
    el('fold').textContent=el('fields').querySelector('.group[open]')?'Collapse all':'Expand all';
  }

  /** Capture the actual selection, so styling need not rewrite any neighboring text. */
  function style(control) {
    if (!ready()) return;
    const start = control.selectionStart, end = control.selectionEnd;
    styling = { control, start, end };
    el('fragment').value = control.value.slice(start, end);
    decorate();
    el('style').showModal();
  }

  /** Construct a small set of explicit tags and render the insertion as inert text. */
  function decorate() {
    const kind = el('decoration').value;
    const from = el('from').value;
    el('first-color').hidden = !['gradient', 'color'].includes(kind);
    el('last-color').hidden = kind !== 'gradient';
    el('hint-wrap').hidden = kind !== 'hover';
    const hint = el('hint').value;
    const invalid = kind === 'hover' && /['\\<>]/.test(hint);
    el('hint').setCustomValidity(invalid ? 'Use plain hover text without quotes, backslashes or angle brackets.' : '');
    let open = kind, close = kind;
    if (kind === 'color') open = close = from;
    if (kind === 'gradient') open += ':' + from + ':' + el('to').value;
    if (kind === 'hover') open += ":show_text:'" + hint + "'";
    const result = '<' + open + '>' + el('fragment').value + '</' + close + '>';
    el('swatch').replaceChildren();
    P.mini(el('swatch'), result);
    return result;
  }

  /** Offer a typed child in a native modal and keep errors inside it. */
  function add(id) {
    if (!ready()) return;
    adding = active.doc.index.get(id);
    el('add-title').textContent = 'Add to ' + (adding.path.join('.') || 'file');
    el('key-wrap').hidden = adding.type === 'list';
    el('new-key').value = '';
    el('new-type').value = 'string';
    el('new-type').disabled = active.format === 'properties';
    el('new-value').value = '';
    el('value-wrap').hidden = false;
    el('add-error').textContent = '';
    el('add').showModal();
  }

  /** Rebuild sample choices only when the corresponding configuration actually changes. */
  function choices(id, keys, initial) {
    const select = el(id);
    if (select.dataset.options === JSON.stringify(keys)) return;
    const previous = select.dataset.options ? select.value : initial;
    select.replaceChildren();
    for (const key of keys) select.add(new Option(key || 'No LuckPerms', key));
    if (keys.includes(previous)) select.value = previous;
    select.dataset.options = JSON.stringify(keys);
  }

  /** Show a standalone MiniMessage rendering for format-like string fields only. */
  function inspect() {
    const field = active.doc?.index.get(selected);
    const show = field && !M.sensitive(field.path) && typeof field.value === 'string' && /[<{&§]/.test(field.value);
    el('inspect').hidden = !show;
    el('formatted').replaceChildren();
    if (show) P.mini(el('formatted'), field.value);
  }

  /** Derive a preview from the current drafts only, never from a stale parse or a network call. */
  function preview() {
    inspect();
    const docs = new Map();
    for (const name of ['chat', 'config', 'channels', 'keywords', 'pings', 'chatitems', 'chatbubbles']) {
      const file = files.get('paper/' + name + '.yml');
      if (!file.doc) {
        el('chat').textContent = 'Preview paused. Check ' + name + '.yml in Text.';
        el('bubble').hidden = true;
        el('effects').textContent = '';
        el('effective').replaceChildren();
        el('tip').hidden = true;
        return;
      }
      docs.set(file.id, file.doc);
    }
    const channels = docs.get('paper/channels.yml').index.get('["channels"]');
    const groups = docs.get('paper/chat.yml').index.get('["public-chat","group-formats"]');
    choices('channel', channels?.type === 'map' && channels.children.length ? channels.children.map(child => child.key) : ['global'], 'global');
    choices('group', ['', ...(groups?.type === 'map' ? groups.children.map(child => child.key) : [])], '');
    const sample = { permissions: el('permissions').checked };
    for (const key of ['channel', 'group', 'nickname', 'rank', 'message']) sample[key] = el(key).value;
    const result = P.illustrate(docs, sample);
    el('chat').replaceChildren();
    el('bubble').replaceChildren();
    el('tip').hidden = true;
    el('bubble').hidden = !result.bubble || !result.chat;
    if (result.chat) {
      P.mini(el('chat'), result.output);
      P.mini(el('bubble'), result.bubble);
    } else el('chat').textContent = 'Public chat or this channel is disabled.';
    const { file, path } = result.chosen;
    const id = 'paper/' + file + '.yml';
    const resolved = docs.get(id).index.get(JSON.stringify(path));
    const label = resolved ? G.describe(id,resolved,files.get(id).defaults).title : 'Fallback chat line';
    const link = button(label+' · '+file+'.yml', () => open(id, JSON.stringify(path)));
    link.title = path.join('.');
    el('effective').replaceChildren(create('span', 'Effective format'), link);
    const notes = [];
    if (result.pinged.length && result.chat) notes.push('Matched ' + result.pinged.join(', ') + ' · ' + (result.delivery.join(' + ') || 'alerts off'));
    if (result.gates.length && result.chat) notes.push('Requires ' + result.gates.join(', '));
    el('effects').textContent = notes.join('. ');
  }

  /** Stage every import before a single confirmation, rejecting collisions and asynchronous overwrites. */
  async function importFiles(input) {
    const picked = [...input.files];
    input.value = '';
    if (!picked.length || !ready()) return;
    if (picked.length > ids.length) { tell('Choose up to 20 files.'); return; }
    const version = changes, original = active?.id;
    const incoming = new Map();
    importing = true;
    try {
      for (const file of picked) {
        const id = F.target(file.name, ids, picked.length === 1 ? original : null);
        if (incoming.has(id)) throw Error('Two files target ' + id + '. Nothing imported.');
        incoming.set(id, await F.read(file));
      }
      if (changes !== version || pending) throw Error('The editor changed during import. Nothing replaced.');
      const targets = [...incoming.keys()];
      if (!confirm('Replace these working copies with the selected local files?\n\n' + targets.join('\n') + '\n\nNo upload. Sensitive values will be present in Text and downloads.')) return;
      if (guided==='single' && targets.some(id=>catalog[id].platform==='Velocity')) guided=null;
      for (const [id, text] of incoming) {
        active = files.get(id);
        active.imported=true;
        active.deferred.clear();
        active.closed.clear();
        commit(text);
      }
      importing = false;
      mode = 'visual';
      open(targets[0]);
      tell('Imported ' + targets.length + ' file(s) in this tab.');
    } catch (error) { tell(error.message); }
    finally { importing = false; }
  }

  /** Require explicit acknowledgement before exporting invalid drafts or a complete archive. */
  function exportFiles(all, single=active) {
    if (!ready()) return;
    const entries = all ? itinerary().map(id=>files.get(id)) : [single];
    if (entries.some(file => !file.text.isWellFormed())) { tell('Fix unpaired Unicode characters before exporting.'); return; }
    const warnings = entries.filter(file => file.error || file.problems.length).map(file => file.id);
    if (warnings.length && !confirm('Unchecked or invalid configuration in:\n' + warnings.join('\n') + '\nDownload these drafts unchanged?')) return;
    if (all) {
      const notes=reminders().map(([,note])=>note);
      if (notes.length && !confirm('This draft needs review before use.\n\n'+notes.join('\n')+'\n\nDownload the draft anyway?')) return;
      const network=networkExport();
      const label=network ? 'Paper backend '+network.server+' and the shared Velocity proxy.\n'+network.archive+'\n\n' : '';
      if (!confirm(label+'Export all '+entries.length+' files, including unchanged defaults and any secrets, to an unencrypted ZIP?')) return;
      F.download(network?.archive || 'CoreChatX-configs.zip', F.zip(entries.map(file => [file.id, file.text])));
    } else F.download(single.id.split('/').at(-1), new Blob([single.text], { type: 'text/plain;charset=utf-8' }));
  }

  /** Wire the entry choices, checklist and review into the same editor session. */
  function startJourney() {
    el('home').onclick=()=>{ if (ready()) screen('welcome'); };
    el('start-back').onclick=()=>returningToSetup ? open(active.id) : screen('welcome');
    el('scratch').onclick=()=>{ returningToSetup=false; screen('topology'); };
    el('single').onclick=()=>begin('single');
    el('network').onclick=()=>begin('network');
    el('bring').onclick=()=>el('picker').click();
    el('browse').onclick=()=>begin(null);
    el('resume').onclick=()=>open(active.id);
    el('review').onclick=review;
    el('return').onclick=()=>open(active.id);
    el('previous').onclick=()=>travel(-1);
    el('next').onclick=()=>travel(1);
    el('bundle').onclick=()=>exportFiles(true);
    el('advanced').onclick=()=>{ if (ready()) setAdvanced(el('advanced').getAttribute('aria-pressed')!=='true'); };
    setAdvanced(false);
  }

  /** Initialize one working set shared by direct links, imports and both guided paths. */
  function start() {
    for (const platform of ['Paper', 'Velocity']) {
      const heading = create('h3',platform);
      if (platform==='Velocity') heading.id='velocity-label';
      el('files').append(heading);
      for (const id of Object.keys(G.files).filter(key => catalog[key].platform === platform)) {
        const { format, content } = catalog[id];
        const defaults = M.parse(content, format);
        const option = new Option(id, id);
        const file = { id, format, defaults, history: [], closed: new Set(), deferred: new Map(), option };
        analyze(file, content, defaults);
        files.set(id, file);
        const row = button(G.files[id][0], () => open(id));
        row.append(create('small',id.slice(id.indexOf('/')+1)));
        rows.set(id, row);
        el('files').append(row);
        el('mobile-files').add(option);
      }
    }
    el('theme').onclick = () => window.COREX_APPLY_THEME(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    el('search').oninput = search;
    el('mobile-files').onchange = event => open(event.target.value);
    el('jump').onchange = event => { if (ready()) reveal(event.target.value); event.target.value = ''; };
    el('fold').onclick = () => {
      if (!ready()) return;
      const expand = !el('fields').querySelector('.group[open]');
      for (const group of el('fields').querySelectorAll('.group')) group.open = expand;
      el('fold').textContent = expand ? 'Collapse all' : 'Expand all';
    };
    for (const tab of el('modes').children) tab.onclick = () => view(tab.dataset.mode);
    el('raw').oninput = event => {
      commit(M.fromText(active.text, event.target.value), null, event.target);
      gutter();
    };
    el('raw').onscroll = el('raw').onkeyup = el('raw').onclick = position;
    el('go').onclick = () => go(el('line').value);
    el('line').onkeydown = event => { if (event.key === 'Enter') go(event.target.value); };
    el('problem').onclick = () => go((active.error || active.problems[0])?.line);
    el('discard').onclick = () => { pending = null; view(mode); };
    el('reset').onclick = () => {
      if (!ready() || !confirm('Replace all edits, comments and extra keys in ' + active.id + ' with its default?')) return;
      active.deferred.clear();
      commit(active.defaults.text, active.defaults);
      view(mode);
    };
    el('undo').onclick = () => {
      if (!ready() || !active.history.length) return;
      changes++;
      analyze(active, active.history.pop());
      view(mode);
    };
    el('add-root').onclick = () => add('[]');
    el('style').oninput = decorate;
    el('cancel-style').onclick = () => el('style').close();
    // Use the ordinary field transaction for styled edits, including validation and undo.
    el('style').querySelector('form').onsubmit = event => {
      event.preventDefault();
      const { control, start, end } = styling;
      const token = decorate();
      el('style').close();
      control.focus();
      control.setRangeText(token, start, end, 'select');
      control.dispatchEvent(new Event('input'));
    };
    el('cancel').onclick = () => el('add').close();
    el('new-type').onchange = event => {
      el('value-wrap').hidden = ['list', 'map', 'null'].includes(event.target.value);
      el('new-value').placeholder = event.target.value === 'boolean' ? 'true or false' : '';
    };
    el('add').querySelector('form').onsubmit = event => {
      event.preventDefault();
      try {
        const key = el('new-key').value;
        const id = JSON.stringify([...adding.path, adding.type === 'list' ? adding.children.length : key]);
        rewrite(() => M.append(active.doc, adding, key, el('new-type').value, el('new-value').value));
        el('add').close();
        reveal(id);
      } catch (error) { el('add-error').textContent = error.message; }
    };
    el('import').onclick = () => { if (ready()) el('picker').click(); };
    el('picker').onchange = event => importFiles(event.target);
    el('download').onclick = () => exportFiles(false);
    el('zip').onclick = () => exportFiles(true);
    for (const input of document.querySelectorAll('.sample input, .sample select, .sample textarea')) input.oninput = preview;
    // Show hover text as literal content for both mouse and keyboard interaction.
    for (const type of ['mouseover', 'focusin', 'mouseout', 'focusout']) el('preview').addEventListener(type, event => {
      const target = event.target.closest('[data-tip]');
      if (!target) return;
      el('tip').textContent = target.dataset.tip;
      el('tip').hidden = type.endsWith('out');
    });
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !el('workspace').hidden && !el('layout').hidden && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        el('search').focus();
      }
    });
    // Browser prompts protect all modified files, even when another file is active.
    window.addEventListener('beforeunload', event => {
      if (pending || [...files.values()].some(file => file.deferred.size || file.text !== file.defaults.text)) {
        event.preventDefault();
        event.returnValue = true;
      }
    });
    const requested = location.hash.slice(1);
    startJourney();
    if (files.has(requested)) open(requested);
    else screen('welcome');
  }
  start();
})();
