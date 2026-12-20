const { app, BrowserWindow, shell } = require('electron');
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
