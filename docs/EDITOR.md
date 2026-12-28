# CoreChatX configuration editor

Open `editor.html` from the extracted website, the home navigation or any configuration example in the wiki or full reference. All three entry points use the same local `assets/js/generated/config-files.js` bundle. Its 2026.3.7 source is the LF-normalized administrative resource set plus the generated Velocity template. It has not been compared against final 2026.3.7 release JARs.

## Work with a copy

1. Choose a file or search for a key with Ctrl+K or Cmd+K. A wiki link selects its bundled default. Import recognizes matching basenames, including numbered browser copies. Select the destination first for a renamed single file of the same format. Confirm the mapped destinations before replacing working copies. Duplicate targets abort the batch.
2. In Visual, expand sections, read Notes, edit typed values and use the line links to jump to Text. Add keys, lists, maps or list entries. Style wraps the selection or inserts a fragment at the cursor. The Chat preview links to the effective format. The selected format below it illustrates a template separately.
3. Text remains authoritative. The editor checks a limited grammar and reports the first unsupported or malformed line. Advanced files can stay in Text. An incomplete visual draft must be corrected or explicitly discarded. A loaded document with errors remains available even if another file is opened.
4. Changes compares the actual working text with the bundled default. Positive lines jump to the working copy. A large diff uses a replacement hunk and the view stops at 1,000 changes. Changes in line endings are significant. Undo retains up to 12 in-memory states per file and coalesces nearby edits in one field.
5. Reset a field or a subtree explicitly. A subtree reset replaces the selected entry including its nested comments and extra keys. File reset replaces the entire file. Removal of ambiguous compact keys or the last nested block item requires Text. Back up the server before deploying any configuration.
6. Download file keeps the catalog basename. Export ZIP includes all 20 files, including unmodified defaults. Extract and inspect the separate `paper/` and `velocity/` folders. Only install files you intend to change. Restart Velocity after changes. Test in staging before use.

## Supported files

| Platform | Catalog |
| --- | --- |
| Paper | `config.yml`, `messages.yml`, `chat.yml`, `pings.yml`, `filter.yml`, `chatitems.yml`, `keywords.yml`, `chatbubbles.yml`, `channels.yml`, `privacy.yml`, `moderation.yml`, `storage.yml`, `discord.yml`, `telegram.yml`, `locales/en_us.yml` |
| Velocity | `velocity-config.properties`, `velocity-discord.yml`, `velocity-messages.yml`, `velocity-storage.yml` |
| Generated Velocity template | `velocity-advancements.properties` |

No player databases, state, registry descriptors or runtime credentials are required. Imports are individual UTF-8 files up to 256 KiB each with LF or CRLF. No archive import. Visual limits are 5,000 lines, 16,384 characters per line, 3,000 nodes and 32 nesting levels. A UTF-8 BOM is retained. Textarea edits preserve line endings outside the replaced interval and use CRLF for inserted lines if the original includes CRLF. Scalar writes splice one range and reparse, preserving unrelated spelling, order, comments and unknown keys.

## Validation boundaries

- YAML support covers string-keyed block maps, block sequences including simple compact map items, single-line flow maps and sequences, quoted strings, ordinary plain strings, true/false, null, safe decimal integers and ordinary decimal fractions. Double quotes support JSON escapes. Quotes are added where needed. Quote unusual keys and ambiguous strings. Tags, aliases, anchors, merge keys, multiline scalars, advanced escapes, multiple documents, non-decimal numbers, implicit dates and YAML 1.1 special booleans require Text. Some malformed or runtime-incompatible configurations can escape these checks.
- Properties supports one logical record per physical line, whitespace, colon and equals separators, comments, escaped separators, Java escapes and Unicode escapes. Continued records and duplicate keys require Text. Unknown properties remain strings.
- The editor compares existing paths with bundled types. It checks update intervals, storage and advancement ports, Paper storage wait ranges, uppercase ratio, deployment mode, storage backend, channel scope and public ignore mode. Missing keys, extension schemas, every plugin-specific enum, cross-file constraints and server-side decisions are outside the validator. A warning does not prevent explicit download of the original text.
- The local example uses a fake player and target. Nonblank channel format takes precedence over a lowercase LuckPerms primary group override, then the public format. Global chat omits the channel prefix. Selected samples illustrate a subset of named and hex colors, legacy codes, gradients, styles, show-text hovers, nickname prefixes, exact tokens and bubbles. Ping, item, keyword and mention order follows local chat. Sound and actionbar indicators illustrate switches only. The preview does not implement Adventure, permission resolution, PAPI, filtering, chat item rendering, server delivery, Discord or Telegram.

## Privacy and tests

The editor performs no network calls after loading its static assets. It reads the shared theme preference and never stores drafts in web storage. Raw text, Changes, memory, browser recovery and downloaded files may contain secrets. Use placeholders, work offline with trusted files, keep downloads private and close the tab after use. Buttons never execute imported commands or links.

Run `node --test tests/editor.test.cjs` for the real catalog and synthetic fixtures. With installed Playwright and Chromium, run `node tests/browser_editor.cjs .` for the entry points and local downloads. The browser test also accepts a loopback URL ending in a slash as its first argument. The optional second argument is an existing screenshot directory and the third is a Playwright engine name.
