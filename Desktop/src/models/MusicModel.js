
const fs = require('fs/promises');
const path = require('path');
const { pathToFileURL } = require('url');

const AUDIO_EXTENSIONS = new Set([
    '.mp3', '.flac', '.wav', '.m4a',
    '.aac', '.ogg', '.opus', '.wma', '.aiff'
]);

class MusicModel {
    constructor(database) {
        this.database = database;
    }

    getSongById(id) {
        return this.database.prepare(`
            SELECT *
            FROM songs
            WHERE id = ?
        `).get(id);
    }

    async findAudioFiles(folderPath) {
        const audioFiles = [];
        const folders = [folderPath];

        while (folders.length > 0) {
            const currentFolder = folders.pop();

            let entries;

            try {
                entries = await fs.readdir(currentFolder, {
                    withFileTypes: true
                });
            } catch (error) {
                console.warn('Map kan niet worden gelezen:', currentFolder);
                continue;
            }

            for (const entry of entries) {
                const fullPath = path.join(currentFolder, entry.name);

                if (entry.isDirectory()) {
                    folders.push(fullPath);
                    continue;
                }

                if (
                    entry.isFile() &&
                    AUDIO_EXTENSIONS.has(
                        path.extname(entry.name).toLowerCase()
                    )
                ) {
                    audioFiles.push(fullPath);
                }
            }
        }

        return audioFiles;
    }

    async getCoverPath(filePath) {
        const coverPath = path.join(
            path.dirname(filePath),
            'cover.jpg'
        );

        try {
            await fs.access(coverPath);
            return coverPath;
        } catch {
            return null;
        }
    }

    getSongs() {
        const songs = this.database.prepare(`
            SELECT *
            FROM songs
            ORDER BY artist COLLATE NOCASE, title COLLATE NOCASE
        `).all();

        return songs.map(song => ({
            ...song,
            fileUrl: pathToFileURL(song.file_path).href,
            coverUrl: song.cover_path
                ? `${pathToFileURL(song.cover_path).href}?updated=${Date.now()}`
                : null
        }));
    }

    async scanMusicFolder(folderPath) {
        const { parseFile } = await import('music-metadata');

        const audioFiles = await this.findAudioFiles(folderPath);

        const insertSong = this.database.prepare(`
            INSERT INTO songs (
                file_path,
                title,
                artist,
                album,
                duration,
                format,
                cover_path
            )
            VALUES (
                @file_path,
                @title,
                @artist,
                @album,
                @duration,
                @format,
                @cover_path
            )
            ON CONFLICT(file_path) DO UPDATE SET
                title = excluded.title,
                artist = excluded.artist,
                album = excluded.album,
                duration = excluded.duration,
                format = excluded.format,
                cover_path = excluded.cover_path
        `);

        let imported = 0;
        let failed = 0;

        for (const filePath of audioFiles) {
            try {
                const metadata = await parseFile(filePath);
                const coverPath = await this.getCoverPath(filePath);

                insertSong.run({
                    file_path: filePath,
                    title: metadata.common.title ||
                        path.basename(
                            filePath,
                            path.extname(filePath)
                        ),
                    artist: metadata.common.artist ||
                        'Onbekende artiest',
                    album: metadata.common.album ||
                        'Onbekend album',
                    duration: metadata.format.duration || 0,
                    format: path.extname(filePath)
                        .replace('.', '')
                        .toUpperCase(),
                    cover_path: coverPath
                });

                imported++;
            } catch (error) {
                console.warn(
                    'Metadata uitlezen mislukt:',
                    filePath,
                    error.message
                );

                failed++;
            }
        }

        return {
            found: audioFiles.length,
            imported,
            failed
        };
    }
}

module.exports = MusicModel;