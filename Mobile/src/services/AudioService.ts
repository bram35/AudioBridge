import { AudioPlayer } from 'expo-audio';

export default class AudioService {
    constructor(private player: AudioPlayer) {}

    play(uri: string): void {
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
