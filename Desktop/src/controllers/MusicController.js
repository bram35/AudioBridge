
const { app } = require('electron');
const fs = require('fs/promises');
const path = require('path');

class MusicController {
    constructor(ipcMain, dialog, getMainWindow, musicModel, onPlaylistsChange) {
        this.ipcMain = ipcMain;
        this.dialog = dialog;
        this.getMainWindow = getMainWindow;
        this.musicModel = musicModel;
        this.onPlaylistsChange = onPlaylistsChange || (() => {});
    }

    async refreshPlaylists() {
        this.onPlaylistsChange();
        return this.musicModel.getPlaylists();
    }

    registerHandlers() {
        this.ipcMain.handle('get-songs', () => {
            return this.musicModel.getSongs();
        });

        this.ipcMain.handle('get-albums', () => {
            return this.musicModel.getAlbums();
        });

        this.ipcMain.handle('get-album-songs', (event, album, artist) => {
            return this.musicModel.getAlbumSongs(album, artist);
        });

        this.ipcMain.handle('get-playlists', () => {
            return this.musicModel.getPlaylists();
        });

        this.ipcMain.handle('get-playlist-songs', (event, playlistId) => {
            return this.musicModel.getPlaylistSongs(playlistId);
        });

        this.ipcMain.handle('create-playlist', async (event, name) => {
            const result = this.musicModel.createPlaylist(name);
            await this.refreshPlaylists();
            return result;
        });

        this.ipcMain.handle('delete-playlist', async (event, playlistId) => {
            this.musicModel.deletePlaylist(playlistId);
            await this.refreshPlaylists();
            return true;
        });

        this.ipcMain.handle(
            'add-song-to-playlist',
            async (event, playlistId, songId) => {
                this.musicModel.addSongToPlaylist(playlistId, songId);
                await this.refreshPlaylists();
                return true;
            }
        );

        this.ipcMain.handle(
            'remove-song-from-playlist',
            async (event, playlistId, songId) => {
                this.musicModel.removeSongFromPlaylist(playlistId, songId);
                await this.refreshPlaylists();
                return true;
            }
        );

        this.ipcMain.handle(
            'select-playlist-cover',
            async (event, playlistId) => {
                const mainWindow = this.getMainWindow();

                const result = await this.dialog.showOpenDialog(
                    mainWindow,
                    {
                        title: 'Selecteer een playlistcover',
                        properties: ['openFile'],
                        filters: [
                            {
                                name: 'Afbeeldingen',
                                extensions: ['jpg', 'jpeg', 'png', 'webp']
                            }
                        ]
                    }
                );

                if (result.canceled || result.filePaths.length === 0) {
                    return null;
                }

                const sourcePath = result.filePaths[0];
                const extension = path.extname(sourcePath).toLowerCase();

                const coverDirectory = path.join(
                    app.getPath('userData'),
                    'playlist-covers'
                );

                await fs.mkdir(coverDirectory, {
                    recursive: true
                });

                const destinationPath = path.join(
                    coverDirectory,
                    `playlist-${playlistId}${extension}`
                );

                await fs.copyFile(sourcePath, destinationPath);

                this.musicModel.updatePlaylistCover(
                    playlistId,
                    destinationPath
                );

                for (const oldExtension of ['.jpg', '.jpeg', '.png', '.webp']) {
                    if (oldExtension === extension) {
                        continue;
                    }

                    const oldPath = path.join(
                        coverDirectory,
                        `playlist-${playlistId}${oldExtension}`
                    );

                    await fs.rm(oldPath, { force: true });
                }

                await this.refreshPlaylists();

                return destinationPath;
            }
        );

        this.ipcMain.handle('scan-music-folder', async () => {
            const mainWindow = this.getMainWindow();

            const result = await this.dialog.showOpenDialog(mainWindow, {
                title: 'Selecteer je muziekmap',
                properties: ['openDirectory']
            });

            if (result.canceled || result.filePaths.length === 0) {
                return { canceled: true };
            }

            try {
                const scanResult = await this.musicModel.scanMusicFolder(
                    result.filePaths[0]
                );

                return {
                    canceled: false,
                    ...scanResult
                };
            } catch (error) {
                console.error('Muziek importeren mislukt:', error);

                return {
                    canceled: false,
                    error: error.message
                };
            }
        });
    }
}

module.exports = MusicController;
