export interface PlaybackCommand {
    command: string;
    songId?: number | null;
    currentTime?: number;
}

export default class WebSocketService {
    private socket: WebSocket | null = null;

    connect(
        url: string,
        onConnected: () => void,
        onDisconnected: () => void,
        onMessage: (data: any) => void
    ): void {
        this.disconnect();

        const socket = new WebSocket(url);
        this.socket = socket;

        socket.onopen = () => onConnected();
        socket.onclose = () => onDisconnected();
        socket.onerror = () => onDisconnected();

        socket.onmessage = event => {
            try {
                onMessage(JSON.parse(event.data));
            } catch (error) {
                console.error('WebSocket-bericht kon niet worden gelezen:', error);
            }
        };
    }

    isConnected(): boolean {
        return this.socket?.readyState === WebSocket.OPEN;
    }

    sendCommand(command: PlaybackCommand): void {
        if (!this.isConnected()) return;

        this.socket!.send(JSON.stringify({
            type: 'playback-command',
            command: command.command,
            songId: command.songId,
            currentTime: command.currentTime ?? 0
        }));
    }

    disconnect(): void {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
    }
    sendMessage(data: object): void {
        if (!this.isConnected()) return;

        this.socket!.send(JSON.stringify(data));
    }
}
