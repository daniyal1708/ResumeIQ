const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const processes = [
  {
    name: 'API',
    cwd: path.join(root, 'server'),
    args: ['server.js']
  },
  {
    name: 'Web',
    cwd: path.join(root, 'client'),
    args: [path.join(root, 'client', 'node_modules', 'vite', 'bin', 'vite.js'), '--host', '127.0.0.1']
  }
];

let stopping = false;
const children = processes.map(({ name, cwd, args }) => {
  const child = spawn(process.execPath, args, { cwd, stdio: 'inherit' });
  child.on('error', (error) => {
    console.error(`[${name}] Failed to start: ${error.message}`);
    stop(1);
  });
  child.on('exit', (code) => {
    if (!stopping) {
      console.error(`[${name}] Stopped${code === 0 ? '.' : ` with exit code ${code}.`}`);
      stop(code || 1);
    }
  });
  return child;
});

function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill();
  }
  setTimeout(() => process.exit(code), 300).unref();
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

console.log('[ResumeIQ] Starting API and web app. Open http://localhost:5173');
