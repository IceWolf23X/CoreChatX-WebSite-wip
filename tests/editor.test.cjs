/** Regression tests against the published bundle and invented fixtures only. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const context = vm.createContext({ TextEncoder, TextDecoder, Blob });
context.window = context;
for (const name of ['generated/config-files', 'editor/syntax', 'editor/model', 'editor/files', 'editor/preview']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js/' + name + '.js'), 'utf8'), context);
}
const M = context.CCX_Model, F = context.CCX_Files;
const catalog = context.COREX_CONFIG_FILES.files;
const docs = new Map(Object.entries(catalog).map(([id, file]) => [id, M.parse(file.content, file.format)]));

/** Read a specific path without flattening dotted names. */
function field(doc, ...parts) { return doc.index.get(JSON.stringify(parts)); }

/** Parse a YAML sample with real byte ranges. */
function yaml(text) { return M.parse(text, 'yaml'); }

// Every bundled scalar must be replaceable and reversible, including the six commented collection slots.
test('20 allow-listed defaults, hashes, shape and token-by-token round trips', () => {
  assert.equal(docs.size, 20);
  let count = 0;
  for (const [id, doc] of docs) {
    assert.equal(createHash('sha256').update(doc.text).digest('hex'), catalog[id].sha256);
    assert.equal(M.issues(id, doc, doc).length, 0, id);
    for (const node of doc.index.values()) {
      if (node.children) continue;
      const raw = doc.text.slice(node.start, node.end);
      const type = M.kind(doc, node, doc);
      const input = { integer: '17', decimal: '1.75', boolean: String(String(node.value) !== 'true'), string: ' # : " \\ @nova € [ok] ', null: '' }[type];
      const edited = M.change(doc, node, type, input);
      assert.equal(edited.text.slice(0, node.start), doc.text.slice(0, node.start));
      const after = edited.index.get(node.id);
      assert.equal(edited.text.slice(after.end), doc.text.slice(node.end));
      const reset = M.change(edited, after, type, String(node.value ?? ''), raw);
      if (!node.implicit) assert.equal(reset.text, doc.text, id + ' ' + node.id);
      else {
        const collection = M.change(doc, node, 'map', '');
        assert.equal(M.restore(collection, collection.index.get(node.id), doc).text, doc.text);
      }
      assert.equal(M.change(doc, node, type, String(node.value ?? ''), raw).text, doc.text);
      count++;
    }
  }
  assert.ok(count > 600);
  console.log(count + ' scalar paths checked');
});

// Quotes, Unicode, comments, line endings and extension keys survive targeted changes.
test('mixed EOL, quotes, BOM, nested block and flow structures, safe opaque keys', () => {
  const text = '\uFEFF# start\r\nextra:\n  - name: \'O\'\'Neil\' # keep\r\n    data: [1, {nested: "yes", v: [true, null]}]\r\n__proto__: "fine"\na.b: "c"\na:\n  b: 5';
  const doc = yaml(text);
  assert.equal(field(doc, 'extra', 0, 'name').value, "O'Neil");
  const child = field(doc, 'extra', 0, 'data', 1, 'v', 0);
  assert.equal(M.change(doc, child, 'boolean', 'false').text, text.replace('true', 'false'));
  assert.equal(field(doc, '__proto__').value, 'fine');
  assert.equal(field(doc, 'a.b').value, 'c');
  assert.equal(field(doc, 'a', 'b').value, 5);
  assert.equal(M.fromText(text, text.slice(1).replaceAll('\r\n', '\n').replace('fine', 'test')), text.replace('fine', 'test'));
  assert.equal(M.fromText('x: 1\r\n# keep\r\n', 'x: 2\n# keep\n'), 'x: 2\r\n# keep\r\n');
  assert.equal(M.fromText('\uFEFFx: 1\r\n', 'x: 1\n\nnew: 1\n'), '\uFEFFx: 1\r\n\r\nnew: 1\r\n');
});

// Inserting and deleting collection children must not reserialize neighboring source text.
test('edit nested collections, block comments, new lists and maps', () => {
  const source = 'root:\n  list: [ "a", "b" ] # comment\n  words:\n    - x\n# final\n';
  let doc = yaml(source);
  const added = M.append(doc, field(doc, 'root', 'list'), '', 'map', '');
  const nested = M.append(added, field(added, 'root', 'list', 2), 'a:b', 'string', 'no');
  assert.equal(field(nested, 'root', 'list', 2, 'a:b').value, 'no');
  assert.equal(M.remove(nested, field(nested, 'root', 'list', 2)).text, source);
  doc = M.append(doc, field(doc, 'root', 'words'), '', 'string', 'two');
  assert.match(doc.text, /- x\n    - "two"\n# final/);
  assert.equal(M.remove(doc, field(doc, 'root', 'words', 1)).text, source);
  assert.throws(() => M.append(doc, doc.tree, 'root', 'integer', '3'), /exists/);
  const override = yaml('extra: 1\r\nroot:\r\n    custom: "edited"\r\n# keep\r\nlast: 2');
  const reset = M.restore(override, field(override, 'root'), yaml(source));
  assert.equal(reset.text, 'extra: 1\r\n' + source.split('# final')[0].replaceAll('\n', '\r\n') + '# keep\r\nlast: 2');
  const single = yaml('a:\n  b: 2');
  assert.throws(() => M.remove(single, field(single, 'a', 'b')), /last child/);
  const blank = yaml('map: # here\n');
  assert.equal(M.change(blank, field(blank, 'map'), 'map', '').text, 'map: {} # here\n');
});

// Unsupported syntax must never turn into a silently different visual value.
test('physical line diagnostics and explicit unsupported syntax', () => {
  for (const bad of ['x: [1,', 'x: "unclosed', 'x: "a" trailing', 'x: yes', 'x: &anchor text', 'x: *alias', 'x: |', 'x: !tag a', 'x: 2026-03-01', 'x: 01', 'x: 1e8', 'x: 9007199254740993', 'x: [1,,2]', 'x: {a: 1, a: 2}', 'ok: 3', '  a: "x"', 'no colon']) {
    assert.throws(() => yaml('ok: true\n# note\n' + bad), e => e.line === 3, bad);
  }
  assert.throws(() => yaml('x: ' + '['.repeat(40) + ']'.repeat(40)), /nesting/);
  assert.throws(() => yaml('x: ' + 'a'.repeat(262145)), /256 KiB/);
  assert.throws(() => yaml('x: "\\uD800"'), /surrogate/);
  assert.throws(() => M.change(yaml('x: 1'), field(yaml('x: 1'), 'x'), 'integer', '-'), /complete/);
});

// Java property keys and values have different escaping rules and no implicit YAML typing.
test('Java properties escapes, duplicate detection, continued lines, typed settings', () => {
  const raw = '! header\r\nescaped\\ key\\:x : \\u00E8\\nline\r\nbare\r\nenabled=false\r\nport=8767';
  const doc = M.parse(raw, 'properties');
  const key = field(doc, 'escaped key:x');
  assert.equal(key.value, 'è\nline');
  const value = '  hi\\\t\n#=';
  assert.equal(M.change(doc, key, 'string', value).index.get(key.id).value, value);
  assert.ok(M.change(doc, field(doc, 'bare'), 'string', 'ok').text.includes('bare=ok\r\n'));
  const added = M.append(doc, doc.tree, 'backend.name:1', 'string', ' a');
  assert.equal(field(added, 'backend.name:1').value, ' a');
  for (const input of ['x=\\u0xf4', 'x=a\\\ny=1', 'x=a\n\\u0078=b']) assert.throws(() => M.parse(input, 'properties'));
  const id = 'generated/velocity-advancements.properties';
  const bad = M.parse('enabled=maybe\nport=65536', 'properties');
  assert.equal(M.issues(id, bad, docs.get(id)).length, 2);
  assert.equal(M.issues('paper/config.yml', yaml('deployment:\n  mode: "NO"\ndebug: "false"\nupdate-check:\n  interval-hours: 200'), docs.get('paper/config.yml')).length, 3);
  assert.ok(M.sensitive(['backend.name.token']));
  assert.ok(M.sensitive(['storage', 'mysql', 'password']));
  assert.ok(!M.sensitive(['mentions', 'token-format']));
});

// Compare line numbers as well as added and removed text.
test('diff aligns subsequent context and preserves newline-only changes', () => {
  const changes = M.diff('a\nb\nc\n', 'a\nnew\nb\nc');
  assert.equal(JSON.stringify(changes), JSON.stringify([{sign:'+',line:2,text:'new\n'},{sign:'-',line:3,text:'c\n'},{sign:'+',line:4,text:'c'}]));
});

// Force each precedence level and both independent mention controls.
test('effective template, prefix, nick, permission gates, custom ping and mention order', () => {
  const working = new Map(docs);
  const sample = { channel: 'global', group: ' VIP ', rank: 'Gold ', nickname: 'Sky', message: '@Nova [rules] @staff [item]', permissions: true };
  const show = () => context.CCX_Preview.illustrate(working, sample);
  assert.equal(show().chosen.path.at(-1), 'vip');
  assert.match(show().output, /Gold .*Sky.*Nova.*rules.*@staff.*\[item\]/);
  assert.equal(show().pinged.length, 2);
  working.set('paper/channels.yml', yaml('channels:\n  global:\n    format: "Override {message}"'));
  assert.ok(show().output.startsWith('Override '));
  working.set('paper/channels.yml', yaml('channels:\n  global:\n    format: "  "'));
  working.set('paper/config.yml', yaml('hooks:\n  luckperms: false\nnicknames:\n  prefix: "~"'));
  assert.equal(show().chosen.path.join('.'), 'public-chat.format');
  assert.match(show().output, /~Sky/);
  sample.permissions = false;
  assert.equal(show().pinged.length, 1);
  assert.equal(show().gates.length, 2);
  sample.permissions = true;
  working.set('paper/chat.yml', yaml('mentions:\n  enabled: false'));
  assert.equal(show().pinged.join(), '@staff');
  working.set('paper/channels.yml', yaml('channels:\n  global:\n    allow-mentions:\n      from-minecraft: false'));
  assert.equal(show().pinged.length, 0);
});

// File selection can never introduce arbitrary output names.
test('local copies, UTF-8 validation and allow-listed ZIP paths', async () => {
  const ids = [...docs.keys()];
  assert.equal(F.target('chat (2).yml', ids), 'paper/chat.yml');
  assert.equal(F.target('my_copy.yaml', ids, 'paper/config.yml'), 'paper/config.yml');
  assert.throws(() => F.target('state.yml', ids, 'paper/config.yml'));
  assert.throws(() => F.target('my_copy.yaml', ids, 'velocity/velocity-config.properties'));
  assert.throws(() => F.zip([['../../bad', 'bad']]));
  assert.equal(await F.read(new Blob(['\uFEFFa: 1\r\n'])), '\uFEFFa: 1\r\n');
  await assert.rejects(F.read(new Blob([Uint8Array.of(255)])));
  await assert.rejects(F.read(new Blob(['a\0b'])));
  const archive = F.zip([...docs].map(([id, doc]) => [id, doc.text]));
  const bytes = Buffer.from(await archive.arrayBuffer());
  assert.equal(bytes.readUInt32LE(0), 0x04034b50);
  assert.equal(bytes.readUInt16LE(bytes.length - 12), 20);
  assert.ok(bytes.includes('velocity/velocity-advancements.properties'));
});
