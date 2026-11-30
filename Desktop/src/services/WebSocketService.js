
const { WebSocketServer, WebSocket } = require('ws');
const os = require('os');
const fs = require('fs');
const path = require('path');

class WebSocketService {
    constructor(port, musicModel, userDataPath) {
        this.port = port;
        this.musicModel = musicModel;
        this.userDataPath = userDataPath;
        this.server = null;
        this.clients = new Set();

        this.onStatusChange = null;
        this.onPlaybackCommand = null;
        this.onPlaylistsChange = null;

        this.playbackState = {
            songId: null,
            isPlaying: false,
            currentTime: 0,
            updatedAt: Date.now()
        };

        this.queueState = {
            queue: [],
            currentSongIndex: -1,
            updatedAt: Date.now()
        };
    }

    setOnStatusChange(callback) {
        this.onStatusChange = callback;
    }

    setOnPlaybackCommand(callback) {
        this.onPlaybackCommand = callback;
    }

    setOnPlaylistsChange(callback) {
        this.onPlaylistsChange = callback;
    }

    getLocalAddresses() {
        const interfaces = os.networkInterfaces();
        const addresses = [];

        for (const name of Object.keys(interfaces)) {
            for (const network of interfaces[name] || []) {
                if (network.family === 'IPv4' && !network.internal) {
                    addresses.push(network.address);
                }
            }
        }

        return addresses;
    }

    getLocalAddress() {
        return this.getLocalAddresses()[0] || '127.0.0.1';
    }

    sendToClient(client, data) {
        if (client.readyState !== WebSocket.OPEN) {
            return;
        }

        client.send(JSON.stringify(data));
    }

    broadcast(data) {
        for (const client of this.clients) {
            this.sendToClient(client, data);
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

    updateQueueState(queue, currentSongIndex) {
        this.queueState = {
            queue: queue.map(song => ({
                id: song.id,
                title: song.title,
                artist: song.artist,
                album: song.album,
                duration: song.duration,
                format: song.format
            })),
            currentSongIndex,
            updatedAt: Date.now()
        };

        this.broadcast({
            type: 'queue-state',
            state: this.queueState
        });
    }

    getPlaylistCoverUrl(playlist) {
        if (!playlist.cover_path) {
            return null;
        }

        return `http://${this.getLocalAddress()}:3002/playlist-cover/${playlist.id}`;
    }

    getPlaylistData() {
        return this.musicModel.getPlaylists().map(playlist => ({
            id: playlist.id,
            name: playlist.name,
            created_at: playlist.created_at,
            songCount: playlist.songCount,
            coverUrl: this.getPlaylistCoverUrl(playlist)
        }));
    }

    sendLibraryData(client) {
        const address = this.getLocalAddress();

        const songs = this.musicModel.getSongs().map(song => ({
            id: song.id,
            title: song.title,
            artist: song.artist,
            album: song.album,
            duration: song.duration,
            format: song.format,
            fileSize: song.fileSize || 0,
            coverUrl: song.cover_path
                ? `http://${address}:3002/cover/${song.id}`
                : null
        }));

        const albums = this.musicModel.getAlbums().map(album => ({
            ...album,
            coverUrl: album.firstSongId
                ? `http://${address}:3002/cover/${album.firstSongId}`
                : null
        }));

        this.sendToClient(client, {
            type: 'library',
            songs
        });

        this.sendToClient(client, {
            type: 'albums',
            albums
        });

        this.sendToClient(client, {
            type: 'playlists',
            playlists: this.getPlaylistData()
        });
    }

    broadcastPlaylists() {
        this.broadcast({
            type: 'playlists',
            playlists: this.getPlaylistData()
        });
    }

    notifyPlaylistsChange() {
        const playlists = this.getPlaylistData();

        if (this.onPlaylistsChange) {
            this.onPlaylistsChange(playlists);
        }

        this.broadcast({
            type: 'playlists',
            playlists
        });
    }

    savePlaylistCover(playlistId, base64, mimeType) {
        if (!this.userDataPath) {
            throw new Error('De opslaglocatie voor playlistafbeeldingen ontbreekt.');
        }

        const allowedTypes = {
            'image/jpeg': '.jpg',
            'image/png': '.png',
            'image/webp': '.webp'
        };

        const extension = allowedTypes[mimeType];

        if (!extension) {
            throw new Error('Dit afbeeldingstype wordt niet ondersteund.');
        }

        const playlist = this.musicModel
            .getPlaylists()
            .find(item => item.id === playlistId);

        if (!playlist) {
            throw new Error('Playlist niet gevonden.');
        }

        if (
            typeof base64 !== 'string' ||
            !base64.length ||
            !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) ||
            base64.length % 4 !== 0
        ) {
            throw new Error('De ontvangen afbeelding is ongeldig.');
        }

        const imageBuffer = Buffer.from(base64, 'base64');
        const maxSize = 5 * 1024 * 1024;

        if (!imageBuffer.length || imageBuffer.length > maxSize) {
            throw new Error('De afbeelding mag maximaal 5 MB groot zijn.');
        }

        const directory = path.join(this.userDataPath, 'playlist-covers');

        fs.mkdirSync(directory, { recursive: true });

        const filePath = path.join(
            directory,
            `playlist-${playlistId}${extension}`
        );

        fs.writeFileSync(filePath, imageBuffer);

        try {
            this.musicModel.updatePlaylistCover(playlistId, filePath);
        } catch (error) {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }

            throw error;
        }

        for (const oldExtension of ['.jpg', '.png', '.webp']) {
            if (oldExtension === extension) {
                continue;
            }

            const oldPath = path.join(
                directory,
                `playlist-${playlistId}${oldExtension}`
            );

            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }

        return {
            playlistId,
            coverUrl: this.getPlaylistCoverUrl({
                id: playlistId,
                cover_path: filePath
            })
        };
    }

    handlePlaylistAction(client, data) {
        const { action, requestId } = data;

        try {
            let result = null;

            switch (action) {
                case 'create': {
                    const name = String(data.name || '').trim();

                    if (!name) {
                        throw new Error('Vul een playlistnaam in.');
                    }

                    result = this.musicModel.createPlaylist(name);
                    break;
                }

                case 'delete': {
                    const playlistId = Number(data.playlistId);

                    if (!Number.isInteger(playlistId)) {
                        throw new Error('Ongeldig playlist-ID.');
                    }

                    this.musicModel.deletePlaylist(playlistId);
                    break;
                }

                case 'add-song': {
                    const playlistId = Number(data.playlistId);
                    const songId = Number(data.songId);

                    if (!Number.isInteger(playlistId) || !Number.isInteger(songId)) {
                        throw new Error('Ongeldige playlist of nummer.');
                    }

                    this.musicModel.addSongToPlaylist(playlistId, songId);
                    break;
                }

                case 'remove-song': {
                    const playlistId = Number(data.playlistId);
                    const songId = Number(data.songId);

                    if (!Number.isInteger(playlistId) || !Number.isInteger(songId)) {
                        throw new Error('Ongeldige playlist of nummer.');
                    }

                    this.musicModel.removeSongFromPlaylist(playlistId, songId);
                    break;
                }

                case 'get-songs': {
                    const playlistId = Number(data.playlistId);

                    if (!Number.isInteger(playlistId)) {
                        throw new Error('Ongeldig playlist-ID.');
                    }

                    result = this.musicModel.getPlaylistSongs(playlistId);
                    break;
                }

                case 'set-cover': {
                    const playlistId = Number(data.playlistId);

                    if (!Number.isInteger(playlistId) || playlistId <= 0) {
                        throw new Error('Ongeldig playlist-ID.');
                    }

                    result = this.savePlaylistCover(
                        playlistId,
                        data.base64,
                        data.mimeType
                    );
                    break;
                }

                default:
                    throw new Error('Onbekende playlistactie.');
            }

            this.sendToClient(client, {
                type: 'playlist-action-result',
                requestId,
                action,
                success: true,
                result
            });

            if (
                ['create', 'delete', 'add-song', 'remove-song', 'set-cover']
                    .includes(action)
            ) {
                this.notifyPlaylistsChange();
            }
        } catch (error) {
            this.sendToClient(client, {
                type: 'playlist-action-result',
                requestId,
                action,
                success: false,
                error: error.message
            });
        }
    }

    handleMessage(client, message) {
        let data;

        try {
            data = JSON.parse(message.toString());
        } catch (error) {
            console.error('Ongeldig WebSocket-bericht:', error);
            return;
        }

        if (data.type === 'playback-command') {
            const allowedCommands = [
                'play',
                'pause',
                'select',
                'next',
                'previous',
                'seek'
            ];

            if (!allowedCommands.includes(data.command)) {
                return;
            }

            if (this.onPlaybackCommand) {
                this.onPlaybackCommand(data);
            }

            return;
        }

        if (data.type === 'playlist-action') {
            this.handlePlaylistAction(client, data);
        }
    }

    start() {
        if (this.server) {
            return;
        }

        this.server = new WebSocketServer({
            port: this.port
        });

        this.server.on('connection', client => {
            this.clients.add(client);

            if (this.onStatusChange) {
                this.onStatusChange(this.clients.size);
            }

            this.sendToClient(client, {
                type: 'playback-state',
                state: this.playbackState
            });

            this.sendToClient(client, {
                type: 'queue-state',
                state: this.queueState
            });

            this.sendLibraryData(client);

            client.on('message', message => {
                this.handleMessage(client, message);
            });

            client.on('close', () => {
                this.clients.delete(client);

                if (this.onStatusChange) {
                    this.onStatusChange(this.clients.size);
                }
            });

            client.on('error', error => {
                console.error('WebSocket-clientfout:', error);
                this.clients.delete(client);

                if (this.onStatusChange) {
                    this.onStatusChange(this.clients.size);
                }
            });
        });

        this.server.on('error', error => {
            console.error('WebSocket-serverfout:', error);
        });

        console.log(`WebSocket-server gestart op poort ${this.port}`);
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

    getInfo() {
        return {
            isRunning: this.server !== null,
            port: this.port,
            clients: this.clients.size,
            addresses: this.getLocalAddresses()
        };
    }
}

module.exports = WebSocketService;
