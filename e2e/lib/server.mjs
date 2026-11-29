import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { RAAHI_ROOT } from './config.mjs';

export async function isServerReachable(baseUrl, timeoutMs = 3000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl}/`, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
    });
    return res.status >= 200 && res.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function waitForServer(baseUrl, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isServerReachable(baseUrl, 2500)) {
      return true;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

export function killProcessTree(pid) {
  if (!pid) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' });
    } else {
      process.kill(-pid, 'SIGTERM');
    }
  } catch {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // process already exited
    }
  }
}

export async function ensureLiveServer(baseUrl) {
  const reachable = await isServerReachable(baseUrl);
  if (reachable) {
    return { started: false, stop: async () => {} };
  }

  if (process.env.AUTO_START !== '1') {
    const err = new Error(
      `Live server is unreachable at ${baseUrl}. Start SafeRoute/raahi first or pass AUTO_START=1.`
    );
    err.code = 'E_SERVER_UNREACHABLE';
    throw err;
  }

  if (!fs.existsSync(path.join(RAAHI_ROOT, 'package.json'))) {
    const err = new Error(
      `Cannot AUTO_START: ${RAAHI_ROOT} does not contain package.json.`
    );
    err.code = 'E_RAAHI_MISSING';
    throw err;
  }

  const hasBuild = fs.existsSync(path.join(RAAHI_ROOT, '.next', 'BUILD_ID'));
  const npmScript = hasBuild ? 'start' : 'dev';
  const parsedUrl = new URL(baseUrl);
  const port = parsedUrl.port || (parsedUrl.protocol === 'https:' ? '443' : '80');

  const cmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const args = ['run', npmScript, '--', '-p', String(port)];
  const child = spawn(cmd, args, {
    cwd: RAAHI_ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
    shell: process.platform === 'win32',
  });

  let logs = '';
  child.stdout?.on('data', (chunk) => {
    logs = (logs + chunk.toString()).slice(-4000);
  });
  child.stderr?.on('data', (chunk) => {
    logs = (logs + chunk.toString()).slice(-4000);
  });

  const stop = async () => {
    killProcessTree(child.pid);
  };

  const ready = await waitForServer(baseUrl, 60000);
  if (!ready) {
    await stop();
    throw new Error(
      `AUTO_START timed out waiting for ${baseUrl} (${npmScript}). Recent logs:\n${logs}`
    );
  }

  return { started: true, stop };
}
