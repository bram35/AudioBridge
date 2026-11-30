import type { Playlist } from './Playlist';

export default class PlaylistModel {
    private playlists: Playlist[] = [];

    setPlaylists(playlists: Playlist[]): void {
        this.playlists = playlists;
    }

    getPlaylists(): Playlist[] {
        return this.playlists;
    }

    getPlaylist(id: number): Playlist | undefined {
        return this.playlists.find(playlist => playlist.id === id);
    }
}
