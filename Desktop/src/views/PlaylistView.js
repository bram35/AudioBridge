
export default class PlaylistView {
    constructor(navigationView) {
        this.navigationView = navigationView;
    }

    renderAlbumDetail(album, songs, onPlaySong) {
        const header = document.getElementById('album-detail-header');

        header.innerHTML = '';

        const imageContainer = document.createElement('div');
        imageContainer.className = 'detail-cover';

        if (album.coverUrl) {
            const image = document.createElement('img');
            image.src = album.coverUrl;
            image.alt = album.album;
            imageContainer.appendChild(image);
        } else {
            imageContainer.textContent = '♪';
        }

        const information = document.createElement('div');

        const type = document.createElement('span');
        type.textContent = 'ALBUM';

        const title = document.createElement('h2');
        title.textContent = album.album;

        const artist = document.createElement('p');
        artist.textContent = album.artist;

        const count = document.createElement('p');
        count.textContent = `${songs.length} track(s)`;

        information.append(type, title, artist, count);
        header.append(imageContainer, information);

        this.renderSongs(songs, onPlaySong);

        this.navigationView.showPage('album-detail');
    }

    renderPlaylistDetail(
        playlist,
        songs,
        onPlaySong,
        onChangeCover,
        onRemoveSong
    ) {
        const header = document.getElementById('playlist-detail-header');

        header.innerHTML = '';

        const imageContainer = document.createElement('div');
        imageContainer.className = 'detail-cover';

        if (playlist.coverUrl) {
            const image = document.createElement('img');
            image.src = playlist.coverUrl;
            image.alt = playlist.name;

            image.onerror = () => {
                imageContainer.textContent = '♫';
            };

            imageContainer.appendChild(image);
        } else {
            imageContainer.textContent = '♫';
        }

        const information = document.createElement('div');

        const type = document.createElement('span');
        type.textContent = 'PLAYLIST';

        const title = document.createElement('h2');
        title.textContent = playlist.name;

        const count = document.createElement('p');
        count.textContent = `${songs.length} track(s)`;

        const coverButton = document.createElement('button');
        coverButton.className = 'secondary-button';
        coverButton.textContent = 'Change cover';
        coverButton.addEventListener('click', onChangeCover);

        information.append(type, title, count, coverButton);
        header.append(imageContainer, information);

        this.renderSongs(songs, onPlaySong, playlist.id, onRemoveSong);

        document.getElementById('playlist-play').disabled = songs.length === 0;
        document.getElementById('playlist-shuffle').disabled = songs.length === 0;

        this.navigationView.showPage('playlist-detail');
    }

    renderSongs(songs, onPlaySong, playlistId = null, onRemoveSong = null) {
        const container = document.getElementById(
            playlistId === null ? 'album-songs' : 'playlist-songs'
        );

        container.innerHTML = '';

        if (songs.length === 0) {
            container.textContent = 'This list does not contain any tracks yet.';
            return;
        }

        songs.forEach(song => {
        console.log(song.title, song.track_number);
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

            if (playlistId !== null) {
                const removeButton = document.createElement('button');
                removeButton.className = 'song-action danger';
                removeButton.textContent = '×';
                removeButton.title = 'Remove from playlist';

                removeButton.addEventListener('click', event => {
                    event.stopPropagation();
                    onRemoveSong(song);
                });

                actions.appendChild(removeButton);
            }

            item.append(information, actions);

            item.addEventListener('click', () => {
                onPlaySong(song, songs);
            });

            container.appendChild(item);
        });
    }
}
