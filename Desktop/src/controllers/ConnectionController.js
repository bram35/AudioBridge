
class ConnectionController {
    constructor(ipcMain, webSocketService, getMainWindow) {
        this.ipcMain = ipcMain;
        this.webSocketService = webSocketService;
        this.getMainWindow = getMainWindow;
    }

    registerHandlers() {
        this.ipcMain.handle('get-info', () => {
            return this.webSocketService.getInfo();
        });

        this.ipcMain.handle('send-text', (event, text) => {
            return this.webSocketService.sendText(text);
        });
    }

    updateStatus() {
        const mainWindow = this.getMainWindow();

        if (!mainWindow || mainWindow.isDestroyed()) {
            return;
        }

        mainWindow.webContents.send(
            'connection-status',
            this.webSocketService.getInfo()
        );
    }
}

module.exports = ConnectionController;