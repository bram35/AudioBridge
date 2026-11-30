const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bridge', {
    getInfo: () => ipcRenderer.invoke('get-info'),

    sendText: (text) => ipcRenderer.invoke('send-text', text),

    onStatus: (callback) => {
        ipcRenderer.removeAllListeners('connection-status');

        ipcRenderer.on('connection-status', (event, data) => {
            callback(data);
        });
    }
});