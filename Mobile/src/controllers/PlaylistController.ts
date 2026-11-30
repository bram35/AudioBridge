
import PlaylistModel from '../models/PlaylistModel';
import type { Playlist } from '../models/Playlist';
import type { Song } from '../models/Song';
import type ConnectionController from './ConnectionController';
import type { PlaylistActionResult } from './ConnectionController';

export default class PlaylistController {
    private pendingActions = new Map<number, (result: PlaylistActionResult) => void>();

    constructor(
        private model: PlaylistModel,
        private connection: ConnectionController,
        private onPlaylistsChange: (playlists: Playlist[]) => void,
        private onPlaylistSongs: (playlist: Playlist, songs: Song[]) => void,
        private onMessage: (message: string) => void
    ) {}

    loadPlaylists(playlists: Playlist[]): void {
        this.model.setPlaylists(playlists);
        this.onPlaylistsChange(this.model.getPlaylists());
    }

    createPlaylist(
        name: string,
        imageBase64?: string,
        mimeType: string = 'image/jpeg'
    ): void {
        const trimmedName = name.trim();

        if (!trimmedName) {
            this.onMessage('Vul een playlistnaam in.');
            return;
        }

        this.sendAction('create', { name: trimmedName }, result => {
            if (!result.success || !imageBase64) return;

            const playlistId = result.result?.id;

            if (!playlistId) {
                this.onMessage('Playlist is aangemaakt, maar de afbeelding kon niet worden gekoppeld.');
                return;
            }

            this.sendAction('set-cover', {
                playlistId,
                base64: imageBase64,
                mimeType
            }, coverResult => {
                if (coverResult.success) {
                    this.onMessage('Playlist en afbeelding zijn aangemaakt.');
                }
            });
        });
    }

    deletePlaylist(playlistId: number): void {
        this.sendAction('delete', { playlistId });
    }

    openPlaylist(playlistId: number): void {
        const playlist = this.model.getPlaylist(playlistId);

        if (!playlist) {
            this.onMessage('Playlist niet gevonden.');
            return;
        }

        this.sendAction('get-songs', { playlistId }, result => {
            if (result.success && Array.isArray(result.result)) {
                this.onPlaylistSongs(playlist, result.result as Song[]);
            } else {
                this.onMessage(result.error || 'Playlist kon niet worden geladen.');
            }
        });
    }

    addSong(playlistId: number, songId: number): void {
        this.sendAction('add-song', { playlistId, songId });
    }

    removeSong(playlistId: number, songId: number): void {
        this.sendAction('remove-song', { playlistId, songId });
    }

    handleActionResult(result: PlaylistActionResult): void {
        const callback = this.pendingActions.get(result.requestId);

        if (callback) {
            this.pendingActions.delete(result.requestId);
            callback(result);
        }

        if (!result.success) {
            this.onMessage(result.error || 'Playlistactie mislukt.');
        }
    }

    private sendAction(
        action: string,
        data: {
            name?: string;
            playlistId?: number;
            songId?: number;
            base64?: string;
            mimeType?: string;
        },
        callback?: (result: PlaylistActionResult) => void
    ): void {
        const requestId = this.connection.sendPlaylistAction(action, data);

        if (callback) {
            this.pendingActions.set(requestId, callback);
        }
    }
}
