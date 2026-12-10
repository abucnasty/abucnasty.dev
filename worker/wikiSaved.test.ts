// Pages saved in this visit (src/wikiSaved.ts): an image saved with one save still shows after
// later saves in the same visit, rendered as the wiki page renders it (withSaved, then react-markdown).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import { normaliseWikiIndex, type WikiFile, type WikiPageMeta } from '../src/wikiCore.ts';
import { prepareWikiSource, wikiMarkdownOptions } from '../src/wikiMarkdown.ts';
import { rememberMoved, rememberSaved, savedPage, withSaved, type SavedPage } from '../src/wikiSaved.ts';

const OID = 'a'.repeat(64);
const BODY = '# Planting\n\nThe spiral:\n\n![[spiral.webp]]\n';

/** The index as loaded when the visit began: the page is there, its new image is not. */
const index = (slug: string, title: string) =>
  normaliseWikiIndex({
    schema: 1,
    generatedAt: '2026-12-10T17:40:00Z',
    pages: [{ title, slug, folder: 'Guides', aliases: [], headings: [], excerpt: '', links: [], files: [], blob: 'b0' }],
    files: [],
  });

/** What the editor remembers after a save (WikiEditor.tsx finish): only that save's new images. */
const save = (meta: WikiPageMeta, draft: boolean, files: WikiFile[]): SavedPage => ({
  meta: { ...meta, draft, blob: `${meta.blob}+` },
  body: BODY,
  files,
  draft,
  created: false,
  at: 0,
});

const image = (folder: string): WikiFile => ({ path: `${folder}/_attachments/spiral.webp`, published: '', type: '', size: 0, v: OID, url: `/api/wiki/image/${OID}` });

/** The page as WikiPage.tsx renders a page saved in this visit. */
const render = (start: ReturnType<typeof index>, slug: string) => {
  const saved = savedPage(slug)!;
  const ctx = { index: withSaved(start, saved.meta, saved.files), page: saved.meta };
  return renderToStaticMarkup(createElement(Markdown, { ...wikiMarkdownOptions(ctx), children: prepareWikiSource(saved.body) }));
};

test('an image saved in this visit still shows after a publish save and a back-to-draft save', () => {
  const start = index('saved-image-page', 'Saved image page');
  const meta = start.pages[0];
  rememberSaved(save(meta, true, [image('Guides')]));
  assert.ok(render(start, meta.slug).includes(`src="/api/wiki/image/${OID}"`), 'after the save with the image');
  rememberSaved(save(meta, false, []));
  const published = render(start, meta.slug);
  assert.ok(published.includes(`src="/api/wiki/image/${OID}"`), `after the publish save: ${published}`);
  rememberSaved(save(meta, true, []));
  const draft = render(start, meta.slug);
  assert.ok(draft.includes(`src="/api/wiki/image/${OID}"`), `after the back-to-draft save: ${draft}`);
  assert.ok(!draft.includes('wiki-missing'), draft);
});

test('an image saved in this visit still shows after the page is renamed', () => {
  const start = index('moved-image-page', 'Moved image page');
  const meta = start.pages[0];
  rememberSaved(save(meta, true, [image('Guides')]));
  const renamed = { ...meta, title: 'Moved image page 2', slug: 'moved-image-page-2' };
  rememberMoved(meta.slug, save(renamed, true, []));
  const html = render(start, renamed.slug);
  assert.ok(html.includes(`src="/api/wiki/image/${OID}"`), html);
});
