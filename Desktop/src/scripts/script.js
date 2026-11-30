
// const statusElement = document.getElementById('status');
// const addressesElement = document.getElementById('addresses');

// const importButton = document.getElementById('import-music');
// const refreshButton = document.getElementById('refresh-music');
// const musicResult = document.getElementById('music-result');

// const audio = document.getElementById('audio-player');
// const cover = document.getElementById('cover');
// const coverPlaceholder = document.getElementById('cover-placeholder');

// const playerTitle = document.getElementById('player-title');
// const playerArtist = document.getElementById('player-artist');

// const playPauseButton = document.getElementById('play-pause');
// const previousButton = document.getElementById('previous');
// const nextButton = document.getElementById('next');

// const progress = document.getElementById('progress');
// const currentTimeElement = document.getElementById('current-time');
// const totalTimeElement = document.getElementById('total-time');
// const volume = document.getElementById('volume');

// const addToPlaylistDialog = document.getElementById(
//     'add-to-playlist-dialog'
// );
// const playlistSelect = document.getElementById('playlist-select');

// let songs = [];
// let albums = [];
// let playlists = [];

// let currentQueue = [];
// let currentSongIndex = -1;
// let currentPlaylistId = null;
// let songToAdd = null;

// let draggedQueueIndex = null;
// let isSeeking = false;
// let lastStateUpdate = 0;

// const pageTitles = {
//     home: ['Home', 'Je muziek, allemaal op één plek.'],
//     albums: ['Albums', 'Je volledige albumcollectie.'],
//     playlists: ['Playlists', 'Je eigen samengestelde muziek.'],
//     library: ['Bibliotheek', 'Alle nummers in je bibliotheek.'],
//     settings: ['Instellingen', 'Beheer je verbinding en muziekbibliotheek.']
// };

// // Queueknop toevoegen aan de speler
// const queueButton = document.createElement('button');
// queueButton.id = 'queue-button';
// queueButton.className = 'secondary-button';
// queueButton.textContent = 'Queue';
// queueButton.title = 'Bekijk afspeelwachtrij';

// nextButton.parentElement.appendChild(queueButton);

// // Queuevenster aanmaken
// const queuePanel = document.createElement('div');
// queuePanel.id = 'queue-panel';
// queuePanel.className = 'queue-panel';
// queuePanel.hidden = true;

// queuePanel.innerHTML = `
//     <div class="queue-header">
//         <h3>Afspeelwachtrij</h3>
//         <button id="close-queue" class="song-action">×</button>
//     </div>
//     <div id="queue-list"></div>
// `;

// document.body.appendChild(queuePanel);

// queueButton.addEventListener('click', () => {
//     queuePanel.hidden = !queuePanel.hidden;

//     if (!queuePanel.hidden) {
//         renderQueue();
//     }
// });

// document.getElementById('close-queue').addEventListener('click', () => {
//     queuePanel.hidden = true;
// });

// function showPage(page) {
//     document.querySelectorAll('.page').forEach(element => {
//         element.classList.remove('active');
//     });

//     document.querySelectorAll('.nav-button').forEach(element => {
//         element.classList.toggle(
//             'active',
//             element.dataset.page === page
//         );
//     });

//     const pageElement = document.getElementById(`page-${page}`);

//     if (pageElement) {
//         pageElement.classList.add('active');
//     }

//     const title = pageTitles[page];

//     if (title) {
//         document.getElementById('page-title').textContent = title[0];
//         document.getElementById('page-description').textContent = title[1];
//     }
// }

// document.querySelectorAll('.nav-button').forEach(button => {
//     button.addEventListener('click', () => {
//         showPage(button.dataset.page);
//     });
// });

// document.querySelectorAll('[data-goto]').forEach(button => {
//     button.addEventListener('click', () => {
//         showPage(button.dataset.goto);
//     });
// });

// function formatDuration(seconds) {
//     if (!seconds || !Number.isFinite(seconds)) {
//         return '0:00';
//     }

//     const minutes = Math.floor(seconds / 60);
//     const remainingSeconds = Math.floor(seconds % 60);

//     return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
// }

// function updateStatus(data) {
//     statusElement.textContent =
//         data.clients > 0
//             ? `${data.clients} mobiele app(s) verbonden`
//             : 'Geen mobiele apps verbonden';
// }

// async function loadInfo() {
//     try {
//         const info = await window.bridge.getInfo();

//         addressesElement.innerHTML = '';

//         info.addresses.forEach(address => {
//             const element = document.createElement('p');
//             element.textContent = `IP: ${address}:${info.port}`;
//             addressesElement.appendChild(element);
//         });

//         updateStatus(info);
//     } catch (error) {
//         statusElement.textContent = 'Verbindingsinformatie niet beschikbaar.';
//         console.error(error);
//     }
// }

// async function loadSongs() {
//     try {
//         songs = await window.bridge.getSongs();

//         renderLibrary();
//         renderHome();
//         renderAlbums();
//         renderPlaylists();

//         if (currentQueue === songs || currentQueue.length === 0) {
//             currentQueue = songs;
//         }

//         renderQueue();
//     } catch (error) {
//         musicResult.textContent =
//             'Muziekbibliotheek kon niet worden geladen.';

//         console.error(error);
//     }
// }

// async function loadAlbums() {
//     try {
//         albums = await window.bridge.getAlbums();

//         renderAlbums();
//         renderHome();
//     } catch (error) {
//         console.error('Albums laden mislukt:', error);
//     }
// }

// async function loadPlaylists() {
//     try {
//         playlists = await window.bridge.getPlaylists();

//         renderPlaylists();
//         renderHome();
//     } catch (error) {
//         console.error('Playlists laden mislukt:', error);
//     }
// }

// function createAlbumCard(album) {
//     const card = document.createElement('button');
//     card.className = 'album-card';

//     const imageContainer = document.createElement('div');
//     imageContainer.className = 'album-cover';

//     if (album.coverUrl) {
//         const image = document.createElement('img');
//         image.src = album.coverUrl;
//         image.alt = album.album;
//         image.onerror = () => image.remove();
//         imageContainer.appendChild(image);
//     } else {
//         imageContainer.textContent = '♪';
//     }

//     const title = document.createElement('strong');
//     title.textContent = album.album;

//     const artist = document.createElement('span');
//     artist.textContent = album.artist;

//     card.append(imageContainer, title, artist);

//     card.addEventListener('click', () => {
//         openAlbum(album);
//     });

//     return card;
// }

// function createPlaylistCard(playlist) {
//     const card = document.createElement('button');
//     card.className = 'playlist-card';

//     const image = document.createElement('div');
//     image.className = 'playlist-cover';

//     if (playlist.coverUrl) {
//         const coverImage = document.createElement('img');
//         coverImage.src = playlist.coverUrl;
//         coverImage.alt = playlist.name;
//         coverImage.style.width = '100%';
//         coverImage.style.height = '100%';
//         coverImage.style.objectFit = 'cover';

//         coverImage.onerror = () => {
//             image.innerHTML = '♫';
//         };

//         image.appendChild(coverImage);
//     } else {
//         image.textContent = '♫';
//     }

//     const title = document.createElement('strong');
//     title.textContent = playlist.name;

//     const count = document.createElement('span');
//     count.textContent = `${playlist.songCount} nummer(s)`;

//     card.append(image, title, count);

//     card.addEventListener('click', () => {
//         openPlaylist(playlist);
//     });

//     return card;
// }

// function renderHome() {
//     const homeAlbums = document.getElementById('home-albums');
//     const homePlaylists = document.getElementById('home-playlists');

//     homeAlbums.innerHTML = '';
//     homePlaylists.innerHTML = '';

//     albums.slice(0, 6).forEach(album => {
//         homeAlbums.appendChild(createAlbumCard(album));
//     });

//     playlists.slice(0, 6).forEach(playlist => {
//         homePlaylists.appendChild(createPlaylistCard(playlist));
//     });

//     if (albums.length === 0) {
//         homeAlbums.textContent = 'Nog geen albums geïmporteerd.';
//     }

//     if (playlists.length === 0) {
//         homePlaylists.textContent = 'Je hebt nog geen playlists.';
//     }
// }

// function renderAlbums() {
//     const container = document.getElementById('albums-grid');

//     container.innerHTML = '';

//     if (albums.length === 0) {
//         container.textContent = 'Nog geen albums gevonden.';
//         return;
//     }

//     albums.forEach(album => {
//         container.appendChild(createAlbumCard(album));
//     });
// }

// async function openAlbum(album) {
//     try {
//         const albumSongs = await window.bridge.getAlbumSongs(
//             album.album,
//             album.artist
//         );

//         document.getElementById('album-detail-header').innerHTML = '';

//         const header = document.getElementById('album-detail-header');

//         const imageContainer = document.createElement('div');
//         imageContainer.className = 'detail-cover';

//         if (album.coverUrl) {
//             const image = document.createElement('img');
//             image.src = album.coverUrl;
//             image.alt = album.album;
//             imageContainer.appendChild(image);
//         } else {
//             imageContainer.textContent = '♪';
//         }

//         const information = document.createElement('div');

//         const type = document.createElement('span');
//         type.textContent = 'ALBUM';

//         const title = document.createElement('h2');
//         title.textContent = album.album;

//         const artist = document.createElement('p');
//         artist.textContent = album.artist;

//         const count = document.createElement('p');
//         count.textContent = `${albumSongs.length} nummer(s)`;

//         information.append(type, title, artist, count);
//         header.append(imageContainer, information);

//         renderSongList(
//             document.getElementById('album-songs'),
//             albumSongs
//         );

//         showPage('album-detail');
//     } catch (error) {
//         console.error('Album openen mislukt:', error);
//     }
// }

// function renderPlaylists() {
//     const container = document.getElementById('playlists-grid');

//     container.innerHTML = '';

//     if (playlists.length === 0) {
//         container.textContent = 'Je hebt nog geen playlists aangemaakt.';
//         return;
//     }

//     playlists.forEach(playlist => {
//         container.appendChild(createPlaylistCard(playlist));
//     });
// }

// async function openPlaylist(playlist) {
//     try {
//         currentPlaylistId = playlist.id;

//         const playlistSongs = await window.bridge.getPlaylistSongs(
//             playlist.id
//         );

//         const header = document.getElementById('playlist-detail-header');
//         header.innerHTML = '';

//         const imageContainer = document.createElement('div');
//         imageContainer.className = 'detail-cover';

//         if (playlist.coverUrl) {
//             const image = document.createElement('img');
//             image.src = playlist.coverUrl;
//             image.alt = playlist.name;

//             image.onerror = () => {
//                 imageContainer.textContent = '♫';
//             };

//             imageContainer.appendChild(image);
//         } else {
//             imageContainer.textContent = '♫';
//         }

//         const information = document.createElement('div');

//         const type = document.createElement('span');
//         type.textContent = 'PLAYLIST';

//         const title = document.createElement('h2');
//         title.textContent = playlist.name;

//         const count = document.createElement('p');
//         count.textContent = `${playlistSongs.length} nummer(s)`;

//         const coverButton = document.createElement('button');
//         coverButton.className = 'secondary-button';
//         coverButton.textContent = 'Cover wijzigen';

//         coverButton.addEventListener('click', async () => {
//             try {
//                 const coverPath = await window.bridge.selectPlaylistCover(
//                     playlist.id
//                 );

//                 if (coverPath) {
//                     await loadPlaylists();

//                     const updatedPlaylist = playlists.find(
//                         item => item.id === playlist.id
//                     );

//                     if (updatedPlaylist) {
//                         await openPlaylist(updatedPlaylist);
//                     }
//                 }
//             } catch (error) {
//                 console.error('Playlistcover wijzigen mislukt:', error);
//                 alert('De playlistcover kon niet worden gewijzigd.');
//             }
//         });

//         information.append(type, title, count, coverButton);
//         header.append(imageContainer, information);

//         renderSongList(
//             document.getElementById('playlist-songs'),
//             playlistSongs,
//             true
//         );

//         document.getElementById('playlist-play').disabled =
//             playlistSongs.length === 0;

//         document.getElementById('playlist-shuffle').disabled =
//             playlistSongs.length === 0;

//         showPage('playlist-detail');
//     } catch (error) {
//         console.error('Playlist openen mislukt:', error);
//     }
// }

// function createSongElement(song, queue, options = {}) {
//     const item = document.createElement('div');
//     item.className = 'song';

//     const information = document.createElement('div');
//     information.className = 'song-information';

//     const title = document.createElement('strong');
//     title.textContent = song.title;

//     const artist = document.createElement('span');
//     artist.textContent = `${song.artist} • ${song.album}`;

//     information.append(title, artist);

//     const actions = document.createElement('div');
//     actions.className = 'song-actions';

//     const addButton = document.createElement('button');
//     addButton.className = 'song-action';
//     addButton.textContent = '+';
//     addButton.title = 'Toevoegen aan playlist';

//     addButton.addEventListener('click', event => {
//         event.stopPropagation();
//         openAddToPlaylist(song);
//     });

//     actions.appendChild(addButton);

//     const queueAddButton = document.createElement('button');
//     queueAddButton.className = 'song-action';
//     queueAddButton.textContent = '＋';
//     queueAddButton.title = 'Toevoegen aan queue';

//     queueAddButton.addEventListener('click', event => {
//         event.stopPropagation();
//         addToQueue(song);
//     });

//     actions.appendChild(queueAddButton);

//     if (options.playlistId) {
//         const removeButton = document.createElement('button');
//         removeButton.className = 'song-action danger';
//         removeButton.textContent = '×';
//         removeButton.title = 'Verwijderen uit playlist';

//         removeButton.addEventListener('click', async event => {
//             event.stopPropagation();

//             await window.bridge.removeSongFromPlaylist(
//                 options.playlistId,
//                 song.id
//             );

//             const playlist = playlists.find(
//                 item => item.id === options.playlistId
//             );

//             if (playlist) {
//                 await openPlaylist(playlist);
//             }

//             await loadPlaylists();
//         });

//         actions.appendChild(removeButton);
//     }

//     const duration = document.createElement('span');
//     duration.className = 'song-duration';
//     duration.textContent = formatDuration(song.duration);

//     item.append(information, actions, duration);

//     item.addEventListener('click', () => {
//         playSongFromQueue(song, queue);
//     });

//     return item;
// }

// function renderSongList(container, queue, playlistMode = false) {
//     container.innerHTML = '';

//     if (queue.length === 0) {
//         container.textContent = 'Deze lijst bevat nog geen nummers.';
//         return;
//     }

//     queue.forEach(song => {
//         container.appendChild(
//             createSongElement(
//                 song,
//                 queue,
//                 playlistMode
//                     ? { playlistId: currentPlaylistId }
//                     : {}
//             )
//         );
//     });
// }

// function renderLibrary() {
//     const container = document.getElementById('music-list');
//     const search = document.getElementById('library-search');

//     const query = search.value.toLowerCase();

//     const filteredSongs = songs.filter(song => {
//         return [
//             song.title,
//             song.artist,
//             song.album
//         ].some(value => String(value || '').toLowerCase().includes(query));
//     });

//     document.getElementById('library-count').textContent =
//         `${filteredSongs.length} nummer(s)`;

//     renderSongList(container, filteredSongs);
// }

// document.getElementById('library-search').addEventListener(
//     'input',
//     renderLibrary
// );

// async function openAddToPlaylist(song) {
//     await loadPlaylists();

//     if (playlists.length === 0) {
//         alert('Maak eerst een playlist aan.');
//         return;
//     }

//     songToAdd = song;
//     playlistSelect.innerHTML = '';

//     playlists.forEach(playlist => {
//         const option = document.createElement('option');
//         option.value = playlist.id;
//         option.textContent = playlist.name;
//         playlistSelect.appendChild(option);
//     });

//     addToPlaylistDialog.showModal();
// }

// document.getElementById('confirm-add-to-playlist').addEventListener(
//     'click',
//     async () => {
//         if (!songToAdd || !playlistSelect.value) {
//             return;
//         }

//         try {
//             await window.bridge.addSongToPlaylist(
//                 Number(playlistSelect.value),
//                 songToAdd.id
//             );

//             addToPlaylistDialog.close();
//             songToAdd = null;

//             await loadPlaylists();
//         } catch (error) {
//             console.error('Nummer toevoegen mislukt:', error);
//             alert('Het nummer kon niet worden toegevoegd.');
//         }
//     }
// );

// const createPlaylistButton = document.getElementById('create-playlist');
// const createPlaylistDialog = document.getElementById('create-playlist-dialog');
// const newPlaylistName = document.getElementById('new-playlist-name');

// createPlaylistButton.addEventListener('click', () => {
//     newPlaylistName.value = '';
//     createPlaylistDialog.showModal();
//     newPlaylistName.focus();
// });

// document.getElementById('cancel-create-playlist').addEventListener('click', () => {
//     createPlaylistDialog.close();
// });

// document.getElementById('confirm-create-playlist').addEventListener('click', async () => {
//     const name = newPlaylistName.value.trim();

//     if (!name) {
//         newPlaylistName.focus();
//         return;
//     }

//     try {
//         await window.bridge.createPlaylist(name);
//         createPlaylistDialog.close();
//         await loadPlaylists();
//     } catch (error) {
//         console.error('Playlist aanmaken mislukt:', error);
//         alert(error.message || 'Playlist aanmaken mislukt.');
//     }
// });

// document.getElementById('delete-playlist').addEventListener(
//     'click',
//     async () => {
//         if (currentPlaylistId === null) {
//             return;
//         }

//         if (!confirm('Weet je zeker dat je deze playlist wilt verwijderen?')) {
//             return;
//         }

//         await window.bridge.deletePlaylist(currentPlaylistId);

//         currentPlaylistId = null;

//         await loadPlaylists();
//         showPage('playlists');
//     }
// );

// // Queue beheren
// function addToQueue(song) {
//     currentQueue.push(song);
//     renderQueue();
// }

// function renderQueue() {
//     const container = document.getElementById('queue-list');

//     if (!container) return;

//     container.innerHTML = '';

//     queueButton.textContent = `Queue (${currentQueue.length})`;

//     if (currentQueue.length === 0) {
//         container.textContent = 'De queue is leeg.';
//         return;
//     }

//     currentQueue.forEach((song, index) => {
//         const item = document.createElement('div');
//         item.className = 'queue-item';
//         item.draggable = true;

//         if (index === currentSongIndex) {
//             item.classList.add('active');
//         }

//         const information = document.createElement('div');
//         information.className = 'queue-song-information';

//         const title = document.createElement('strong');
//         title.textContent = song.title;

//         const artist = document.createElement('span');
//         artist.textContent = song.artist || 'Onbekende artiest';

//         information.append(title, artist);

//         const actions = document.createElement('div');
//         actions.className = 'queue-actions';

//         const playButton = document.createElement('button');
//         playButton.className = 'song-action';
//         playButton.textContent = '▶';
//         playButton.title = 'Afspelen';

//         playButton.addEventListener('click', () => {
//             playSong(index);
//         });

//         const removeButton = document.createElement('button');
//         removeButton.className = 'song-action danger';
//         removeButton.textContent = '×';
//         removeButton.title = 'Verwijderen uit queue';

//         removeButton.addEventListener('click', () => {
//             removeFromQueue(index);
//         });

//         actions.append(playButton, removeButton);
//         item.append(information, actions);

//         item.addEventListener('dragstart', event => {
//             draggedQueueIndex = index;
//             item.classList.add('dragging');

//             event.dataTransfer.effectAllowed = 'move';
//             event.dataTransfer.setData('text/plain', String(index));
//         });

//         item.addEventListener('dragend', () => {
//             draggedQueueIndex = null;

//             document.querySelectorAll('.queue-item').forEach(element => {
//                 element.classList.remove('dragging', 'drag-over');
//             });
//         });

//         item.addEventListener('dragover', event => {
//             event.preventDefault();
//             event.dataTransfer.dropEffect = 'move';
//             item.classList.add('drag-over');
//         });

//         item.addEventListener('dragleave', () => {
//             item.classList.remove('drag-over');
//         });

//         item.addEventListener('drop', event => {
//             event.preventDefault();
//             item.classList.remove('drag-over');

//             const fromIndex = draggedQueueIndex;
//             const toIndex = index;

//             if (
//                 fromIndex === null ||
//                 fromIndex === toIndex
//             ) {
//                 return;
//             }

//             moveQueueItem(fromIndex, toIndex);
//         });

//         container.appendChild(item);
//     });
// }

// function moveQueueItem(fromIndex, toIndex) {
//     const currentSong = currentQueue[currentSongIndex];

//     const movedSong = currentQueue.splice(fromIndex, 1)[0];
//     currentQueue.splice(toIndex, 0, movedSong);

//     if (currentSong) {
//         currentSongIndex = currentQueue.indexOf(currentSong);
//     }

//     renderQueue();
// }

// async function removeFromQueue(index) {
//     if (index < 0 || index >= currentQueue.length) {
//         return;
//     }

//     const wasPlaying = index === currentSongIndex;

//     currentQueue.splice(index, 1);

//     if (wasPlaying) {
//         if (currentQueue.length > 0) {
//             const nextIndex = Math.min(index, currentQueue.length - 1);
//             await playSong(nextIndex);
//         } else {
//             audio.pause();
//             currentSongIndex = -1;
//             playerTitle.textContent = 'Geen nummer geselecteerd';
//             playerArtist.textContent = '';
//             updateCover({});
//         }
//     } else if (index < currentSongIndex) {
//         currentSongIndex--;
//     }

//     renderQueue();
// }

// function playSongFromQueue(song, queue) {
//     currentQueue = queue;

//     const index = queue.findIndex(item => item.id === song.id);

//     if (index !== -1) {
//         playSong(index);
//     }
// }

// async function playSong(index) {
//     if (index < 0 || index >= currentQueue.length) {
//         return;
//     }

//     currentSongIndex = index;

//     const song = currentQueue[index];

//     audio.src = song.fileUrl;
//     audio.load();

//     playerTitle.textContent = song.title;
//     playerArtist.textContent = song.artist;

//     updateCover(song);
//     updateActiveSong();
//     renderQueue();

//     try {
//         await audio.play();
//     } catch (error) {
//         console.error('Afspelen mislukt:', error);
//         playPauseButton.textContent = '▶';
//     }
// }

// function updateActiveSong() {
//     document.querySelectorAll('.song').forEach(element => {
//         element.classList.remove('active');
//     });
// }

// function updateCover(song) {
//     cover.onload = null;
//     cover.onerror = null;

//     cover.hidden = true;
//     coverPlaceholder.hidden = false;
//     cover.removeAttribute('src');

//     if (!song.coverUrl) {
//         return;
//     }

//     cover.onload = () => {
//         cover.hidden = false;
//         coverPlaceholder.hidden = true;
//     };

//     cover.onerror = () => {
//         cover.hidden = true;
//         coverPlaceholder.hidden = false;
//     };

//     cover.src = song.coverUrl;
// }

// async function togglePlayback() {
//     if (currentSongIndex === -1) {
//         if (songs.length > 0) {
//             currentQueue = songs;
//             await playSong(0);
//         }

//         return;
//     }

//     if (audio.paused) {
//         try {
//             await audio.play();
//         } catch (error) {
//             console.error('Afspelen mislukt:', error);
//         }
//     } else {
//         audio.pause();
//     }
// }

// function playNext() {
//     if (currentQueue.length === 0) return;

//     if (currentSongIndex >= currentQueue.length - 1) {
//         audio.pause();
//         audio.currentTime = 0;
//         publishPlaybackState(true);
//         return;
//     }

//     playSong(currentSongIndex + 1);
// }

// function playPrevious() {
//     if (currentQueue.length === 0) return;

//     const previousIndex =
//         currentSongIndex <= 0
//             ? currentQueue.length - 1
//             : currentSongIndex - 1;

//     playSong(previousIndex);
// }

// function shuffleQueue(queue) {
//     const shuffled = [...queue];

//     for (let i = shuffled.length - 1; i > 0; i--) {
//         const j = Math.floor(Math.random() * (i + 1));
//         [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
//     }

//     return shuffled;
// }

// document.getElementById('playlist-play').addEventListener(
//     'click',
//     async () => {
//         if (currentPlaylistId === null) return;

//         const queue = await window.bridge.getPlaylistSongs(
//             currentPlaylistId
//         );

//         currentQueue = queue;
//         await playSong(0);
//     }
// );

// document.getElementById('playlist-shuffle').addEventListener(
//     'click',
//     async () => {
//         if (currentPlaylistId === null) return;

//         const queue = await window.bridge.getPlaylistSongs(
//             currentPlaylistId
//         );

//         currentQueue = shuffleQueue(queue);
//         await playSong(0);
//     }
// );

// function publishPlaybackState(force = false) {
//     const now = Date.now();

//     if (!force && now - lastStateUpdate < 1000) {
//         return;
//     }

//     lastStateUpdate = now;

//     const song = currentQueue[currentSongIndex];

//     window.bridge.updatePlaybackState({
//         songId: song ? song.id : null,
//         isPlaying: !audio.paused,
//         currentTime: audio.currentTime || 0
//     });
// }

// function updateProgress() {
//     if (isSeeking) return;

//     if (!Number.isFinite(audio.duration)) {
//         return;
//     }

//     progress.max = audio.duration;
//     progress.value = audio.currentTime;

//     currentTimeElement.textContent =
//         formatDuration(audio.currentTime);

//     totalTimeElement.textContent =
//         formatDuration(audio.duration);

//     publishPlaybackState();
// }

// async function handlePlaybackCommand(command) {
//     if (!command) return;

//     switch (command.command) {
//         case 'select': {
//             const index = songs.findIndex(
//                 song => song.id === command.songId
//             );

//             if (index !== -1) {
//                 currentQueue = songs;
//                 await playSong(index);
//             }

//             break;
//         }

//         case 'play': {
//             if (
//                 command.songId !== null &&
//                 command.songId !== undefined
//             ) {
//                 const index = songs.findIndex(
//                     song => song.id === command.songId
//                 );

//                 if (index !== -1 && (
//                     currentQueue[currentSongIndex]?.id !== command.songId
//                 )) {
//                     currentQueue = songs;
//                     await playSong(index);
//                     break;
//                 }
//             }

//             try {
//                 await audio.play();
//             } catch (error) {
//                 console.error('Afspelen mislukt:', error);
//             }

//             break;
//         }

//         case 'pause':
//             audio.pause();
//             break;

//         case 'next':
//             playNext();
//             break;

//         case 'previous':
//             playPrevious();
//             break;

//         case 'seek':
//             if (Number.isFinite(command.currentTime)) {
//                 audio.currentTime = command.currentTime;
//                 publishPlaybackState(true);
//             }

//             break;
//     }
// }

// window.bridge.onStatus(updateStatus);
// window.bridge.onPlaybackCommand(handlePlaybackCommand);

// importButton.addEventListener('click', async () => {
//     importButton.disabled = true;
//     musicResult.textContent = 'Muziekmap wordt ingelezen...';

//     try {
//         const result = await window.bridge.scanMusicFolder();

//         if (result.canceled) {
//             musicResult.textContent = 'Importeren geannuleerd.';
//         } else if (result.error) {
//             musicResult.textContent =
//                 `Fout bij importeren: ${result.error}`;
//         } else {
//             musicResult.textContent =
//                 `${result.imported} nummer(s) geïmporteerd. ` +
//                 `${result.failed} mislukt.`;

//             await loadSongs();
//             await loadAlbums();
//             await loadPlaylists();
//         }
//     } catch (error) {
//         musicResult.textContent =
//             'Er ging iets mis tijdens het importeren.';

//         console.error(error);
//     } finally {
//         importButton.disabled = false;
//     }
// });

// refreshButton.addEventListener('click', async () => {
//     await loadSongs();
//     await loadAlbums();
//     await loadPlaylists();

//     musicResult.textContent = 'Bibliotheek vernieuwd.';
// });

// playPauseButton.addEventListener('click', togglePlayback);
// previousButton.addEventListener('click', playPrevious);
// nextButton.addEventListener('click', playNext);

// audio.addEventListener('play', () => {
//     playPauseButton.textContent = 'Ⅱ';
//     publishPlaybackState(true);
// });

// audio.addEventListener('pause', () => {
//     playPauseButton.textContent = '▶';
//     publishPlaybackState(true);
// });

// audio.addEventListener('timeupdate', updateProgress);

// audio.addEventListener('loadedmetadata', () => {
//     progress.max = audio.duration || 0;
//     progress.value = 0;

//     currentTimeElement.textContent = '0:00';
//     totalTimeElement.textContent =
//         formatDuration(audio.duration);
// });

// audio.addEventListener('ended', playNext);

// audio.addEventListener('error', () => {
//     console.error('Audio kon niet worden geladen:', audio.error);
// });

// progress.addEventListener('input', () => {
//     isSeeking = true;

//     currentTimeElement.textContent =
//         formatDuration(Number(progress.value));
// });

// progress.addEventListener('change', () => {
//     audio.currentTime = Number(progress.value);
//     isSeeking = false;
//     publishPlaybackState(true);
// });

// volume.addEventListener('input', () => {
//     audio.volume = Number(volume.value);
// });

// audio.volume = Number(volume.value);

// async function initialize() {
//     await loadInfo();
//     await loadSongs();
//     await loadAlbums();
//     await loadPlaylists();

//     currentQueue = songs;
//     renderQueue();
// }

// initialize();