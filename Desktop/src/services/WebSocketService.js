
const { WebSocketServer, WebSocket } = require('ws');
const os = require('os');
const fs = require('fs');

class WebSocketService {
    constructor(port, musicModel) {
        this.port = port;
        this.musicModel = musicModel;
        this.server = null;
        this.clients = new Set();
        this.onStatusChange = null;
        this.onPlaybackCommand = null;

        this.playbackState = {
            songId: null,
            isPlaying: false,
            currentTime: 0,
            updatedAt: Date.now()
        };
    }

    getLocalAddresses() {
        const interfaces = os.networkInterfaces();
        const addresses = [];

        for (const entries of Object.values(interfaces)) {
            for (const entry of entries || []) {
                if (entry.family === 'IPv4' && !entry.internal) {
                    addresses.push(entry.address);
                }
            }
        }

        return addresses;
    }

    getInfo() {
        return {
            addresses: this.getLocalAddresses(),
            port: this.port,
            clients: this.clients.size
        };
    }

    setOnStatusChange(callback) {
        this.onStatusChange = callback;
    }

    setOnPlaybackCommand(callback) {
        this.onPlaybackCommand = callback;
    }

    notifyStatusChange() {
        if (this.onStatusChange) {
            this.onStatusChange();
        }
    }

    sendToClient(client, message) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(message));
        }
    }

    broadcast(message) {
        for (const client of this.clients) {
            this.sendToClient(client, message);
        }
    }

    updatePlaybackState(state) {
        this.playbackState = {
            ...this.playbackState,
            ...state,
            updatedAt: Date.now()
        };

        this.broadcast({
            type: 'playback-state',
            state: this.playbackState
        });
    }

    handleMessage(socket, rawMessage) {
        let message;

        try {
            message = JSON.parse(rawMessage.toString());
        } catch {
            console.warn('Ongeldig WebSocket-bericht ontvangen.');
            return;
        }

        if (message.type !== 'playback-command') {
            return;
        }

        const allowedCommands = [
            'play',
            'pause',
            'select',
            'next',
            'previous',
            'seek'
        ];

        if (!allowedCommands.includes(message.command)) {
            return;
        }

        if (this.onPlaybackCommand) {
            this.onPlaybackCommand({
                command: message.command,
                songId: message.songId ?? null,
                currentTime: Number.isFinite(message.currentTime)
                    ? Math.max(0, message.currentTime)
                    : 0
            });
        }
    }

    start() {
        this.server = new WebSocketServer({
            host: '0.0.0.0',
            port: this.port
        });

        this.server.on('listening', () => {
            console.log(
                `WebSocket server actief op poort ${this.port}`
            );

            this.notifyStatusChange();
        });

        this.server.on('connection', socket => {
            console.log('Mobiele app verbonden');

            this.clients.add(socket);

            this.sendToClient(socket, {
                type: 'playback-state',
                state: this.playbackState
            });

            const songs = this.musicModel.getSongs().map(song => ({
                id: song.id,
                title: song.title,
                artist: song.artist,
                album: song.album,
                duration: song.duration,
                format: song.format,
                fileSize: fs.statSync(song.file_path).size,
                coverUrl: song.cover_path
                    ? `http://${this.getLocalAddresses()[0]}:3002/cover/${song.id}`
                    : null
            }));

            this.sendToClient(socket, {
                type: 'library',
                songs
            });

            this.notifyStatusChange();

            socket.on('message', rawMessage => {
                this.handleMessage(socket, rawMessage);
            });

            socket.on('close', () => {
                this.clients.delete(socket);
                this.notifyStatusChange();
            });

            socket.on('error', () => {
                this.clients.delete(socket);
                this.notifyStatusChange();
            });
        });

        this.server.on('error', error => {
            console.error('WebSocket server fout:', error);
        });
    }

    close() {
        for (const client of this.clients) {
            client.close();
        }

        this.clients.clear();

        if (this.server) {
            this.server.close();
            this.server = null;
        }
    }
}

module.exports = WebSocketService;