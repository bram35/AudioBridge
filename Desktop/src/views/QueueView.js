import { formatDuration } from '../scripts/utils.js';

export default class QueueView {
    constructor() {
        this.queueButton = document.createElement('button');
        this.queueButton.id = 'queue-button';
        this.queueButton.className = 'secondary-button';
        this.queueButton.textContent = 'Queue';
        this.queueButton.title = 'Bekijk afspeelwachtrij';

        document.getElementById('next').parentElement.appendChild(
            this.queueButton
        );

        this.queuePanel = document.createElement('div');
        this.queuePanel.id = 'queue-panel';
        this.queuePanel.className = 'queue-panel';
        this.queuePanel.hidden = true;

        this.queuePanel.innerHTML = `
            <div class="queue-header">
                <h3>Afspeelwachtrij</h3>
                <button id="close-queue" class="song-action">×</button>
            </div>
            <div id="queue-list"></div>
        `;

        document.body.appendChild(this.queuePanel);

        this.queueButton.addEventListener('click', () => {
            this.queuePanel.hidden = !this.queuePanel.hidden;

            if (!this.queuePanel.hidden) {
                this.onRefresh?.();
            }
        });

        document.getElementById('close-queue').addEventListener('click', () => {
            this.queuePanel.hidden = true;
        });
    }

    setRefreshCallback(callback) {
        this.onRefresh = callback;
    }

    render(queue, currentIndex, callbacks) {
        const container = document.getElementById('queue-list');

        container.innerHTML = '';

        this.queueButton.textContent = `Queue (${queue.length})`;

        if (queue.length === 0) {
            container.textContent = 'De queue is leeg.';
            return;
        }

        queue.forEach((song, index) => {
            const item = document.createElement('div');
            item.className = 'queue-item';
            item.draggable = true;

            if (index === currentIndex) {
                item.classList.add('active');
            }

            const information = document.createElement('div');
            information.className = 'queue-song-information';

            const title = document.createElement('strong');
            title.textContent = song.title;

            const artist = document.createElement('span');
            artist.textContent = song.artist || 'Onbekende artiest';

            information.append(title, artist);

            const actions = document.createElement('div');
            actions.className = 'queue-actions';

            const playButton = document.createElement('button');
            playButton.className = 'song-action';
            playButton.textContent = '▶';
            playButton.title = 'Afspelen';
            playButton.addEventListener('click', () => {
                callbacks.onPlay(index);
            });

            const removeButton = document.createElement('button');
            removeButton.className = 'song-action danger';
            removeButton.textContent = '×';
            removeButton.title = 'Verwijderen uit queue';
            removeButton.addEventListener('click', () => {
                callbacks.onRemove(index);
            });

            actions.append(playButton, removeButton);
            item.append(information, actions);

            item.addEventListener('dragstart', event => {
                callbacks.onDragStart(index);

                item.classList.add('dragging');
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', String(index));
            });

            item.addEventListener('dragend', () => {
                callbacks.onDragEnd();

                document.querySelectorAll('.queue-item').forEach(element => {
                    element.classList.remove('dragging', 'drag-over');
                });
            });

            item.addEventListener('dragover', event => {
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                item.classList.add('drag-over');
            });

            item.addEventListener('dragleave', () => {
                item.classList.remove('drag-over');
            });

            item.addEventListener('drop', event => {
                event.preventDefault();
                item.classList.remove('drag-over');

                callbacks.onDrop(index);
            });

            container.appendChild(item);
        });
    }
}