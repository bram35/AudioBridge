
const { Bonjour } = require('bonjour-service');

class DiscoveryService {
    constructor(installationId, wsPort, httpPort) {
        this.installationId = installationId;
        this.wsPort = wsPort;
        this.httpPort = httpPort;

        this.bonjour = new Bonjour();
        this.service = null;
    }

    start() {
        if (this.service) {
            return;
        }

        this.service = this.bonjour.publish({
            name: `TextBridge-${this.installationId.substring(0, 8)}`,
            type: 'textbridge',
            protocol: 'tcp',
            port: this.wsPort,
            txt: {
                id: this.installationId,
                name: 'TextBridge',
                wsPort: String(this.wsPort),
                httpPort: String(this.httpPort)
            }
        });

        console.log('TextBridge is zichtbaar op het lokale netwerk.');
    }

    close() {
        if (this.bonjour) {
            this.bonjour.unpublishAll();
            this.bonjour.destroy();
            this.bonjour = null;
            this.service = null;
        }
    }
}

module.exports = DiscoveryService;