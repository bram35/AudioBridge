
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { pathToFileURL } = require('url');

const DatabaseService = require('./src/services/DatabaseService');
const WebSocketService = require('./src/services/WebSocketService');
const HttpMusicService = require('./src/services/HttpMusicService');
const DiscoveryService = require('./src/services/DiscoveryService');

const ConnectionController = require('./src/controllers/ConnectionController');
const MusicController = require('./src/controllers/MusicController');

const MusicModel = require('./src/models/MusicModel');

const PORT = 3001;
const HTTP_PORT = 3002;

let mainWindow;
let databaseService;
let webSocketService;
let httpMusicService;
let discoveryService;
let connectionController;
let stylingWatcher;
let imagesWatcher;
let stylingWatchTimeout;

let stylingDirectory;
let imagesDirectory;
let stylingSettingsPath;

function getInstallationId() {
    const filePath = path.join(
        app.getPath('userData'),
        'installation.json'
    );

    try {
        if (fs.existsSync(filePath)) {
            const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

            if (typeof data.id === 'string' && data.id.length > 0) {
                return data.id;
            }
        }
    } catch (error) {
        console.error('Could not read installation ID:', error);
    }

    const id = crypto.randomUUID();

    fs.writeFileSync(
        filePath,
        JSON.stringify({ id }, null, 4),
        'utf8'
    );

    return id;
}

function copyMissingFiles(sourceDirectory, destinationDirectory) {
    if (!fs.existsSync(sourceDirectory)) {
        return;
    }

    fs.mkdirSync(destinationDirectory, { recursive: true });

    const entries = fs.readdirSync(sourceDirectory, {
        withFileTypes: true
    });

    for (const entry of entries) {
        const sourcePath = path.join(sourceDirectory, entry.name);
        const destinationPath = path.join(destinationDirectory, entry.name);

        if (entry.isDirectory()) {
            copyMissingFiles(sourcePath, destinationPath);
        } else if (
            entry.isFile()
            && !fs.existsSync(destinationPath)
        ) {
            fs.copyFileSync(sourcePath, destinationPath);
        }
    }
}

function initializeStyling() {
    const userDataDirectory = app.getPath('userData');

    stylingDirectory = path.join(userDataDirectory, 'styling');
    imagesDirectory = path.join(stylingDirectory, 'img');
    stylingSettingsPath = path.join(
        userDataDirectory,
        'styling-settings.json'
    );

    fs.mkdirSync(stylingDirectory, { recursive: true });
    fs.mkdirSync(imagesDirectory, { recursive: true });

    const bundledStylingDirectory = path.join(__dirname, 'styling');

    if (fs.existsSync(bundledStylingDirectory)) {
        const bundledFiles = fs.readdirSync(bundledStylingDirectory, {
            withFileTypes: true
        });

        for (const entry of bundledFiles) {
            if (
                entry.isFile()
                && entry.name.toLowerCase().endsWith('.css')
            ) {
                const sourcePath = path.join(
                    bundledStylingDirectory,
                    entry.name
                );

                const destinationPath = path.join(
                    stylingDirectory,
                    entry.name
                );

                if (!fs.existsSync(destinationPath)) {
                    fs.copyFileSync(sourcePath, destinationPath);
                }
            }
        }

        copyMissingFiles(
            path.join(bundledStylingDirectory, 'img'),
            imagesDirectory
        );
    }

    for (const themeName of ['default.css', 'preset.css']) {
        const themePath = path.join(stylingDirectory, themeName);

        if (!fs.existsSync(themePath)) {
            fs.writeFileSync(themePath, '', 'utf8');
        }
    }

    if (!fs.existsSync(stylingSettingsPath)) {
        fs.writeFileSync(
            stylingSettingsPath,
            JSON.stringify({ selectedTheme: 'default.css' }, null, 4),
            'utf8'
        );
    }
}

function getAvailableThemes() {
    return fs.readdirSync(stylingDirectory, { withFileTypes: true })
        .filter(entry =>
            entry.isFile()
            && entry.name.toLowerCase().endsWith('.css')
        )
        .map(entry => entry.name)
        .sort((a, b) => {
            if (a === 'default.css') return -1;
            if (b === 'default.css') return 1;

            return a.localeCompare(b);
        });
}

function isValidThemeName(themeName) {
    return typeof themeName === 'string'
        && themeName.length > 0
        && path.basename(themeName) === themeName
        && themeName.toLowerCase().endsWith('.css');
}

function getSelectedTheme() {
    try {
        const settings = JSON.parse(
            fs.readFileSync(stylingSettingsPath, 'utf8')
        );

        if (
            isValidThemeName(settings.selectedTheme)
            && getAvailableThemes().includes(settings.selectedTheme)
        ) {
            return settings.selectedTheme;
        }
    } catch (error) {
        console.error('Could not read styling settings:', error);
    }

    return 'default.css';
}

function notifyStylingChanged() {
    clearTimeout(stylingWatchTimeout);

    stylingWatchTimeout = setTimeout(() => {
        if (!mainWindow || mainWindow.isDestroyed()) return;

        mainWindow.webContents.send('styling-changed', {
            themes: getAvailableThemes(),
            selectedTheme: getSelectedTheme()
        });
    }, 200);
}

function watchStylingFolders() {
    try {
        stylingWatcher = fs.watch(stylingDirectory, () => {
            notifyStylingChanged();
        });

        imagesWatcher = fs.watch(imagesDirectory, () => {
            notifyStylingChanged();
        });
    } catch (error) {
        console.error('Could not watch styling folders:', error);
    }
}

function registerStylingHandlers() {
    ipcMain.handle('get-themes', () => {
        return {
            themes: getAvailableThemes(),
            selectedTheme: getSelectedTheme()
        };
    });

    ipcMain.handle('get-theme-url', (event, themeName) => {
        if (
            !isValidThemeName(themeName)
            || !getAvailableThemes().includes(themeName)
        ) {
            throw new Error('Invalid theme selected.');
        }

        const themePath = path.join(stylingDirectory, themeName);

        return `${pathToFileURL(themePath).href}?v=${Date.now()}`;
    });

    ipcMain.handle('set-theme', (event, themeName) => {
        if (
            !isValidThemeName(themeName)
            || !getAvailableThemes().includes(themeName)
        ) {
            throw new Error('Invalid theme selected.');
        }

        fs.writeFileSync(
            stylingSettingsPath,
            JSON.stringify({ selectedTheme: themeName }, null, 4),
            'utf8'
        );

        return {
            success: true,
            selectedTheme: themeName
        };
    });

    ipcMain.handle('open-styling-folder', async () => {
        await shell.openPath(stylingDirectory);
    });

    ipcMain.handle('open-styling-images-folder', async () => {
        await shell.openPath(imagesDirectory);
    });
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1000,
        height: 850,
        minWidth: 650,
        minHeight: 600,
        title: 'AudioBridge',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'index.html'));

    mainWindow.webContents.on('did-finish-load', () => {
        connectionController.updateStatus();
    });
}

app.whenReady().then(() => {
    initializeStyling();
    registerStylingHandlers();

    databaseService = new DatabaseService(app.getPath('userData'));
    databaseService.initialize();

    const musicModel = new MusicModel(databaseService.getDatabase());

    const installationId = getInstallationId();

    console.log('AudioBridge installation ID:', installationId);

    webSocketService = new WebSocketService(
        PORT,
        musicModel,
        app.getPath('userData')
    );

    httpMusicService = new HttpMusicService(
        musicModel,
        HTTP_PORT,
        app.getPath('userData')
    );

    discoveryService = new DiscoveryService(
        installationId,
        PORT,
        HTTP_PORT
    );

    connectionController = new ConnectionController(
        ipcMain,
        webSocketService,
        () => mainWindow
    );

    const musicController = new MusicController(
        ipcMain,
        dialog,
        () => mainWindow,
        musicModel,
        () => webSocketService.notifyPlaylistsChange()
    );

    connectionController.registerHandlers();
    musicController.registerHandlers();

    ipcMain.handle('update-queue-state', (event, queue, currentSongIndex) => {
        webSocketService.updateQueueState(queue, currentSongIndex);
    });

    webSocketService.setOnStatusChange(() => {
        connectionController.updateStatus();
    });

    webSocketService.setOnPlaybackCommand(command => {
        connectionController.sendPlaybackCommand(command);
    });

    webSocketService.setOnPlaylistsChange(playlists => {
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('playlists-updated', playlists);
        }
    });

    createWindow();
    watchStylingFolders();

    webSocketService.start();
    httpMusicService.start();
    discoveryService.start();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('before-quit', () => {
    if (stylingWatcher) {
        stylingWatcher.close();
    }

    if (imagesWatcher) {
        imagesWatcher.close();
    }

    clearTimeout(stylingWatchTimeout);

    if (discoveryService) {
        discoveryService.close();
    }

    if (webSocketService) {
        webSocketService.close();
    }

    if (httpMusicService) {
        httpMusicService.close();
    }

    if (databaseService) {
        databaseService.close();
    }
});
