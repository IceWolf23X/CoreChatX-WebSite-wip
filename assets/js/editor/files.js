/* Client-side UTF-8 input and deterministic, uncompressed ZIP output for the fixed admin inventory. */
(function (root) {
  'use strict';
  const encoder = new TextEncoder();

  /** Resolve downloaded copies by basename, preserving the selected target for renamed single files. */
  function target(name, ids, current) {
    const canonical = name.toLowerCase().replace(/ \(\d+\)(?=\.)/, '').replace(/\.yaml$/, '.yml');
    if (/^(?:plugin|state|playerdata)\.yml$/.test(canonical) || !/\.(?:properties|yml)$/.test(canonical)) {
      throw Error('Choose an admin .yml, .yaml or .properties file.');
    }
    const match = ids.find(id => id.split('/').at(-1) === canonical);
    if (match) return match;
    if (current && current.endsWith('.properties') === canonical.endsWith('.properties')) return current;
    throw Error('Unknown file. Open its target and import a single file of the same format.');
  }

  /** Reject invalid bytes rather than silently replacing characters during decoding. */
  async function read(file) {
    if (file.size > root.CCX_Syntax.limit) throw Error('File exceeds the 256 KiB limit.');
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
    if (text.includes('\0') || /\r(?!\n)/.test(text)) throw Error('Use UTF-8 with LF or CRLF and no NUL bytes.');
    return text;
  }

  /** ZIP uses the conventional reflected CRC-32 polynomial. */
  function crc32(bytes) {
    let crc = -1;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return ~crc >>> 0;
  }

  /** Encode the common ZIP header fields with the DOS epoch and UTF-8 names. */
  function header(central, name, size, crc, offset) {
    const bytes = new Uint8Array((central ? 46 : 30) + name.length);
    const view = new DataView(bytes.buffer);
    const base = central ? 6 : 4;
    view.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
    if (central) {
      view.setUint16(4, 20, true);
      view.setUint32(42, offset, true);
    }
    view.setUint16(base, 20, true);
    view.setUint16(base + 2, 0x0800, true);
    view.setUint16(base + 8, 33, true);
    view.setUint32(base + 10, crc, true);
    view.setUint32(base + 14, size, true);
    view.setUint32(base + 18, size, true);
    view.setUint16(base + 22, name.length, true);
    bytes.set(name, central ? 46 : 30);
    return bytes;
  }

  /** Use only trusted catalog paths. File picker names can never become archive paths. */
  function zip(entries) {
    const data = [], directory = [];
    let offset = 0, size = 0;
    for (const [id, text] of entries) {
      if (!Object.hasOwn(root.COREX_CONFIG_FILES.files, id)) throw Error('Unknown export path.');
      const name = encoder.encode(id.replace(/^generated\//, 'velocity/'));
      const bytes = encoder.encode(text);
      const crc = crc32(bytes);
      const local = header(false, name, bytes.length, crc, offset);
      const record = header(true, name, bytes.length, crc, offset);
      data.push(local, bytes);
      directory.push(record);
      offset += local.length + bytes.length;
      size += record.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, directory.length, true);
    end.setUint16(10, directory.length, true);
    end.setUint32(12, size, true);
    end.setUint32(16, offset, true);
    return new Blob([...data, ...directory, end], { type: 'application/zip' });
  }

  /** Release object URLs after browsers have taken ownership of the requested download. */
  function download(name, blob) {
    const anchor = document.createElement('a');
    anchor.download = name;
    anchor.href = URL.createObjectURL(blob);
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
  }
  root.CCX_Files = { read, target, zip, download };
})(globalThis);
