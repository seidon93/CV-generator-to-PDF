// Jediné, co stránka smí po hlavním procesu chtít: stáhnout inzerát a zeptat se veřejných služeb EU na nabídky práce
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cvDesktop', {
  fetchJobAd: (url, options) => ipcRenderer.invoke('fetch-job-ad', url, options),
  fetchJson: (url, body) => ipcRenderer.invoke('fetch-json', url, body),
});
