import * as FileSystem from 'expo-file-system/legacy';
import { Song } from '../models/Song';

export const MUSIC_DIRECTORY = `${FileSystem.documentDirectory}music/`;

export default class DownloadService {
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
        const extension = (song.format || 'mp3')
            .replace(/^\./, '')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '') || 'mp3';

        const destination = `${MUSIC_DIRECTORY}${song.id}.${extension}`;
        const existing = await FileSystem.getInfoAsync(destination);

        if (existing.exists) return destination;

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

        return result.uri;
    }
}
