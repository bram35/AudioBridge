
import { state } from '../scripts/state.js';
import { shuffleQueue } from '../scripts/utils.js';

export default class PlaylistController {
    constructor(musicView, playlistView, navigationView) {
        this.musicView = musicView;
        this.playlistView = playlistView;
        this.navigationView = navigationView;

        this.playbackController = null;
        this.queueController = null;

        this.addToPlaylistDialog = document.getElementById(
            'add-to-playlist-dialog'
        );

        this.playlistSelect = document.getElementById('playlist-select');
        this.createPlaylistDialog = document.getElementById(
            'create-playlist-dialog'
        );

        this.newPlaylistName = document.getElementById('new-playlist-name');
    }

    setControllers(playbackController, queueController) {
        this.playbackController = playbackController;
        this.queueController = queueController;
    }

    initialize() {
        document.getElementById('create-playlist').addEventListener(
            'click',
            () => {
                this.newPlaylistName.value = '';
                this.createPlaylistDialog.showModal();
                this.newPlaylistName.focus();
            }
        );

        document.getElementById('cancel-create-playlist').addEventListener(
            'click',
            () => {
                this.createPlaylistDialog.close();
            }
        );

        document.getElementById('confirm-create-playlist').addEventListener(
            'click',
            () => this.createPlaylist()
        );

        document.getElementById('confirm-add-to-playlist').addEventListener(
            'click',
            () => this.confirmAddToPlaylist()
        );

        document.getElementById('delete-playlist').addEventListener(
            'click',
            () => this.deletePlaylist()
        );

        document.getElementById('playlist-play').addEventListener(
            'click',
            () => this.playPlaylist()
        );

        document.getElementById('playlist-shuffle').addEventListener(
            'click',
            () => this.shufflePlaylist()
        );

        window.bridge.onPlaylistsChange(playlists => {
            this.handlePlaylistsChange(playlists);
        });
    }

    async handlePlaylistsChange(playlists) {
        state.playlists = playlists;

        this.renderPlaylists();
        this.renderHome();

        if (state.currentPlaylistId === null) {
            return;
        }

        const updatedPlaylist = state.playlists.find(
            playlist => playlist.id === state.currentPlaylistId
        );

        if (!updatedPlaylist) {
            state.currentPlaylistId = null;
            this.navigationView.showPage('playlists');
            return;
        }

        await this.openPlaylist(updatedPlaylist);
    }

    async loadPlaylists() {
        try {
            state.playlists = await window.bridge.getPlaylists();

            this.renderPlaylists();
            this.renderHome();
        } catch (error) {
            console.error('Playlists laden mislukt:', error);
        }
    }

    renderPlaylists() {
        this.musicView.renderPlaylists(
            state.playlists,
            playlist => this.openPlaylist(playlist)
        );
    }

    renderHome() {
        this.musicView.renderHome(
            state.albums,
            state.playlists,
            album => this.libraryController?.openAlbum(album),
            playlist => this.openPlaylist(playlist)
        );
    }

    openAlbum(album) {
        this.libraryController?.openAlbum(album);
    }

    setLibraryController(libraryController) {
        this.libraryController = libraryController;
    }

    async openPlaylist(playlist) {
        try {
            state.currentPlaylistId = playlist.id;

            const playlistSongs = await window.bridge.getPlaylistSongs(
                playlist.id
            );

            this.playlistView.renderPlaylistDetail(
                playlist,
                playlistSongs,

                (song, queue) => {
                    this.playbackController.playSongFromQueue(song, queue);
                },

                () => this.changeCover(playlist),

                song => this.removeSong(playlist.id, song)
            );
        } catch (error) {
            console.error('Playlist openen mislukt:', error);
        }
    }

    async changeCover(playlist) {
        try {
            const coverPath = await window.bridge.selectPlaylistCover(
                playlist.id
            );

            if (!coverPath) {
                return;
            }

            await this.loadPlaylists();

            const updatedPlaylist = state.playlists.find(
                item => item.id === playlist.id
            );

            if (updatedPlaylist) {
                await this.openPlaylist(updatedPlaylist);
            }
        } catch (error) {
            console.error('Playlistcover wijzigen mislukt:', error);
            alert('De playlistcover kon niet worden gewijzigd.');
        }
    }

    async createPlaylist() {
        const name = this.newPlaylistName.value.trim();

        if (!name) {
            this.newPlaylistName.focus();
            return;
        }

        try {
            await window.bridge.createPlaylist(name);

            this.createPlaylistDialog.close();

            await this.loadPlaylists();
        } catch (error) {
            console.error('Playlist aanmaken mislukt:', error);
            alert(error.message || 'Playlist aanmaken mislukt.');
        }
    }

    async deletePlaylist() {
        if (state.currentPlaylistId === null) {
            return;
        }

        if (!confirm('Weet je zeker dat je deze playlist wilt verwijderen?')) {
            return;
        }

        try {
            await window.bridge.deletePlaylist(state.currentPlaylistId);

            state.currentPlaylistId = null;

            await this.loadPlaylists();

            this.navigationView.showPage('playlists');
        } catch (error) {
            console.error('Playlist verwijderen mislukt:', error);
            alert('Playlist verwijderen mislukt.');
        }
    }

    async openAddToPlaylist(song) {
        await this.loadPlaylists();

        if (state.playlists.length === 0) {
            alert('Maak eerst een playlist aan.');
            return;
        }

        state.songToAdd = song;

        this.playlistSelect.innerHTML = '';

        state.playlists.forEach(playlist => {
            const option = document.createElement('option');

            option.value = playlist.id;
            option.textContent = playlist.name;

            this.playlistSelect.appendChild(option);
        });

        this.addToPlaylistDialog.showModal();
    }

    async confirmAddToPlaylist() {
        if (!state.songToAdd || !this.playlistSelect.value) {
            return;
        }

        try {
            await window.bridge.addSongToPlaylist(
                Number(this.playlistSelect.value),
                state.songToAdd.id
            );

            this.addToPlaylistDialog.close();

            state.songToAdd = null;

            await this.loadPlaylists();
        } catch (error) {
            console.error('Nummer toevoegen mislukt:', error);
            alert('Het nummer kon niet worden toegevoegd.');
        }
    }

    async removeSong(playlistId, song) {
        try {
            await window.bridge.removeSongFromPlaylist(
                playlistId,
                song.id
            );

            const playlist = state.playlists.find(
                item => item.id === playlistId
            );

            if (playlist) {
                await this.openPlaylist(playlist);
            }

            await this.loadPlaylists();
        } catch (error) {
            console.error('Nummer verwijderen mislukt:', error);
            alert('Het nummer kon niet worden verwijderd.');
        }
    }

    async playPlaylist() {
        if (state.currentPlaylistId === null) {
            return;
        }

        const queue = await window.bridge.getPlaylistSongs(
            state.currentPlaylistId
        );

        if (queue.length === 0) {
            return;
        }

        this.queueController.setQueue(queue);
        await this.playbackController.playSong(0);
    }

    async shufflePlaylist() {
        if (state.currentPlaylistId === null) {
            return;
        }

        const queue = await window.bridge.getPlaylistSongs(
            state.currentPlaylistId
        );

        if (queue.length === 0) {
            return;
        }

        this.queueController.setQueue(shuffleQueue(queue));
        await this.playbackController.playSong(0);
    }
}
