
import { state } from '../scripts/state.js';

export default class LibraryController {
    constructor(musicView, playlistView, navigationView) {
        this.musicView = musicView;
        this.playlistView = playlistView;
        this.navigationView = navigationView;

        this.playbackController = null;
        this.playlistController = null;
        this.queueController = null;

        this.importButton = document.getElementById('import-music');
        this.refreshButton = document.getElementById('refresh-music');
        this.musicResult = document.getElementById('music-result');
        this.librarySearch = document.getElementById('library-search');
    }

    setControllers(playbackController, playlistController, queueController) {
        this.playbackController = playbackController;
        this.playlistController = playlistController;
        this.queueController = queueController;
    }

    initialize() {
        this.librarySearch.addEventListener('input', () => {
            this.renderLibrary();
        });

        this.importButton.addEventListener('click', () => {
            this.importMusic();
        });

        this.refreshButton.addEventListener('click', () => {
            this.refreshLibrary();
        });
    }

    async loadSongs() {
        try {
            state.songs = await window.bridge.getSongs();

            if (state.currentQueue.length === 0) {
                state.currentQueue = [...state.songs];
            }

            this.renderLibrary();
            this.queueController?.renderQueue();
        } catch (error) {
            this.musicResult.textContent =
                'The music library could not be loaded.';

            console.error('Nummers laden mislukt:', error);
        }
    }

    async loadAlbums() {
        try {
            state.albums = await window.bridge.getAlbums();

            this.renderAlbums();
            this.renderHome();
        } catch (error) {
            console.error('Albums laden mislukt:', error);
        }
    }

    renderHome() {
        this.musicView.renderHome(
            state.albums,
            state.playlists,
            album => this.openAlbum(album),
            playlist => this.playlistController.openPlaylist(playlist)
        );
    }

    renderAlbums() {
        this.musicView.renderAlbums(
            state.albums,
            album => this.openAlbum(album)
        );
    }

    renderLibrary() {
        this.musicView.renderLibrary(
            state.songs,
            (song, queue) => {
                this.playbackController.playSongFromQueue(song, queue);
            },
            song => {
                this.playlistController.openAddToPlaylist(song);
            },
            song => {
                this.queueController.addToQueue(song);
            }
        );
    }

    async openAlbum(album) {
        try {
            const albumSongs = await window.bridge.getAlbumSongs(
                album.album,
                album.artist
            );

            this.playlistView.renderAlbumDetail(
                album,
                albumSongs,
                (song, queue) => {
                    this.playbackController.playSongFromQueue(song, queue);
                }
            );
        } catch (error) {
            console.error('Album openen mislukt:', error);
        }
    }

    async importMusic() {
        this.importButton.disabled = true;
        this.musicResult.textContent = 'Scanning music folder...';

        try {
            const result = await window.bridge.scanMusicFolder();

            if (result.canceled) {
                this.musicResult.textContent = 'Import cancelled.';
            } else if (result.error) {
                this.musicResult.textContent =
                    `Import error: ${result.error}`;
            } else {
                this.musicResult.textContent =
                    `${result.imported} track(s) imported. ` +
                    `${result.failed} failed.`;

                await this.refreshLibrary();
            }
        } catch (error) {
            this.musicResult.textContent =
                'Something went wrong while importing.';

            console.error('Importeren mislukt:', error);
        } finally {
            this.importButton.disabled = false;
        }
    }

    async refreshLibrary() {
        this.refreshButton.disabled = true;
        this.musicResult.textContent = 'Scanning saved music folders...';

        try {
            const result = await window.bridge.refreshMusic();

            await this.loadSongs();
            await this.loadAlbums();

            if (this.playlistController) {
                await this.playlistController.loadPlaylists();
            }

            const imported = result.results.reduce(
                (total, folder) => total + (folder.imported || 0),
                0
            );

            const failed = result.results.reduce(
                (total, folder) => total + (folder.failed || 0),
                0
            );

            const errors = result.results.filter(folder => folder.error);

            this.musicResult.textContent =
                `Refresh complete. ${result.foldersScanned} folder(s) scanned, ` +
                `${imported} track(s) imported, ${failed} failed.` +
                (errors.length > 0
                    ? ` ${errors.length} folder(s) could not be scanned.`
                    : '');
        } catch (error) {
            this.musicResult.textContent =
                'Something went wrong while refreshing the library.';

            console.error('Bibliotheek verversen mislukt:', error);
        } finally {
            this.refreshButton.disabled = false;
        }
    }
}