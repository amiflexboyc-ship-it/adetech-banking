import { spawn } from 'node:child_process';

const npmCommand = process.env.npm_execpath
  ? process.execPath
  : process.platform === 'win32' ? 'npm.cmd' : 'npm';
const services = [
  { name: 'backend', args: ['--prefix', 'backend', 'run', 'dev'] },
  { name: 'frontend', args: ['--prefix', 'AdeTche-banking', 'run', 'dev'] }
];

const children = services.map(({ name, args }) => {
  const commandArgs = process.env.npm_execpath ? [process.env.npm_execpath, ...args] : args;
  const child = spawn(npmCommand, commandArgs, {
    stdio: 'inherit',
    shell: !process.env.npm_execpath && process.platform === 'win32'
  });
  child.on('error', (error) => {
    console.error(`[${name}] Failed to start: ${error.message}`);
    shutdown(1);
  });
  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`[${name}] Stopped${code === null ? '' : ` with exit code ${code}`}.`);
      shutdown(code || 1);
    }
  });
  return child;
});

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exitCode = exitCode;
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
