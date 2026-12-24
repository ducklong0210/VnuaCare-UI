//
// Trình chạy tổng hợp toàn bộ bộ test VnuaCare (Suite 01 + Suite 02 + Suite 03 Live API nếu Backend đang mở)
// Cách chạy:
//   node tests/run-all.mjs
//   API_BASE_URL=http://127.0.0.1:5049 node tests/run-all.mjs
//

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDir, '..');
const apiBase = (process.env.API_BASE_URL || 'http://127.0.0.1:5049').replace(/\/+$/, '');

async function isApiReachable() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${apiBase}/swagger/v1/swagger.json`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

const suites = [
  'tests/01-frontend-logic-and-models.test.mjs',
  'tests/02-contract-and-ui-buttons.test.mjs',
  'tests/04-backend-security-and-code-audit.test.mjs',
  'tests/05-ui-components-render-and-buttons.test.mjs',
];

const apiUp = await isApiReachable();
if (apiUp) {
  console.log(`[INFO] Phát hiện VnuaCare-API đang chạy tại ${apiBase} -> chạy luôn Bộ Test 03 (Live E2E API).\n`);
  suites.push('tests/03-live-api-e2e.test.mjs');
} else {
  console.log(
    `[WARN] Chưa kết nối được VnuaCare-API tại ${apiBase} -> bỏ qua Bộ Test 03 (Live API). Chỉ chạy Bộ Test 01 & 02.\n`
  );
}

const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...suites], {
  cwd: projectRoot,
  stdio: 'inherit',
  env: { ...process.env, API_BASE_URL: apiBase },
});

process.exit(result.status ?? 1);
