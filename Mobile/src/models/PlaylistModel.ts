
import type { Playlist } from './Playlist';
import type { Song } from './Song';

export default class PlaylistModel {
    private playlists: Playlist[] = [];
    private playlistSongs = new Map<number, Song[]>();

    setPlaylists(playlists: Playlist[]): void {
        this.playlists = playlists;
    }

    getPlaylists(): Playlist[] {
        return this.playlists;
    }

    getPlaylist(id: number): Playlist | undefined {
        return this.playlists.find(playlist => playlist.id === id);
    }

    setPlaylistSongs(playlistId: number, songs: Song[]): void {
        this.playlistSongs.set(playlistId, songs);
    }

    getPlaylistSongs(playlistId: number): Song[] {
        return this.playlistSongs.get(playlistId) ?? [];
    }

    removePlaylist(playlistId: number): void {
        this.playlists = this.playlists.filter(
            playlist => playlist.id !== playlistId
        );

        this.playlistSongs.delete(playlistId);
    }
}
