
import WebSocketService from '../services/WebSocketService';
import type { RemoteSong } from '../models/Song';

export interface QueueState {
    queue: RemoteSong[];
    currentSongIndex: number;
    updatedAt: number;
}

export interface Album {
    album: string;
    artist: string;
    songCount: number;
    addedAt: string | null;
    firstSongId: number;
    coverUrl: string | null;
}

export interface Playlist {
    id: number;
    name: string;
    created_at: string;
    songCount: number;
    coverUrl: string | null;
}

export interface PlaylistActionResult {
    requestId: number;
    action: string;
    success: boolean;
    result?: any;
    error?: string;
}

export interface ConnectionCallbacks {
    onConnectionChange: (connected: boolean) => void;
    onLibrary: (songs: RemoteSong[]) => void;
    onAlbums: (albums: Album[]) => void;
    onPlaylists: (playlists: Playlist[]) => void;
    onPlaylistActionResult: (result: PlaylistActionResult) => void;
    onPlaybackCommand: (data: any) => void;
    onPlaybackState: (state: any) => void;
    onQueueState: (state: QueueState) => void;
}

export default class ConnectionController {
    private requestId = 0;

    constructor(private webSocket: WebSocketService) {}

    connect(url: string, callbacks: ConnectionCallbacks): void {
        this.webSocket.connect(
            url,
            () => callbacks.onConnectionChange(true),
            () => callbacks.onConnectionChange(false),
            data => {
                switch (data.type) {
                    case 'library':
                        callbacks.onLibrary(data.songs || []);
                        break;

                    case 'albums':
                        callbacks.onAlbums(data.albums || []);
                        break;

                    case 'playlists':
                        callbacks.onPlaylists(data.playlists || []);
                        break;

                    case 'playlist-action-result':
                        callbacks.onPlaylistActionResult(data);
                        break;

                    case 'playback-command':
                        callbacks.onPlaybackCommand(data);
                        break;

                    case 'playback-state':
                        callbacks.onPlaybackState(data.state);
                        break;

                    case 'queue-state':
                        callbacks.onQueueState(data.state);
                        break;
                }
            }
        );
    }

    sendCommand(command: string, songId?: number, currentTime?: number): void {
        this.webSocket.sendCommand({
            command,
            songId,
            currentTime
        });
    }

    sendPlaylistAction(
        action: string,
        data: {
            name?: string;
            playlistId?: number;
            songId?: number;
            base64?: string;
            mimeType?: string;
        } = {}
    ): number {
        const requestId = ++this.requestId;

        this.webSocket.sendMessage({
            type: 'playlist-action',
            action,
            requestId,
            ...data
        });

        return requestId;
    }

    disconnect(): void {
        this.webSocket.disconnect();
    }
}