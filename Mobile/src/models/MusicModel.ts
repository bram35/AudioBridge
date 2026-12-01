
import * as FileSystem from 'expo-file-system/legacy';
import DatabaseService from '../services/DatabaseService';
import type { DatabaseSong, RemoteSong, Song } from './Song';

export default class MusicModel {
    constructor(private database: DatabaseService) {}

    async getLocalSongs(): Promise<Song[]> {
        const savedSongs = await this.database.getSongs();
        const songs: Song[] = [];

        for (const saved of savedSongs) {
            let localPath = saved.local_path;

            if (localPath) {
                const info = await FileSystem.getInfoAsync(localPath);

                if (!info.exists) {
                    localPath = null;
                    await this.database.updateLocalPath(saved.id, null);
                }
            }

            songs.push(this.fromDatabase(saved, localPath));
        }

        return songs;
    }

    async mergeRemoteSongs(
        remoteSongs: RemoteSong[],
        currentSongs: Song[]
    ): Promise<Song[]> {
        const existingSongs = new Map(
            currentSongs.map(song => [song.id, song])
        );

        const merged: Song[] = [];

        for (const remote of remoteSongs) {
            const existing = existingSongs.get(remote.id);
            let localPath = existing?.localPath ?? null;

            if (localPath) {
                const info = await FileSystem.getInfoAsync(localPath);

                if (!info.exists) {
                    localPath = null;
                    await this.database.updateLocalPath(remote.id, null);
                }
            }

            const song: Song = {
                id: remote.id,
                title: remote.title || 'Onbekend nummer',
                artist: remote.artist || '',
                album: remote.album || '',
                duration: remote.duration || 0,
                format: remote.format || null,
                fileSize: remote.fileSize || 0,
                coverUrl: remote.coverUrl || null,
                localPath
            };

            merged.push(song);
            await this.database.saveSong(song);
        }

        return merged;
    }

    async saveSong(song: Song): Promise<void> {
        await this.database.saveSong(song);
    }

    async updateSong(updatedSong: Song): Promise<Song[]> {
        const songs = await this.getLocalSongs();

        const updatedSongs = songs.map(song =>
            song.id === updatedSong.id ? updatedSong : song
        );

        await this.database.saveSong(updatedSong);

        return updatedSongs;
    }

    private fromDatabase(
        saved: DatabaseSong,
        localPath: string | null
    ): Song {
        return {
            id: saved.id,
            title: saved.title,
            artist: saved.artist || '',
            album: saved.album || '',
            duration: saved.duration || 0,
            format: saved.format,
            fileSize: saved.file_size || 0,
            coverUrl: saved.cover_url,
            localPath
        };
    }
}
