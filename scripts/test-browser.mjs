import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';

const root = resolve('dist/web');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
function run(args, env = process.env) {
  return new Promise((accept, reject) => {
    const child = spawn(npm, args, { stdio: 'inherit', env });
    child.on('error', reject);
    child.on('exit', (code, signal) => {
      if (code === 0) accept();
      else reject(new Error('npm ' + args.join(' ') + ' failed (' + (signal ?? code) + ')'));
    });
  });
}
await run(['run', 'build:web']);
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
  '.svg': 'image/svg+xml',
};
const server = createServer(async (req, res) => {
  try {
    const path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (path !== root && !path.startsWith(root + sep)) {
      res.writeHead(403).end();
      return;
    }
    const file = (await stat(path)).isDirectory() ? resolve(path, 'index.html') : path;
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((accept, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', accept);
});
try {
  const { port } = server.address();
  await run(['run', 'test:browser'], { ...process.env, ROUNDS_URL: 'http://127.0.0.1:' + port + '/' });
} finally {
  await new Promise((accept) => server.close(accept));
}
