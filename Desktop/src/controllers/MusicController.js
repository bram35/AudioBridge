
class MusicController {
    constructor(ipcMain, dialog, getMainWindow, musicModel) {
        this.ipcMain = ipcMain;
        this.dialog = dialog;
        this.getMainWindow = getMainWindow;
        this.musicModel = musicModel;
    }

    registerHandlers() {
        this.ipcMain.handle('get-songs', () => {
            return this.musicModel.getSongs();
        });

        this.ipcMain.handle('scan-music-folder', async () => {
            const mainWindow = this.getMainWindow();

            const result = await this.dialog.showOpenDialog(mainWindow, {
                title: 'Selecteer je muziekmap',
                properties: ['openDirectory']
            });

            if (result.canceled || result.filePaths.length === 0) {
                return { canceled: true };
            }

            try {
                const scanResult = await this.musicModel.scanMusicFolder(
                    result.filePaths[0]
                );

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
    }
}

module.exports = MusicController;