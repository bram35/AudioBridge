const messageInput = document.getElementById('message');
const sendButton = document.getElementById('send');
const statusElement = document.getElementById('status');
const addressesElement = document.getElementById('addresses');
const resultElement = document.getElementById('result');

const importButton = document.getElementById('import-music');
const refreshButton = document.getElementById('refresh-music');
const musicList = document.getElementById('music-list');
const musicResult = document.getElementById('music-result');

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
        return '--:--';
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

async function loadSongs() {
    try {
        const songs = await window.bridge.getSongs();

        musicList.innerHTML = '';

        if (songs.length === 0) {
            musicList.textContent = 'Nog geen muziek geïmporteerd.';
            return;
        }

        songs.forEach(song => {
            const item = document.createElement('div');
            item.className = 'song';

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

            musicList.appendChild(item);
        });

        musicResult.textContent = `${songs.length} nummer(s) in je bibliotheek.`;
    } catch (error) {
        musicResult.textContent = 'Muziekbibliotheek kon niet worden geladen.';
        console.error(error);
    }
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
            musicResult.textContent = `Fout bij importeren: ${result.error}`;
        } else {
            musicResult.textContent =
                `${result.imported} nummer(s) geïmporteerd. ` +
                `${result.failed} mislukt.`;

            await loadSongs();
        }
    } catch (error) {
        musicResult.textContent = 'Er ging iets mis tijdens het importeren.';
        console.error(error);
    } finally {
        importButton.disabled = false;
    }
});

refreshButton.addEventListener('click', loadSongs);

loadInfo();
loadSongs();