import WebSocketService from '../services/WebSocketService';
import { RemoteSong } from '../models/Song';

export interface ConnectionCallbacks {
    onConnectionChange: (connected: boolean) => void;
    onLibrary: (songs: RemoteSong[]) => void;
    onPlaybackCommand: (data: any) => void;
    onPlaybackState: (state: any) => void;
}

export default class ConnectionController {
    constructor(private webSocket: WebSocketService) {}

    connect(url: string, callbacks: ConnectionCallbacks): void {
        this.webSocket.connect(
            url,
            () => callbacks.onConnectionChange(true),
            () => callbacks.onConnectionChange(false),
            data => {
                if (data.type === 'library') {
                    callbacks.onLibrary(data.songs || []);
                }

                if (data.type === 'playback-command') {
                    callbacks.onPlaybackCommand(data);
                }

                if (data.type === 'playback-state') {
                    callbacks.onPlaybackState(data.state);
                }
            }
        );
    }

    sendCommand(command: string, songId?: number, currentTime?: number): void {
        this.webSocket.sendCommand({ command, songId, currentTime });
    }

    disconnect(): void {
        this.webSocket.disconnect();
    }
}
