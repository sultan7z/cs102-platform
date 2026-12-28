import { execFile, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, readdir, mkdtemp, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { judge, ownError } from '../java-test/judge.ts';

const root = path.join(import.meta.dirname, '../dist');
const casesDir = path.join(import.meta.dirname, '../java/cases');
const jdk = process.env.JDK8_HOME ?? '/usr/lib/jvm/java-8-openjdk-amd64';
const wanted = process.argv.slice(2);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' };
const env = { ...process.env, JAVA_TOOL_OPTIONS: '', _JAVA_OPTIONS: '' };
delete env.JAVA_TOOL_OPTIONS;
delete env._JAVA_OPTIONS;

const sh = (cmd, args, { cwd, input = '', timeout = 20000 } = {}) => new Promise((resolve) => {
  const child = execFile(cmd, args, { cwd, env, timeout }, (error, stdout, stderr) => resolve({ stdout, stderr, killed: !!error?.killed, code: error ? error.code ?? 1 : 0 }));
  child.stdin.on('error', () => {});
  child.stdin.end(input);
});

async function loadCases() {
  const names = (await readdir(casesDir)).filter((n) => !wanted.length || wanted.includes(n));
  return Promise.all(names.map(async (name) => {
    const dir = path.join(casesDir, name);
    const entries = await readdir(dir);
    const names = entries.filter((f) => f.endsWith('.java'));
    const files = Object.fromEntries(await Promise.all(names.map(async (f) => [f, await readFile(path.join(dir, f), 'utf8')])));
    const stdin = entries.includes('stdin.txt') ? await readFile(path.join(dir, 'stdin.txt'), 'utf8') : '';
    const out = await mkdtemp(path.join(tmpdir(), 'poc-'));
    const work = await mkdtemp(path.join(tmpdir(), 'poc-work-'));
    const javac = await sh(`${jdk}/bin/javac`, ['-encoding', 'UTF-8', '-d', out, ...names.map((f) => path.join(dir, f))]);
    const java = javac.code ? null : await sh(`${jdk}/bin/java`, ['-Dfile.encoding=UTF-8', '-cp', out, 'Main'], { cwd: work, input: stdin, timeout: 8000 });
    const expected = java
      ? { stdout: java.stdout, error: ownError(java.stderr, files), neverEnds: java.killed }
      : { compileErrors: [...javac.stderr.matchAll(/(\w+\.java):(\d+): error: (.*)/g)].map((m) => `${m[1]}:${m[2]}: ${m[3]}`).join('\n') };
    return { name, files, stdin, expected, realErr: java?.stderr };
  }));
}

const server = createServer(async (req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  try {
    const body = await readFile(file.endsWith('/') ? file + 'index.html' : file);
    const type = { 'content-type': mime[path.extname(file)] ?? 'application/octet-stream', 'accept-ranges': 'bytes' };
    const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '');
    if (!range) return void res.writeHead(200, { ...type, 'content-length': body.length }).end(req.method === 'HEAD' ? undefined : body);
    const from = +range[1];
    const to = Math.min(range[2] ? +range[2] : body.length - 1, body.length - 1);
    res.writeHead(206, { ...type, 'content-range': `bytes ${from}-${to}/${body.length}`, 'content-length': to - from + 1 }).end(body.subarray(from, to + 1));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/java-test/index.html`;

async function chromiumBrowser() {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const requests = new Set();
  if (process.env.DEBUG) { page.on('console', (m) => console.log('  console:', m.text())); page.on('pageerror', (e) => console.log('  pageerror:', e.message)); page.on('requestfailed', (r) => console.log('  failed:', r.url(), r.failure()?.errorText)); }
  page.on('request', (r) => requests.add(new URL(r.url()).origin));
  await page.goto(url);
  return {
    version: `Chromium ${browser.version()}`,
    /** MB that JavaScript and the arrays of Java hold after a forced collection. */
    memory: async () => {
      const cdp = await page.context().newCDPSession(page);
      for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage');
      const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage');
      return (usedSize + backingStorageSize) / 1e6;
    },
    evaluate: (body, arg) => page.evaluate(`(async (arg) => { ${body} })(${JSON.stringify(arg)})`),
    origins: () => [...requests],
    screenshot: async () => page.screenshot({ fullPage: true }),
    close: () => browser.close(),
  };
}

async function webkitBrowser() {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const driver = spawn('xvfb-run', ['-a', 'dbus-run-session', '--', 'WebKitWebDriver', `--port=${port}`], { env: { ...process.env, WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'softpipe' }, stdio: 'ignore', detached: true });
  const call = async (method, route, body) => {
    const res = await fetch(`http://127.0.0.1:${port}${route}`, { method, body: body && JSON.stringify(body) });
    const { value } = await res.json();
    if (!res.ok) throw new Error(`${value.error}: ${value.message}`);
    return value;
  };
  for (let i = 0; ; i++) {
    try { await call('GET', '/status'); break; } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 250)); }
  }
  const minibrowser = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser';
  const session = await call('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: minibrowser, args: ['--automation'] } } } });
  const at = `/session/${session.sessionId}`;
  await call('POST', `${at}/timeouts`, { script: 60000, pageLoad: 60000 });
  await call('POST', `${at}/url`, { url });
  return {
    version: `WebKitGTK ${session.capabilities.browserVersion}`,
    async evaluate(body, arg) {
      const { ok, error } = await call('POST', `${at}/execute/async`, { script: `const [arg, done] = arguments; (async () => { ${body} })().then((ok) => done({ ok }), (e) => done({ error: String(e) }));`, args: [arg ?? null] });
      if (error) throw new Error(error);
      return ok;
    },
    origins: () => [],
    screenshot: async () => Buffer.from(await call('GET', `${at}/screenshot`), 'base64'),
    async close() { await call('DELETE', at).catch(() => {}); process.kill(-driver.pid); },
  };
}

if (wanted[0] === '--expected') {
  wanted.length = 0;
  const cases = await loadCases();
  await writeFile(path.join(import.meta.dirname, '../java-test/checks.json'), JSON.stringify(cases.map(({ realErr, ...test }) => test), null, 1) + '\n');
  console.log(`checks.json: ${cases.length} programs run on the real JDK 8`);
  process.exit(0);
}
async function loadContent() {
  const { topics } = await import('../content/index.ts');
  const { testsFile } = await import('../content/snippets.ts');
  return Promise.all(topics.filter((t) => !wanted.length || wanted.includes(t.id)).map(async (topic) => {
    const recorded = JSON.parse(await readFile(path.join(import.meta.dirname, `../content/recorded/${topic.id}.json`), 'utf8'));
    const programs = [
      { name: 'example', files: topic.lesson.example.files, runs: [['Main', '']], want: [recorded.example.output] },
      ...topic.traces.map((t) => ({ name: t.id, files: t.files, runs: [['Main', '']], want: [recorded[t.id].output] })),
      ...topic.problems.map((p) => ({ name: p.id, files: { ...p.starter, ...p.solution, 'Tests.java': testsFile(p.tests) }, runs: p.tests.map((t, i) => [`Test${i + 1}`, t.stdin ?? '']), want: recorded[p.id].tests })),
    ];
    return programs.map((p) => ({ ...p, name: `${topic.id}/${p.name}` }));
  })).then((all) => all.flat());
}
const content = process.env.CONTENT;
const only = process.env.BROWSER;
const starters = [chromiumBrowser, webkitBrowser].filter((s) => !only || s.name.startsWith(only));
const [cases, ...engines] = await Promise.all([content ? loadContent() : loadCases(), ...starters.map((start) => start().catch((e) => ({ failed: e, name: start.name })))]);
const EXECUTE = `const t = performance.now(); const diagnostics = await window.runner.compile(arg.files); const compileMs = Math.round(performance.now() - t);
  const run = diagnostics.some((d) => d.error) ? null : await window.runner.run('Main', arg.stdin, arg.depth); return { compileMs, diagnostics, run };`;
const EXECUTE_ALL = `const t = performance.now(); const errors = (await window.runner.compile(arg.files)).filter((d) => d.error); const compileMs = Math.round(performance.now() - t);
  const outputs = errors.map((e) => e.message); if (!errors.length) for (const [main, stdin] of arg.runs) { const r = await window.runner.run(main, stdin); outputs.push(r.stdout + r.stderr); } return { outputs, compileMs };`;
/** Compiling again and again must not fill the memory of a phone. The first compiles also load javac itself, so they do not count. */
const MEMORY = { warm: 30, compiles: 60, limit: 0.25 };
const EVERYTHING = `import java.util.*; import java.util.function.*;
public class Main { enum Kind { A, B } static <T extends Comparable<T>> T top(List<T> l) { return Collections.max(l); }
  class Inner { private int n = 1; } int read() { return new Inner().n; }
  public static void main(String[] a) { Function<Integer, Integer> f = x -> x + NUMBER; Kind k = Kind.B;
    switch (k) { case A: break; default: System.out.println(top(Arrays.asList(f.apply(1), 2)) + new Main().read()); } } }`;
async function memoryTest(browser) {
  const compile = (times) => browser.evaluate('for (let i = 0; i < arg.times; i++) if ((await window.runner.compile({ "Main.java": arg.code.replace("NUMBER", i) })).some((d) => d.error)) throw new Error("does not compile");', { times, code: EVERYTHING });
  await compile(MEMORY.warm);
  const before = await browser.memory();
  const t = performance.now();
  await compile(MEMORY.compiles);
  const compileMs = Math.round((performance.now() - t) / MEMORY.compiles);
  const each = (await browser.memory() - before) / MEMORY.compiles;
  return { name: 'memory', compileMs, jankMs: 0, pass: each < MEMORY.limit, want: `less than ${MEMORY.limit} MB left by each compile`, got: `${each.toFixed(2)} MB left by each compile`, note: `${before.toFixed(0)} MB, and ${each.toFixed(2)} more for each compile` };
}
const report = {};
await Promise.all(engines.map(async (browser) => {
  if (browser.failed) return void (report[browser.name] = { failed: String(browser.failed) });
  const { version } = browser;
  try {
    const loadMs = await browser.evaluate('while (!window.runner) await new Promise(r => setTimeout(r, 50)); await window.runner.ready; while (!window.loadMs) await new Promise(r => setTimeout(r, 20)); return window.loadMs;');
    const rows = [];
    for (const test of content ? cases : []) {
      const got = await browser.evaluate(EXECUTE_ALL, test);
      rows.push({ name: test.name, pass: JSON.stringify(got.outputs) === JSON.stringify(test.want), want: test.want.join(''), got: got.outputs.join(''), compileMs: got.compileMs, jankMs: 0 });
    }
    for (const test of content ? [] : cases) {
      if (process.env.DEPTH) test.depth = +process.env.DEPTH;
      const { compileMs, diagnostics, run } = await browser.evaluate(EXECUTE, test);
      if (process.env.DEBUG) console.log(version, test.name, JSON.stringify(run ?? diagnostics).slice(0, 600));
      const jankMs = await browser.evaluate('const j = Math.round(window.jank ?? 0); window.jank = 0; return j;');
      rows.push({ name: test.name, run, jankMs, compileMs, realErr: test.realErr, ...judge(test, diagnostics, run) });
    }
    if (!content && browser.memory && !wanted.length) rows.push(await memoryTest(browser));
    if (!content) await browser.evaluate('document.getElementById("run").click(); while (document.getElementById("run").disabled) await new Promise(r => setTimeout(r, 50));');
    if (process.env.SHOTS) await writeFile(path.join(process.env.SHOTS, `${version.split(' ')[0]}.png`), await browser.screenshot());
    report[version] = { loadMs, origins: browser.origins(), rows };
  } catch (e) {
    report[version] = { failed: String(e) };
  } finally {
    await browser.close();
  }
}));
server.close();

let failures = 0;
for (const [version, { failed, loadMs, origins, rows }] of Object.entries(report)) {
  console.log(`\n### ${version}${failed ? ` FAILED ${failed}` : ` compiler ready in ${loadMs} ms ${origins}`}`);
  if (failed) failures++;
  for (const r of rows ?? []) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name.padEnd(18)} javac ${r.compileMs} ms, longest page freeze ${r.jankMs} ms${r.note ? `, ${r.note}` : ''}`);
    if (!r.pass) { failures++; const got = r.got.split('\n'); r.want.split('\n').forEach((line, i) => line !== got[i] && console.log(`   jdk8 : ${line}\n   here : ${got[i]}`)); }
  }
}
console.log(`\n${cases.length} programs, ${failures} differ`);
process.exit(failures ? 1 : 0);
