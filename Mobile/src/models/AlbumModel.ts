
import type { Song } from './Song';
import type { Album } from './Album';

export default class AlbumModel {
    getAlbums(songs: Song[]): Album[] {
        const albums = new Map<string, Album>();

        for (const song of songs) {
            const albumName = song.album || 'Onbekend album';
            const artistName = song.artist || 'Onbekende artiest';
            const key = `${albumName}|||${artistName}`;

            let album = albums.get(key);

            if (!album) {
                album = {
                    album: albumName,
                    artist: artistName,
                    songCount: 0,
                    firstSongId: song.id,
                    coverUrl: song.coverUrl,
                    songs: []
                };

                albums.set(key, album);
            }

            album.songs.push(song);
            album.songCount++;

            if (!album.coverUrl && song.coverUrl) {
                album.coverUrl = song.coverUrl;
            }
        }

        return Array.from(albums.values()).sort((a, b) =>
            a.album.localeCompare(b.album)
        );
    }

    getAlbumSongs(album: Album): Song[] {
        return [...album.songs].sort((a, b) =>
            a.title.localeCompare(b.title)
        );
    }
}