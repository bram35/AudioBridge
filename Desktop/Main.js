
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');

const DatabaseService = require('./src/services/DatabaseService');
const WebSocketService = require('./src/services/WebSocketService');

const ConnectionController = require('./src/controllers/ConnectionController');
const MusicController = require('./src/controllers/MusicController');

const MusicModel = require('./src/models/MusicModel');

const PORT = 3001;

let mainWindow;
let databaseService;
let webSocketService;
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

    webSocketService = new WebSocketService(PORT);

    connectionController = new ConnectionController(
        ipcMain,
        webSocketService,
        () => mainWindow
    );

    const musicModel = new MusicModel(databaseService.getDatabase());

    const musicController = new MusicController(
        ipcMain,
        dialog,
        () => mainWindow,
        musicModel
    );

    connectionController.registerHandlers();
    musicController.registerHandlers();

    webSocketService.setOnStatusChange(() => {
        connectionController.updateStatus();
    });

    createWindow();
    webSocketService.start();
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

    if (databaseService) {
        databaseService.close();
    }
});