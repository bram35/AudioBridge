import { state } from '../scripts/state.js';

export default class QueueController {
    constructor(queueView) {
        this.queueView = queueView;
        this.playbackController = null;
    }

    setPlaybackController(playbackController) {
        this.playbackController = playbackController;
    }

    initialize() {
        this.queueView.setRefreshCallback(() => {
            this.renderQueue();
        });
    }

    setQueue(queue) {
        state.currentQueue = [...queue];
        state.currentSongIndex = -1;

        this.renderQueue();
    }

    addToQueue(song) {
        state.currentQueue.push(song);

        this.renderQueue();
    }

    renderQueue() {
        this.queueView.render(
            state.currentQueue,
            state.currentSongIndex,
            {
                onPlay: index => {
                    this.playbackController.playSong(index);
                },

                onRemove: index => {
                    this.removeFromQueue(index);
                },

                onDragStart: index => {
                    state.draggedQueueIndex = index;
                },

                onDragEnd: () => {
                    state.draggedQueueIndex = null;
                },

                onDrop: index => {
                    this.moveQueueItem(
                        state.draggedQueueIndex,
                        index
                    );
                }
            }
        );

        this.publishQueueState();
    }

    publishQueueState() {
        if (!window.bridge.updateQueueState) {
            return;
        }

        window.bridge.updateQueueState(
            state.currentQueue,
            state.currentSongIndex
        ).catch(error => {
            console.error('Queue synchroniseren mislukt:', error);
        });
    }

    moveQueueItem(fromIndex, toIndex) {
        if (
            fromIndex === null ||
            fromIndex === undefined ||
            fromIndex === toIndex
        ) {
            return;
        }

        const currentSong = state.currentQueue[state.currentSongIndex];

        const movedSong = state.currentQueue.splice(fromIndex, 1)[0];

        if (!movedSong) {
            return;
        }

        state.currentQueue.splice(toIndex, 0, movedSong);

        if (currentSong) {
            state.currentSongIndex = state.currentQueue.indexOf(currentSong);
        }

        this.renderQueue();
    }

    async removeFromQueue(index) {
        if (
            index < 0 ||
            index >= state.currentQueue.length
        ) {
            return;
        }

        const wasPlaying = index === state.currentSongIndex;

        state.currentQueue.splice(index, 1);

        if (wasPlaying) {
            if (state.currentQueue.length > 0) {
                const nextIndex = Math.min(
                    index,
                    state.currentQueue.length - 1
                );

                await this.playbackController.playSong(nextIndex);
            } else {
                const audio = document.getElementById('audio-player');

                audio.pause();
                audio.removeAttribute('src');
                audio.load();

                state.currentSongIndex = -1;

                document.getElementById('player-title').textContent =
                    'Geen nummer geselecteerd';

                document.getElementById('player-artist').textContent = '';

                this.playbackController.musicView.updateCover({});
            }
        } else if (index < state.currentSongIndex) {
            state.currentSongIndex--;
        }

        this.renderQueue();
    }
}