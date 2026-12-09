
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

    formatSong(song) {
        let fileSize = 0;

        try {
            fileSize = require('fs').statSync(song.file_path).size;
        } catch (error) {
            console.warn('Bestandsgrootte ophalen mislukt:', song.file_path);
        }

        return {
            ...song,
            fileSize,
            fileUrl: pathToFileURL(song.file_path).href,
            coverUrl: song.cover_path
                ? `${pathToFileURL(song.cover_path).href}?updated=${Date.now()}`
                : null
        };
    }

    getSongs() {
        const songs = this.database.prepare(`
            SELECT *
            FROM songs
            ORDER BY artist COLLATE NOCASE, title COLLATE NOCASE
        `).all();

        return songs.map(song => this.formatSong(song));
    }

    getAlbums() {
        const albums = this.database.prepare(`
            SELECT
                album,
                artist,
                COUNT(*) AS songCount,
                MAX(added_at) AS addedAt,
                MIN(id) AS firstSongId
            FROM songs
            GROUP BY album, artist
            ORDER BY addedAt DESC, album COLLATE NOCASE
        `).all();

        return albums.map(album => {
            const firstSong = this.getSongById(album.firstSongId);

            return {
                ...album,
                coverUrl: firstSong?.cover_path
                    ? `${pathToFileURL(firstSong.cover_path).href}?updated=${Date.now()}`
                    : null
            };
        });
    }

    getAlbumSongs(album, artist) {
        const songs = this.database.prepare(`
            SELECT *
            FROM songs
            WHERE album = ? AND artist = ?
            ORDER BY
                CASE WHEN track_number IS NULL OR track_number = 0 THEN 1 ELSE 0 END,
                track_number ASC,
                title COLLATE NOCASE
        `).all(album, artist);

        return songs.map(song => this.formatSong(song));
    }

    getPlaylists() {
        const playlists = this.database.prepare(`
            SELECT
                playlists.*,
                COUNT(playlist_songs.id) AS songCount
            FROM playlists
            LEFT JOIN playlist_songs
                ON playlist_songs.playlist_id = playlists.id
            GROUP BY playlists.id
            ORDER BY playlists.created_at DESC
        `).all();

        return playlists.map(playlist => ({
            ...playlist,
            coverUrl: playlist.cover_path
                ? `${pathToFileURL(playlist.cover_path).href}?updated=${Date.now()}`
                : null
        }));
    }

    getPlaylistSongs(playlistId) {
        const songs = this.database.prepare(`
            SELECT songs.*
            FROM playlist_songs
            INNER JOIN songs
                ON songs.id = playlist_songs.song_id
            WHERE playlist_songs.playlist_id = ?
            ORDER BY playlist_songs.position ASC, playlist_songs.id ASC
        `).all(playlistId);

        return songs.map(song => this.formatSong(song));
    }

    createPlaylist(name) {
        const cleanName = String(name || '').trim();

        if (!cleanName) {
            throw new Error('Vul een naam in voor de playlist.');
        }

        const result = this.database.prepare(`
            INSERT INTO playlists (name)
            VALUES (?)
        `).run(cleanName);

        return this.database.prepare(`
            SELECT *
            FROM playlists
            WHERE id = ?
        `).get(result.lastInsertRowid);
    }

    updatePlaylistCover(playlistId, coverPath) {
        return this.database.prepare(`
            UPDATE playlists
            SET cover_path = ?
            WHERE id = ?
        `).run(coverPath, playlistId);
    }

    deletePlaylist(playlistId) {
        this.database.prepare(`
            DELETE FROM playlists
            WHERE id = ?
        `).run(playlistId);
    }

    addSongToPlaylist(playlistId, songId) {
        const position = this.database.prepare(`
            SELECT COALESCE(MAX(position), -1) + 1 AS nextPosition
            FROM playlist_songs
            WHERE playlist_id = ?
        `).get(playlistId).nextPosition;

        this.database.prepare(`
            INSERT OR IGNORE INTO playlist_songs (
                playlist_id,
                song_id,
                position
            )
            VALUES (?, ?, ?)
        `).run(playlistId, songId, position);
    }

    removeSongFromPlaylist(playlistId, songId) {
        this.database.prepare(`
            DELETE FROM playlist_songs
            WHERE playlist_id = ? AND song_id = ?
        `).run(playlistId, songId);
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
                cover_path,
                track_number
            )
            VALUES (
                @file_path,
                @title,
                @artist,
                @album,
                @duration,
                @format,
                @cover_path,
                @track_number
            )
            ON CONFLICT(file_path) DO UPDATE SET
                title = excluded.title,
                artist = excluded.artist,
                album = excluded.album,
                duration = excluded.duration,
                format = excluded.format,
                cover_path = excluded.cover_path,
                track_number = excluded.track_number
        `);

        let imported = 0;
        let failed = 0;

        for (const filePath of audioFiles) {
            try {
                const metadata = await parseFile(filePath);

                console.log('TRACK:', metadata.common.track);
                console.log('NATIVE:', metadata.native);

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
                    cover_path: coverPath,
                    track_number: Number(
                        metadata.native?.['ID3v2.3']?.find(
                            tag => tag.id === 'TRCK'
                        )?.value
                    ) || null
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
