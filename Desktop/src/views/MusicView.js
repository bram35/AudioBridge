import { formatDuration } from '../scripts/utils.js';

export default class MusicView {
    constructor() {
        this.cover = document.getElementById('cover');
        this.coverPlaceholder = document.getElementById('cover-placeholder');
    }

    renderHome(albums, playlists, onAlbumClick, onPlaylistClick) {
        const homeAlbums = document.getElementById('home-albums');
        const homePlaylists = document.getElementById('home-playlists');

        homeAlbums.innerHTML = '';
        homePlaylists.innerHTML = '';

        albums.slice(0, 6).forEach(album => {
            homeAlbums.appendChild(
                this.createAlbumCard(album, onAlbumClick)
            );
        });

        playlists.slice(0, 6).forEach(playlist => {
            homePlaylists.appendChild(
                this.createPlaylistCard(playlist, onPlaylistClick)
            );
        });

        if (albums.length === 0) {
            homeAlbums.textContent = 'Nog geen albums geïmporteerd.';
        }

        if (playlists.length === 0) {
            homePlaylists.textContent = 'Je hebt nog geen playlists.';
        }
    }

    renderAlbums(albums, onAlbumClick) {
        const container = document.getElementById('albums-grid');

        container.innerHTML = '';

        if (albums.length === 0) {
            container.textContent = 'Nog geen albums gevonden.';
            return;
        }

        albums.forEach(album => {
            container.appendChild(
                this.createAlbumCard(album, onAlbumClick)
            );
        });
    }

    renderPlaylists(playlists, onPlaylistClick) {
        const container = document.getElementById('playlists-grid');

        container.innerHTML = '';

        if (playlists.length === 0) {
            container.textContent = 'Je hebt nog geen playlists aangemaakt.';
            return;
        }

        playlists.forEach(playlist => {
            container.appendChild(
                this.createPlaylistCard(playlist, onPlaylistClick)
            );
        });
    }

    renderLibrary(songs, onSongClick, onAddPlaylist, onAddQueue) {
        const container = document.getElementById('music-list');
        const search = document.getElementById('library-search');

        const query = search.value.toLowerCase();

        const filteredSongs = songs.filter(song => {
            return [
                song.title,
                song.artist,
                song.album
            ].some(value =>
                String(value || '').toLowerCase().includes(query)
            );
        });

        document.getElementById('library-count').textContent =
            `${filteredSongs.length} nummer(s)`;

        this.renderSongList(
            container,
            filteredSongs,
            onSongClick,
            onAddPlaylist,
            onAddQueue
        );
    }

    createAlbumCard(album, onClick) {
        const card = document.createElement('button');
        card.className = 'album-card';

        const imageContainer = document.createElement('div');
        imageContainer.className = 'album-cover';

        if (album.coverUrl) {
            const image = document.createElement('img');
            image.src = album.coverUrl;
            image.alt = album.album;
            image.onerror = () => image.remove();

            imageContainer.appendChild(image);
        } else {
            imageContainer.textContent = '♪';
        }

        const title = document.createElement('strong');
        title.textContent = album.album;

        const artist = document.createElement('span');
        artist.textContent = album.artist;

        card.append(imageContainer, title, artist);

        card.addEventListener('click', () => onClick(album));

        return card;
    }

    createPlaylistCard(playlist, onClick) {
        const card = document.createElement('button');
        card.className = 'playlist-card';

        const image = document.createElement('div');
        image.className = 'playlist-cover';

        if (playlist.coverUrl) {
            const coverImage = document.createElement('img');

            coverImage.src = playlist.coverUrl;
            coverImage.alt = playlist.name;
            coverImage.style.width = '100%';
            coverImage.style.height = '100%';
            coverImage.style.objectFit = 'cover';

            coverImage.onerror = () => {
                image.innerHTML = '♫';
            };

            image.appendChild(coverImage);
        } else {
            image.textContent = '♫';
        }

        const title = document.createElement('strong');
        title.textContent = playlist.name;

        const count = document.createElement('span');
        count.textContent = `${playlist.songCount} nummer(s)`;

        card.append(image, title, count);

        card.addEventListener('click', () => onClick(playlist));

        return card;
    }

    renderSongList(
        container,
        songs,
        onSongClick,
        onAddPlaylist,
        onAddQueue,
        playlistId = null,
        onRemovePlaylist = null
    ) {
        container.innerHTML = '';

        if (songs.length === 0) {
            container.textContent = 'Deze lijst bevat nog geen nummers.';
            return;
        }

        songs.forEach(song => {
            const item = document.createElement('div');
            item.className = 'song';

            const information = document.createElement('div');
            information.className = 'song-information';

            const title = document.createElement('strong');
            title.textContent = song.title;

            const artist = document.createElement('span');
            artist.textContent = `${song.artist} • ${song.album}`;

            information.append(title, artist);

            const actions = document.createElement('div');
            actions.className = 'song-actions';

            const addButton = document.createElement('button');
            addButton.className = 'song-action';
            addButton.textContent = '+';
            addButton.title = 'Toevoegen aan playlist';

            addButton.addEventListener('click', event => {
                event.stopPropagation();
                onAddPlaylist(song);
            });

            const queueButton = document.createElement('button');
            queueButton.className = 'song-action';
            queueButton.textContent = '＋';
            queueButton.title = 'Toevoegen aan queue';

            queueButton.addEventListener('click', event => {
                event.stopPropagation();
                onAddQueue(song);
            });

            actions.append(addButton, queueButton);

            if (playlistId !== null && onRemovePlaylist) {
                const removeButton = document.createElement('button');
                removeButton.className = 'song-action danger';
                removeButton.textContent = '×';
                removeButton.title = 'Verwijderen uit playlist';

                removeButton.addEventListener('click', event => {
                    event.stopPropagation();
                    onRemovePlaylist(song);
                });

                actions.appendChild(removeButton);
            }

            const duration = document.createElement('span');
            duration.className = 'song-duration';
            duration.textContent = formatDuration(song.duration);

            item.append(information, actions, duration);

            item.addEventListener('click', () => {
                onSongClick(song, songs);
            });

            container.appendChild(item);
        });
    }

    updateCover(song) {
        this.cover.onload = null;
        this.cover.onerror = null;

        this.cover.hidden = true;
        this.coverPlaceholder.hidden = false;
        this.cover.removeAttribute('src');

        if (!song.coverUrl) {
            return;
        }

        this.cover.onload = () => {
            this.cover.hidden = false;
            this.coverPlaceholder.hidden = true;
        };

        this.cover.onerror = () => {
            this.cover.hidden = true;
            this.coverPlaceholder.hidden = false;
        };

        this.cover.src = song.coverUrl;
    }
}