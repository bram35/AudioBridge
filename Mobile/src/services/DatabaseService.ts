
import * as SQLite from 'expo-sqlite';
import type { DatabaseSong, Song } from '../models/Song';
import type { Playlist } from '../models/Playlist';

export default class DatabaseService {
    private database: SQLite.SQLiteDatabase | null = null;

    async initialize(): Promise<void> {
        this.database = await SQLite.openDatabaseAsync('textbridge.db');

        await this.database.execAsync(`
            CREATE TABLE IF NOT EXISTS songs (
                id INTEGER PRIMARY KEY NOT NULL,
                title TEXT NOT NULL,
                artist TEXT,
                album TEXT,
                duration REAL,
                format TEXT,
                file_size INTEGER DEFAULT 0,
                cover_url TEXT,
                local_path TEXT
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY NOT NULL,
                value TEXT
            );

            CREATE TABLE IF NOT EXISTS playlists (
                pc_id TEXT NOT NULL,
                id INTEGER NOT NULL,
                name TEXT NOT NULL,
                created_at TEXT NOT NULL,
                song_count INTEGER DEFAULT 0,
                cover_url TEXT,
                PRIMARY KEY (pc_id, id)
            );

            CREATE TABLE IF NOT EXISTS playlist_songs (
                pc_id TEXT NOT NULL,
                playlist_id INTEGER NOT NULL,
                song_id INTEGER NOT NULL,
                position INTEGER NOT NULL DEFAULT 0,
                title TEXT NOT NULL,
                artist TEXT,
                album TEXT,
                duration REAL,
                format TEXT,
                file_size INTEGER DEFAULT 0,
                cover_url TEXT,
                local_path TEXT,
                PRIMARY KEY (pc_id, playlist_id, song_id)
            );
        `);
    }

    private getDb(): SQLite.SQLiteDatabase {
        if (!this.database) {
            throw new Error('De lokale database is nog niet klaar.');
        }

        return this.database;
    }

    async getSetting(key: string): Promise<string | null> {
        const result = await this.getDb().getFirstAsync<{ value: string }>(
            'SELECT value FROM settings WHERE key = ?',
            [key]
        );

        return result?.value ?? null;
    }

    async setSetting(key: string, value: string): Promise<void> {
        await this.getDb().runAsync(
            `INSERT INTO settings (key, value)
             VALUES (?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
            [key, value]
        );
    }

    async getSongs(): Promise<DatabaseSong[]> {
        return this.getDb().getAllAsync<DatabaseSong>(
            'SELECT * FROM songs ORDER BY title COLLATE NOCASE'
        );
    }

    async saveSong(song: Song): Promise<void> {
        await this.getDb().runAsync(
            `INSERT INTO songs (
                id, title, artist, album, duration, format,
                file_size, cover_url, local_path
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                title = excluded.title,
                artist = excluded.artist,
                album = excluded.album,
                duration = excluded.duration,
                format = excluded.format,
                file_size = excluded.file_size,
                cover_url = excluded.cover_url,
                local_path = COALESCE(songs.local_path, excluded.local_path)`,
            [
                song.id,
                song.title,
                song.artist,
                song.album,
                song.duration,
                song.format,
                song.fileSize,
                song.coverUrl,
                song.localPath
            ]
        );
    }

    async updateLocalPath(id: number, localPath: string | null): Promise<void> {
        await this.getDb().runAsync(
            'UPDATE songs SET local_path = ? WHERE id = ?',
            [localPath, id]
        );

        await this.getDb().runAsync(
            'UPDATE playlist_songs SET local_path = ? WHERE song_id = ?',
            [localPath, id]
        );
    }

    async getPlaylists(pcId: string): Promise<Playlist[]> {
        const rows = await this.getDb().getAllAsync<{
            id: number;
            name: string;
            created_at: string;
            song_count: number;
            cover_url: string | null;
        }>(
            `SELECT id, name, created_at, song_count, cover_url
             FROM playlists
             WHERE pc_id = ?
             ORDER BY name COLLATE NOCASE`,
            [pcId]
        );

        return rows.map(row => ({
            id: row.id,
            name: row.name,
            created_at: row.created_at,
            songCount: row.song_count,
            coverUrl: row.cover_url
        }));
    }

    async savePlaylists(pcId: string, playlists: Playlist[]): Promise<void> {
        const db = this.getDb();

        await db.withTransactionAsync(async () => {
            const existing = await db.getAllAsync<{ id: number }>(
                'SELECT id FROM playlists WHERE pc_id = ?',
                [pcId]
            );

            const receivedIds = new Set(
                playlists.map(playlist => playlist.id)
            );

            for (const row of existing) {
                if (!receivedIds.has(row.id)) {
                    await db.runAsync(
                        `DELETE FROM playlist_songs
                         WHERE pc_id = ? AND playlist_id = ?`,
                        [pcId, row.id]
                    );

                    await db.runAsync(
                        'DELETE FROM playlists WHERE pc_id = ? AND id = ?',
                        [pcId, row.id]
                    );
                }
            }

            for (const playlist of playlists) {
                await db.runAsync(
                    `INSERT INTO playlists (
                        pc_id, id, name, created_at, song_count, cover_url
                    ) VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT(pc_id, id) DO UPDATE SET
                        name = excluded.name,
                        created_at = excluded.created_at,
                        song_count = excluded.song_count,
                        cover_url = excluded.cover_url`,
                    [
                        pcId,
                        playlist.id,
                        playlist.name,
                        playlist.created_at,
                        playlist.songCount,
                        playlist.coverUrl
                    ]
                );
            }
        });
    }

    async getPlaylistSongs(
        pcId: string,
        playlistId: number
    ): Promise<Song[]> {
        const rows = await this.getDb().getAllAsync<{
            song_id: number;
            title: string;
            artist: string | null;
            album: string | null;
            duration: number | null;
            format: string | null;
            file_size: number | null;
            cover_url: string | null;
            local_path: string | null;
        }>(
            `SELECT *
             FROM playlist_songs
             WHERE pc_id = ? AND playlist_id = ?
             ORDER BY position ASC`,
            [pcId, playlistId]
        );

        return rows.map(row => ({
            id: row.song_id,
            title: row.title,
            artist: row.artist ?? '',
            album: row.album ?? '',
            duration: row.duration ?? 0,
            format: row.format,
            fileSize: row.file_size ?? 0,
            coverUrl: row.cover_url,
            localPath: row.local_path
        }));
    }

    async savePlaylistSongs(
        pcId: string,
        playlistId: number,
        songs: Song[]
    ): Promise<void> {
        const db = this.getDb();

        await db.withTransactionAsync(async () => {
            const existingSongs = await db.getAllAsync<{
                song_id: number;
                local_path: string | null;
            }>(
                `SELECT song_id, local_path
                 FROM playlist_songs
                 WHERE pc_id = ? AND playlist_id = ?`,
                [pcId, playlistId]
            );

            const localPaths = new Map<number, string>();

            for (const song of existingSongs) {
                if (song.local_path) {
                    localPaths.set(song.song_id, song.local_path);
                }
            }

            await db.runAsync(
                `DELETE FROM playlist_songs
                 WHERE pc_id = ? AND playlist_id = ?`,
                [pcId, playlistId]
            );

            for (let position = 0; position < songs.length; position++) {
                const song = songs[position];

                const localPath =
                    song.localPath ??
                    localPaths.get(song.id) ??
                    null;

                await db.runAsync(
                    `INSERT INTO playlist_songs (
                        pc_id, playlist_id, song_id, position,
                        title, artist, album, duration, format,
                        file_size, cover_url, local_path
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        pcId,
                        playlistId,
                        song.id,
                        position,
                        song.title,
                        song.artist,
                        song.album,
                        song.duration,
                        song.format,
                        song.fileSize,
                        song.coverUrl,
                        localPath
                    ]
                );
            }

            await db.runAsync(
                `UPDATE playlists
                 SET song_count = ?
                 WHERE pc_id = ? AND id = ?`,
                [songs.length, pcId, playlistId]
            );
        });
    }

    async deletePlaylist(pcId: string, playlistId: number): Promise<void> {
        const db = this.getDb();

        await db.withTransactionAsync(async () => {
            await db.runAsync(
                'DELETE FROM playlist_songs WHERE pc_id = ? AND playlist_id = ?',
                [pcId, playlistId]
            );

            await db.runAsync(
                'DELETE FROM playlists WHERE pc_id = ? AND id = ?',
                [pcId, playlistId]
            );
        });
    }

    async close(): Promise<void> {
        if (this.database) {
            await this.database.closeAsync();
            this.database = null;
        }
    }
}
