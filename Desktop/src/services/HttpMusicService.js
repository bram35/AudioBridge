
const http = require('http');
const fs = require('fs');
const mime = require('mime-types');

class HttpMusicService {
    constructor(musicModel, port = 3002) {
        this.musicModel = musicModel;
        this.port = port;
        this.server = null;
    }

    start() {
        this.server = http.createServer((request, response) => {
            const url = new URL(
                request.url,
                `http://${request.headers.host}`
            );

            const match = url.pathname.match(
                /^\/(music|cover|playlist-cover)\/(\d+)$/
            );

            if (!match) {
                response.writeHead(404);
                response.end('Niet gevonden');
                return;
            }

            const [, type, id] = match;
            const numericId = Number(id);

            let filePath = null;

            if (type === 'music' || type === 'cover') {
                const song = this.musicModel.getSongById(numericId);

                if (!song) {
                    response.writeHead(404);
                    response.end('Nummer niet gevonden');
                    return;
                }

                filePath = type === 'music'
                    ? song.file_path
                    : song.cover_path;
            }

            if (type === 'playlist-cover') {
                const playlist = this.musicModel
                    .getPlaylists()
                    .find(item => item.id === numericId);

                if (!playlist) {
                    response.writeHead(404);
                    response.end('Playlist niet gevonden');
                    return;
                }

                filePath = playlist.cover_path;
            }

            if (!filePath || !fs.existsSync(filePath)) {
                response.writeHead(404);
                response.end('Bestand niet gevonden');
                return;
            }

            const contentType = mime.lookup(filePath) ||
                'application/octet-stream';

            const stat = fs.statSync(filePath);
            const range = request.headers.range;

            if (range) {
                const parts = range.replace(/bytes=/, '').split('-');
                const start = Number(parts[0]);
                const end = parts[1]
                    ? Number(parts[1])
                    : stat.size - 1;

                if (
                    !Number.isInteger(start) ||
                    !Number.isInteger(end) ||
                    start < 0 ||
                    end >= stat.size ||
                    start > end
                ) {
                    response.writeHead(416, {
                        'Content-Range': `bytes */${stat.size}`
                    });
                    response.end();
                    return;
                }

                response.writeHead(206, {
                    'Content-Range': `bytes ${start}-${end}/${stat.size}`,
                    'Accept-Ranges': 'bytes',
                    'Content-Length': end - start + 1,
                    'Content-Type': contentType
                });

                fs.createReadStream(filePath, {
                    start,
                    end
                }).pipe(response);

                return;
            }

            response.writeHead(200, {
                'Content-Length': stat.size,
                'Content-Type': contentType,
                'Accept-Ranges': 'bytes'
            });

            fs.createReadStream(filePath).pipe(response);
        });

        this.server.listen(this.port, '0.0.0.0', () => {
            console.log(
                `Muziekserver actief op poort ${this.port}`
            );
        });
    }

    close() {
        if (this.server) {
            this.server.close();
            this.server = null;
        }
    }
}

module.exports = HttpMusicService;