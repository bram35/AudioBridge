
import * as FileSystem from 'expo-file-system/legacy';
import type { Song } from '../models/Song';
import DatabaseService from './DatabaseService';

export const MUSIC_DIRECTORY = `${FileSystem.documentDirectory}music/`;

export default class DownloadService {
    constructor(private database: DatabaseService) {}

    async ensureMusicDirectory(): Promise<void> {
        await FileSystem.makeDirectoryAsync(
            MUSIC_DIRECTORY,
            { intermediates: true }
        ).catch(() => undefined);
    }

    async downloadSong(
        song: Song,
        baseUrl: string,
        onProgress: (percentage: number) => void
    ): Promise<string> {
        await this.ensureMusicDirectory();

        const extension = (song.format || 'mp3')
            .replace(/^\./, '')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '') || 'mp3';

        const destination = `${MUSIC_DIRECTORY}${song.id}.${extension}`;
        const existing = await FileSystem.getInfoAsync(destination);

        if (existing.exists) {
            await this.database.updateLocalPath(song.id, destination);
            return destination;
        }

        const download = FileSystem.createDownloadResumable(
            `${baseUrl}/music/${song.id}`,
            destination,
            {},
            progress => {
                const percentage = progress.totalBytesExpectedToWrite > 0
                    ? Math.round(
                        progress.totalBytesWritten /
                        progress.totalBytesExpectedToWrite * 100
                    )
                    : 0;

                onProgress(percentage);
            }
        );

        const result = await download.downloadAsync();

        if (!result?.uri) {
            throw new Error(`Download mislukt: ${song.title}`);
        }

        await this.database.saveSong({
            ...song,
            localPath: result.uri
        });

        await this.database.updateLocalPath(song.id, result.uri);

        return result.uri;
    }

    async deleteSong(song: Song): Promise<void> {
        const extension = (song.format || 'mp3')
            .replace(/^\./, '')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '') || 'mp3';

        const path = `${MUSIC_DIRECTORY}${song.id}.${extension}`;
        const info = await FileSystem.getInfoAsync(path);

        if (info.exists) {
            await FileSystem.deleteAsync(path, { idempotent: true });
        }

        await this.database.updateLocalPath(song.id, null);
    }

    async isDownloaded(song: Song): Promise<boolean> {
        const extension = (song.format || 'mp3')
            .replace(/^\./, '')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '') || 'mp3';

        const path = `${MUSIC_DIRECTORY}${song.id}.${extension}`;
        const info = await FileSystem.getInfoAsync(path);

        return info.exists;
    }
}
