const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const { WebSocketServer, WebSocket } = require('ws');
const os = require('os');
const path = require('path');
const fs = require('fs/promises');
const { pathToFileURL } = require('url');
const Database = require('better-sqlite3');

let mainWindow;
let server;
let database;
let clients = new Set();

const PORT = 3001;

const AUDIO_EXTENSIONS = new Set([
    '.mp3', '.flac', '.wav', '.m4a',
    '.aac', '.ogg', '.opus', '.wma', '.aiff'
]);

function getLocalAddresses() {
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

function initializeDatabase() {
    const databasePath = path.join(app.getPath('userData'), 'music.db');

    database = new Database(databasePath);

    database.exec(`
        CREATE TABLE IF NOT EXISTS songs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_path TEXT NOT NULL UNIQUE,
            title TEXT NOT NULL,
            artist TEXT,
            album TEXT,
            duration REAL,
            format TEXT,
            cover_path TEXT,
            added_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    `);

    const columns = database.prepare('PRAGMA table_info(songs)').all();
    const hasCoverPath = columns.some(column => column.name === 'cover_path');

    if (!hasCoverPath) {
        database.exec('ALTER TABLE songs ADD COLUMN cover_path TEXT');
    }

    console.log('Muziekdatabase geopend:', databasePath);
}

function startWebSocketServer() {
    server = new WebSocketServer({
        host: '0.0.0.0',
        port: PORT
    });

    server.on('listening', () => {
        console.log(`WebSocket server actief op poort ${PORT}`);
        updateStatus();
    });

    server.on('connection', (socket) => {
        console.log('Mobiele app verbonden');

        clients.add(socket);
        updateStatus();

        socket.on('close', () => {
            clients.delete(socket);
            updateStatus();
        });

        socket.on('error', () => {
            clients.delete(socket);
            updateStatus();
        });
    });

    server.on('error', (error) => {
        console.error('WebSocket server fout:', error);
    });
}

function updateStatus() {
    if (!mainWindow || mainWindow.isDestroyed()) return;

    mainWindow.webContents.send('connection-status', {
        clients: clients.size,
        addresses: getLocalAddresses()
    });
}

async function findAudioFiles(folderPath) {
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
                AUDIO_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
            ) {
                audioFiles.push(fullPath);
            }
        }
    }

    return audioFiles;
}

async function getCoverPath(filePath) {
    const coverPath = path.join(path.dirname(filePath), 'cover.jpg');

    try {
        await fs.access(coverPath);
        return coverPath;
    } catch {
        return null;
    }
}

async function scanMusicFolder(folderPath) {
    const { parseFile } = await import('music-metadata');

    const audioFiles = await findAudioFiles(folderPath);

    const insertSong = database.prepare(`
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
            const coverPath = await getCoverPath(filePath);

            insertSong.run({
                file_path: filePath,
                title: metadata.common.title ||
                    path.basename(filePath, path.extname(filePath)),
                artist: metadata.common.artist || 'Onbekende artiest',
                album: metadata.common.album || 'Onbekend album',
                duration: metadata.format.duration || 0,
                format: path.extname(filePath).replace('.', '').toUpperCase(),
                cover_path: coverPath
            });

            imported++;
        } catch (error) {
            console.warn('Metadata uitlezen mislukt:', filePath, error.message);
            failed++;
        }
    }

    return {
        found: audioFiles.length,
        imported,
        failed
    };
}

ipcMain.handle('get-info', () => {
    return {
        addresses: getLocalAddresses(),
        port: PORT,
        clients: clients.size
    };
});

ipcMain.handle('send-text', (event, text) => {
    if (typeof text !== 'string' || !text.trim()) {
        return false;
    }

    const message = JSON.stringify({
        type: 'text',
        content: text,
        timestamp: Date.now()
    });

    let sent = false;

    for (const client of clients) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
            sent = true;
        }
    }

    return sent;
});

ipcMain.handle('get-songs', () => {
    const songs = database.prepare(`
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
});

ipcMain.handle('scan-music-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        title: 'Selecteer je muziekmap',
        properties: ['openDirectory']
    });

    if (result.canceled || result.filePaths.length === 0) {
        return { canceled: true };
    }

    try {
        const scanResult = await scanMusicFolder(result.filePaths[0]);

        return {
            canceled: false,
            ...scanResult
        };
    } catch (error) {
        console.error('Muziek importeren mislukt:', error);

        return {
            canceled: false,
            error: error.message
        };
    }
});

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1000,
        height: 850,
        minWidth: 650,
        minHeight: 600,
        title: 'TextBridge',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'index.html'));
    mainWindow.webContents.on('did-finish-load', updateStatus);
}

app.whenReady().then(() => {
    initializeDatabase();
    startWebSocketServer();
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('before-quit', () => {
    if (server) {
        server.close();
    }

    if (database) {
        database.close();
    }
});