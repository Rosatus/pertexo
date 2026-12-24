import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { digest } from '../src/storage.mjs';
import { REVIEW_SKILL, REVIEW_SKILL_MD } from '../src/review.mjs';

const cli = fileURLToPath(new URL('../bin/pertexo.mjs', import.meta.url));
test('CLI version comes from package metadata', () => {
  const expected = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  assert.equal(spawnSync(process.execPath, [cli, '--version'], { encoding: 'utf8' }).stdout.trim(), expected);
});
function fixture(t) { const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pertexo-cli-')); t.after(() => fs.rmSync(root, { recursive: true, force: true })); return root; }
function run(root, ...args) { return spawnSync(process.execPath, [cli, ...args, '--cwd', root], { encoding: 'utf8' }); }
function put(root, name, text) { const dest = path.join(root, name); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, text); }
function readFile(root, name) { return fs.readFileSync(path.join(root, name), 'utf8'); }
function runJson(root, ...args) {
  const result = run(root, ...args, '--json');
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return JSON.parse(result.stdout);
}

test('CLI adds review to an old project without rewriting its decisions or custom instructions', t => {
  const root = fixture(t);
  const oldPath = '.pertexo/skills/knowledge.md';
  const oldSkill = '# Load map first\n';
  const custom = '# Local constraints\n';
  const oldRouter = '<!-- PERTEXO:START -->\nRead history first\n<!-- PERTEXO:END -->';
  const owned = {
    '.pertexo/map.md': '# Gallery\n[Notes](modules/gallery.md)\n',
    '.pertexo/modules/gallery.md': 'Legacy rendering rules\n',
    '.pertexo/spec/index.md': 'Cross-module contracts and stable rules. These are normative.\n',
    '.pertexo/routes.json': JSON.stringify({ version: 1, routes: [
      { paths: ['view/'], knowledge: ['.pertexo/modules/gallery.md'] },
    ] }),
    '.pertexo/prds/active/gallery/prd.md': 'Original scope\n',
  };
  for (const [name, text] of Object.entries(owned)) put(root, name, text);
  put(root, 'AGENTS.md', custom + oldRouter + '\nTail\n');
  put(root, 'CLAUDE.md', custom + oldRouter);
  put(root, oldPath, oldSkill);
  put(root, '.pertexo/manifest.json', JSON.stringify({
    version: 1, platforms: ['codex', 'claude'], managed: { [oldPath]: digest(oldSkill) },
  }));
  const entry = '.pertexo/skills/review.md';
  const preview = runJson(root, 'init', '--pi', '--antigravity', '--dry-run');
  assert.ok(preview.write.includes(entry));
  assert.equal(fs.existsSync(path.join(root, entry)), false);
  assert.equal(readFile(root, oldPath), oldSkill);
  const installed = runJson(root, 'init', '--pi', '--antigravity');
  assert.deepEqual(installed.write, preview.write);
  assert.equal(readFile(root, installed.result.backup + '/files/' + oldPath), oldSkill);
  for (const name of ['AGENTS.md', 'CLAUDE.md']) {
    const text = readFile(root, name);
    assert.ok(text.startsWith(custom));
    assert.ok(text.includes(entry));
    assert.doesNotMatch(text, /Read history first/);
  }
  assert.ok(readFile(root, 'AGENTS.md').endsWith('\nTail\n'));
  assert.equal(readFile(root, entry), REVIEW_SKILL);
  for (const dir of ['.agents', '.claude', '.pi']) {
    assert.equal(readFile(root, dir + '/skills/pertexo-review/SKILL.md'), REVIEW_SKILL_MD);
  }
  assert.equal(runJson(root, 'init', '--codex').result.changed, 0);
  assert.deepEqual(runJson(root, 'doctor').errors, []);
  const local = REVIEW_SKILL + '\nLocal instructions\n';
  put(root, entry, local);
  assert.ok(runJson(root, 'doctor').warnings.some(w => w.includes(entry)));
  const conflict = run(root, 'init', '--codex');
  assert.notEqual(conflict.status, 0);
  assert.match(conflict.stderr, /Locally modified integration.*skills\/review\.md/);
  assert.equal(readFile(root, entry), local);
  for (const [name, text] of Object.entries(owned)) assert.equal(readFile(root, name), text);
});

test('three projects expose the same first-pass evidence and separate history via scoped routes', t => {
  const sample = name => fs.readFileSync(new URL('./fixtures/review/' + name + '.md', import.meta.url), 'utf8');
  const task = sample('task');
  const histories = ['', sample('history-b'), sample('history-c')];
  const base = fixture(t);
  let initial;
  for (const [index, history] of histories.entries()) {
    const root = path.join(base, String(index));
    fs.mkdirSync(root);
    put(root, 'task.md', task);
    const modulePath = '.pertexo/modules/gallery.md';
    const specPath = '.pertexo/spec/gallery.md';
    put(root, modulePath, 'Gallery viewer\n');
    put(root, specPath, history || '# Gallery\n');
    put(root, '.pertexo/map.md', '# Gallery\n[Viewer](modules/gallery.md)\n[Rules](spec/gallery.md)\n');
    put(root, '.pertexo/routes.json', JSON.stringify({ version: 1, routes: [
      { paths: ['./'], knowledge: [specPath] },
      { paths: ['view/'], knowledge: [modulePath] },
    ] }));
    runJson(root, 'init', '--codex');
    const first = ['AGENTS.md', 'task.md', '.pertexo/skills/review.md', '.pertexo/map.md',
      '.pertexo/routes.json'].map(name => readFile(root, name));
    initial ??= first;
    assert.deepEqual(first, initial);
    assert.ok(first[0].includes('.pertexo/skills/review.md'));
    assert.equal(first[2], REVIEW_SKILL);
    assert.doesNotMatch(first.join('\n'), /并发解码|验收脚本|并发度/);
    const routed = runJson(root, 'route', 'view/gallery.mjs');
    assert.deepEqual(routed.knowledge, [modulePath, specPath]);
    assert.equal(readFile(root, specPath), history || '# Gallery\n');
    assert.deepEqual(runJson(root, 'doctor').errors, []);
  }
});

test('CLI fresh init, doctor and route work in a directory with spaces', t => {
  const parent = fixture(t); const root = path.join(parent, 'project with spaces'); fs.mkdirSync(root);
  assert.equal(run(root, 'init', '--codex', '--claude', '--pi', '--antigravity', '--dry-run').status, 0);
  assert.equal(fs.readdirSync(root).length, 0);
  const installed = run(root, 'init', '--codex', '--claude', '--pi', '--antigravity');
  assert.equal(installed.status, 0, installed.stderr);
  assert.equal(fs.existsSync(path.join(root, '.agents/hooks.json')), false);
  assert.equal(fs.existsSync(path.join(root, '.pi/extensions/neo-trellis.ts')), false);
  assert.equal(run(root, 'doctor').status, 0);
  put(root, '.pertexo/routes.json', JSON.stringify({ version: 1, routes: [{ paths: ['src/'], knowledge: ['.pertexo/spec/index.md'] }] }));
  const routed = run(root, 'route', 'src/foo.mjs', '--json');
  assert.deepEqual(JSON.parse(routed.stdout).knowledge, ['.pertexo/spec/index.md']);
  assert.equal(run(root, 'init', '--codex').status, 0);
  const nested = path.join(root, 'src'); fs.mkdirSync(nested);
  assert.equal(run(nested, 'doctor').status, 0);
  assert.deepEqual(JSON.parse(run(nested, 'route', 'src/foo.mjs', '--json').stdout).knowledge, ['.pertexo/spec/index.md']);
});

test('CLI antigravity and pi init pass doctor without hooks or session runtime', t => {
  const root = fixture(t);
  assert.equal(run(root, 'init', '--antigravity', '--pi').status, 0);
  assert.equal(fs.existsSync(path.join(root, '.agents/hooks.json')), false);
  assert.equal(fs.existsSync(path.join(root, '.pi/extensions/neo-trellis.ts')), false);
  assert.equal(fs.existsSync(path.join(root, '.pertexo/runtime/session.mjs')), false);
  assert.equal(run(root, 'doctor').status, 0);
});

test('CLI doctor distinguishes outdated Codex matcher from missing hook', t => {
  const root = fixture(t);
  assert.equal(run(root, 'init', '--codex').status, 0);
  put(root, '.codex/hooks.json', JSON.stringify({
    hooks: {
      SessionStart: [{ matcher: 'startup|resume|compact|clear', hooks: [{ type: 'command', command: 'node .pertexo/runtime/session.mjs', timeout: 10 }] }],
    },
  }));
  const outdated = run(root, 'doctor', '--json');
  assert.equal(outdated.status, 1);
  assert.ok(JSON.parse(outdated.stdout).errors.some(e => /Outdated SessionStart matcher/.test(e)));
  put(root, '.codex/hooks.json', JSON.stringify({ hooks: {} }));
  const missing = run(root, 'doctor', '--json');
  assert.equal(missing.status, 1);
  assert.ok(JSON.parse(missing.stdout).errors.some(e => /Missing SessionStart integration/.test(e)));
});
test('removed commands and switches cannot modify an existing project', t => {
  const root = fixture(t);
  put(root, '.trellis/notes.md', 'untouched');
  for (const args of [['migrate'], ['init', '--codex', '--yes'], ['init', '--codex', '--keep-trellis']]) {
    assert.equal(run(root, ...args).status, 1);
    assert.deepEqual(fs.readdirSync(root), ['.trellis']);
  }
  const preview = runJson(root, 'init', '--codex', '--dry-run');
  assert.deepEqual(Object.keys(preview.summary).sort(), ['bytesToWrite', 'filesToWrite']);
  runJson(root, 'init', '--codex');
  assert.equal(readFile(root, '.trellis/notes.md'), 'untouched');
  assert.doesNotMatch(run(root, '--help').stdout, /migrate|--yes|--keep-trellis/);
});

test('human output is readable without ANSI, JSON emits one object, errors are structured', t => {
  const root = fixture(t);
  const preview = run(root, 'init', '--codex', '--dry-run');
  assert.match(preview.stdout, /pertexo/);
  assert.match(preview.stdout, /PLAN/);
  assert.doesNotMatch(preview.stdout, /\x1b|"write":|\[object Object\]/);
  const ascii = spawnSync(process.execPath, [cli, 'init', '--codex', '--dry-run', '--cwd', root], { encoding: 'utf8', env: { ...process.env, PERTEXO_ASCII: '1' } });
  assert.match(ascii.stdout, /^[\x00-\x7f]*$/);
  const help = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' }).stdout;
  assert.match(help, /Commands[\s\S]*Options/);
  const result = JSON.parse(run(root, 'init', '--codex', '--json').stdout);
  assert.ok(result.result.changed > 0);
  assert.equal(JSON.parse(run(root, 'init', '--codex', '--json').stdout).result.changed, 0);
  assert.deepEqual(JSON.parse(run(root, 'doctor', '--json').stdout).errors, []);
  const error = run(root, 'unknown', '--json');
  assert.equal(error.status, 1);
  assert.match(JSON.parse(error.stdout).error, /Unknown command/);
});

test('Neo-Trellis upgrade previews the move, preserves records and installs one current router and hook', t => {
  const root = fixture(t);
  const old = '.neo-trellis';
  const skill = '.agents/skills/neo-trellis/SKILL.md';
  const legacy = 'name: neo-trellis\n';
  const hook = 'node .neo-trellis/runtime/session.mjs';
  const hooks = { hooks: { SessionStart: [{ matcher: 'startup|compact', hooks: [
    { type: 'command', command: hook }, { type: 'command', command: 'echo user' },
  ] }] } };
  const manifest = { version: 1, platforms: ['codex', 'claude', 'pi'], managed: {
    [skill]: digest(legacy), [old + '/skills/knowledge.md']: digest(legacy),
  } };
  const router = 'before\n<!-- NEO-TRELLIS:START -->\nold\n<!-- NEO-TRELLIS:END -->\nafter\n';
  const attachment = Buffer.from([0, 255, 0, 128, 1]);
  const index = JSON.stringify({ version: 1, routes: [
    { paths: ['src/', './.neo-trellis/spec/'], knowledge: ['.neo-trellis/modules/支付.md', 'docs/guide.md'] },
    { paths: ['src/pay/'], knowledge: ['.neo-trellis\\spec\\index.md'] },
  ], note: '.neo-trellis/old' });
  const record = 'Reviewed with neo-trellis-plan.\r\n`[old](../../../../.neo-trellis/map.md)`\r\n';
  const files = {
    'AGENTS.md': router, 'CLAUDE.md': router, '.codex/hooks.json': JSON.stringify(hooks),
    '.claude/settings.json': JSON.stringify(hooks), '.gitignore': '.neo-trellis-backups/\n/.neo-trellis/private/\n',
    [skill]: legacy.replaceAll('\n', '\r\n'), '.agents/skills/neo-trellis/other.md': 'custom',
    '.neo-trellis/skills/knowledge.md': legacy, '.neo-trellis/manifest.json': JSON.stringify(manifest),
    '.neo-trellis/map.md': '[Module](modules/支付.md)\n[Contract](../.neo-trellis/spec/index.md#one)\n',
    '.neo-trellis/routes.json': index, '.neo-trellis/modules/支付.md': '中文', 'docs/guide.md': 'guide',
    '.neo-trellis/prds/archive/p/prd.md': record, '.neo-trellis/prds/active/a/file.bin': attachment,
    '.neo-trellis/plans/p/plan.md': record, '.neo-trellis-backups/history': 'preserve', '.trellis/index': 'unrelated',
  };
  for (const [name, text] of Object.entries(files)) put(root, name, text);
  assert.match(run(path.join(root, old, 'modules'), 'doctor').stderr, /pertexo init --dry-run/);
  const preview = runJson(root, 'init', '--dry-run');
  assert.deepEqual(preview.move, { from: old, to: '.pertexo' });
  assert.deepEqual(preview.platforms, manifest.platforms.toSorted());
  assert.deepEqual(preview.remove, [skill]);
  assert.ok(preview.write.includes('.pertexo/routes.json'));
  for (const [name, data] of Object.entries(files)) assert.deepEqual(fs.readFileSync(path.join(root, name)), Buffer.from(data));
  for (const dir of ['.pertexo', '.pertexo-backups']) assert.equal(fs.existsSync(path.join(root, dir)), false);
  const result = runJson(root, 'init');
  assert.deepEqual(result.write, preview.write);
  assert.equal(fs.existsSync(path.join(root, old)), false);
  assert.equal(fs.existsSync(path.join(root, skill)), false);
  for (const name of ['AGENTS.md', 'CLAUDE.md']) {
    const content = readFile(root, name);
    assert.match(content, /^before\n<!-- PERTEXO:START -->[\s\S]+<!-- PERTEXO:END -->\nafter\n$/);
    assert.doesNotMatch(content, /neo-trellis/i);
  }
  assert.deepEqual(JSON.parse(readFile(root, '.claude/settings.json')).hooks.SessionStart[0].hooks, [hooks.hooks.SessionStart[0].hooks[1]]);
  const commands = JSON.parse(readFile(root, '.codex/hooks.json')).hooks.SessionStart.flatMap(group => group.hooks.map(h => h.command));
  assert.deepEqual(commands, ['echo user', 'node .pertexo/runtime/session.mjs']);
  assert.ok(readFile(root, '.gitignore').startsWith('.neo-trellis-backups/\n/.pertexo/private/\n'));
  const backup = result.result.backup + '/files/';
  assert.equal(readFile(root, backup + old + '/routes.json'), index);
  assert.equal(readFile(root, backup + skill), files[skill]);
  for (const file of ['.pertexo/prds/active/a/file.bin', backup + old + '/prds/active/a/file.bin']) {
    assert.deepEqual(fs.readFileSync(path.join(root, file)), attachment);
  }
  for (const file of ['.pertexo/plans/p/plan.md', '.pertexo/prds/archive/p/prd.md']) assert.equal(readFile(root, file), record);
  for (const name of ['.trellis/index', '.neo-trellis-backups/history', '.agents/skills/neo-trellis/other.md']) assert.equal(readFile(root, name), files[name]);
  assert.equal(readFile(root, '.pertexo/map.md'), files[old + '/map.md'].replace('.neo-trellis/', '.pertexo/'));
  assert.equal(JSON.parse(readFile(root, '.pertexo/routes.json')).note, '.neo-trellis/old');
  assert.deepEqual(runJson(root, 'route', 'src/pay/a.js').knowledge, ['.pertexo/modules/支付.md', '.pertexo/spec/index.md', 'docs/guide.md']);
  assert.doesNotMatch(readFile(root, '.pertexo/manifest.json'), /neo-trellis/);
  assert.deepEqual(runJson(root, 'doctor').errors, []);
  assert.equal(runJson(root, 'init').result.changed, 0);
});

test('fresh package and integrations expose only the new names', t => {
  const root = fixture(t);
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url)));
  assert.equal(pkg.name, 'pertexo');
  assert.deepEqual(pkg.bin, { pertexo: 'bin/pertexo.mjs' });
  runJson(root, 'init', '--codex', '--claude', '--pi', '--antigravity');
  const manifest = JSON.parse(readFile(root, '.pertexo/manifest.json'));
  for (const name of Object.keys(manifest.managed)) {
    assert.doesNotMatch(name + readFile(root, name), /neo-trellis/i);
    if (name.endsWith('/SKILL.md')) assert.equal(readFile(root, name).split('\n')[1], 'name: ' + name.split('/').at(-2));
  }
  assert.equal(fs.existsSync(path.join(root, '.neo-trellis')), false);
});
