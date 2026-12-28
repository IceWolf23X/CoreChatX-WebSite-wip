/* A bounded, source-indexed subset. Never deserialize tags, construct objects from keys or emit a whole document. */
(function (root) {
  'use strict';
  const limit = 256 * 1024;
  const number = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;
  const special = /^(?:true|false|yes|no|on|off|null|~|[-+]?(?:\.inf|\.nan))$/i;

  /** Attach a physical line to all grammar and resource errors. */
  function fail(line, message) {
    throw Object.assign(new Error(message), { line });
  }

  /** Preserve actual byte-order mark and line break positions outside editable ranges. */
  function linesOf(text) {
    const lines = [];
    let start = text.startsWith('\uFEFF') ? 1 : 0;
    while (start < text.length) {
      const lf = text.indexOf('\n', start);
      const next = lf < 0 ? text.length : lf + 1;
      const end = lf < 0 ? next : lf - Number(text[lf - 1] === '\r');
      const raw = text.slice(start, end);
      const line = lines.length + 1;
      if (line > 5000 || raw.length > 16384) fail(line, 'Visual limit of 5,000 lines and 16,384 characters per line.');
      if (/[\x00-\x08\x0B\x0C\x0E-\x1F\r\u0085\u2028\u2029]/.test(raw)) fail(line, 'Unsupported control or line separator.');
      lines.push({ raw, line, start, end, next });
      start = next;
    }
    return lines;
  }

  /** Keep original scalar spellings in the source and reject ambiguous YAML conversions. */
  function plain(raw, line) {
    if (/^(true|false)$/i.test(raw)) return { type: 'boolean', value: raw.toLowerCase() === 'true' };
    if (/^(null|~)$/i.test(raw) || !raw) return { type: 'null', value: null };
    if (number.test(raw)) {
      const value = Number(raw);
      const type = raw.includes('.') ? 'decimal' : 'integer';
      if (type === 'integer' ? !Number.isSafeInteger(value) : !Number.isFinite(value)) fail(line, 'Number outside visual range.');
      return { type, value };
    }
    if (special.test(raw) || /^[-+]?(?:\d|\.\d)/.test(raw) || /^(?:[!&*|>%@'"\x60,\[\]{}]|[-?:](?:\s|$)|---|\.\.\.)|:(?:\s|$)/.test(raw)) {
      fail(line, 'Ambiguous or unsupported YAML scalar. Quote strings or use Text for advanced syntax.');
    }
    return { type: 'string', value: raw };
  }

  /** Decode single-quoted YAML and the JSON-compatible subset of double-quoted YAML. */
  function quoted(source, start, line) {
    const quote = source[start];
    let value = '';
    for (let i = start + 1; i < source.length; i++) {
      if (source[i] === quote) {
        if (quote === "'" && source[i + 1] === "'") { value += "'"; i++; continue; }
        if (quote === '"') {
          try { value = JSON.parse(source.slice(start, i + 1)); }
          catch { fail(line, 'Invalid or unsupported double-quoted escape.'); }
        }
        if (!value.isWellFormed()) fail(line, 'Unpaired Unicode surrogate.');
        return { value, end: i + 1 };
      }
      if (quote === '"' && source[i] === '\\') i++;
      else value += source[i];
    }
    fail(line, 'Unclosed quote. Multi-line scalars require Text.');
  }

  /** Parse keys as opaque strings so dots and prototype-shaped names remain data. */
  function keyAt(source, start, line, flow) {
    let key, pos;
    if (/['"]/.test(source[start] || '')) {
      const token = quoted(source, start, line);
      key = token.value;
      pos = token.end;
    } else {
      pos = start;
      while (pos < source.length && !(source[pos] === ':' && (pos + 1 === source.length || /\s/.test(source[pos + 1])))) pos++;
      key = source.slice(start, pos).trimEnd();
      if (!/^[\p{L}_][\p{L}\d_. /:-]*$/u.test(key) || special.test(key)) fail(line, 'Expected a string key and colon. Quote unusual keys.');
    }
    while (source[pos] === ' ') pos++;
    if (source[pos] !== ':' || (!flow && source[pos + 1] && !/\s/.test(source[pos + 1]))) fail(line, 'Expected a colon followed by space or end of line.');
    if (!key || /[\r\n]/.test(key)) fail(line, 'Empty or multiline key.');
    return { key, pos: pos + 1 };
  }

  /** Parse one line of nested flow collections while recording each child token range. */
  function inline(row, start, depth) {
    const { raw, line } = row;
    let pos = start;
    /** Skip only horizontal separation, never another physical line. */
    function space() { while (raw[pos] === ' ' || raw[pos] === '\t') pos++; }
    /** Consume one scalar or delimited collection without evaluating its content. */
    function read(level) {
      if (depth + level > 32) fail(line, 'Maximum nesting depth is 32.');
      space();
      const begin = pos;
      const node = { line, start: row.start + begin, entry: row.start + begin };
      const ch = raw[pos];
      if (ch === '[' || ch === '{') {
        const list = ch === '[';
        const close = list ? ']' : '}';
        Object.assign(node, { type: list ? 'list' : 'map', children: [], flow: true });
        pos++;
        space();
        while (raw[pos] !== close) {
          if (!raw[pos] || raw[pos] === '#') fail(line, 'Missing ' + close + ' or unsupported multiline collection.');
          const entry = pos;
          let key = node.children.length;
          if (!list) {
            const field = keyAt(raw, pos, line, true);
            key = field.key;
            pos = field.pos;
            if (!/\s/.test(raw[pos] || '')) fail(line, 'Use a space after the flow key colon.');
          }
          const child = read(level + 1);
          node.children.push({ ...child, key, entry: row.start + entry });
          space();
          if (raw[pos] === close) break;
          if (raw[pos] !== ',') fail(line, 'Expected a comma or ' + close + '.');
          pos++;
          space();
          if (raw[pos] === close) fail(line, 'Trailing flow comma requires Text.');
        }
        pos++;
      } else if (ch === '"' || ch === "'") {
        const token = quoted(raw, pos, line);
        node.type = 'string';
        node.value = token.value;
        pos = token.end;
      } else {
        while (pos < raw.length && !(level && /[,\[\]{}]/.test(raw[pos])) &&
          !(raw[pos] === '#' && (pos === begin || /\s/.test(raw[pos - 1])))) pos++;
        const token = raw.slice(begin, pos).trimEnd();
        if (!token && level) fail(line, 'Missing flow value.');
        Object.assign(node, plain(token, line));
        pos = begin + token.length;
      }
      node.end = row.start + pos;
      return node;
    }
    const result = read(0);
    const end = pos;
    space();
    if (pos < raw.length && (raw[pos] !== '#' || pos === end)) fail(line, 'Unexpected text after value.');
    return result;
  }

  /** Parse block maps, sequences and compact map items. Keep adjacent comments as field help. */
  function yaml(lines) {
    const rows = [];
    let comments = [];
    for (const row of lines) {
      const indent = row.raw.search(/\S/);
      if (indent < 0) { comments = []; continue; }
      if (row.raw[indent] === '#') { comments.push(row.raw.slice(indent + 1).trim()); continue; }
      if (row.raw.slice(0, indent).includes('\t')) fail(row.line, 'Use spaces for YAML indentation.');
      rows.push({ ...row, indent, help: comments.join('\n') });
      comments = [];
    }
    let at = 0;
    /** Identify a sequence marker only when separated from its operand. */
    function dash(row) { return /^-(?:\s|$)/.test(row.raw.slice(row.indent)); }
    /** Collect siblings at the same indentation and recurse into their value ranges. */
    function block(indent, depth) {
      const first = rows[at];
      if (depth > 32) fail(first.line, 'Maximum nesting depth is 32.');
      const list = dash(first);
      const children = [];
      while (at < rows.length && rows[at].indent >= indent) {
        const row = rows[at++];
        const { raw, line, start, next, help } = row;
        if (indent !== row.indent || dash(row) !== list) fail(line, 'Unexpected indentation or mixed map and list.');
        let key = children.length, pos = indent + 1;
        if (!list) ({ key, pos } = keyAt(raw, indent, line, false));
        const colonEnd = pos;
        while (raw[pos] === ' ') pos++;
        if (raw[pos] === '\t') fail(line, 'Use spaces after keys and list markers.');
        const rest = raw.slice(pos);
        const empty = !rest || rest.startsWith('#');
        if (list && !empty && /^(?:[\p{L}_][\p{L}\d_. /-]*:\s*($|\s)|-(?:\s|$))/u.test(rest)) {
          rows.splice(at, 0, { ...row, indent: pos, help: '' });
        }
        let value;
        if ((empty || rows[at]?.line === line) && rows[at]?.indent > indent) value = block(rows[at].indent, depth + 1);
        else if (empty) {
          const offset = start + colonEnd;
          value = { type: 'null', value: null, start: offset, end: offset, implicit: true };
        } else value = inline(row, pos, depth);
        children.push({ ...value, key, line, entry: start + indent, rowStart: start, next: value.next ?? next, indent, help });
      }
      return { type: list ? 'list' : 'map', children, line: first.line, start: first.start + indent,
        end: children.at(-1).end, next: children.at(-1).next };
    }
    if (!rows.length) return { type: 'map', children: [], line: 1 };
    if (rows[0].indent || dash(rows[0])) fail(rows[0].line, 'Expected a root mapping starting in column one.');
    if (rows.length === 1 && rows[0].raw.startsWith('{')) {
      const obj = inline(rows[0], 0, 0);
      if (obj.type === 'map') return obj;
    }
    return block(0, 0);
  }

  /** Decode Java Properties escapes, including exactly four hex digits per Unicode escape. */
  function unescapeProperty(raw, line) {
    if (/(?:^|[^\\])(?:\\\\)*\\$/.test(raw)) fail(line, 'Line continuations require Text.');
    const result = raw.replace(/\\(u[\da-fA-F]{4}|.)/g, (all, ch) => {
      if (ch === 'u') fail(line, 'Invalid Unicode escape.');
      if (ch.length === 5) return String.fromCharCode(parseInt(ch.slice(1), 16));
      return ({ t: '\t', n: '\n', f: '\f', r: '\r' })[ch] ?? ch;
    });
    if (!result.isWellFormed()) fail(line, 'Unpaired Unicode surrogate.');
    return result;
  }

  /** Keep properties as strings until the bundled keys supply a boolean or integer type. */
  function properties(lines) {
    const children = [];
    let comments = [];
    for (const { raw, start, line, end, next } of lines) {
      let pos = raw.search(/[^ \t]/);
      if (pos < 0) { comments = []; continue; }
      if (/[#!]/.test(raw[pos])) { comments.push(raw.slice(pos + 1).trim()); continue; }
      const entry = pos;
      while (pos < raw.length && !/[ \t=:]/.test(raw[pos])) pos += raw[pos] === '\\' ? 2 : 1;
      const key = unescapeProperty(raw.slice(entry, pos), line);
      if (!key || /[\r\n]/.test(key)) fail(line, 'Expected a single-line property name.');
      const bare = pos === raw.length;
      while (/[ \t]/.test(raw[pos])) pos++;
      if (raw[pos] === '=' || raw[pos] === ':') pos++;
      while (/[ \t]/.test(raw[pos])) pos++;
      const value = unescapeProperty(raw.slice(pos), line);
      children.push({ type: 'string', value, key, line, entry: start + entry, rowStart: start,
        start: start + pos, end, next, bare, help: comments.join('\n') });
      comments = [];
    }
    return { type: 'map', children, line: 1 };
  }

  /** Build a collision-free path index and identify duplicate keys before allowing any edit. */
  function parse(text, format) {
    if (!text.isWellFormed() || new TextEncoder().encode(text).length > limit) fail(1, 'Expected valid UTF-8 up to 256 KiB.');
    const lines = linesOf(text);
    const tree = format === 'properties' ? properties(lines) : yaml(lines);
    const index = new Map();
    /** Paths include numeric list indices and intentionally retain literal dots in map keys. */
    function visit(node, path) {
      node.path = path;
      node.id = JSON.stringify(path);
      if (index.has(node.id)) fail(node.line, 'Duplicate key. Resolve it in Text.');
      if (index.size >= 3000) fail(node.line, 'Visual limit of 3,000 nodes.');
      index.set(node.id, node);
      for (const child of node.children || []) visit(child, [...path, child.key]);
    }
    visit(tree, []);
    return { text, format, tree, index, eol: text.includes('\r\n') ? '\r\n' : '\n' };
  }

  root.CCX_Syntax = { parse, fail, number, limit, special };
})(globalThis);
