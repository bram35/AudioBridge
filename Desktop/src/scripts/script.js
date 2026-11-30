const statusElement = document.getElementById('status');
const addressesElement = document.getElementById('addresses');

const importButton = document.getElementById('import-music');
const refreshButton = document.getElementById('refresh-music');
const musicList = document.getElementById('music-list');
const musicResult = document.getElementById('music-result');

const audio = document.getElementById('audio-player');
const cover = document.getElementById('cover');
const coverPlaceholder = document.getElementById('cover-placeholder');

const playerTitle = document.getElementById('player-title');
const playerArtist = document.getElementById('player-artist');

const playPauseButton = document.getElementById('play-pause');
const previousButton = document.getElementById('previous');
const nextButton = document.getElementById('next');

const progress = document.getElementById('progress');
const currentTimeElement = document.getElementById('current-time');
const totalTimeElement = document.getElementById('total-time');
const volume = document.getElementById('volume');

let songs = [];
let currentSongIndex = -1;
let isSeeking = false;
let lastStateUpdate = 0;

function updateStatus(data) {
    statusElement.textContent =
        data.clients > 0
            ? `${data.clients} mobiele app(s) verbonden`
            : 'Geen mobiele apps verbonden';
}

async function loadInfo() {
    const info = await window.bridge.getInfo();

    addressesElement.innerHTML = '';

    info.addresses.forEach(address => {
        const element = document.createElement('p');
        element.textContent = `IP: ${address}:${info.port}`;
        addressesElement.appendChild(element);
    });

    updateStatus(info);
}

function formatDuration(seconds) {
    if (!seconds || !Number.isFinite(seconds)) {
        return '0:00';
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

async function loadSongs() {
    try {
        songs = await window.bridge.getSongs();
        renderSongs();
    } catch (error) {
        musicResult.textContent =
            'Muziekbibliotheek kon niet worden geladen.';

        console.error(error);
    }
}

function renderSongs() {
    musicList.innerHTML = '';

    if (songs.length === 0) {
        musicList.textContent = 'Nog geen muziek geïmporteerd.';
        return;
    }

    songs.forEach((song, index) => {
        const item = document.createElement('div');

        item.className = 'song';

        if (index === currentSongIndex) {
            item.classList.add('active');
        }

        const information = document.createElement('div');
        information.className = 'song-information';

        const title = document.createElement('strong');
        title.textContent = song.title;

        const artist = document.createElement('span');
        artist.textContent = `${song.artist} • ${song.album}`;

        information.appendChild(title);
        information.appendChild(artist);

        const duration = document.createElement('span');
        duration.className = 'song-duration';
        duration.textContent = formatDuration(song.duration);

        item.appendChild(information);
        item.appendChild(duration);

        item.addEventListener('click', () => {
            playSong(index);
        });

        musicList.appendChild(item);
    });

    musicResult.textContent =
        `${songs.length} nummer(s) in je bibliotheek.`;
}

function updateCover(song) {
    cover.onload = null;
    cover.onerror = null;

    cover.hidden = true;
    coverPlaceholder.hidden = false;
    cover.removeAttribute('src');

    if (!song.coverUrl) {
        return;
    }

    cover.onload = () => {
        cover.hidden = false;
        coverPlaceholder.hidden = true;
    };

    cover.onerror = () => {
        cover.hidden = true;
        coverPlaceholder.hidden = false;
    };

    cover.src = song.coverUrl;
}

async function playSong(index) {
    if (index < 0 || index >= songs.length) {
        return;
    }

    currentSongIndex = index;

    const song = songs[index];

    audio.src = song.fileUrl;
    audio.load();

    playerTitle.textContent = song.title;
    playerArtist.textContent = song.artist;

    updateCover(song);
    renderSongs();

    try {
        await audio.play();
    } catch (error) {
        console.error('Afspelen mislukt:', error);
        playPauseButton.textContent = '▶';
    }
}

async function togglePlayback() {
    if (currentSongIndex === -1) {
        if (songs.length > 0) {
            await playSong(0);
        }

        return;
    }

    if (audio.paused) {
        try {
            await audio.play();
        } catch (error) {
            console.error('Afspelen mislukt:', error);
        }
    } else {
        audio.pause();
    }
}

function playNext() {
    if (songs.length === 0) return;

    const nextIndex =
        currentSongIndex >= songs.length - 1
            ? 0
            : currentSongIndex + 1;

    playSong(nextIndex);
}

function playPrevious() {
    if (songs.length === 0) return;

    const previousIndex =
        currentSongIndex <= 0
            ? songs.length - 1
            : currentSongIndex - 1;

    playSong(previousIndex);
}

function publishPlaybackState(force = false) {
    const now = Date.now();

    if (!force && now - lastStateUpdate < 1000) {
        return;
    }

    lastStateUpdate = now;

    const song = songs[currentSongIndex];

    window.bridge.updatePlaybackState({
        songId: song ? song.id : null,
        isPlaying: !audio.paused,
        currentTime: audio.currentTime || 0
    });
}

function updateProgress() {
    if (isSeeking) return;

    if (!Number.isFinite(audio.duration)) {
        return;
    }

    progress.max = audio.duration;
    progress.value = audio.currentTime;

    currentTimeElement.textContent =
        formatDuration(audio.currentTime);

    totalTimeElement.textContent =
        formatDuration(audio.duration);

    publishPlaybackState();
}

async function handlePlaybackCommand(command) {
    if (!command) return;

    switch (command.command) {
        case 'select': {
            const index = songs.findIndex(
                song => song.id === command.songId
            );

            if (index !== -1) {
                await playSong(index);
            }

            break;
        }

        case 'play': {
            if (
                command.songId !== null &&
                command.songId !== undefined
            ) {
                const index = songs.findIndex(
                    song => song.id === command.songId
                );

                if (index !== -1 && index !== currentSongIndex) {
                    await playSong(index);
                    break;
                }
            }

            try {
                await audio.play();
            } catch (error) {
                console.error('Afspelen mislukt:', error);
            }

            break;
        }

        case 'pause':
            audio.pause();
            break;

        case 'next':
            playNext();
            break;

        case 'previous':
            playPrevious();
            break;

        case 'seek':
            if (Number.isFinite(command.currentTime)) {
                audio.currentTime = command.currentTime;
                publishPlaybackState(true);
            }

            break;
    }
}

window.bridge.onStatus(updateStatus);
window.bridge.onPlaybackCommand(handlePlaybackCommand);

importButton.addEventListener('click', async () => {
    importButton.disabled = true;
    musicResult.textContent = 'Muziekmap wordt ingelezen...';

    try {
        const result = await window.bridge.scanMusicFolder();

        if (result.canceled) {
            musicResult.textContent = 'Importeren geannuleerd.';
        } else if (result.error) {
            musicResult.textContent =
                `Fout bij importeren: ${result.error}`;
        } else {
            musicResult.textContent =
                `${result.imported} nummer(s) geïmporteerd. ` +
                `${result.failed} mislukt.`;

            await loadSongs();
        }
    } catch (error) {
        musicResult.textContent =
            'Er ging iets mis tijdens het importeren.';

        console.error(error);
    } finally {
        importButton.disabled = false;
    }
});

refreshButton.addEventListener('click', loadSongs);

playPauseButton.addEventListener('click', togglePlayback);
previousButton.addEventListener('click', playPrevious);
nextButton.addEventListener('click', playNext);

audio.addEventListener('play', () => {
    playPauseButton.textContent = 'Ⅱ';
    publishPlaybackState(true);
});

audio.addEventListener('pause', () => {
    playPauseButton.textContent = '▶';
    publishPlaybackState(true);
});

audio.addEventListener('timeupdate', updateProgress);

audio.addEventListener('loadedmetadata', () => {
    progress.max = audio.duration || 0;
    progress.value = 0;

    currentTimeElement.textContent = '0:00';
    totalTimeElement.textContent =
        formatDuration(audio.duration);
});

audio.addEventListener('ended', playNext);

audio.addEventListener('error', () => {
    console.error('Audio kon niet worden geladen:', audio.error);
});

progress.addEventListener('input', () => {
    isSeeking = true;

    currentTimeElement.textContent =
        formatDuration(Number(progress.value));
});

progress.addEventListener('change', () => {
    audio.currentTime = Number(progress.value);
    isSeeking = false;
    publishPlaybackState(true);
});

volume.addEventListener('input', () => {
    audio.volume = Number(volume.value);
});

audio.volume = Number(volume.value);

loadInfo();
loadSongs();