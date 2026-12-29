// Jediná věc, kterou stránka smí po hlavním procesu chtít: stáhnout text inzerátu
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cvDesktop', {
  fetchJobAd: (url) => ipcRenderer.invoke('fetch-job-ad', url),
});
