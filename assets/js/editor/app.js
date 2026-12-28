/* Offline editor controller. The catalog is immutable and all working copies live only in this page. */
(function () {
  'use strict';
  const M = window.CCX_Model, F = window.CCX_Files, P = window.CCX_Preview;
  const catalog = window.COREX_CONFIG_FILES.files;
  const ids = Object.keys(catalog);
  const files = new Map(), rows = new Map();
  let active, mode = 'visual', pending, adding, timer, importing = false, selected, styling;
  let changes = 0;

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
      file.option.textContent = row.title;
    }
    const error = pending || active.error || active.problems[0];
    const label = active.text === active.defaults.text ? 'Default' : 'Modified';
    el('undo').disabled = !active.history.length;
    el('reset').disabled = active.text === active.defaults.text;
    el('discard').hidden = !pending;
    el('state').textContent = error ? label + ' · ' + (pending ? 'Draft' : active.error ? 'Text only' : active.problems.length + ' warning(s)') :
      label + ' · ' + (active.doc.index.size - 1) + ' entries · ' + (active.doc.eol === '\n' ? 'LF' : 'CRLF') +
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
      if (id.includes(query)) {
        results.append(button(id, () => open(id)));
        count++;
      }
      for (const field of file.doc?.index.values() || []) {
        const path = field.path.join('.');
        if (!path.toLowerCase().includes(query)) continue;
        const result = button(path, () => open(id, field.id));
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
    selected = null;
    el('search').value = '';
    search();
    el('filename').textContent = active.id.replace(/^generated\//, 'velocity/');
    el('guide').href = 'index.html#/docs/' + catalog[id].article;
    view(active.doc ? (key ? 'visual' : mode) : 'text');
    if (document.activeElement !== document.body) el('filename').focus({ preventScroll: true });
    if (key) reveal(key);
    else if (window.innerWidth < 970) el('filename').scrollIntoView({ block: 'nearest' });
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
    const target = row.querySelector(':scope > summary, :scope > [data-field]') || row.querySelector('button') || row;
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

  /** Build a scalar control preserving the original field type and quote style. */
  function controlFor(node, row, reset) {
    const type = M.kind(active.doc, node, active.defaults);
    const { options, min, max } = M.rules(active.id, node.path);
    const value = String(node.value ?? '');
    const sensitive = M.sensitive(node.path);
    const choices = type === 'boolean' ? ['true', 'false'] : options;
    let control;
    if (choices) {
      control = create('select');
      for (const item of new Set([...choices, value])) control.add(new Option(item, item));
    } else if (type === 'string' && !sensitive) {
      control = create('textarea');
      control.rows = Math.min(7, Math.max(1, Math.ceil(value.length / 58), value.split('\n').length));
    } else {
      control = create('input');
      if (sensitive) control.type = 'password';
      else if (type !== 'string') control.inputMode = 'decimal';
      if (min !== undefined) control.title = 'Range ' + min + ' to ' + max;
    }
    control.value = value;
    control.spellcheck = false;
    control.autocomplete = 'off';
    control.setAttribute('aria-label', node.path.join('.'));
    control.dataset.field = node.id;
    // Show an inert example of the selected template, independent of active format precedence.
    control.onfocus = () => { selected = sensitive ? null : node.id; inspect(); };
    // Update valid drafts in place so the user's caret and selection survive each edit.
    control.oninput = () => {
      if (pending && pending.control !== control) { control.value = active.doc.index.get(node.id).value; ready(); return; }
      const current = active.doc.index.get(node.id);
      try {
        const next = M.change(active.doc, current, type, control.value);
        pending = null;
        control.removeAttribute('aria-invalid');
        commit(next.text, next, control);
        mark(row, active.doc.index.get(node.id), reset);
      } catch (error) {
        pending = { control, line: current.line, message: error.message };
        control.setAttribute('aria-invalid', 'true');
      }
      status();
    };
    return control;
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

  /** Expose source comments without adding editor metadata to exported files. */
  function help(node, row) {
    if (!node.help) return;
    const details = create('details', undefined, 'help');
    details.append(create('summary', 'Notes'), create('p', node.help));
    row.append(details);
  }

  /** Render nested mappings and lists with stable path identities and accessible line jumps. */
  function fieldView(node) {
    const name = typeof node.key === 'number' ? 'Item ' + (node.key + 1) : node.key;
    const path = node.path.join('.');
    const line = button('L' + node.line, () => go(node.line), 'Go to line ' + node.line + ' for ' + path);
    if (node.children) {
      const group = create('details', undefined, 'group');
      const heading = create('summary');
      heading.append(create('strong', name), create('small', node.type + ' · ' + node.children.length));
      group.open = !active.closed.has(node.id);
      // Store expansion in the tab only. Detached elements must not change another file's state.
      const owner = active;
      group.ontoggle = () => {
        if (!group.isConnected) return;
        if (group.open) owner.closed.delete(node.id);
        else owner.closed.add(node.id);
      };
      const tools = create('div', undefined, 'row-tools');
      tools.append(button(node.type === 'list' ? '+ Item' : '+ Key', () => add(node.id), 'Add to ' + path), line, removeButton(node));
      const reset = resetButton(node);
      if (reset) tools.insertBefore(reset, tools.lastChild);
      group.append(heading, tools);
      help(node, group);
      for (const child of node.children) group.append(fieldView(child));
      active.rendered.set(node.id, group);
      return group;
    }
    const row = create('div', undefined, 'field');
    const head = create('div', undefined, 'field-head');
    const type = M.kind(active.doc, node, active.defaults);
    const label = create('strong', name);
    label.title = path;
    head.append(label, create('small', type), line);
    const reset = resetButton(node);
    if (reset) head.append(reset);
    if (!reset || typeof node.key === 'number') head.append(removeButton(node));
    row.append(head);
    if (type === 'null') {
      row.append(button('Create map', () => initialize(node, 'map')), button('Create list', () => initialize(node, 'list')));
    } else if (type === 'string' && /[\r\n]/.test(node.value) && (node.value.includes('\r') || M.sensitive(node.path))) {
      row.append(button('Edit escaped line breaks in Text', () => go(node.line)));
    } else {
      const control = controlFor(node, row, reset);
      row.append(control);
      const format = /format|renderer|prefix|template|message|hover|nickname/.test(path) || /[<{]/.test(node.value);
      if (format && control.tagName === 'TEXTAREA') {
        head.insertBefore(button('Style', () => style(control), 'Style ' + path), line);
      }
    }
    help(node, row);
    mark(row, node, reset);
    active.rendered.set(node.id, row);
    return row;
  }

  /** Rebuild structured controls from a verified document, including the root key action. */
  function visual() {
    active.rendered = new Map();
    el('jump').replaceChildren(new Option('Jump to section', ''));
    el('fields').replaceChildren();
    for (const child of active.doc.tree.children) {
      el('jump').add(new Option(child.key, child.id));
      el('fields').append(fieldView(child));
    }
    if (!active.doc.tree.children.length) el('fields').append(create('p', 'Empty file. Add a key or paste configuration in Text.'));
    el('fold').hidden = !el('fields').querySelector('.group');
    el('fold').textContent = el('fields').querySelector('.group[open]') ? 'Collapse all' : 'Expand all';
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
    const link = button(file + '.yml · ' + path.join('.'), () => open(id, JSON.stringify(path)));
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
    const version = changes, original = active.id;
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
      for (const [id, text] of incoming) {
        active = files.get(id);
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
  function exportFiles(all) {
    if (!ready()) return;
    const entries = all ? [...files.values()] : [active];
    if (entries.some(file => !file.text.isWellFormed())) { tell('Fix unpaired Unicode characters before exporting.'); return; }
    const warnings = entries.filter(file => file.error || file.problems.length).map(file => file.id);
    if (warnings.length && !confirm('Unchecked or invalid configuration in:\n' + warnings.join('\n') + '\nDownload these drafts unchanged?')) return;
    if (all) {
      if (!confirm('Export all 20 files, including unchanged defaults and any secrets, to an unencrypted ZIP?')) return;
      F.download('CoreChatX-configs.zip', F.zip(entries.map(file => [file.id, file.text])));
    } else F.download(active.id.split('/').at(-1), new Blob([active.text], { type: 'text/plain;charset=utf-8' }));
  }

  /** Wire controls once and initialize the working set from the same catalog as the wiki. */
  function start() {
    for (const platform of ['Paper', 'Velocity']) {
      el('files').append(create('h3', platform));
      for (const id of ids.filter(key => catalog[key].platform === platform)) {
        const { format, content } = catalog[id];
        const defaults = M.parse(content, format);
        const option = new Option(id, id);
        const file = { id, format, defaults, history: [], closed: new Set(), option };
        analyze(file, content, defaults);
        files.set(id, file);
        const row = button(id.slice(id.indexOf('/') + 1), () => open(id));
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
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !el('add').open) {
        event.preventDefault();
        el('search').focus();
      }
    });
    // Browser prompts protect all modified files, even when another file is active.
    window.addEventListener('beforeunload', event => {
      if (pending || [...files.values()].some(file => file.text !== file.defaults.text)) {
        event.preventDefault();
        event.returnValue = true;
      }
    });
    const requested = location.hash.slice(1);
    open(files.has(requested) ? requested : 'paper/chat.yml');
  }
  start();
})();
