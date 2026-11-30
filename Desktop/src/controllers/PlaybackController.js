import { state } from '../scripts/state.js';
import { formatDuration } from '../scripts/utils.js';

export default class PlaybackController {
    constructor(musicView, queueController) {
        this.musicView = musicView;
        this.queueController = queueController;

        this.audio = document.getElementById('audio-player');

        this.playerTitle = document.getElementById('player-title');
        this.playerArtist = document.getElementById('player-artist');

        this.playPauseButton = document.getElementById('play-pause');
        this.previousButton = document.getElementById('previous');
        this.nextButton = document.getElementById('next');

        this.progress = document.getElementById('progress');
        this.currentTimeElement = document.getElementById('current-time');
        this.totalTimeElement = document.getElementById('total-time');
        this.volume = document.getElementById('volume');
    }

    initialize() {
        this.playPauseButton.addEventListener('click', () => {
            this.togglePlayback();
        });

        this.previousButton.addEventListener('click', () => {
            this.playPrevious();
        });

        this.nextButton.addEventListener('click', () => {
            this.playNext();
        });

        this.audio.addEventListener('play', () => {
            this.playPauseButton.textContent = 'Ⅱ';
            this.publishPlaybackState(true);
        });

        this.audio.addEventListener('pause', () => {
            this.playPauseButton.textContent = '▶';
            this.publishPlaybackState(true);
        });

        this.audio.addEventListener('timeupdate', () => {
            this.updateProgress();
        });

        this.audio.addEventListener('loadedmetadata', () => {
            this.progress.max = this.audio.duration || 0;
            this.progress.value = 0;

            this.currentTimeElement.textContent = '0:00';
            this.totalTimeElement.textContent =
                formatDuration(this.audio.duration);
        });

        this.audio.addEventListener('ended', () => {
            this.playNext();
        });

        this.audio.addEventListener('error', () => {
            console.error('Audio kon niet worden geladen:', this.audio.error);
        });

        this.progress.addEventListener('input', () => {
            state.isSeeking = true;

            this.currentTimeElement.textContent =
                formatDuration(Number(this.progress.value));
        });

        this.progress.addEventListener('change', () => {
            this.audio.currentTime = Number(this.progress.value);

            state.isSeeking = false;

            this.publishPlaybackState(true);
        });

        this.volume.addEventListener('input', () => {
            this.audio.volume = Number(this.volume.value);
        });

        this.audio.volume = Number(this.volume.value);
    }

    async playSong(index) {
        if (index < 0 || index >= state.currentQueue.length) {
            return;
        }

        state.currentSongIndex = index;

        const song = state.currentQueue[index];

        this.audio.src = song.fileUrl;
        this.audio.load();

        this.playerTitle.textContent = song.title;
        this.playerArtist.textContent = song.artist;

        this.musicView.updateCover(song);

        this.queueController.renderQueue();

        try {
            await this.audio.play();
        } catch (error) {
            console.error('Afspelen mislukt:', error);
            this.playPauseButton.textContent = '▶';
        }
    }

    playSongFromQueue(song, queue) {
        this.queueController.setQueue(queue);

        const index = queue.findIndex(item => item.id === song.id);

        if (index !== -1) {
            this.playSong(index);
        }
    }

    async togglePlayback() {
        if (state.currentSongIndex === -1) {
            if (state.songs.length > 0) {
                this.queueController.setQueue(state.songs);
                await this.playSong(0);
            }

            return;
        }

        if (this.audio.paused) {
            try {
                await this.audio.play();
            } catch (error) {
                console.error('Afspelen mislukt:', error);
            }
        } else {
            this.audio.pause();
        }
    }

    playNext() {
        if (state.currentQueue.length === 0) {
            return;
        }

        if (state.currentSongIndex >= state.currentQueue.length - 1) {
            this.audio.pause();
            this.audio.currentTime = 0;
            this.publishPlaybackState(true);
            return;
        }

        this.playSong(state.currentSongIndex + 1);
    }

    playPrevious() {
        if (state.currentQueue.length === 0) {
            return;
        }

        const previousIndex =
            state.currentSongIndex <= 0
                ? state.currentQueue.length - 1
                : state.currentSongIndex - 1;

        this.playSong(previousIndex);
    }

    updateProgress() {
        if (state.isSeeking || !Number.isFinite(this.audio.duration)) {
            return;
        }

        this.progress.max = this.audio.duration;
        this.progress.value = this.audio.currentTime;

        this.currentTimeElement.textContent =
            formatDuration(this.audio.currentTime);

        this.totalTimeElement.textContent =
            formatDuration(this.audio.duration);

        this.publishPlaybackState();
    }

    publishPlaybackState(force = false) {
        const now = Date.now();

        if (!force && now - state.lastStateUpdate < 1000) {
            return;
        }

        state.lastStateUpdate = now;

        const song = state.currentQueue[state.currentSongIndex];

        window.bridge.updatePlaybackState({
            songId: song ? song.id : null,
            isPlaying: !this.audio.paused,
            currentTime: this.audio.currentTime || 0
        });
    }

    async handlePlaybackCommand(command) {
        if (!command) {
            return;
        }

        switch (command.command) {
            case 'select': {
                const index = state.songs.findIndex(
                    song => song.id === command.songId
                );

                if (index !== -1) {
                    this.queueController.setQueue(state.songs);
                    await this.playSong(index);
                }

                break;
            }

            case 'play': {
                if (
                    command.songId !== null &&
                    command.songId !== undefined
                ) {
                    const index = state.songs.findIndex(
                        song => song.id === command.songId
                    );

                    if (
                        index !== -1 &&
                        state.currentQueue[state.currentSongIndex]?.id !== command.songId
                    ) {
                        this.queueController.setQueue(state.songs);
                        await this.playSong(index);
                        break;
                    }
                }

                try {
                    await this.audio.play();
                } catch (error) {
                    console.error('Afspelen mislukt:', error);
                }

                break;
            }

            case 'pause':
                this.audio.pause();
                break;

            case 'next':
                this.playNext();
                break;

            case 'previous':
                this.playPrevious();
                break;

            case 'seek':
                if (Number.isFinite(command.currentTime)) {
                    this.audio.currentTime = command.currentTime;
                    this.publishPlaybackState(true);
                }

                break;
        }
    }
}