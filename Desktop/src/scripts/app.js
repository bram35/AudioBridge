import { state } from './state.js';

import NavigationView from '../views/NavigationView.js';
import MusicView from '../views/MusicView.js';
import PlaylistView from '../views/PlaylistView.js';
import QueueView from '../views/QueueView.js';

import LibraryController from '../controllers/LibraryController.js';
import PlaylistController from '../controllers/PlaylistController.js';
import PlaybackController from '../controllers/PlaybackController.js';
import QueueController from '../controllers/QueueController.js';


const navigationView = new NavigationView();
const musicView = new MusicView();
const playlistView = new PlaylistView(navigationView);
const queueView = new QueueView();

const libraryController = new LibraryController(
    musicView,
    playlistView,
    navigationView
);

const playlistController = new PlaylistController(
    musicView,
    playlistView,
    navigationView
);

const playbackController = new PlaybackController(musicView);

const queueController = new QueueController(queueView);

libraryController.setControllers(
    playbackController,
    playlistController,
    queueController
);

playlistController.setControllers(
    playbackController,
    queueController
);

playlistController.setLibraryController(libraryController);

playbackController.queueController = queueController;

queueController.setPlaybackController(playbackController);

navigationView.initialize();
libraryController.initialize();
playlistController.initialize();
playbackController.initialize();
queueController.initialize();

window.bridge.onPlaybackCommand(command => {
    playbackController.handlePlaybackCommand(command);
});


async function initialize() {
    try {
        await libraryController.loadSongs();
        await libraryController.loadAlbums();
        await playlistController.loadPlaylists();

        if (state.currentQueue.length === 0) {
            state.currentQueue = [...state.songs];
        }

        queueController.renderQueue();

        console.log('Applicatie succesvol gestart.');
    } catch (error) {
        console.error('Applicatie kon niet worden gestart:', error);
    }
}

initialize();