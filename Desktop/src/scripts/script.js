
const messageInput = document.getElementById('message');
const sendButton = document.getElementById('send');
const statusElement = document.getElementById('status');
const addressesElement = document.getElementById('addresses');
const resultElement = document.getElementById('result');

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
        playPauseButton.textContent = 'Ⅱ';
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
            playPauseButton.textContent = 'Ⅱ';
        } catch (error) {
            console.error('Afspelen mislukt:', error);
        }
    } else {
        audio.pause();
        playPauseButton.textContent = '▶';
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
}

window.bridge.onStatus(updateStatus);

sendButton.addEventListener('click', async () => {
    const message = messageInput.value.trim();

    if (!message) return;

    const sent = await window.bridge.sendText(message);

    if (sent) {
        resultElement.textContent = 'Bericht verstuurd!';
        messageInput.value = '';
    } else {
        resultElement.textContent = 'Geen mobiele app verbonden.';
    }
});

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
});

audio.addEventListener('pause', () => {
    playPauseButton.textContent = '▶';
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
});

volume.addEventListener('input', () => {
    audio.volume = Number(volume.value);
});

audio.volume = Number(volume.value);

loadInfo();
loadSongs();