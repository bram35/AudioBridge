const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bridge', {
    getInfo: () => ipcRenderer.invoke('get-info'),

    sendText: (text) => ipcRenderer.invoke('send-text', text),

    getSongs: () => ipcRenderer.invoke('get-songs'),

    scanMusicFolder: () => ipcRenderer.invoke('scan-music-folder'),

    onStatus: (callback) => {
        ipcRenderer.removeAllListeners('connection-status');

        ipcRenderer.on('connection-status', (event, data) => {
            callback(data);
        });
    }
});