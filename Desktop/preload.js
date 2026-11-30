
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bridge', {
    getInfo: () => ipcRenderer.invoke('get-info'),

    getSongs: () => ipcRenderer.invoke('get-songs'),

    getAlbums: () => ipcRenderer.invoke('get-albums'),

    getAlbumSongs: (album, artist) =>
        ipcRenderer.invoke('get-album-songs', album, artist),

    getPlaylists: () => ipcRenderer.invoke('get-playlists'),

    getPlaylistSongs: playlistId =>
        ipcRenderer.invoke('get-playlist-songs', playlistId),

    createPlaylist: name =>
        ipcRenderer.invoke('create-playlist', name),

    deletePlaylist: playlistId =>
        ipcRenderer.invoke('delete-playlist', playlistId),

    addSongToPlaylist: (playlistId, songId) =>
        ipcRenderer.invoke('add-song-to-playlist', playlistId, songId),

    removeSongFromPlaylist: (playlistId, songId) =>
        ipcRenderer.invoke('remove-song-from-playlist', playlistId, songId),

    selectPlaylistCover: playlistId =>
        ipcRenderer.invoke('select-playlist-cover', playlistId),

    scanMusicFolder: () =>
        ipcRenderer.invoke('scan-music-folder'),

    updatePlaybackState: state =>
        ipcRenderer.invoke('update-playback-state', state),

    updateQueueState: (queue, currentSongIndex) =>
        ipcRenderer.invoke('update-queue-state', queue, currentSongIndex),

    onStatus: callback => {
        ipcRenderer.removeAllListeners('connection-status');

        ipcRenderer.on('connection-status', (event, data) => {
            callback(data);
        });
    },

    onPlaybackCommand: callback => {
        ipcRenderer.removeAllListeners('playback-command');

        ipcRenderer.on('playback-command', (event, command) => {
            callback(command);
        });
    },

    onPlaylistsChange: callback => {
        ipcRenderer.removeAllListeners('playlists-updated');

        ipcRenderer.on('playlists-updated', (event, playlists) => {
            callback(playlists);
        });
    }
});
