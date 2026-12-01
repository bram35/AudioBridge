
import WebSocketService from '../services/WebSocketService';
import DiscoveryService, {
    type DiscoveredPC
} from '../services/DiscoveryService';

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
    private discovery = new DiscoveryService();

    private discoveredPCs: DiscoveredPC[] = [];
    private selectedPC: DiscoveredPC | null = null;

    private connectionAttempt = 0;
    private callbacks: ConnectionCallbacks | null = null;

    constructor(private webSocket: WebSocketService) {}

    startDiscovery(
        callbacks: ConnectionCallbacks,
        onPCsChange: (pcs: DiscoveredPC[]) => void,
        onError?: (error: Error) => void
    ): void {
        console.log('TEXTBRIDGE: startDiscovery aangeroepen.');

        this.callbacks = callbacks;

        this.discovery.start(
            pc => {
                console.log('TEXTBRIDGE: Controller ontvangt pc:', pc);

                const existingIndex = this.discoveredPCs.findIndex(
                    existing => existing.id
                        ? existing.id === pc.id
                        : existing.name === pc.name && existing.ip === pc.ip
                );

                if (existingIndex >= 0) {
                    this.discoveredPCs[existingIndex] = pc;
                } else {
                    this.discoveredPCs.push(pc);
                }

                onPCsChange([...this.discoveredPCs]);
            },
            serviceName => {
                this.discoveredPCs = this.discoveredPCs.filter(
                    pc => pc.serviceName !== serviceName
                );

                if (
                    this.selectedPC?.serviceName === serviceName
                ) {
                    this.connectionAttempt++;
                    this.webSocket.disconnect();
                    this.selectedPC = null;
                    this.callbacks?.onConnectionChange(false);
                }

                onPCsChange([...this.discoveredPCs]);
            },
            onError
        );
    }

    stopDiscovery(): void {
        this.discovery.stop();
    }

    getDiscoveredPCs(): DiscoveredPC[] {
        return [...this.discoveredPCs];
    }

    getSelectedPC(): DiscoveredPC | null {
        return this.selectedPC;
    }

    connectToPC(
        pc: DiscoveredPC,
        callbacks?: ConnectionCallbacks
    ): void {
        const activeCallbacks = callbacks ?? this.callbacks;

        if (!activeCallbacks) {
            console.error('TEXTBRIDGE: Geen verbindingscallbacks beschikbaar.');
            return;
        }

        this.callbacks = activeCallbacks;
        this.selectedPC = pc;

        this.connectionAttempt++;
        const attempt = this.connectionAttempt;

        this.webSocket.disconnect();
        activeCallbacks.onConnectionChange(false);

        const url = `ws://${pc.ip}:${pc.wsPort}`;

        console.log('TEXTBRIDGE: Verbinden met geselecteerde pc:', url);

        this.webSocket.connect(
            url,
            () => {
                if (attempt !== this.connectionAttempt) return;

                console.log('TEXTBRIDGE: WebSocket verbonden.');
                activeCallbacks.onConnectionChange(true);
            },
            () => {
                if (attempt !== this.connectionAttempt) return;

                console.log('TEXTBRIDGE: WebSocket verbinding verbroken.');
                activeCallbacks.onConnectionChange(false);
            },
            data => {
                if (attempt !== this.connectionAttempt) return;

                this.handleMessage(data, activeCallbacks);
            }
        );
    }

    reconnectSelectedPC(): boolean {
        if (!this.selectedPC || !this.callbacks) {
            return false;
        }

        this.connectToPC(this.selectedPC);
        return true;
    }

    private handleMessage(
        data: any,
        callbacks: ConnectionCallbacks
    ): void {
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

    sendCommand(
        command: string,
        songId?: number,
        currentTime?: number
    ): void {
        this.webSocket.sendCommand({
            command,
            songId,
            currentTime
        });
    }

    isConnected(): boolean {
        return this.webSocket.isConnected();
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
        this.connectionAttempt++;
        this.webSocket.disconnect();
        this.discovery.stop();

        this.discoveredPCs = [];
        this.selectedPC = null;
        this.callbacks = null;
    }
}
