import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { planInstall } from '../src/install.mjs';
import { applyPlan, digest, read, safePath } from '../src/storage.mjs';
import { PRD_SKILL_MD, PRD_SKILL } from '../src/prd.mjs';
import { PLAN_SKILL_MD, PLAN_SKILL } from '../src/plan.mjs';

function fixture(t) { const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pertexo-install-')); t.after(() => fs.rmSync(root, { recursive: true, force: true })); return root; }
test('PRD skill installs on all hosts and reinit preserves user PRDs', t => {
  const root = fixture(t);
  applyPlan(root, planInstall(root, ['codex', 'claude', 'pi']));
  for (const dir of ['.agents', '.claude', '.pi']) {
    assert.equal(read(root, `${dir}/skills/pertexo-prd/SKILL.md`), PRD_SKILL_MD);
  }
  assert.equal(read(root, '.pertexo/skills/prd.md'), PRD_SKILL);
  for (const state of ['drafts', 'active', 'archive']) {
    const dir = path.join(root, '.pertexo/prds', state, 'example');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'prd.md'), `User-owned ${state}`);
  }
  assert.equal(applyPlan(root, planInstall(root, ['codex'])).changed, 0);
  for (const state of ['drafts', 'active', 'archive']) {
    assert.equal(read(root, `.pertexo/prds/${state}/example/prd.md`), `User-owned ${state}`);
  }
  fs.appendFileSync(path.join(root, '.agents/skills/pertexo-prd/SKILL.md'), '\nUser customization');
  assert.throws(() => planInstall(root, ['codex']), /Locally modified integration/);
});
test('retiring managed skills preserves edits and unrelated files, and backs up originals', t => {
  const root = fixture(t);
  const name = '.agents/skills/neo-trellis-migrate/SKILL.md';
  const custom = '.neo-trellis/skills/migrate.md';
  const managed = { [name]: digest('original'), [custom]: digest('original') };
  const files = {
    [name]: 'original', [custom]: 'edited',
    '.agents/skills/neo-trellis-migrate/notes.md': 'local notes',
    '.pi/skills/neo-trellis-migrate/SKILL.md': 'not managed',
    '.neo-trellis/manifest.json': JSON.stringify({ version: 1, platforms: ['codex'], managed }),
  };
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
  const plan = planInstall(root, []);
  assert.deepEqual(plan.removals, [name]);
  assert.ok(plan.notes.some(note => note.includes(custom)));
  assert.equal(read(root, name), 'original');
  const { backup } = applyPlan(root, plan);
  assert.equal(read(root, name), undefined);
  assert.equal(read(root, backup + '/files/' + name), 'original');
  assert.equal(read(root, '.pertexo/skills/migrate.md'), 'edited');
  assert.equal(read(root, '.agents/skills/neo-trellis-migrate/notes.md'), 'local notes');
  assert.equal(read(root, '.pi/skills/neo-trellis-migrate/SKILL.md'), 'not managed');
  const updated = JSON.parse(read(root, '.pertexo/manifest.json'));
  assert.equal(updated.managed[name], undefined);
  assert.equal(updated.managed[custom], undefined);
  assert.equal(applyPlan(root, planInstall(root, [])).changed, 0);
});

test('install preserves custom instructions and hooks, rerun is idempotent', t => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, 'AGENTS.md'), '# User instructions\n');
  fs.mkdirSync(path.join(root, '.claude'));
  fs.writeFileSync(path.join(root, '.claude/settings.json'), JSON.stringify({ env: { CUSTOM: '1' }, hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'echo custom' }] }] } }));
  applyPlan(root, planInstall(root, ['claude', 'codex', 'pi']));
  assert.match(read(root, 'AGENTS.md'), /User instructions/);
  const config = JSON.parse(read(root, '.claude/settings.json'));
  assert.equal(config.env.CUSTOM, '1');
  assert.equal(config.hooks.SessionStart[0].hooks[0].command, 'echo custom');
  assert.equal(applyPlan(root, planInstall(root, ['claude'])).changed, 0);
});
test('upgrading a PRD-only installation adds planning and preserves ongoing delivery records', t => {
  const root = fixture(t);
  const records = {
    '.pertexo/plans/catalog/plan.md': '# Catalog\nSlice S1 → catalog-import\n',
    '.pertexo/prds/active/catalog-import/prd.md': '# Import\nParent: catalog / S1\n',
    '.pertexo/prds/archive/catalog-init/prd.md': '# Initialize\nStatus: completed\n',
  };
  const prdPath = '.agents/skills/pertexo-prd/SKILL.md';
  const oldSkill = '# Previously installed PRD workflow\n';
  const manifest = { version: 1, platforms: ['codex'], managed: { [prdPath]: digest(oldSkill) } };
  for (const [file, text] of Object.entries({ ...records, [prdPath]: oldSkill, '.pertexo/manifest.json': JSON.stringify(manifest) })) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }

  applyPlan(root, planInstall(root, ['claude', 'pi']));
  for (const host of ['.agents', '.claude', '.pi']) {
    assert.equal(read(root, `${host}/skills/pertexo-plan/SKILL.md`), PLAN_SKILL_MD);
  }
  assert.equal(read(root, '.pertexo/skills/plan.md'), PLAN_SKILL);
  assert.equal(read(root, prdPath), PRD_SKILL_MD);
  for (const router of ['AGENTS.md', 'CLAUDE.md']) {
    assert.ok(read(root, router).includes('.pertexo/skills/plan.md'));
  }
  assert.equal(applyPlan(root, planInstall(root, ['codex'])).changed, 0);
  const { managed } = JSON.parse(read(root, '.pertexo/manifest.json'));
  for (const [file, text] of Object.entries(records)) {
    assert.equal(read(root, file), text);
    assert.equal(managed[file], undefined);
  }
  fs.appendFileSync(path.join(root, '.pertexo/skills/plan.md'), 'Local workflow');
  assert.throws(() => planInstall(root, ['codex']), /Locally modified integration/);
});
test('knowledge is preserved while modified managed code blocks refresh', t => {
  const root = fixture(t);
  applyPlan(root, planInstall(root, ['codex']));
  fs.writeFileSync(path.join(root, '.pertexo/map.md'), '# My project\n');
  applyPlan(root, planInstall(root, ['pi']));
  assert.equal(read(root, '.pertexo/map.md'), '# My project\n');
  fs.appendFileSync(path.join(root, '.pertexo/runtime/session.mjs'), '\n// custom\n');
  assert.throws(() => planInstall(root, ['codex']), /Locally modified/);
});
test('plan is read only and applying backs up exact replaced files', t => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, 'AGENTS.md'), 'original');
  const plan = planInstall(root, ['codex']);
  assert.equal(fs.existsSync(path.join(root, '.pertexo')), false);
  const { backup } = applyPlan(root, plan);
  assert.equal(fs.readFileSync(path.join(root, backup, 'files/AGENTS.md'), 'utf8'), 'original');
  assert.throws(() => safePath(root, '../escape'), /escapes/);
});
test('apply failure restores removed directories and overwritten files', t => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, 'old'));
  fs.writeFileSync(path.join(root, 'old/runtime'), 'legacy');
  fs.writeFileSync(path.join(root, 'existing'), 'original');
  const originalRename = fs.renameSync;
  t.mock.method(fs, 'renameSync', (source, target) => {
    if (target.endsWith('second')) throw new Error('simulated disk error');
    return originalRename(source, target);
  });
  assert.throws(() => applyPlan(root, { writes: new Map([['existing', 'replacement'], ['second', 'new']]), removals: ['old'] }), /restored/);
  assert.equal(fs.readFileSync(path.join(root, 'existing'), 'utf8'), 'original');
  assert.equal(fs.readFileSync(path.join(root, 'old/runtime'), 'utf8'), 'legacy');
  assert.equal(fs.existsSync(path.join(root, 'second')), false);
});

test('antigravity and pi install skills without hooks or runtime, and coexist with codex', t => {
  const root = fixture(t);
  applyPlan(root, planInstall(root, ['antigravity', 'pi']));
  assert.equal(read(root, '.agents/skills/pertexo-prd/SKILL.md'), PRD_SKILL_MD);
  assert.equal(read(root, '.agents/skills/pertexo-plan/SKILL.md'), PLAN_SKILL_MD);
  assert.equal(read(root, '.pi/skills/pertexo-prd/SKILL.md'), PRD_SKILL_MD);
  assert.equal(read(root, '.agents/hooks.json'), undefined);
  assert.equal(read(root, '.pi/extensions/neo-trellis.ts'), undefined);
  assert.equal(read(root, '.pertexo/runtime/session.mjs'), undefined);
  assert.equal(read(root, '.codex/hooks.json'), undefined);
  assert.equal(read(root, 'CLAUDE.md'), undefined);
  assert.equal(applyPlan(root, planInstall(root, ['antigravity', 'pi'])).changed, 0);
  // Adding codex shares .agents/skills cleanly and adds the session runtime.
  applyPlan(root, planInstall(root, ['codex']));
  assert.ok(read(root, '.codex/hooks.json'));
  assert.ok(read(root, '.pertexo/runtime/session.mjs'));
  assert.equal(applyPlan(root, planInstall(root, ['codex', 'antigravity', 'pi'])).changed, 0);
});

test('upgrading legacy pi retires unmodified extension and unused runtime, keeping locally modified ones', t => {
  const root = fixture(t);
  const oldExt = '// legacy pi extension\n';
  const oldRuntime = '// legacy runtime\n';
  const manifest = {
    version: 1,
    platforms: ['pi'],
    managed: {
      'other-integration.txt': digest('keep'),
      '.pi/extensions/neo-trellis.ts': digest(oldExt),
      '.neo-trellis/runtime/session.mjs': digest(oldRuntime),
    },
  };
  for (const [file, text] of Object.entries({
    'other-integration.txt': 'keep',
    '.pi/extensions/neo-trellis.ts': oldExt,
    '.neo-trellis/runtime/session.mjs': oldRuntime,
    '.neo-trellis/manifest.json': JSON.stringify(manifest),
  })) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
  applyPlan(root, planInstall(root, ['pi']));
  assert.equal(read(root, '.pi/extensions/neo-trellis.ts'), undefined);
  assert.equal(read(root, '.pertexo/runtime/session.mjs'), undefined);
  assert.equal(read(root, 'other-integration.txt'), 'keep');
  const updated = JSON.parse(read(root, '.pertexo/manifest.json'));
  assert.equal(updated.managed['.pi/extensions/neo-trellis.ts'], undefined);
  assert.equal(updated.managed['.pertexo/runtime/session.mjs'], undefined);

  // Locally modified retired file is preserved and noted rather than deleted.
  const customRoot = fixture(t);
  for (const [file, text] of Object.entries({
    '.pi/extensions/neo-trellis.ts': oldExt + '// user edit\n',
    '.neo-trellis/manifest.json': JSON.stringify({
      version: 1,
      platforms: ['pi'],
      managed: { '.pi/extensions/neo-trellis.ts': digest(oldExt) },
    }),
  })) {
    fs.mkdirSync(path.dirname(path.join(customRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(customRoot, file), text);
  }
  const plan = planInstall(customRoot, ['pi']);
  assert.ok(plan.notes.some(n => n.includes('.pi/extensions/neo-trellis.ts')));
  applyPlan(customRoot, plan);
  assert.equal(read(customRoot, '.pi/extensions/neo-trellis.ts'), oldExt + '// user edit\n');
});

test('upgrading Claude removes the legacy command and keeps sibling hooks', t => {
  const root = fixture(t);
  applyPlan(root, planInstall(root, ['claude']));
  assert.equal(read(root, '.claude/settings.json'), undefined);
  const userHook = { type: 'command', command: 'echo user' };
  const config = { env: { CUSTOM: '1' }, hooks: { SessionStart: [{ matcher: 'clear', hooks: [userHook] }] } };
  const legacy = structuredClone(config);
  legacy.hooks.SessionStart[0].hooks.push({ type: 'command', command: 'node .neo-trellis/runtime/session.mjs', timeout: 10 });
  fs.writeFileSync(path.join(root, '.claude/settings.json'), JSON.stringify(legacy).replaceAll('/', '\\/'));
  applyPlan(root, planInstall(root, ['claude']));
  assert.deepEqual(JSON.parse(read(root, '.claude/settings.json')), config);
  assert.equal(read(root, '.pertexo/runtime/session.mjs'), undefined);
  assert.equal(applyPlan(root, planInstall(root, ['claude'])).changed, 0);

  // When .claude/settings.json only held the legacy hook, remove the empty file cleanly.
  const emptyRoot = fixture(t);
  applyPlan(emptyRoot, planInstall(emptyRoot, ['claude']));
  fs.mkdirSync(path.join(emptyRoot, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(emptyRoot, '.claude/settings.json'), JSON.stringify({
    hooks: {
      SessionStart: [{ matcher: 'startup|resume|clear|compact', hooks: [{ type: 'command', command: 'node .neo-trellis/runtime/session.mjs', timeout: 10 }] }],
    },
  }));
  applyPlan(emptyRoot, planInstall(emptyRoot, ['claude']));
  assert.equal(read(emptyRoot, '.claude/settings.json'), undefined);
  assert.equal(applyPlan(emptyRoot, planInstall(emptyRoot, ['claude'])).changed, 0);
});

function oldProject(t) {
  const root = fixture(t);
  const skill = '.agents/skills/neo-trellis-plan/SKILL.md';
  fs.mkdirSync(path.join(root, '.neo-trellis'));
  fs.mkdirSync(path.dirname(path.join(root, skill)), { recursive: true });
  fs.writeFileSync(path.join(root, skill), 'original');
  fs.writeFileSync(path.join(root, '.neo-trellis/map.md'), 'custom map');
  fs.writeFileSync(path.join(root, '.neo-trellis/manifest.json'), JSON.stringify({
    version: 1, platforms: ['codex'], managed: { [skill]: digest('original') },
  }));
  return { root, skill };
}

test('unsafe or ambiguous upgrades fail before making any changes', t => {
  for (const [mutate, reason] of [
    [root => fs.mkdirSync(path.join(root, '.pertexo')), /Both/],
    [root => fs.unlinkSync(path.join(root, '.neo-trellis/manifest.json')), /Missing/],
    [root => fs.writeFileSync(path.join(root, '.neo-trellis/manifest.json'), '{}'), /Invalid/],
    [root => fs.writeFileSync(path.join(root, '.neo-trellis/routes.json'), '{'), /JSON|Unexpected|Expected/],
    [(root, skill) => fs.appendFileSync(path.join(root, skill), 'custom'), /Locally modified/],
    [root => fs.writeFileSync(path.join(root, 'AGENTS.md'), '<!-- NEO-TRELLIS:START -->'), /Malformed/],
    [root => fs.writeFileSync(path.join(root, 'AGENTS.md'), '<!-- NEO-TRELLIS:START --><!-- PERTEXO:END -->'), /Ambiguous/],
    [root => fs.symlinkSync(root, path.join(root, '.neo-trellis/loop'), 'junction'), /symlink/],
  ]) {
    const { root, skill } = oldProject(t);
    mutate(root, skill);
    assert.throws(() => planInstall(root, []), reason);
    assert.equal(read(root, '.neo-trellis/map.md'), 'custom map');
    assert.equal(fs.existsSync(path.join(root, '.pertexo-backups')), false);
  }
});

test('a write failure after the rename restores the legacy tree and host integrations', t => {
  const { root, skill } = oldProject(t);
  const plan = planInstall(root, []);
  const rename = fs.renameSync;
  t.mock.method(fs, 'renameSync', (source, target) => {
    if (target.endsWith('manifest.json')) throw new Error('simulated disk failure');
    return rename(source, target);
  });
  assert.throws(() => applyPlan(root, plan), /restored/);
  assert.equal(read(root, '.neo-trellis/map.md'), 'custom map');
  assert.equal(read(root, skill), 'original');
  assert.equal(read(root, 'AGENTS.md'), undefined);
  assert.equal(fs.existsSync(path.join(root, '.pertexo')), false);
  assert.equal(read(root, '.agents/skills/pertexo-plan/SKILL.md'), undefined);
  const [backup] = fs.readdirSync(path.join(root, '.pertexo-backups'));
  assert.equal(read(root, '.pertexo-backups/' + backup + '/.gitignore'), '*\n');
});

test('a destination created after preview is never replaced', t => {
  const { root } = oldProject(t);
  const plan = planInstall(root, []);
  fs.mkdirSync(path.join(root, '.pertexo'));
  fs.writeFileSync(path.join(root, '.pertexo/map.md'), 'concurrent');
  assert.throws(() => applyPlan(root, plan), /already exists/);
  assert.equal(read(root, '.pertexo/map.md'), 'concurrent');
  assert.equal(read(root, '.neo-trellis/map.md'), 'custom map');
});
