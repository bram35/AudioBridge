const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bridge', {
    getInfo: () => ipcRenderer.invoke('get-info'),

    getSongs: () => ipcRenderer.invoke('get-songs'),

    scanMusicFolder: () => ipcRenderer.invoke('scan-music-folder'),

    updatePlaybackState: (state) =>
        ipcRenderer.invoke('update-playback-state', state),

    onStatus: (callback) => {
        ipcRenderer.removeAllListeners('connection-status');

        ipcRenderer.on('connection-status', (event, data) => {
            callback(data);
        });
    },

    onPlaybackCommand: (callback) => {
        ipcRenderer.removeAllListeners('playback-command');

        ipcRenderer.on('playback-command', (event, command) => {
            callback(command);
        });
    }
});