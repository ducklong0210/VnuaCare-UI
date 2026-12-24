//
// Bộ nạp module Vite dùng chung cho các bộ test Node.js (node:test)
// Cho phép nạp trực tiếp file .js và .jsx trong src/ (có hỗ trợ import.meta.env) mà không cần cài thêm thư viện ngoài
//

import { createServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const UI_ROOT = path.resolve(currentDir, '..', '..');
export const API_ROOT = path.resolve(UI_ROOT, '..', 'VnuaCare-API');

// Tạo môi trường giả lập localStorage, sessionStorage và window tối thiểu cho Node.js
export function installBrowserMocks() {
  const createMemoryStorage = () => {
    const store = new Map();
    return {
      getItem(key) {
        return store.has(key) ? store.get(key) : null;
      },
      setItem(key, value) {
        store.set(String(key), String(value));
      },
      removeItem(key) {
        store.delete(String(key));
      },
      clear() {
        store.clear();
      },
      get length() {
        return store.size;
      },
      key(index) {
        return Array.from(store.keys())[index] ?? null;
      },
    };
  };

  const dispatchedEvents = [];
  globalThis.localStorage = createMemoryStorage();
  globalThis.sessionStorage = createMemoryStorage();
  globalThis.window = {
    location: { pathname: '/' },
    history: { pushState: () => {} },
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent(event) {
      dispatchedEvents.push(event?.type || String(event));
      return true;
    },
  };

  return {
    dispatchedEvents,
    reset() {
      globalThis.localStorage.clear();
      globalThis.sessionStorage.clear();
      dispatchedEvents.length = 0;
    },
  };
}

// Khởi tạo Vite server ở chế độ middlewareMode để dùng ssrLoadModule
export async function createViteTestRunner() {
  const server = await createServer({
    root: UI_ROOT,
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });

  return {
    async load(relativeSrcPath) {
      const normalized = relativeSrcPath.startsWith('/') ? relativeSrcPath : `/${relativeSrcPath}`;
      return await server.ssrLoadModule(normalized);
    },
    async close() {
      await server.close();
    },
  };
}
