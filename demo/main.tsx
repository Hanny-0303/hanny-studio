/// <reference types="vite/client" />

import '../app/globals.css';
import './demo.css';
import { createRoot } from 'react-dom/client';
import Page from '../app/page';

const root = document.getElementById('demo-root')!;

async function start() {
  if (!('serviceWorker' in navigator) || !('indexedDB' in window)) {
    throw new Error('请使用支持 Service Worker 和 IndexedDB 的浏览器通过 HTTPS 打开演示。');
  }
  const ready = new Promise<void>((resolve) => {
    const check = () => {
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.removeEventListener('controllerchange', check);
        resolve();
      }
    };
    navigator.serviceWorker.addEventListener('controllerchange', check);
    check();
  });

  const worker = new URL(import.meta.env.BASE_URL + 'demo-worker.js', location.origin);
  await navigator.serviceWorker.register(worker, { scope: import.meta.env.BASE_URL });
  await Promise.race([
    ready,
    new Promise<never>((_, reject) => setTimeout(() => reject(Error('演示存储未能启动，请刷新页面。')), 10000)),
  ]);
  createRoot(root).render(<>
    <aside className="demo-banner" aria-label="公开演示说明">
      <strong>公开演示</strong>
      <span>示例数据 · 更改仅保存于此浏览器</span>
      <a href="https://github.com/Hanny-0303/hanny-studio">查看源码</a>
    </aside>
    <Page />
  </>);
}

void start().catch((error: unknown) => {
  const message = root.querySelector('p');
  if (message) message.textContent = error instanceof Error ? error.message : '演示暂时无法加载。';
});
