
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

    async scanSavedMusicFolders() {
        const folders = this.musicModel.database.prepare(`
            SELECT folder_path
            FROM music_folders
            ORDER BY added_at ASC
        `).all();

        const results = [];

        for (const folder of folders) {
            try {
                const scanResult = await this.musicModel.scanMusicFolder(
                    folder.folder_path
                );

                results.push({
                    folderPath: folder.folder_path,
                    ...scanResult
                });
            } catch (error) {
                console.error(
                    'Muziekmap opnieuw scannen mislukt:',
                    folder.folder_path,
                    error
                );

                results.push({
                    folderPath: folder.folder_path,
                    error: error.message
                });
            }
        }

        return results;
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

        this.ipcMain.handle('refresh-music', async () => {
            const results = await this.scanSavedMusicFolders();

            this.onPlaylistsChange();

            return {
                foldersScanned: results.length,
                results
            };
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
                        title: 'Select a playlist cover',
                        properties: ['openFile'],
                        filters: [
                            {
                                name: 'Images',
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
                title: 'Select your music folder',
                properties: ['openDirectory']
            });

            if (result.canceled || result.filePaths.length === 0) {
                return { canceled: true };
            }

            const folderPath = result.filePaths[0];

            try {
                const scanResult = await this.musicModel.scanMusicFolder(
                    folderPath
                );

                this.musicModel.database.prepare(`
                    INSERT OR IGNORE INTO music_folders (folder_path)
                    VALUES (?)
                `).run(folderPath);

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
