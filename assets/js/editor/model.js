/* Text is authoritative. Every visual write reparses and verifies the requested change. */
(function (root) {
  'use strict';
  const { parse, fail, number, special } = root.CCX_Syntax;
  const pathId = JSON.stringify;

  /** Match complete sensitive key segments, including proxy backend credentials. */
  function sensitive(path) {
    return path.some(part => /(?:^|[-_. ])(?:password|passphrase|secret|token|key|webhook|credentials?|api-key)(?:$|[-_. ](?:value|url|env)$)/i.test(part));
  }

  /** Infer types for known Java properties only. Unknown properties are opaque strings. */
  function kind(doc, field, defaults) {
    if (doc.format !== 'properties' || field.children) return field.type;
    const value = defaults.index.get(field.id)?.value;
    if (/^(true|false)$/.test(value)) return 'boolean';
    return /^\d+$/.test(value) ? 'integer' : 'string';
  }

  /** Surface representative runtime constraints in addition to default-derived shape checks. */
  function rules(id, path) {
    const key = path.join('.');
    if (key === 'update-check.interval-hours') return { min: 1, max: 168 };
    if (key === 'storage.mysql.port' || (id.endsWith('advancements.properties') && key === 'port')) return { min: 1, max: 65535 };
    if (key === 'anti-caps.max-uppercase-ratio') return { min: 0, max: 1 };
    if (key === 'deployment.mode') return { options: ['STANDALONE', 'PROXY'] };
    if (key === 'storage.backend') return { options: ['YAML', 'MYSQL'] };
    if (/^channels\..+\.scope$/.test(key)) return { options: ['NETWORK', 'SERVER', 'LOCAL_RADIUS'] };
    if (key.endsWith('ignore.public-chat-mode')) return { options: [...(key.startsWith('channels.') ? ['inherit'] : []), 'off', 'notifications-only', 'hide-message'] };
    if (id === 'paper/storage.yml' && /^storage\.mysql\.(login-hydration|operation)-timeout-ms$/.test(key)) return { min: 1000, max: 60000 };
    return {};
  }

  /** Return line-addressable advisory errors without ever changing imported values. */
  function issues(id, doc, defaults) {
    const result = [];
    for (const node of doc.index.values()) {
      const expected = defaults.index.get(node.id);
      const type = kind(doc, node, defaults);
      const { options, min, max } = rules(id, node.path);
      let message;
      const shape = expected?.implicit ? (node.key === 'entries' ? 'list' : 'map') : expected?.type;
      if (expected && expected.type !== node.type && shape !== node.type && !(expected.type === 'decimal' && node.type === 'integer')) {
        message = 'Expected ' + shape + ', found ' + node.type + '.';
      } else if (type === 'integer' && (!/^-?\d+$/.test(node.value) || !Number.isSafeInteger(Number(node.value)))) {
        message = 'Expected a safe integer.';
      } else if (type === 'boolean' && !/^(?:true|false)$/i.test(node.value)) message = 'Expected true or false.';
      else if (options && !options.includes(node.value)) message = 'Expected ' + options.join(' / ') + '.';
      else if (min !== undefined && !(Number(node.value) >= min && Number(node.value) <= max)) message = 'Expected ' + min + ' through ' + max + '.';
      if (message) result.push({ line: node.line, message });
    }
    return result;
  }

  /** Quote strings when the original plain spelling cannot safely carry the new meaning. */
  function stringToken(value, original = '') {
    if (/[\x00-\x1f\u0085\u2028\u2029]/.test(value)) {
      return JSON.stringify(value).replace(/[\u0085\u2028\u2029]/g, ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
    }
    if (original.startsWith("'")) return "'" + value.replaceAll("'", "''") + "'";
    if (original && !original.startsWith('"') && /^[a-zA-Z_][\w./-]*$/.test(value) && !special.test(value)) return value;
    return JSON.stringify(value);
  }

  /** Escape separators in keys and significant leading spaces in values for Properties.load(Reader). */
  function propertyToken(value, key = false) {
    let token = value.replaceAll('\\', '\\\\').replaceAll('\t', '\\t').replaceAll('\n', '\\n').replaceAll('\r', '\\r').replaceAll('\f', '\\f');
    if (key) token = token.replace(/[ :=#!]/g, '\\$&');
    return token.replace(/^ /, '\\ ');
  }

  /** Validate draft input without rounding numbers or accepting partial numeric text. */
  function scalar(type, value, original) {
    if (type === 'string') return stringToken(value, original);
    if (type === 'null') return 'null';
    if (type === 'boolean' && /^(?:true|false)$/.test(value)) return value;
    if (type === 'integer' && /^-?(?:0|[1-9]\d*)$/.test(value) && Number.isSafeInteger(Number(value))) return value;
    if (type === 'decimal' && number.test(value) && Number.isFinite(Number(value))) return value.includes('.') ? value : value + '.0';
    if (type === 'map') return '{}';
    if (type === 'list') return '[]';
    throw Error('Enter a complete ' + type + ' or discard this draft.');
  }

  /** Splice exactly one range, then validate the resulting syntax before returning it. */
  function splice(doc, start, end, token) {
    return parse(doc.text.slice(0, start) + token + doc.text.slice(end), doc.format);
  }

  /** Reset with the exact original spelling or encode the single edited scalar. */
  function change(doc, field, type, value, original) {
    if (field.children) fail(field.line, 'Use Text for collection replacement.');
    const written = scalar(type, value, doc.text.slice(field.start, field.end));
    const token = original ?? (doc.format === 'properties' ? propertyToken(value) : written);
    const prefix = field.bare ? '=' : field.implicit && token ? ' ' : '';
    const next = splice(doc, field.start, field.end, prefix + token);
    const result = next.index.get(field.id);
    if (next.index.size !== doc.index.size || !result || (doc.format === 'yaml' && result.type !== type) ||
        ((type === 'string' || doc.format === 'properties') && result.value !== value)) {
      fail(field.line, 'Cannot preserve this value in place. Use Text.');
    }
    return next;
  }

  /** Restore a confirmed collection from its own source extent, never adjacent keys or comments. */
  function restore(doc, node, defaults) {
    const base = defaults.index.get(node.id);
    if (!base) throw Error('There is no bundled value for this path.');
    if (!base.children && !node.children && !base.implicit) {
      return change(doc, node, kind(defaults, base, defaults), String(base.value ?? ''), defaults.text.slice(base.start, base.end));
    }
    const parent = doc.index.get(pathId(node.path.slice(0, -1)));
    if (parent.flow || node.indent === undefined || base.indent === undefined ||
        doc.text.slice(node.rowStart, node.entry).trim() || defaults.text.slice(base.rowStart, base.entry).trim()) {
      throw Error('Use Text to restore a compact or inline collection.');
    }
    const raw = defaults.text.slice(base.entry, base.next).replace(/\r?\n$/, '');
    const lines = raw.split(/\r?\n/);
    const indent = ' '.repeat(node.indent);
    for (let i = 1; i < lines.length; i++) {
      if (lines[i]) lines[i] = indent + lines[i].slice(base.indent);
    }
    const end = node.next - (doc.text.slice(node.entry, node.next).match(/\r?\n$/)?.[0].length || 0);
    const next = splice(doc, node.entry, end, lines.join(doc.eol));
    if (next.index.get(node.id)?.type !== base.type) throw Error('Cannot restore here. Use Text.');
    return next;
  }

  /** Append one child without reserializing any existing sibling or comment. */
  function append(doc, parent, key, type, value) {
    const list = parent.type === 'list';
    if (list) key = parent.children.length;
    else if (!key.trim() || /[\r\n]/.test(key)) throw Error('Enter a nonempty single-line key.');
    const id = pathId([...parent.path, key]);
    if (doc.index.has(id)) throw Error('That key already exists.');
    const last = parent.children.at(-1);
    const yaml = doc.format === 'yaml';
    const token = yaml ? (list ? '' : stringToken(key) + ': ') + scalar(type, value)
      : propertyToken(key, true) + '=' + propertyToken(value);
    let next;
    if (parent.flow) {
      const pos = last?.end ?? parent.start + 1;
      next = splice(doc, pos, pos, (last ? ', ' : '') + token);
    } else {
      const pos = last?.next ?? doc.text.length;
      const before = doc.text.slice(0, pos);
      const prefix = before && before !== '\uFEFF' && !before.endsWith('\n') ? doc.eol : '';
      const indent = ' '.repeat(last?.indent ?? 0);
      next = splice(doc, pos, pos, prefix + indent + (list ? '- ' : '') + token + (prefix ? '' : doc.eol));
    }
    if (!next.index.has(id) || next.index.size !== doc.index.size + 1) throw Error('Cannot append in place. Use Text.');
    return next;
  }

  /** Remove a confirmed entry. Decline ambiguous last-child and compact-map rewrites. */
  function remove(doc, node) {
    const parent = doc.index.get(pathId(node.path.slice(0, -1)));
    const siblings = parent.children;
    const i = siblings.indexOf(node);
    if (parent.flow) {
      const start = i && !siblings[i + 1] ? siblings[i - 1].end : node.entry;
      return splice(doc, start, siblings[i + 1]?.entry ?? node.end, '');
    }
    if (doc.text.slice(node.rowStart, node.entry).trim() || (parent.path.length && siblings.length === 1)) {
      throw Error('Use Text to remove a compact key or replace the last child with [] or {}.');
    }
    return splice(doc, node.rowStart, node.next, '');
  }

  /** Map normalized textarea changes to the smallest matching source interval, retaining untouched EOLs. */
  function fromText(source, draft) {
    const bom = source.startsWith('\uFEFF') ? '\uFEFF' : '';
    const raw = source.slice(bom.length);
    const before = raw.replaceAll('\r\n', '\n');
    if (draft === before) return source;
    let left = 0, right = 0;
    while (left < before.length && before[left] === draft[left]) left++;
    while (right < Math.min(before.length, draft.length) - left && before.at(-right - 1) === draft.at(-right - 1)) right++;
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    const middle = draft.slice(left, draft.length - right).replaceAll('\n', eol);
    if (eol === '\n') return bom + draft;
    // Only CRLF adds a byte beyond the normalized offset, even in mixed-ending files.
    let start = 0, end = raw.length;
    for (let i = 0; i < left; i++) start += raw[start] === '\r' ? 2 : 1;
    for (let i = 0; i < right; i++) end -= raw[end - 2] === '\r' && raw[end - 1] === '\n' ? 2 : 1;
    return bom + raw.slice(0, start) + middle + raw.slice(end);
  }

  /** Compute a bounded line diff. Very large documents use a single replacement hunk. */
  function diff(before, after) {
    const a = before.match(/[^\n]*\n|[^\n]+$/g) || [];
    const b = after.match(/[^\n]*\n|[^\n]+$/g) || [];
    const result = [];
    const width = b.length + 1;
    const table = (a.length + 1) * width <= 1500000 ? new Uint16Array((a.length + 1) * width) : null;
    if (table) {
      for (let i = a.length - 1; i >= 0; i--) {
        for (let j = b.length - 1; j >= 0; j--) {
          const k = i * width + j;
          table[k] = a[i] === b[j] ? 1 + table[k + width + 1] : Math.max(table[k + 1], table[k + width]);
        }
      }
    }
    let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      const k = i * width + j;
      if (i < a.length && (j === b.length || !table || table[k + width] >= table[k + 1])) {
        result.push({ sign: '-', line: i + 1, text: a[i++] });
      } else result.push({ sign: '+', line: j + 1, text: b[j++] });
    }
    return result;
  }

  root.CCX_Model = { parse, sensitive, kind, rules, issues, change, restore, append, remove, fromText, diff };
})(globalThis);
