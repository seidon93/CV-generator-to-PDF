const { app, BrowserWindow, ipcMain, net, shell } = require('electron');
const path = require('path');

// Vývojový režim: ELECTRON_START_URL=http://localhost:3000 (nastavuje skript electron-dev)
const startUrl = process.env.ELECTRON_START_URL;

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    webPreferences: {
      // Aplikace nepotřebuje přístup k Node.js, proto zůstává v bezpečném režimu
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    autoHideMenuBar: true, // Schová horní lištu menu
  });

  if (startUrl) {
    win.loadURL(startUrl);
  } else {
    win.loadFile(path.join(__dirname, 'build', 'index.html'));
  }

  // Odkazy z životopisu (LinkedIn, GitHub…) se otevřou ve výchozím prohlížeči, ne v aplikaci
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

// Načtení stránky s inzerátem. Dělá ho hlavní proces, protože stránka aplikace na cizí weby nesmí (CORS).
const MAX_PAGE_BYTES = 5 * 1024 * 1024;
const isPrivateHost = (host) => /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[)/i.test(host)
  || !host.includes('.');

const checkUrl = (rawUrl) => {
  const url = new URL(String(rawUrl));
  if (!/^https?:$/.test(url.protocol) || isPrivateHost(url.hostname)) throw new Error('blocked');
  return url.href;
};

ipcMain.handle('fetch-job-ad', async (_event, rawUrl, options) => {
  try {
    const res = await net.fetch(checkUrl(rawUrl), {
      credentials: 'omit',
      redirect: options?.followRedirects === false ? 'error' : 'follow',
      signal: AbortSignal.timeout(20000),
      headers: { Accept: 'text/html,application/xhtml+xml' },
    });
    checkUrl(res.url || rawUrl); // i po přesměrování
    if (!res.ok) return { ok: false, status: res.status };
    if (!/text\/|xhtml/.test(res.headers.get('content-type') || '')) return { ok: false };
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body) {
      size += chunk.length;
      if (size > MAX_PAGE_BYTES) return { ok: false };
      chunks.push(chunk);
    }
    const buffer = Buffer.concat(chunks);
    const charset = /charset=["']?([\w-]+)/i.exec(res.headers.get('content-type') || '')
      || /<meta[^>]+charset=["']?([\w-]+)/i.exec(buffer.subarray(0, 4096).toString('latin1'));
    let html;
    try { html = new TextDecoder(charset ? charset[1] : 'utf-8').decode(buffer); } catch { html = buffer.toString('utf8'); }
    return { ok: true, html, url: res.url || String(rawUrl) };
  } catch {
    return { ok: false };
  }
});

// Hledání práce: povolené jsou jen veřejné služby EU (EURES a převod místa na region)
const JSON_APIS = ['https://europa.eu/eures/api/jv-searchengine/public/', 'https://gisco-services.ec.europa.eu/'];

ipcMain.handle('fetch-json', async (_event, rawUrl, body) => {
  try {
    const url = new URL(String(rawUrl)).href;
    if (!JSON_APIS.some((prefix) => url.startsWith(prefix))) return { ok: false };
    const res = await net.fetch(url, {
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(25000),
      headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }) },
      ...(body && { method: 'POST', body: JSON.stringify(body) }),
    });
    return res.ok ? { ok: true, data: await res.json() } : { ok: false, status: res.status };
  } catch {
    return { ok: false };
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
