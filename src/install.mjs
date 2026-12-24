import { scaffoldKnowledge, ROUTER } from './knowledge.mjs';
import { platformFiles, integrationEdits, PLATFORMS, HOOK_COMMAND } from './platforms.mjs';
import { read, digest, originalPath } from './storage.mjs';
import { knowledgeMove, rebaseKnowledge, LEGACY_HOOK } from './upgrade.mjs';

export { PLATFORMS };
export function mergeRouter(existing = '') {
  const legacy = /<!-- NEO-TRELLIS:(START|END) -->/.test(existing);
  if (legacy && /<!-- PERTEXO:(START|END) -->/.test(existing)) throw new Error('Ambiguous managed blocks for both Neo-Trellis and Pertexo');
  const tag = legacy ? 'NEO-TRELLIS' : 'PERTEXO';
  const start = `<!-- ${tag}:START -->`;
  const end = `<!-- ${tag}:END -->`;
  const block = `<!-- PERTEXO:START -->\n${ROUTER.trim()}\n<!-- PERTEXO:END -->`;
  if (existing.includes(start) !== existing.includes(end)) throw new Error('Malformed pertexo managed block');
  if (existing.includes(start)) {
    if (existing.indexOf(end) < existing.indexOf(start) || existing.split(start).length !== 2 || existing.split(end).length !== 2) throw new Error('Ambiguous pertexo managed block');
    return existing.slice(0, existing.indexOf(start)) + block + existing.slice(existing.indexOf(end) + end.length);
  }
  return existing + (existing && !existing.endsWith('\n') ? '\n' : '') + (existing ? '\n' : '') + block + '\n';
}
export function planInstall(root, selected) {
  const writes = new Map();
  const move = knowledgeMove(root);
  const current = name => writes.get(name) ?? read(root, originalPath(name, move));
  const oldText = current('.pertexo/manifest.json');
  const previous = oldText === undefined ? { version: 1, platforms: [], managed: {} } : JSON.parse(oldText);
  if (previous?.version !== 1 || !Array.isArray(previous.platforms) || !previous.managed ||
      typeof previous.managed !== 'object' || Array.isArray(previous.managed)) {
    throw new Error(`Invalid installation manifest: ${originalPath('.pertexo/manifest.json', move)}`);
  }
  const platforms = [...new Set([...previous.platforms, ...selected])].sort();
  if (!platforms.length || platforms.some(p => !PLATFORMS.includes(p))) throw new Error(`Select supported platforms: ${PLATFORMS.map(p => `--${p}`).join(' ')}`);
  const managed = {};
  const removals = [];
  const notes = [];
  if (move) {
    rebaseKnowledge(root, writes);
    notes.push('Upgrading Neo-Trellis. Review custom scripts and references outside the managed files.');
  }
  for (const [name, text] of Object.entries(scaffoldKnowledge())) if (!['AGENTS.md', '.pertexo/skills/knowledge.md'].includes(name) && current(name) === undefined) writes.set(name, text);
  for (const platform of platforms) {
    for (const [name, text] of Object.entries(platformFiles(platform))) {
      const source = originalPath(name, move);
      const existing = current(name);
      if (existing !== undefined && existing !== text && !matches(existing, previous.managed[source])) {
        throw new Error(`Locally modified integration; preserve or reconcile it before installing: ${source}`);
      }
      writes.set(name, text);
      managed[name] = digest(text);
    }
    const edits = integrationEdits(platform);
    if (platform === 'claude' && previous.platforms.includes('claude')) {
      edits.push({ path: '.claude/settings.json', hook: null });
    }
    for (const edit of edits) {
      const raw = current(edit.path);
      if (!edit.hook && raw === undefined) continue;
      const config = raw ? JSON.parse(raw) : {};
      if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error(`Invalid configuration: ${edit.path}`);
      config.hooks ??= {};
      if (!config.hooks || typeof config.hooks !== 'object' || Array.isArray(config.hooks)) throw new Error(`Invalid hooks: ${edit.path}`);
      const groups = config.hooks.SessionStart ?? [];
      if (!Array.isArray(groups)) throw new Error(`Invalid SessionStart hooks: ${edit.path}`);
      let removed = false;
      config.hooks.SessionStart = groups.flatMap(group => {
        if (!Array.isArray(group?.hooks)) return [group];
        const hooks = group.hooks.filter(hook => hook?.command !== HOOK_COMMAND && hook?.command !== LEGACY_HOOK);
        if (hooks.length === group.hooks.length) return [group];
        removed = true;
        return hooks.length ? [{ ...group, hooks }] : [];
      });
      if (edit.hook) config.hooks.SessionStart.push(edit.hook);
      else if (!removed) continue;
      if (!config.hooks.SessionStart.length) delete config.hooks.SessionStart;
      if (!Object.keys(config.hooks).length) delete config.hooks;
      if (!edit.hook && !Object.keys(config).length) {
        writes.delete(edit.path);
        if (!removals.includes(edit.path)) removals.push(edit.path);
      } else {
        writes.set(edit.path, JSON.stringify(config, null, 2) + '\n');
      }
    }
  }
  // Never use arbitrary manifest keys as deletion targets.
  function retire(name, active = false) {
    const oldHash = previous.managed[name];
    if (!oldHash) return;
    const existing = read(root, name);
    if (existing === undefined) return;
    if (matches(existing, oldHash)) removals.push(name);
    else if (active) throw new Error(`Locally modified integration; preserve or reconcile it before installing: ${name}`);
    else notes.push(`Retained locally modified retired integration: ${name}`);
  }
  if (!managed['.pertexo/runtime/session.mjs']) retire(originalPath('.pertexo/runtime/session.mjs', move));
  if (move) {
    retire('.pi/extensions/neo-trellis.ts');
    retire('.neo-trellis/skills/migrate.md');
    for (const dir of ['.agents', '.claude', '.pi']) {
      for (const suffix of ['', '-review', '-plan', '-prd', '-migrate']) {
        retire(`${dir}/skills/neo-trellis${suffix}/SKILL.md`, suffix !== '-migrate');
      }
    }
  }
  writes.set('AGENTS.md', mergeRouter(current('AGENTS.md')));
  if (platforms.includes('claude')) writes.set('CLAUDE.md', mergeRouter(current('CLAUDE.md')));
  writes.set('.pertexo/manifest.json', JSON.stringify({ version: 1, platforms, managed }, null, 2) + '\n');
  const original = current('.gitignore') ?? '';
  // Keep private knowledge ignored at its new location. Old backups stay put.
  const ignore = move ? original.replace(/^(!?\/?)[.]neo-trellis(?=\/|\r?$)/gm, '$1.pertexo') : original;
  if (ignore !== original) writes.set('.gitignore', ignore);
  const additions = ['.pertexo-backups/', '.pertexo/runtime-state/'].filter(line => !ignore.split(/\r?\n/).includes(line));
  if (additions.length) writes.set('.gitignore', ignore + (ignore && !ignore.endsWith('\n') ? '\n' : '') + additions.join('\n') + '\n');
  return { platforms, writes, removals, notes, move };
}

// Git may check out LF templates with CRLF endings on Windows.
function matches(text, hash) {
  return hash && (digest(text) === hash || digest(text.replaceAll('\r\n', '\n')) === hash);
}
