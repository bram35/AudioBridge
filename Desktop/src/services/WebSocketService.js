
const { WebSocketServer, WebSocket } = require('ws');
const os = require('os');

class WebSocketService {
    constructor(port) {
        this.port = port;
        this.server = null;
        this.clients = new Set();
        this.onStatusChange = null;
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

    notifyStatusChange() {
        if (this.onStatusChange) {
            this.onStatusChange();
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
            this.notifyStatusChange();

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

    sendText(text) {
        if (typeof text !== 'string' || !text.trim()) {
            return false;
        }

        const message = JSON.stringify({
            type: 'text',
            content: text,
            timestamp: Date.now()
        });

        let sent = false;

        for (const client of this.clients) {
            if (client.readyState === WebSocket.OPEN) {
                client.send(message);
                sent = true;
            }
        }

        return sent;
    }

    close() {
        if (this.server) {
            this.server.close();
            this.server = null;
        }

        for (const client of this.clients) {
            client.close();
        }

        this.clients.clear();
    }
}

module.exports = WebSocketService;