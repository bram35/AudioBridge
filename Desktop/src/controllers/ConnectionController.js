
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

        this.ipcMain.handle('update-playback-state', (event, state) => {
            if (!state || typeof state !== 'object') {
                return false;
            }

            this.webSocketService.updatePlaybackState({
                songId: Number.isInteger(state.songId)
                    ? state.songId
                    : null,
                isPlaying: Boolean(state.isPlaying),
                currentTime: Number.isFinite(state.currentTime)
                    ? Math.max(0, state.currentTime)
                    : 0
            });

            return true;
        });
    }

    sendPlaybackCommand(command) {
        const mainWindow = this.getMainWindow();

        if (!mainWindow || mainWindow.isDestroyed()) {
            return;
        }

        mainWindow.webContents.send(
            'playback-command',
            command
        );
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