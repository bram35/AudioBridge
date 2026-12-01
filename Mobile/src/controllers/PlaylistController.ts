
import PlaylistModel from '../models/PlaylistModel';
import type { Playlist } from '../models/Playlist';
import type { Song, RemoteSong } from '../models/Song';
import type ConnectionController from './ConnectionController';
import type { PlaylistActionResult } from './ConnectionController';
import DatabaseService from '../services/DatabaseService';

export default class PlaylistController {
    private pendingActions = new Map<
        number,
        (result: PlaylistActionResult) => void
    >();

    constructor(
        private model: PlaylistModel,
        private connection: ConnectionController,
        private onPlaylistsChange: (playlists: Playlist[]) => void,
        private onPlaylistSongs: (playlist: Playlist, songs: Song[]) => void,
        private onMessage: (message: string) => void,
        private database: DatabaseService,
        private getPcId: () => string | null
    ) {}

    async loadLocalPlaylists(pcId: string): Promise<void> {
        const playlists = await this.database.getPlaylists(pcId);

        if (this.getPcId() !== pcId) return;

        this.model.setPlaylists(playlists);
        this.onPlaylistsChange(playlists);
    }

    async loadPlaylists(playlists: Playlist[]): Promise<void> {
        const pcId = this.getPcId();

        if (!pcId) return;

        await this.database.savePlaylists(pcId, playlists);

        if (this.getPcId() !== pcId) return;

        this.model.setPlaylists(playlists);
        this.onPlaylistsChange(playlists);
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
                this.onMessage(
                    'Playlist is aangemaakt, maar de afbeelding kon niet worden gekoppeld.'
                );
                return;
            }

            this.sendAction(
                'set-cover',
                {
                    playlistId,
                    base64: imageBase64,
                    mimeType
                },
                coverResult => {
                    if (coverResult.success) {
                        this.onMessage('Playlist en afbeelding zijn aangemaakt.');
                    }
                }
            );
        });
    }

    deletePlaylist(playlistId: number): void {
        this.sendAction('delete', { playlistId }, async result => {
            if (!result.success) return;

            const pcId = this.getPcId();

            if (pcId) {
                await this.database.deletePlaylist(pcId, playlistId);
            }

            this.model.removePlaylist(playlistId);
            this.onPlaylistsChange(this.model.getPlaylists());
        });
    }

    async openPlaylist(playlistId: number): Promise<void> {
        const playlist = this.model.getPlaylist(playlistId);

        if (!playlist) {
            this.onMessage('Playlist niet gevonden.');
            return;
        }

        const pcId = this.getPcId();

        if (pcId) {
            const localSongs = await this.database.getPlaylistSongs(
                pcId,
                playlistId
            );

            if (this.getPcId() !== pcId) return;

            this.model.setPlaylistSongs(playlistId, localSongs);
            this.onPlaylistSongs(playlist, localSongs);
        }

        if (!this.isConnected()) return;

        this.refreshPlaylist(playlistId, playlist, pcId);
    }

    addSong(playlistId: number, songId: number): void {
        if (!this.isConnected()) {
            this.onMessage('Je bent niet verbonden met een pc.');
            return;
        }

        this.sendAction(
            'add-song',
            { playlistId, songId },
            result => {
                if (result.success) {
                    this.refreshPlaylistById(playlistId);
                }
            }
        );
    }

    removeSong(playlistId: number, songId: number): void {
        if (!this.isConnected()) {
            this.onMessage('Je bent niet verbonden met een pc.');
            return;
        }

        this.sendAction(
            'remove-song',
            { playlistId, songId },
            result => {
                if (result.success) {
                    this.refreshPlaylistById(playlistId);
                }
            }
        );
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

    private refreshPlaylistById(playlistId: number): void {
        const playlist = this.model.getPlaylist(playlistId);

        if (!playlist) return;

        this.refreshPlaylist(
            playlistId,
            playlist,
            this.getPcId()
        );
    }

    private refreshPlaylist(
        playlistId: number,
        playlist: Playlist,
        pcId: string | null
    ): void {
        if (!this.isConnected()) return;

        this.sendAction(
            'get-songs',
            { playlistId },
            async result => {
                if (!result.success || !Array.isArray(result.result)) {
                    if (result.error) {
                        this.onMessage(result.error);
                    }
                    return;
                }

                const remoteSongs = this.mapRemoteSongs(result.result);

                const existingSongs = this.model.getPlaylistSongs(playlistId);

                const songs = remoteSongs.map(remoteSong => {
                    const existingSong = existingSongs.find(
                        song => song.id === remoteSong.id
                    );

                    return {
                        ...remoteSong,
                        localPath: existingSong?.localPath ?? null
                    };
                });

                if (this.getPcId() !== pcId) return;

                this.model.setPlaylistSongs(playlistId, songs);

                if (pcId) {
                    await this.database.savePlaylistSongs(
                        pcId,
                        playlistId,
                        songs
                    );
                }

                if (this.getPcId() !== pcId) return;

                this.onPlaylistSongs(playlist, songs);
            }
        );
    }

    private mapRemoteSongs(remoteSongs: RemoteSong[]): Song[] {
        return remoteSongs.map(song => ({
            id: song.id,
            title: song.title ?? 'Onbekend nummer',
            artist: song.artist ?? '',
            album: song.album ?? '',
            duration: song.duration ?? 0,
            format: song.format ?? null,
            fileSize: song.fileSize ?? 0,
            coverUrl: song.coverUrl ?? null,
            localPath: null
        }));
    }

    private isConnected(): boolean {
        return this.connection.isConnected();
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
        if (!this.isConnected()) {
            this.onMessage('Je bent niet verbonden met een pc.');
            return;
        }

        const requestId = this.connection.sendPlaylistAction(action, data);

        if (callback) {
            this.pendingActions.set(requestId, callback);
        }
    }
}
