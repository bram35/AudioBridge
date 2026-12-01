import Zeroconf, {
    type Service,
    type ZeroconfError
} from 'react-native-zeroconf';

export interface DiscoveredPC {
    id: string;
    name: string;
    ip: string;
    wsPort: number;
    httpPort: number;
    serviceName?: string;
}

export default class DiscoveryService {
    private zeroconf: Zeroconf | null = null;
    private foundPCs = new Map<string, DiscoveredPC>();

    start(
        onFound: (pc: DiscoveredPC) => void,
        onRemoved?: (serviceName: string) => void,
        onError?: (error: Error) => void
    ): void {
        if (this.zeroconf) {
            console.log('TEXTBRIDGE: Scan loopt al.');
            return;
        }

        console.log('TEXTBRIDGE: Scan wordt gestart.');

        const zeroconf = new Zeroconf();
        this.zeroconf = zeroconf;
        this.foundPCs.clear();

        zeroconf.on('start', () => {
            console.log('TEXTBRIDGE: mDNS-scan gestart.');
        });

        zeroconf.on('found', (name: string) => {
            console.log('TEXTBRIDGE: Service gevonden:', name);
        });

        zeroconf.on('resolved', (service: Service) => {
            console.log('TEXTBRIDGE: Service opgelost:', service);

            const ip = service.ipv4?.[0] ||
                service.addresses?.find(
                    address => !address.includes(':')
                );

            if (!ip) {
                console.log('TEXTBRIDGE: Geen IPv4-adres gevonden.');
                return;
            }

            const txt = service.txt || {};

            const pc: DiscoveredPC = {
                id: String(txt.id || ''),
                name: String(txt.name || service.name || 'TextBridge'),
                ip,
                wsPort: Number(txt.wsPort || service.port || 3001),
                httpPort: Number(txt.httpPort || 3002),
                serviceName: service.name
            };

            const key = `${pc.id || pc.name}:${pc.ip}`;

            this.foundPCs.set(key, pc);

            console.log('TEXTBRIDGE: Pc gevonden:', pc);

            onFound(pc);
        });

        zeroconf.on('remove', (name: string) => {
            console.log('TEXTBRIDGE: Service verwijderd:', name);

            onRemoved?.(name);
        });

        zeroconf.on('update', () => {
            console.log(
                'TEXTBRIDGE: Services bijgewerkt:',
                zeroconf.getServices()
            );
        });

        zeroconf.on('error', (error: ZeroconfError) => {
            console.error('TEXTBRIDGE: Discovery-fout:', {
                message: error.message,
                code: error.code,
                domain: error.domain
            });

            onError?.(error);
        });

        try {
            zeroconf.scan({
                type: 'textbridge',
                protocol: 'tcp',
                domain: 'local.'
            });
        } catch (error) {
            console.error('TEXTBRIDGE: Scan starten mislukt:', error);

            onError?.(
                error instanceof Error ? error : new Error(String(error))
            );
        }
    }

    getDiscoveredPCs(): DiscoveredPC[] {
        return Array.from(this.foundPCs.values());
    }

    stop(): void {
        if (!this.zeroconf) {
            return;
        }

        console.log('TEXTBRIDGE: Scan wordt gestopt.');

        this.zeroconf.stop();
        this.zeroconf.removeAllListeners();
        this.zeroconf = null;
        this.foundPCs.clear();
    }
}