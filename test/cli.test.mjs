import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { digest } from '../src/storage.mjs';
import { REVIEW_SKILL, REVIEW_SKILL_MD } from '../src/review.mjs';

const cli = fileURLToPath(new URL('../bin/neo-trellis.mjs', import.meta.url));
test('CLI version comes from package metadata', () => {
  const expected = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  assert.equal(spawnSync(process.execPath, [cli, '--version'], { encoding: 'utf8' }).stdout.trim(), expected);
});
function fixture(t) { const root = fs.mkdtempSync(path.join(os.tmpdir(), 'neo-cli-')); t.after(() => fs.rmSync(root, { recursive: true, force: true })); return root; }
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
  const oldPath = '.neo-trellis/skills/knowledge.md';
  const oldSkill = '# Load map first\n';
  const custom = '# Local constraints\n';
  const oldRouter = '<!-- NEO-TRELLIS:START -->\nRead history first\n<!-- NEO-TRELLIS:END -->';
  const owned = {
    '.neo-trellis/map.md': '# Gallery\n[Notes](modules/gallery.md)\n',
    '.neo-trellis/modules/gallery.md': 'Legacy rendering rules\n',
    '.neo-trellis/spec/index.md': 'Cross-module contracts and stable rules. These are normative.\n',
    '.neo-trellis/routes.json': JSON.stringify({ version: 1, routes: [
      { paths: ['view/'], knowledge: ['.neo-trellis/modules/gallery.md'] },
    ] }),
    '.neo-trellis/prds/active/gallery/prd.md': 'Original scope\n',
  };
  for (const [name, text] of Object.entries(owned)) put(root, name, text);
  put(root, 'AGENTS.md', custom + oldRouter + '\nTail\n');
  put(root, 'CLAUDE.md', custom + oldRouter);
  put(root, oldPath, oldSkill);
  put(root, '.neo-trellis/manifest.json', JSON.stringify({
    version: 1, platforms: ['codex', 'claude'], managed: { [oldPath]: digest(oldSkill) },
  }));
  const entry = '.neo-trellis/skills/review.md';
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
    assert.equal(readFile(root, dir + '/skills/neo-trellis-review/SKILL.md'), REVIEW_SKILL_MD);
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
    const modulePath = '.neo-trellis/modules/gallery.md';
    const specPath = '.neo-trellis/spec/gallery.md';
    put(root, modulePath, 'Gallery viewer\n');
    put(root, specPath, history || '# Gallery\n');
    put(root, '.neo-trellis/map.md', '# Gallery\n[Viewer](modules/gallery.md)\n[Rules](spec/gallery.md)\n');
    put(root, '.neo-trellis/routes.json', JSON.stringify({ version: 1, routes: [
      { paths: ['./'], knowledge: [specPath] },
      { paths: ['view/'], knowledge: [modulePath] },
    ] }));
    runJson(root, 'init', '--codex');
    const first = ['AGENTS.md', 'task.md', '.neo-trellis/skills/review.md', '.neo-trellis/map.md',
      '.neo-trellis/routes.json'].map(name => readFile(root, name));
    initial ??= first;
    assert.deepEqual(first, initial);
    assert.ok(first[0].includes('.neo-trellis/skills/review.md'));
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
  put(root, '.neo-trellis/routes.json', JSON.stringify({ version: 1, routes: [{ paths: ['src/'], knowledge: ['.neo-trellis/spec/index.md'] }] }));
  const routed = run(root, 'route', 'src/foo.mjs', '--json');
  assert.deepEqual(JSON.parse(routed.stdout).knowledge, ['.neo-trellis/spec/index.md']);
  assert.equal(run(root, 'init', '--codex').status, 0);
  const nested = path.join(root, 'src'); fs.mkdirSync(nested);
  assert.equal(run(nested, 'doctor').status, 0);
  assert.deepEqual(JSON.parse(run(nested, 'route', 'src/foo.mjs', '--json').stdout).knowledge, ['.neo-trellis/spec/index.md']);
});

test('CLI antigravity and pi init pass doctor without hooks or session runtime', t => {
  const root = fixture(t);
  assert.equal(run(root, 'init', '--antigravity', '--pi').status, 0);
  assert.equal(fs.existsSync(path.join(root, '.agents/hooks.json')), false);
  assert.equal(fs.existsSync(path.join(root, '.pi/extensions/neo-trellis.ts')), false);
  assert.equal(fs.existsSync(path.join(root, '.neo-trellis/runtime/session.mjs')), false);
  assert.equal(run(root, 'doctor').status, 0);
});

test('CLI doctor distinguishes outdated Codex matcher from missing hook', t => {
  const root = fixture(t);
  assert.equal(run(root, 'init', '--codex').status, 0);
  put(root, '.codex/hooks.json', JSON.stringify({
    hooks: {
      SessionStart: [{ matcher: 'startup|resume|compact|clear', hooks: [{ type: 'command', command: 'node .neo-trellis/runtime/session.mjs', timeout: 10 }] }],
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
  assert.match(preview.stdout, /neo-trellis/);
  assert.match(preview.stdout, /PLAN/);
  assert.doesNotMatch(preview.stdout, /\x1b|"write":|\[object Object\]/);
  const ascii = spawnSync(process.execPath, [cli, 'init', '--codex', '--dry-run', '--cwd', root], { encoding: 'utf8', env: { ...process.env, NEO_TRELLIS_ASCII: '1' } });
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
