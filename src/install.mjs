import { scaffoldKnowledge, ROUTER } from './knowledge.mjs';
import { platformFiles, integrationEdits, PLATFORMS, HOOK_COMMAND } from './platforms.mjs';
import { read, digest } from './storage.mjs';

export { PLATFORMS };
export function mergeRouter(existing = '') {
  const start = '<!-- NEO-TRELLIS:START -->';
  const end = '<!-- NEO-TRELLIS:END -->';
  const block = `${start}\n${ROUTER.trim()}\n${end}`;
  if (existing.includes(start) !== existing.includes(end)) throw new Error('Malformed neo-trellis managed block');
  if (existing.includes(start)) {
    if (existing.indexOf(end) < existing.indexOf(start) || existing.split(start).length !== 2 || existing.split(end).length !== 2) throw new Error('Ambiguous neo-trellis managed block');
    return existing.slice(0, existing.indexOf(start)) + block + existing.slice(existing.indexOf(end) + end.length);
  }
  return existing + (existing && !existing.endsWith('\n') ? '\n' : '') + (existing ? '\n' : '') + block + '\n';
}
export function planInstall(root, selected, base = { writes: new Map(), removals: [], notes: [] }) {
  const writes = new Map(base.writes);
  const current = name => writes.has(name) ? writes.get(name) : base.removals.includes(name) ? undefined : read(root, name);
  const oldText = read(root, '.neo-trellis/manifest.json');
  const previous = oldText ? JSON.parse(oldText) : { platforms: [], managed: {} };
  const platforms = [...new Set([...previous.platforms, ...selected])].sort();
  if (!platforms.length || platforms.some(p => !PLATFORMS.includes(p))) throw new Error(`Select supported platforms: ${PLATFORMS.map(p => `--${p}`).join(' ')}`);
  const managed = { ...previous.managed };
  const desired = new Set();
  const removals = [...base.removals];
  const notes = [...base.notes];
  for (const [name, text] of Object.entries(scaffoldKnowledge())) if (!['AGENTS.md', '.neo-trellis/skills/knowledge.md'].includes(name) && current(name) === undefined) writes.set(name, text);
  for (const platform of platforms) {
    for (const [name, text] of Object.entries(platformFiles(platform))) {
      desired.add(name);
      const existing = current(name);
      if (existing !== undefined && existing !== text && (!managed[name] || digest(existing) !== managed[name])) throw new Error(`Locally modified integration; preserve or reconcile it before installing: ${name}`);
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
        const hooks = group.hooks.filter(hook => hook?.command !== HOOK_COMMAND);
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
  for (const name of ['.pi/extensions/neo-trellis.ts', '.neo-trellis/runtime/session.mjs']) {
    const oldHash = previous.managed[name];
    if (!oldHash || desired.has(name)) continue;
    const existing = current(name);
    if (existing === undefined) {
      delete managed[name];
    } else if (digest(existing) === oldHash) {
      if (!removals.includes(name)) removals.push(name);
      delete managed[name];
    } else {
      delete managed[name];
      notes.push(`Retained locally modified retired integration: ${name}`);
    }
  }
  writes.set('AGENTS.md', mergeRouter(current('AGENTS.md')));
  if (platforms.includes('claude')) writes.set('CLAUDE.md', mergeRouter(current('CLAUDE.md')));
  writes.set('.neo-trellis/manifest.json', JSON.stringify({ version: 1, platforms, managed }, null, 2) + '\n');
  const ignore = current('.gitignore') ?? '';
  const additions = ['.neo-trellis-backups/', '.neo-trellis/runtime-state/'].filter(line => !ignore.split(/\r?\n/).includes(line));
  if (additions.length) writes.set('.gitignore', ignore + (ignore && !ignore.endsWith('\n') ? '\n' : '') + additions.join('\n') + '\n');
  return { writes, removals: removals.filter(name => !writes.has(name)), notes, retirement: base.retirement };
}
