/**
 * Shared real-Chromium smoke harness for component browser checks.
 *
 * A component smoke file only provides its browser module source, page HTML and checks:
 *
 *   import { runBrowserSmoke } from '../../../tools/browser/smoke.mjs';
 *   await runBrowserSmoke({ name: 'dialog', source, html, targets: ['react', 'angular'],
 *     async test({ target, evaluate, key, check, viewport, accessibilityTree, screenshot }) {} });
 *
 * `source` is an ES module served by Vite; each target name must be one of its exported setup
 * functions. Build the packages it imports first (Turborepo filters do it). Set CHROME_PATH when
 * Chrome is not installed at the Windows default. Screenshots go to SMOKE_SCREENSHOTS when set.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const keyCodes = {
  Tab: ['Tab', 9],
  Enter: ['Enter', 13],
  Escape: ['Escape', 27],
  ' ': ['Space', 32],
  ArrowDown: ['ArrowDown', 40],
  ArrowUp: ['ArrowUp', 38],
  ArrowLeft: ['ArrowLeft', 37],
  ArrowRight: ['ArrowRight', 39],
  Home: ['Home', 36],
  End: ['End', 35],
  Backspace: ['Backspace', 8],
};

/** CDP key event parameters for a named key or a single character. */
export function keyEvent(value, modifiers = 0) {
  const known = keyCodes[value];
  const code = known?.[0] ?? `Key${value.toUpperCase()}`;
  const keyCode = known?.[1] ?? value.toUpperCase().charCodeAt(0);
  const text = value === 'Enter' ? '\r' : value.length === 1 ? value : undefined;
  return {
    key: value,
    code,
    windowsVirtualKeyCode: keyCode,
    text,
    unmodifiedText: text,
    modifiers,
  };
}

async function startChrome() {
  const profile = await mkdtemp(join(tmpdir(), 'cosmos-smoke-'));
  const executable =
    process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(
    executable,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );
  const url = await new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error('Chrome startup timed out')), 15000);
    chrome.stderr.on('data', chunk => {
      output += chunk.toString();
      const match = output.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    chrome.once('error', reject);
    chrome.once('exit', code => reject(new Error(`Chrome exited ${code}`)));
  });
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  ws.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(JSON.stringify(message.error)));
    else request.resolve(message.result);
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  const close = async () => {
    ws.send(JSON.stringify({ id: ++nextId, method: 'Browser.close' }));
    await new Promise(resolve => {
      if (chrome.exitCode !== null) resolve();
      else chrome.once('exit', resolve);
      setTimeout(resolve, 3000);
    });
    try {
      await rm(profile, { recursive: true, force: true });
    } catch {
      // Chrome can hold its temporary profile briefly after exiting.
    }
  };
  return { send, close };
}

/**
 * Serves `source` and `html`, opens one page per target and runs `test` against it. Uncaught
 * page errors, rejections and console.error calls fail the target. Resolves with the number of failed targets.
 */
export async function runBrowserSmoke({
  name,
  source,
  html,
  targets,
  test,
  viewport = { width: 1200, height: 800 },
}) {
  const { createServer } = await import('vite');
  const moduleId = `virtual:${name}-browser-smoke`;
  const server = await createServer({
    configFile: false,
    plugins: [
      {
        name: `${name}-browser-smoke`,
        resolveId: id => (id === moduleId ? `\0${moduleId}` : undefined),
        load: id => (id === `\0${moduleId}` ? source : undefined),
      },
    ],
    appType: 'custom',
    server: { host: '127.0.0.1', port: 0 },
    logLevel: 'error',
  });
  server.middlewares.use('/probe', (_request, response) => {
    response.setHeader('content-type', 'text/html');
    response.end(`<!doctype html>${html}`);
  });
  await server.listen();
  const port = server.httpServer.address().port;
  const { send, close } = await startChrome();
  let failures = 0;
  try {
    const version = await send('Browser.getVersion');
    console.log(`${name}: ${version.product}`);
    for (const target of targets) {
      const { targetId } = await send('Target.createTarget', {
        url: `http://127.0.0.1:${port}/probe`,
      });
      try {
        const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
        const setViewport = ({ width, height }) =>
          send(
            'Emulation.setDeviceMetricsOverride',
            { width, height, deviceScaleFactor: 1, mobile: false },
            sessionId
          );
        await setViewport(viewport);
        const evaluate = async expression => {
          const result = await send(
            'Runtime.evaluate',
            { expression, awaitPromise: true, returnByValue: true },
            sessionId
          );
          if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
          return result.result.value;
        };
        await evaluate(`(async () => {
          window.__smokeErrors = [];
          window.addEventListener('error', e => window.__smokeErrors.push(String(e.message)));
          window.addEventListener('unhandledrejection', e => window.__smokeErrors.push(String(e.reason)));
          const consoleError = console.error.bind(console);
          console.error = (...args) => {
            window.__smokeErrors.push(args.map(String).join(' '));
            consoleError(...args);
          };
          if (document.readyState !== 'complete')
            await new Promise(r => window.addEventListener('load', r, { once: true }));
          await (await import('/@id/${moduleId}')).${target}();
        })()`);
        await test({
          target,
          evaluate,
          send: (method, params) => send(method, params, sessionId),
          check(label, value, ok) {
            console.log(`${target} ${label}: ${JSON.stringify(value)}`);
            assert.ok(ok, `${target}: ${label}`);
          },
          async key(value, modifiers = 0) {
            const event = keyEvent(value, modifiers);
            await send('Input.dispatchKeyEvent', { type: 'keyDown', ...event }, sessionId);
            await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event }, sessionId);
          },
          async click(x, y) {
            for (const type of ['mousePressed', 'mouseReleased'])
              await send(
                'Input.dispatchMouseEvent',
                { type, x, y, button: 'left', clickCount: 1 },
                sessionId
              );
          },
          async viewport(size) {
            await setViewport(size);
            await evaluate('new Promise(r => setTimeout(r, 100))');
          },
          async accessibilityTree() {
            return (await send('Accessibility.getFullAXTree', {}, sessionId)).nodes;
          },
          async screenshot(label) {
            const directory = process.env.SMOKE_SCREENSHOTS;
            if (!directory) return undefined;
            await mkdir(directory, { recursive: true });
            const { data } = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
            const file = join(directory, `${name}-${target}-${label}.png`);
            await writeFile(file, Buffer.from(data, 'base64'));
            return file;
          },
        });
        const errors = await evaluate('window.__smokeErrors');
        assert.deepEqual(errors, [], `${target}: page errors`);
      } catch (error) {
        failures++;
        console.error(`${name} ${target} failed:`, error);
      } finally {
        await send('Target.closeTarget', { targetId });
      }
    }
  } finally {
    await close();
    await server.close();
  }
  if (failures) process.exitCode = 1;
  return failures;
}
