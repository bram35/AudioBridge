import * as SQLite from 'expo-sqlite';
import { DatabaseSong, Song } from '../models/Song';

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
        `);
    }

    private getDb(): SQLite.SQLiteDatabase {
        if (!this.database) {
            throw new Error('De lokale database is nog niet klaar.');
        }

        return this.database;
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
    }

    async close(): Promise<void> {
        if (this.database) {
            await this.database.closeAsync();
            this.database = null;
        }
    }
}
