
const Database = require('better-sqlite3');
const path = require('path');

class DatabaseService {
    constructor(userDataPath) {
        this.databasePath = path.join(userDataPath, 'music.db');
        this.database = null;
    }

    initialize() {
        this.database = new Database(this.databasePath);

        this.database.pragma('foreign_keys = ON');

        this.database.exec(`
            CREATE TABLE IF NOT EXISTS songs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                file_path TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL,
                artist TEXT,
                album TEXT,
                duration REAL,
                format TEXT,
                cover_path TEXT,
                track_number INTEGER,
                added_at TEXT DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS playlists (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS playlist_songs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                playlist_id INTEGER NOT NULL,
                song_id INTEGER NOT NULL,
                position INTEGER NOT NULL DEFAULT 0,

                FOREIGN KEY (playlist_id)
                    REFERENCES playlists(id)
                    ON DELETE CASCADE,

                FOREIGN KEY (song_id)
                    REFERENCES songs(id)
                    ON DELETE CASCADE,

                UNIQUE (playlist_id, song_id)
            );

            CREATE TABLE IF NOT EXISTS music_folders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                folder_path TEXT NOT NULL UNIQUE,
                added_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
        `);

        const playlistColumns = this.database.pragma('table_info(playlists)');

        if (!playlistColumns.some(column => column.name === 'cover_path')) {
            this.database.exec(`
                ALTER TABLE playlists
                ADD COLUMN cover_path TEXT
            `);
        }

        const columns = this.database.pragma('table_info(songs)');

        if (!columns.some(column => column.name === 'cover_path')) {
            this.database.exec(`
                ALTER TABLE songs
                ADD COLUMN cover_path TEXT
            `);
        }

        if (!columns.some(column => column.name === 'track_number')) {
            this.database.exec(`
                ALTER TABLE songs
                ADD COLUMN track_number INTEGER
            `);
        }

        console.log('Muziekdatabase geopend:', this.databasePath);
    }

    getDatabase() {
        return this.database;
    }

    close() {
        if (this.database) {
            this.database.close();
            this.database = null;
        }
    }
}

module.exports = DatabaseService;
