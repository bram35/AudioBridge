
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mime = require('mime-types');
const { spawn } = require('child_process');
const ffmpegPath = require('ffmpeg-static');

const TARGET_BITRATE = 128;

class HttpMusicService {
    constructor(musicModel, port = 3002, userDataPath) {
        this.musicModel = musicModel;
        this.port = port;
        this.server = null;

        this.cacheDirectory = path.join(
            userDataPath || path.join(__dirname, '../../../'),
            'mobile-music-cache'
        );

        this.conversions = new Map();
    }

    async getMobileMusicPath(song) {
        console.log('MOBILE CONVERSIE AANGEVRAAGD:', song.file_path);

        const sourcePath = song.file_path;

        if (!sourcePath || !fs.existsSync(sourcePath)) {
            throw new Error('Origineel muziekbestand niet gevonden');
        }

        if (!ffmpegPath) {
            throw new Error('FFmpeg is niet beschikbaar');
        }

        const stat = fs.statSync(sourcePath);

        // Bepaal de bitrate van het originele bestand.
        const originalBitrate = await this.getBitrate(sourcePath);

        // Bestanden van 128 kbps of lager niet opnieuw converteren.
        if (originalBitrate > 0 && originalBitrate <= TARGET_BITRATE) {
            console.log(
                `Origineel behouden: ${Math.round(originalBitrate / 1000)} kbps`
            );

            return sourcePath;
        }

        const cacheKey = crypto
            .createHash('sha256')
            .update(
                `${sourcePath}:${stat.size}:${stat.mtimeMs}:${TARGET_BITRATE}`
            )
            .digest('hex');

        const outputPath = path.join(
            this.cacheDirectory,
            `${cacheKey}.mp3`
        );

        if (fs.existsSync(outputPath)) {
            return outputPath;
        }

        if (this.conversions.has(outputPath)) {
            return this.conversions.get(outputPath);
        }

        console.log('FFMPEG CONVERSIE START:', sourcePath);

        const conversion = this.convertToMp3(sourcePath, outputPath);

        this.conversions.set(outputPath, conversion);

        try {
            return await conversion;
        } finally {
            this.conversions.delete(outputPath);
        }
    }

    getBitrate(sourcePath) {
        return new Promise(resolve => {
            const ffmpeg = spawn(ffmpegPath, [
                '-hide_banner',
                '-i', sourcePath
            ]);

            let output = '';
            let settled = false;

            const finish = bitrate => {
                if (settled) return;
                settled = true;
                resolve(bitrate);
            };

            ffmpeg.stderr.on('data', data => {
                output += data.toString();
            });

            ffmpeg.on('error', () => finish(0));

            ffmpeg.on('close', () => {
                const match = output.match(/bitrate:\s*(\d+)\s*kb\/s/i);

                finish(match ? Number(match[1]) * 1000 : 0);
            });
        });
    }

    async convertToMp3(sourcePath, outputPath) {
        await fs.promises.mkdir(this.cacheDirectory, {
            recursive: true
        });

        const temporaryPath = `${outputPath}.${process.pid}.tmp.mp3`;

        return new Promise((resolve, reject) => {
            const ffmpeg = spawn(ffmpegPath, [
                '-hide_banner',
                '-loglevel', 'error',
                '-y',
                '-i', sourcePath,
                '-vn',
                '-codec:a', 'libmp3lame',
                '-b:a', `${TARGET_BITRATE}k`,
                '-ar', '44100',
                '-ac', '2',
                '-map_metadata', '0',
                temporaryPath
            ]);

            let errorOutput = '';
            let settled = false;

            ffmpeg.stderr.on('data', data => {
                errorOutput += data.toString();
            });

            ffmpeg.on('error', error => {
                if (settled) return;
                settled = true;

                fs.promises.unlink(temporaryPath).catch(() => {});
                reject(error);
            });

            ffmpeg.on('close', async code => {
                if (settled) return;
                settled = true;

                if (code !== 0) {
                    await fs.promises.unlink(temporaryPath).catch(() => {});

                    reject(new Error(
                        `MP3-conversie mislukt: ${errorOutput}`
                    ));

                    return;
                }

                try {
                    await fs.promises.rename(
                        temporaryPath,
                        outputPath
                    );

                    console.log(
                        `Mobiele muziek opgeslagen: ${path.basename(outputPath)}`
                    );

                    resolve(outputPath);
                } catch (error) {
                    reject(error);
                }
            });
        });
    }

    async handleRequest(request, response) {
        try {
            const url = new URL(
                request.url,
                `http://${request.headers.host || 'localhost'}`
            );

            const match = url.pathname.match(
                /^\/(music|mobile-music|cover|playlist-cover)\/(\d+)$/
            );

            if (!match) {
                response.writeHead(404);
                response.end('Niet gevonden');
                return;
            }

            const [, type, id] = match;
            const numericId = Number(id);

            let filePath = null;

            if (
                type === 'music' ||
                type === 'mobile-music' ||
                type === 'cover'
            ) {
                const song = this.musicModel.getSongById(numericId);

                if (!song) {
                    response.writeHead(404);
                    response.end('Nummer niet gevonden');
                    return;
                }

                if (type === 'mobile-music') {
                    filePath = await this.getMobileMusicPath(song);
                } else {
                    filePath = type === 'music'
                        ? song.file_path
                        : song.cover_path;
                }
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

            const contentType = type === 'mobile-music'
                ? 'audio/mpeg'
                : mime.lookup(filePath) || 'application/octet-stream';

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
        } catch (error) {
            console.error('Muziekverzoek mislukt:', error);

            if (!response.headersSent) {
                response.writeHead(500);
                response.end('Muziekbestand verwerken mislukt');
            } else {
                response.destroy();
            }
        }
    }

    start() {
        this.server = http.createServer((request, response) => {
            this.handleRequest(request, response);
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
