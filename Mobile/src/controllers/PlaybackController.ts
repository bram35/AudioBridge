
import AudioService from '../services/AudioService';
import type { Song } from '../models/Song';
import * as FileSystem from 'expo-file-system/legacy';

export default class PlaybackController {
    private getQueue: () => Song[];

    constructor(
        private audio: AudioService,
        private getSongs: () => Song[],
        private getCurrentSong: () => Song | null,
        private setCurrentSong: (song: Song) => void,
        private sendCommand: (command: string, songId?: number, currentTime?: number) => void,
        private getConnected: () => boolean,
        private getCurrentTime: () => number,
        private pcBaseUrl: string,
        getQueue?: () => Song[]
    ) {
        this.getQueue = getQueue ?? getSongs;
    }

    setPcBaseUrl(url: string): void {
        this.pcBaseUrl = url;
    }

    async playSong(song: Song, synchronize = true): Promise<boolean> {
        let localPath = song.localPath;

        if (localPath) {
            const file = await FileSystem.getInfoAsync(localPath);

            if (!file.exists) {
                localPath = null;
            }
        }

        if (!localPath && !this.getConnected()) {
            return false;
        }

        const source = localPath || `${this.pcBaseUrl}/music/${song.id}`;

        this.setCurrentSong({
            ...song,
            localPath
        });

        await this.audio.play(source, song);

        if (synchronize) {
            this.sendCommand('select', song.id, 0);
        }

        return true;
    }

    toggle(playing: boolean): void {
        const current = this.getCurrentSong();

        if (!current) {
            const first = this.getQueue()[0] || this.getSongs()[0];

            if (first) {
                void this.playSong(first);
            }

            return;
        }

        if (playing) {
            this.audio.pause();
            this.sendCommand('pause', current.id, this.getCurrentTime());
        } else {
            this.audio.resume();
            this.sendCommand('play', current.id, this.getCurrentTime());
        }
    }

    next(synchronize = true): void {
        this.move(1, synchronize);
    }

    previous(synchronize = true): void {
        this.move(-1, synchronize);
    }

    handleRemoteCommand(data: any): void {
        const songs = this.getQueue().length > 0
            ? this.getQueue()
            : this.getSongs();

        if (data.command === 'select') {
            const song = songs.find(item => item.id === data.songId);

            if (song) {
                void this.playSong(song, false);
            }
        } else if (data.command === 'play') {
            if (data.songId && data.songId !== this.getCurrentSong()?.id) {
                const song = songs.find(item => item.id === data.songId);

                if (song) {
                    void this.playSong(song, false);
                }
            } else {
                this.audio.resume();
            }
        } else if (data.command === 'pause') {
            this.audio.pause();
        } else if (data.command === 'next') {
            this.next(false);
        } else if (data.command === 'previous') {
            this.previous(false);
        } else if (data.command === 'seek') {
            this.audio.seekTo(data.currentTime || 0);
        }
    }

    handleRemoteState(state: any): void {
        if (state.songId !== null) {
            const songs = this.getQueue().length > 0
                ? this.getQueue()
                : this.getSongs();

            const song = songs.find(item => item.id === state.songId);

            if (song && song.id !== this.getCurrentSong()?.id) {
                void this.playSong(song, false);
            }
        }

        if (state.isPlaying) {
            this.audio.resume();
        } else {
            this.audio.pause();
        }
    }

    seek(seconds: number): void {
        this.audio.seekTo(seconds);
        this.sendCommand('seek', this.getCurrentSong()?.id, seconds);
    }

    private move(direction: 1 | -1, synchronize: boolean): void {
        const queue = this.getQueue();
        const songs = queue.length > 0 ? queue : this.getSongs();

        if (songs.length === 0) return;

        const currentIndex = songs.findIndex(
            song => song.id === this.getCurrentSong()?.id
        );

        const nextIndex =
            (currentIndex + direction + songs.length) % songs.length;

        void this.playSong(songs[nextIndex], synchronize);
    }
}
