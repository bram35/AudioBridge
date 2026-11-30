export const state = {
    songs: [],
    albums: [],
    playlists: [],

    currentQueue: [],
    currentSongIndex: -1,
    currentPlaylistId: null,
    songToAdd: null,

    draggedQueueIndex: null,
    isSeeking: false,
    lastStateUpdate: 0
};