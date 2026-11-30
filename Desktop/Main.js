
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');

const DatabaseService = require('./src/services/DatabaseService');
const WebSocketService = require('./src/services/WebSocketService');
const HttpMusicService = require('./src/services/HttpMusicService');

const ConnectionController = require('./src/controllers/ConnectionController');
const MusicController = require('./src/controllers/MusicController');

const MusicModel = require('./src/models/MusicModel');

const PORT = 3001;
const HTTP_PORT = 3002;

let mainWindow;
let databaseService;
let webSocketService;
let httpMusicService;
let connectionController;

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

    mainWindow.webContents.on('did-finish-load', () => {
        connectionController.updateStatus();
    });
}

app.whenReady().then(() => {
    databaseService = new DatabaseService(app.getPath('userData'));
    databaseService.initialize();

    const musicModel = new MusicModel(databaseService.getDatabase());

    webSocketService = new WebSocketService(
        PORT,
        musicModel,
        app.getPath('userData')
    );

    httpMusicService = new HttpMusicService(
        musicModel,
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

    webSocketService.start();
    httpMusicService.start();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('before-quit', () => {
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
