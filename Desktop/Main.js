
const { app, BrowserWindow, ipcMain } = require('electron');
const { WebSocketServer, WebSocket } = require('ws');
const os = require('os');
const path = require('path');

let mainWindow;
let server;
let clients = new Set();

const PORT = 3001;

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

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 600,
        height: 500,
        minWidth: 450,
        minHeight: 400,
        title: 'TextBridge',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile('index.html');
    mainWindow.webContents.on('did-finish-load', updateStatus);
}

app.whenReady().then(() => {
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
});