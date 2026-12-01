
import DownloadService from '../services/DownloadService';
import MusicController from './MusicController';
import type { Song } from '../models/Song';

export default class SyncController {
    constructor(
        private downloads: DownloadService,
        private music: MusicController,
        private musicBaseUrl: string
    ) {}

    setMusicBaseUrl(url: string): void {
        this.musicBaseUrl = url;
    }

    async synchronize(
        songs: Song[],
        isConnected: () => boolean,
        onProgress: (message: string) => void,
        onSongDownloaded: (song: Song) => void
    ): Promise<void> {
        if (!isConnected()) {
            throw new Error('De verbinding met de pc is verbroken.');
        }

        if (!this.musicBaseUrl) {
            throw new Error('Het adres van de pc is niet ingesteld.');
        }

        await this.downloads.ensureMusicDirectory();

        let completed = 0;

        for (const song of songs) {
            if (!isConnected()) {
                throw new Error('De verbinding met de pc is verbroken.');
            }

            completed++;

            onProgress(
                `Downloaden ${completed} van ${songs.length}: ${song.title}`
            );

            const localPath = await this.downloads.downloadSong(
                song,
                this.musicBaseUrl,
                percentage => {
                    onProgress(
                        `Downloaden ${completed} van ${songs.length}: ${song.title} (${percentage}%)`
                    );
                }
            );

            const updatedSong: Song = {
                ...song,
                localPath
            };

            await this.music.saveSong(updatedSong);

            onSongDownloaded(updatedSong);
        }

        onProgress('Synchronisatie voltooid.');
    }
}
