const { contextBridge } = require('electron');

// Minimal safe bridge exposing only non-privileged desktop metadata.
contextBridge.exposeInMainWorld('cyberverseDesktop', {
  isDesktop: true,
  platform: process.platform,
});
