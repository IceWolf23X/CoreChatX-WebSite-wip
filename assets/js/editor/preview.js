/* Deliberately limited local Minecraft chat illustration. No command, link, PAPI or network resolvers. */
(function (root) {
  'use strict';
  const names = 'black dark_blue dark_green dark_aqua dark_red dark_purple gold gray dark_gray blue green aqua red light_purple yellow white'.split(' ');
  const colors = '000000 0000aa 00aa00 00aaaa aa0000 aa00aa ffaa00 aaaaaa 555555 5555ff 55ff55 55ffff ff5555 ff55ff ffff55 ffffff'.split(' ');

  /** Limit all dynamic CSS colors to recognized names and six hex digits. */
  function color(name) {
    const index = names.indexOf(name.toLowerCase());
    return index >= 0 ? '#' + colors[index] : /^#[a-f\d]{6}$/i.test(name) ? name : '';
  }

  /** Render a bounded MiniMessage subset into inert spans, leaving unsupported markup visible. */
  function mini(element, input) {
    const stack = [{ tag: '', span: element }];
    const source = String(input).slice(0, 4096);
    const token = /<hover:show_text:(?:'[^']{0,500}'|"[^"]{0,500}")>|<\/?[^<>]{1,500}>|[&§](?:#[a-f0-9]{6}|[a-f0-9lorumn])/gi;
    let pos = 0;
    for (const match of source.matchAll(token)) {
      const current = stack.at(-1).span;
      current.append(source.slice(pos, match.index));
      const raw = match[0];
      pos = match.index + raw.length;
      const legacy = raw[0] !== '<';
      const text = legacy ? raw.slice(1).toLowerCase() : raw.slice(1, -1);
      const parts = text.toLowerCase().split(':');
      let tag = parts[0];
      if (legacy) {
        const index = '0123456789abcdef'.indexOf(tag);
        tag = names[index] || ({ l: 'bold', o: 'italic', r: 'reset', n: 'underlined', m: 'strikethrough' })[tag] || tag;
        if (color(tag)) stack.length = 1;
      }
      if (tag.startsWith('/')) {
        const index = stack.findLastIndex(entry => entry.tag === tag.slice(1));
        if (index > 0) stack.length = index;
        else current.append(raw);
        continue;
      }
      if (tag === 'reset') { stack.length = 1; continue; }
      if (tag === 'newline' || tag === 'br') { current.append('\n'); continue; }
      if (stack.length > 32) { current.append(raw); continue; }
      const span = document.createElement('span');
      const tint = color(tag === 'color' && parts[1] ? parts[1] : tag);
      const stops = parts.slice(1).map(color);
      if (tint) span.style.color = tint;
      else if (tag === 'gradient' && stops.length >= 2 && stops.every(Boolean)) {
        span.className = 'gradient';
        span.style.backgroundImage = 'linear-gradient(90deg,' + stops.join(',') + ')';
      } else if (tag === 'bold' || tag === 'b') span.style.fontWeight = 'bold';
      else if (tag === 'italic' || tag === 'i') span.style.fontStyle = 'italic';
      else if (tag === 'underlined' || tag === 'u') span.style.textDecoration = 'underline';
      else if (tag === 'strikethrough' || tag === 'st') span.style.textDecoration = 'line-through';
      else if (tag === 'hover' && parts[1] === 'show_text') {
        span.dataset.tip = text.slice('hover:show_text:'.length).replace(/^['"]|['"]$/g, '').replace(/<[^<>]+>/g, '');
        span.tabIndex = 0;
        span.setAttribute('aria-description', span.dataset.tip);
      } else if (tag === 'click') span.title = 'Click actions are disabled in this preview.';
      else { current.append(raw); continue; }
      stack.at(-1).span.append(span);
      stack.push({ tag, span });
    }
    stack.at(-1).span.append(source.slice(pos), input.length > 4096 ? '…' : '');
  }

  /** Pick the same nonblank channel, normalized primary group and public fallback as FormatService. */
  function effective(channel, group, read) {
    const key = group.trim().toLowerCase();
    const local = ['channels', channel, 'format'];
    const override = ['public-chat', 'group-formats', key];
    if (read('channels', local, '').trim()) return { file: 'channels', path: local };
    if (key && read('chat', override, '').trim()) return { file: 'chat', path: override };
    return { file: 'chat', path: ['public-chat', 'format'] };
  }

  /** Resolve one fake local player's exact tokens in ping, item, keyword and mention order. */
  function illustrate(docs, sample) {
    /** Never construct object properties from dynamic names. */
    function field(file, path) { return docs.get('paper/' + file + '.yml')?.index.get(JSON.stringify(path)); }
    /** Reject malformed scalar types instead of coercing containers or crashing on drafts. */
    function read(file, path, fallback) {
      const value = field(file, path)?.value;
      return typeof value === typeof fallback ? value : fallback;
    }
    /** List children are scalar names and map children are identifiers. */
    function values(file, path) {
      const node = field(file, path);
      if (node?.type === 'map') return node.children.map(child => child.key);
      return (node?.children || []).map(child => String(child.value ?? '').toLowerCase());
    }
    const channel = sample.channel;
    const group = read('config', ['hooks', 'luckperms'], true) ? sample.group : '';
    const chosen = effective(channel, group, read);
    const template = read(chosen.file, chosen.path, '{player_nickname}: {message}');
    const prefix = read('chat', ['public-chat', 'plugin-prefix'], '');
    const nickname = sample.nickname ? read('config', ['nicknames', 'prefix'], '') + sample.nickname : 'Aster';
    const channelPrefix = channel.toLowerCase() === 'global' ? '' :
      read('chat', ['public-chat', 'channel-prefix-format'], '[{channel_name}] ').replaceAll('{channel_name}', () => channel);
    const allow = read('channels', ['channels', channel, 'allow-mentions', 'from-minecraft'], true);
    const allowItems = read('channels', ['channels', channel, 'allow-chatitems'], true);
    const pinged = new Set();
    const gates = new Set();

    /** Check channel filters for the local Minecraft sample. */
    function available(file, path) {
      const enabled = values(file, [...path, 'enabled-channels']);
      const disabled = values(file, [...path, 'disabled-channels']);
      return (!enabled.length || enabled.includes(channel.toLowerCase())) && !disabled.includes(channel.toLowerCase());
    }

    /** Substitute one pass only, bounding output before it reaches the markup renderer. */
    function fill(format, replacements) {
      let text = '', offset = 0;
      for (const match of format.slice(0, 4096).matchAll(/\{(\w+)\}/g)) {
        text += format.slice(offset, match.index) + (Object.hasOwn(replacements, match[1]) ? replacements[match[1]] : match[0]);
        offset = match.index + match[0].length;
        if (text.length > 4096) break;
      }
      return (text + format.slice(offset, offset + 4096)).slice(0, 4096);
    }

    /** Approximate only whitespace-delimited tokens. No permission provider or player lookup is called. */
    function renderWord(word) {
      const lower = word.toLowerCase();
      if (allow) for (const key of values('pings', ['custom-pings'])) {
        const path = ['custom-pings', key];
        const trigger = read('pings', [...path, 'trigger'], '');
        if (trigger.toLowerCase() !== lower) continue;
        const permission = read('pings', [...path, 'use-permission'], '');
        if (permission && !sample.permissions) { gates.add(permission); continue; }
        pinged.add(trigger);
        return fill(read('pings', [...path, 'token-format'], '{trigger}'), { trigger });
      }
      if (allowItems) for (const key of values('chatitems', ['tokens'])) {
        const path = ['tokens', key];
        if (!values('chatitems', [...path, 'aliases']).includes(lower)) continue;
        const permission = read('chatitems', [...path, 'permission'], '');
        if (permission && !sample.permissions) { gates.add(permission); return word; }
        return fill(read('chatitems', [...path, 'token-format'], '{token}'), { token: word, name: 'Compass', material: 'compass', amount: '1' });
      }
      for (const key of values('keywords', ['keywords'])) {
        const path = ['keywords', key];
        if (!read('keywords', [...path, 'enabled'], true) || !values('keywords', [...path, 'tokens']).includes(lower) || !available('keywords', path)) continue;
        const permission = read('keywords', [...path, 'permission'], '');
        if (permission && !sample.permissions) { gates.add(permission); continue; }
        return read('keywords', [...path, 'renderer'], word);
      }
      if (allow && read('chat', ['mentions', 'enabled'], true) && /^@?nova$/i.test(word)) {
        pinged.add('Nova');
        return fill(read('chat', ['mentions', 'token-format'], '@{player_nickname}'), { player_name: 'Nova', player_nickname: 'Nova' });
      }
      return word;
    }
    let message = '';
    for (const word of sample.message.slice(0, 256).split(/(\s+)/)) {
      const core = word.replace(/[.,!?]+$/, '');
      message += !core.trim() ? word : renderWord(core) + word.slice(core.length);
      if (message.length > 4096) break;
    }
    const rank = group ? sample.rank : read('chat', ['public-chat', 'fallback-rank-prefix'], '');
    const output = fill(template, { plugin_prefix: prefix, channel_prefix: channelPrefix, rank_prefix: rank,
      player_name: 'Aster', player_nickname: nickname, message });
    const bubble = read('chatbubbles', ['enabled'], true) && available('chatbubbles', []) &&
      read('channels', ['channels', channel, 'allow-chat-bubbles'], true);
    const chat = read('chat', ['public-chat', 'enabled'], true) && read('channels', ['channels', channel, 'enabled'], true);
    const delivery = ['sound', 'actionbar'].filter(key => read('pings', ['mentions', 'notify-' + key], true));
    return { chosen, output, chat, gates: [...gates], pinged: [...pinged], delivery,
      bubble: bubble ? fill(read('chatbubbles', ['renderer', 'format'], '{message}'), { message }) : '' };
  }
  root.CCX_Preview = { mini, illustrate };
})(globalThis);
