import { setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import type { Song } from '../models/Song';

export default class AudioService {
    private audioModeReady: Promise<void>;

    constructor(private player: AudioPlayer) {
        this.audioModeReady = setAudioModeAsync({
            playsInSilentMode: true,
            shouldPlayInBackground: true,
            interruptionMode: 'doNotMix'
        }).catch(error => {
            console.error('Audio-instellingen instellen mislukt:', error);
        });
    }

    async play(uri: string, song: Song): Promise<void> {
        await this.audioModeReady;

        this.player.setActiveForLockScreen(true, {
            title: song.title,
            artist: song.artist,
            albumTitle: song.album,
            artworkUrl: song.coverUrl || undefined
        });

        this.player.replace({ uri });
        this.player.play();
    }

    resume(): void {
        this.player.play();
    }

    pause(): void {
        this.player.pause();
    }

    seekTo(seconds: number): void {
        this.player.seekTo(seconds);
    }
}
