/* The demo handles its own API requests. State and uploaded files stay in IndexedDB. */
const scope = new URL(self.registration.scope);
const studioPath = new URL('api/studio', scope).pathname;
const assetsPath = new URL('api/assets', scope).pathname;
let database;
let seed;

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open('hanny-studio-demo:' + scope.pathname, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('studio');
        request.result.createObjectStore('assets');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(error => {
      database = undefined;
      throw error;
    });
  }
  return database;
}

function initialData() {
  if (!seed) {
    seed = fetch(new URL('demo-data.json', scope))
      .then(response => {
        if (!response.ok) throw Error('示例数据加载失败');
        return response.json();
      })
      .catch(error => {
        seed = undefined;
        throw error;
      });
  }
  return seed;
}

async function readStore(name, key) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(name, 'readonly').objectStore(name).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function writeStudio(data, revision) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('studio', 'readwrite');
    const store = transaction.objectStore('studio');
    let next = null;
    const current = store.get('document');
    current.onsuccess = () => {
      if ((current.result?.revision ?? 1) !== revision) return;
      next = revision + 1;
      store.put({ data, revision: next }, 'document');
    };
    transaction.oncomplete = () => resolve(next);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function studio(request) {
  if (request.method === 'GET') {
    const document = await readStore('studio', 'document');
    return Response.json(document ?? { data: await initialData(), revision: 1 });
  }
  if (request.method === 'PUT') {
    const { data, revision } = await request.json();
    if (!data || !Array.isArray(data.topics) || !Array.isArray(data.references) || !Number.isInteger(revision)) {
      return Response.json({ error: '数据格式不正确' }, { status: 400 });
    }
    const next = await writeStudio(data, revision);
    return next === null
      ? Response.json({ error: '另一个标签页已更新，请刷新后重试。' }, { status: 409 })
      : Response.json({ revision: next });
  }
  return new Response(null, { status: 405 });
}

async function assets(request, url) {
  if (request.method === 'GET') {
    const asset = await readStore('assets', url.searchParams.get('id'));
    if (!asset) return new Response('Not found', { status: 404 });
    const disposition = /^(image|video)\//.test(asset.type) ? 'inline' : 'attachment';
    return new Response(asset.blob, { headers: {
      'Content-Type': asset.type,
      'Content-Disposition': disposition + "; filename*=UTF-8''" + encodeURIComponent(asset.name).replace(/'/g, '%27'),
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': 'sandbox',
    } });
  }
  if (request.method === 'POST') {
    const file = (await request.formData()).get('file');
    if (!(file instanceof File) || !file.size || file.size > 25 * 1024 * 1024) {
      return Response.json({ error: '请选择 25MB 以内的文件' }, { status: 400 });
    }
    const id = crypto.randomUUID();
    const type = /^(image\/(png|jpeg|webp|gif|avif)|video\/(mp4|webm|quicktime)|application\/pdf)$/.test(file.type)
      ? file.type : 'application/octet-stream';
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction('assets', 'readwrite');
      transaction.objectStore('assets').put({ blob: file, name: file.name, type }, id);
      transaction.oncomplete = resolve;
      transaction.onabort = () => reject(transaction.error);
    });
    return Response.json({ id, name: file.name, type, url: assetsPath + '?id=' + id });
  }
  return new Response(null, { status: 405 });
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || (url.pathname !== studioPath && url.pathname !== assetsPath)) return;
  const response = url.pathname === studioPath ? studio(event.request) : assets(event.request, url);
  event.respondWith(response.catch(() => Response.json({ error: '浏览器存储不可用，请检查可用空间或隐私设置。' }, { status: 500 })));
});
