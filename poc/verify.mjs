import { execFile, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, readdir, mkdtemp, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = import.meta.dirname;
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
  const names = (await readdir(path.join(root, 'cases'))).filter((n) => !wanted.length || wanted.includes(n));
  return Promise.all(names.map(async (name) => {
    const dir = path.join(root, 'cases', name);
    const entries = await readdir(dir);
    const files = await Promise.all(entries.filter((f) => f.endsWith('.java')).map(async (f) => ({ name: f, content: await readFile(path.join(dir, f), 'utf8') })));
    const stdin = entries.includes('stdin.txt') ? await readFile(path.join(dir, 'stdin.txt'), 'utf8') : '';
    const out = await mkdtemp(path.join(tmpdir(), 'poc-'));
    const javac = await sh(`${jdk}/bin/javac`, ['-d', out, ...files.map((f) => path.join(dir, f.name))]);
    const java = javac.code ? null : await sh(`${jdk}/bin/java`, ['-cp', out, 'Main'], { cwd: out, input: stdin, timeout: 3000 });
    return { name, files, stdin, javac: javac.stderr, java };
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
const url = `http://127.0.0.1:${server.address().port}/${process.env.PAGE ?? 'index.html'}`;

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
    evaluate: (body, arg) => page.evaluate(`(async (arg) => { ${body} })(${JSON.stringify(arg)})`),
    origins: () => [...requests],
    screenshot: async () => page.screenshot({ fullPage: true }),
    close: () => browser.close(),
  };
}

async function webkitBrowser() {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const driver = spawn('xvfb-run', ['-a', 'dbus-run-session', '--', 'WebKitWebDriver', `--port=${port}`], { env: { ...process.env, WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', LIBGL_ALWAYS_SOFTWARE: '1' }, stdio: 'ignore', detached: true });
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

function judge(test, result) {
  if (!test.java) {
    const real = [...test.javac.matchAll(/(\w+\.java):(\d+): error: (.*)/g)].map((m) => `${m[1]}:${m[2]}: ${m[3]}`);
    const ours = result.diagnostics.filter((d) => d.severity === 'error').map((d) => `${d.fileName.replace(/^\//, '')}:${d.lineNumber}: ${d.message.split('\n')[0]}`);
    return { pass: !result.run && real.join('\n') === ours.join('\n'), expected: real.join('\n'), actual: ours.join('\n') || result.message };
  }
  if (!result.run) return { pass: false, expected: test.java.stdout, actual: `[${result.stage}] ${result.message ?? ''} ${JSON.stringify(result.diagnostics)}` };
  const { stdout, stderr, error, timedOut } = result.run;
  const failedAsExpected = test.java.killed ? timedOut : (test.java.code !== 0) === !!(error || stderr);
  const expected = test.java.killed ? test.java.stdout || stdout : test.java.stdout;
  return { pass: stdout === expected && failedAsExpected, expected, actual: stdout, realErr: test.java.stderr, ourErr: [stderr, error].filter(Boolean).join('\n') };
}

const only = process.env.BROWSER;
const starters = [chromiumBrowser, webkitBrowser].filter((s) => !only || s.name.startsWith(only));
const [cases, ...engines] = await Promise.all([loadCases(), ...starters.map((start) => start().catch((e) => ({ failed: e, name: start.name })))]);
const report = {};
await Promise.all(engines.map(async (browser) => {
  if (browser.failed) return void (report[browser.name] = { failed: String(browser.failed) });
  const { version } = browser;
  try {
    const loadMs = await browser.evaluate('while (!window.runner) await new Promise(r => setTimeout(r, 50)); await window.runner.ready; while (!window.loadMs) await new Promise(r => setTimeout(r, 20)); return window.loadMs;');
    const rows = [];
    for (const test of cases) {
      const result = await browser.evaluate('return JSON.parse(JSON.stringify(await window.runner.run(arg.files, { stdin: arg.stdin })));', { files: test.files, stdin: test.stdin });
      if (process.env.DEBUG) console.log(version, test.name, JSON.stringify(result.run ?? result).slice(0, 300));
      rows.push({ name: test.name, lastLine: result.run?.lastLine, jankMs: await browser.evaluate('const j = Math.round(window.jank ?? 0); window.jank = 0; return j;'), compileMs: Math.round(result.compileMs), ...judge(test, result) });
    }
    await browser.evaluate('document.getElementById("run").click(); while (document.getElementById("run").disabled) await new Promise(r => setTimeout(r, 50));');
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
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name.padEnd(18)} javac ${r.compileMs} ms, longest page freeze ${r.jankMs} ms${r.lastLine ? `, last line ${r.lastLine.file}:${r.lastLine.line}` : ''}`);
    if (!r.pass) { failures++; const ours = (r.actual ?? '').split('\n'); r.expected.split('\n').forEach((line, i) => line !== ours[i] && console.log(`   jdk8 : ${line}\n   here : ${ours[i]}`)); }
    if (r.realErr || r.ourErr) console.log(`   jdk8 stderr: ${r.realErr?.trim()}\n   here stderr: ${r.ourErr?.trim()}`);
  }
}
process.exit(failures ? 1 : 0);
