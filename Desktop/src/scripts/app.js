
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

window.bridge.onStatus(info => {
    const statusElement = document.getElementById('status');

    if (!statusElement) return;

    const connected = info.clients > 0;

    statusElement.textContent = connected
        ? `Connected (${info.clients} ${info.clients === 1 ? 'device' : 'devices'})`
        : 'Not connected';
});

async function refreshThemes() {
    const themeSelect = document.getElementById('theme-select');
    const themeStylesheet = document.getElementById('theme-stylesheet');

    if (!themeSelect || !themeStylesheet) return;

    try {
        const result = await window.bridge.getThemes();
        const currentTheme = themeSelect.value;

        themeSelect.innerHTML = '';

        result.themes.forEach(theme => {
            const option = document.createElement('option');

            option.value = theme;
            option.textContent = theme === 'default.css'
                ? 'Default'
                : theme.replace(/\.css$/i, '');

            themeSelect.appendChild(option);
        });

        let selectedTheme;

        if (result.themes.includes(currentTheme)) {
            selectedTheme = currentTheme;
        } else if (result.themes.includes(result.selectedTheme)) {
            selectedTheme = result.selectedTheme;
        } else {
            selectedTheme = 'default.css';
        }

        themeSelect.value = selectedTheme;

        const themeUrl = await window.bridge.getThemeUrl(selectedTheme);

        themeStylesheet.href = themeUrl;
    } catch (error) {
        console.error('Could not refresh themes:', error);
    }
}

async function changeTheme(themeName) {
    const themeStylesheet = document.getElementById('theme-stylesheet');

    if (!themeStylesheet) return;

    try {
        const result = await window.bridge.setTheme(themeName);

        if (!result.success) return;

        const themeUrl = await window.bridge.getThemeUrl(themeName);

        themeStylesheet.href = themeUrl;
    } catch (error) {
        console.error('Could not change theme:', error);
    }
}

function initializeAppearance() {
    const themeSelect = document.getElementById('theme-select');
    const openStylingFolderButton = document.getElementById('open-styling-folder');
    const openImagesFolderButton = document.getElementById('open-images-folder');

    if (themeSelect) {
        themeSelect.addEventListener('change', event => {
            changeTheme(event.target.value);
        });
    }

    if (openStylingFolderButton) {
        openStylingFolderButton.addEventListener('click', () => {
            window.bridge.openStylingFolder();
        });
    }

    if (openImagesFolderButton) {
        openImagesFolderButton.addEventListener('click', () => {
            window.bridge.openStylingImagesFolder();
        });
    }

    window.bridge.onStylingChange(() => {
        refreshThemes();
    });

    refreshThemes();
}

initializeAppearance();

async function initialize() {
    try {
        await libraryController.loadSongs();
        await libraryController.loadAlbums();
        await playlistController.loadPlaylists();

        if (state.currentQueue.length === 0) {
            state.currentQueue = [...state.songs];
        }

        queueController.renderQueue();

        console.log('Application started successfully.');
    } catch (error) {
        console.error('Application could not be started:', error);
    }
}

initialize();
