// One-time layout upgrade for installations made by neo-trellis init.
import fs from 'node:fs';
import path from 'node:path';
import { mapMarkdownLinks } from './markdown.mjs';
import { KNOWLEDGE_DIR, ROUTES_PATH, parseRoutes } from './knowledge.mjs';
import { assertTree, read, safePath } from './storage.mjs';

export const LEGACY_DIR = '.neo-trellis';
export const LEGACY_HOOK = 'node .neo-trellis/runtime/session.mjs';

export function knowledgeMove(root) {
  const from = safePath(root, LEGACY_DIR);
  if (!fs.existsSync(from)) return;
  if (fs.existsSync(safePath(root, KNOWLEDGE_DIR))) {
    throw new Error('Both .neo-trellis and .pertexo exist. Reconcile them before running pertexo init.');
  }
  assertTree(from);
  if (!read(root, LEGACY_DIR + '/manifest.json')) {
    throw new Error('Missing .neo-trellis/manifest.json. Restore the old installation manifest before upgrading.');
  }
  return { from: LEGACY_DIR, to: KNOWLEDGE_DIR };
}

// Only change path fields in the routing index. Relative links inside the
// knowledge tree survive a directory rename. Rebase explicit links to its root.
export function rebaseKnowledge(root, writes) {
  const routes = LEGACY_DIR + '/routes.json';
  const raw = read(root, routes);
  if (raw !== undefined) {
    const index = parseRoutes(raw, path.resolve(root), routes);
    let changed = false;
    for (const route of index.routes) {
      for (const field of ['paths', 'knowledge']) {
        route[field] = route[field].map(value => value.replace(/^(?:\.[\\/])*\.neo-trellis(?=[\\/]|$)/, () => {
          changed = true;
          return KNOWLEDGE_DIR;
        }));
      }
    }
    if (changed) writes.set(ROUTES_PATH, JSON.stringify(index, null, 2) + '\n');
  }

  function walk(dir) {
    for (const entry of fs.readdirSync(safePath(root, dir), { withFileTypes: true })) {
      const file = dir + '/' + entry.name;
      if (entry.isDirectory()) { walk(file); continue; }
      if (!entry.name.endsWith('.md') || file.startsWith(LEGACY_DIR + '/skills/')) continue;
      const bytes = fs.readFileSync(safePath(root, file));
      const text = bytes.toString('utf8');
      if (!text.includes(LEGACY_DIR) || !Buffer.from(text).equals(bytes)) continue;
      const updated = mapMarkdownLinks(text, link => {
        const relative = /^((?:\.\.?\/)+)\.neo-trellis\//.exec(link)?.[1];
        if (!relative || path.resolve(root, path.dirname(file), relative) !== path.resolve(root)) return link;
        return link.replace(LEGACY_DIR, KNOWLEDGE_DIR);
      });
      if (updated !== text) writes.set(KNOWLEDGE_DIR + file.slice(LEGACY_DIR.length), updated);
    }
  }
  walk(LEGACY_DIR);
}
