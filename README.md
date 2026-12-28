# CoreChatX WIP website

This sandbox targets [IceWolf23X/CoreChatX-WebSite-wip](https://github.com/IceWolf23X/CoreChatX-WebSite-wip) on `main`. Its GitHub Pages base is `https://icewolf23x.github.io/CoreChatX-WebSite-wip/`. Keep asset and navigation URLs relative. The production domain and ownership files are excluded.

Open [the configuration editor](editor.html) directly, from the home navigation or from a wiki or reference example. See [the editor guide](docs/EDITOR.md) for supported formats, privacy, validation and verification.

The 19 public defaults match the local CoreChatX 2026.3.7 Paper and Velocity source resources after LF normalization. The source branch name predates the version bump. The working tree includes uncommitted changes, so `docs/DEFAULTS_VERIFIED.json` records the base commit separately from the file hashes. The Velocity advancement template follows the runtime writer. Future private-source synchronization requires the separate `COREX_PLUGIN_READ_TOKEN` secret. All WIP workflows are archived outside the Actions directory.

The documentation targets **CoreChatX 2026.3.7**. The complete installation, advancement and storage-migration guides are bundled in the wiki, alongside the release changelog. Previous public `.html` URLs redirect to their corresponding wiki articles and sections.

The download catalog reads the actual public GitHub Releases from `IceWolf23X/CoreChatX-website`, including their published metadata and assets. The release catalog is independent of the private plugin source and uses public metadata without browser credentials.

## Release checks for 2026.3.7

- Compare all 19 allow-listed defaults with the final Paper and Velocity JAR resources after LF normalization. Recheck the generated advancement template separately. Refresh the verification manifest and both bundles if the defaults change.
- Confirm the packaged JDBC driver, accepted connection settings, TLS modes and migration instructions against the final storage module before documenting any MariaDB support. The current guides cover YAML and MySQL.
- Reconcile the version overview with the final release notes. The public GitHub snapshot contains only previously observed builds. After publication, run `node tools/build-releases.mjs .` and verify the tag, both platform assets and links before distributing the refreshed snapshot.

## CoreChatX website theme

Static, reusable CoreX product website with a landing page and documentation wiki.

**Start here: [SETUP.md](SETUP.md)** — practical Italian walkthrough from ZIP to local editing, preview gallery, GitHub secrets, configuration synchronization, hosting and reuse for CoreArmorX.

Gallery maintenance reference: [docs/GALLERY.md](docs/GALLERY.md).

The shipped site has **no backend**. Open `index.html` directly. Landing copy, wiki metadata, navigation labels, product identity, links, theme colors and asset paths are read from JavaScript data files. Documentation article bodies are published as readable HTML sources and loaded through the generated offline docs bundle.

## Edit the website

| File | Purpose |
| --- | --- |
| `assets/js/data/site-config.js` | Product name, logo/favicon paths, external links, hero gallery images/settings, public GitHub release repository and light/dark theme colors. |
| `assets/js/data/landing-content.js` | Landing navigation and every landing section, including order, cards, FAQ and footer. |
| `assets/js/data/docs-content.js` | Wiki groups, hubs, article metadata, order and `bodyFile` references. |
| `assets/content/docs/<article-id>.html` | One readable HTML source for each article body, with stable anchors. |
| `assets/js/generated/docs-bodies.js` | Generated offline bundle that attaches `bodyHtml` to the catalog. Do not edit it manually. |
| `assets/js/data/ui-text.js` | Interface text: search, theme, documentation controls, copy/expand labels and errors. |
| `assets/js/legacy-routes.js` | Previous production page and bookmark routes; root compatibility HTML files load this map and open the corresponding wiki article. |
| `assets/img/` | Image assets. Add the files here (or elsewhere) and point to them from the JS data files. |

`index.html` is intentionally only a shell. It should not contain product copy.

The wiki and `reference.html` load the catalog and docs bundle before rendering. Article tools offer Copy, Print and the full HTML reference; configuration examples keep their own raw YAML/properties downloads. To edit an article, change its HTML source, rebuild the docs bundle, and validate its internal links before publishing. Metadata, groups, hubs and order remain in `docs-content.js`.

For documentation changes:

```bash
node tools/build-docs-bundle.mjs .
node tools/build-docs-bundle.mjs . --check
node tests/validate-theme.mjs
```

The first command writes `assets/js/generated/docs-bodies.js`; `--check` reports whether the committed bundle is stale without writing. Ordinary home, identity and UI edits need no docs build. Raw YAML/properties edits still use the separate config bundle command below.

## Configuration defaults

Actual plugin defaults are kept as ordinary YAML / properties files in `synced-configs/`. Documentation articles reference them with a `config-file` component instead of duplicating their contents.

`assets/js/generated/config-files.js` is an **automatic offline bundle**. Do not edit it manually. It exists so the same configuration pages work when the user opens `index.html` through `file://`, where browsers cannot reliably fetch adjacent local files.

To rebuild after changing a synchronized file locally:

```bash
node tools/build-config-bundle.mjs .
node tests/validate-theme.mjs
```

To pull the allowed defaults from a checkout of the private plugin repository:

```bash
node tools/sync-plugin-configs.mjs ../plugin .
node tools/build-config-bundle.mjs .
```

The allow-list is `tools/config-sync-map.mjs`. Runtime player/state data is intentionally excluded.

Wiki snippets and the full reference use locally bundled **Highlight.js 11.11.1**, including its properties grammar and BSD-3-Clause license. YAML, properties and supported labelled code blocks are highlighted after each article render; plain text and unknown labels are left unchanged. Token colors follow the light/dark theme, Copy retains the raw source text, and highlighting works offline without a CDN or package installation.

## WIP branch publishing

The existing WIP Pages site serves the root of `main` directly. Keep `.nojekyll` and the relative project path. The three historical workflows remain byte-for-byte in `.github/disabled-workflows/`. Do not run first-publication helpers on this existing repository. The optional local `_site/` build checks the R3 runtime only. The branch root also contains the compatibility entry points and public demo image paths.

The nested `docs/**/index.html`, `features/**/index.html` and `releases/index.html` pages load `assets/js/directory-redirect.js` and point to the maintained application. Each page contains a fixed relative fallback link. Heading bookmarks and tagged Releases routes are preserved. The eight feature demonstrations now lead to corresponding wiki topics. Keep the existing preview indexing exclusions.

## Offline behavior

Landing, wiki, local gallery assets and configuration snapshots are self-contained. Opening the Releases page lazily requests public GitHub metadata and caches it; offline it uses saved metadata or the bundled snapshot. Downloading remote JAR assets always requires Internet. No release API requests are made just to view the landing or wiki.

## Validation

Run:

```bash
node tests/validate-theme.mjs
node --test
node tests/browser_docs_content.cjs
node tests/browser_editor.cjs
python tests/browser_github_releases.py
python tests/browser_gallery.py
python tests/browser_smoke.py --embedded
python tests/browser_preview_hover.py --embedded
python tests/browser_ultrawide.py --embedded
```

`browser_docs_content.cjs` uses an available Node Playwright runtime and Chromium to verify the real offline `file://` entrypoints, all articles/configuration mounts and both article and configuration-key search. If Playwright is supplied outside this checkout, expose its package directory through `NODE_PATH` for that command; no repository dependency installation is required when the runtime is already available.

The Python browser harnesses cover mobile, ordinary desktop and ultrawide layouts through 32:9. Their original managed environment blocked native `file://` navigation, so the `--embedded` mode injects the exact shipped HTML/CSS/JS into a blank page. Landing/wiki/gallery regression tests verify no external requests; release UI tests use deterministic mocked API responses. Live public API access and GitHub Actions execution are separate checks.

## Releases / direct downloads

The existing public catalog reads metadata and assets from `IceWolf23X/CoreChatX-website`. WIP deploys do not create or update any release there. The editor loads none of the release client scripts.

Edit `releases` in `site-config.js` to change repository, filename patterns or cache settings. Run `node tools/build-releases.mjs .` only to refresh the optional offline snapshot. The matching opt-in workflow can run on release events, on a schedule or manually. Errors preserve the prior snapshot; an authoritative empty response removes old entries.

**Full publishing and migration guide: [docs/GITHUB_RELEASES.md](docs/GITHUB_RELEASES.md).**

## Privacy and sitemap

The public notice is generated from `assets/content/privacy.json`. The preview uses its own canonical base, sitemap and robots output. The editor requests no indexing. After changing public site metadata run the following local generators.

```bash
node tools/build-page-meta.mjs .
node tools/build-privacy-page.mjs .
node tools/build-sitemap.mjs .
node tools/prepare-pages.mjs .
```
