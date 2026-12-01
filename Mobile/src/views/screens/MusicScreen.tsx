
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Image,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

import {
    SafeAreaProvider,
    SafeAreaView,
    useSafeAreaInsets
} from 'react-native-safe-area-context';

import * as ImagePicker from 'expo-image-picker';

import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

import type { Song, RemoteSong } from '../../models/Song';
import type { Album } from '../../models/Album';
import type { Playlist } from '../../models/Playlist';

import DatabaseService from '../../services/DatabaseService';
import WebSocketService from '../../services/WebSocketService';
import AudioService from '../../services/AudioService';
import DownloadService from '../../services/DownloadService';

import type { DiscoveredPC } from '../../services/DiscoveryService';

import MusicModel from '../../models/MusicModel';
import AlbumModel from '../../models/AlbumModel';
import PlaylistModel from '../../models/PlaylistModel';

import ConnectionController from '../../controllers/ConnectionController';
import MusicController from '../../controllers/MusicController';
import PlaybackController from '../../controllers/PlaybackController';
import SyncController from '../../controllers/SyncController';
import AlbumController from '../../controllers/AlbumController';
import PlaylistController from '../../controllers/PlaylistController';

import SongList from '../components/SongList';
import QueueList from '../components/QueueList';
import Player from '../components/Player';
import SyncModal from '../components/SyncModal';

import AlbumList from '../components/AlbumList';
import AlbumSongs from '../components/AlbumSongs';
import PlaylistList from '../components/PlaylistList';
import PlaylistSongs from '../components/PlaylistSongs';

import styles from '../../styles/styles';

type ScreenView =
    | 'music'
    | 'albums'
    | 'album-detail'
    | 'playlists'
    | 'playlist-detail'
    | 'queue'
    | 'settings';

export default function MusicScreen() {
    return (
        <SafeAreaProvider>
            <MusicScreenContent />
        </SafeAreaProvider>
    );
}

function MusicScreenContent() {
    const insets = useSafeAreaInsets();

    const [connected, setConnected] = useState(false);
    const [songs, setSongs] = useState<Song[]>([]);
    const [queue, setQueue] = useState<Song[]>([]);
    const [currentSong, setCurrentSong] = useState<Song | null>(null);
    const [currentSongIndex, setCurrentSongIndex] = useState(-1);

    const [isSeeking, setIsSeeking] = useState(false);
    const [seekValue, setSeekValue] = useState(0);

    const [syncVisible, setSyncVisible] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState('');
    const [downloadedIds, setDownloadedIds] = useState<number[]>([]);

    const [activeView, setActiveView] = useState<ScreenView>('music');

    const [discoveredPCs, setDiscoveredPCs] = useState<DiscoveredPC[]>([]);
    const [selectedPC, setSelectedPC] = useState<DiscoveredPC | null>(null);
    const [pcDropdownOpen, setPcDropdownOpen] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [discoveryMessage, setDiscoveryMessage] = useState('Zoeken naar pc...');

    const [albums, setAlbums] = useState<Album[]>([]);
    const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
    const [selectedAlbumSongs, setSelectedAlbumSongs] = useState<Song[]>([]);

    const [playlists, setPlaylists] = useState<Playlist[]>([]);
    const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
    const [selectedPlaylistSongs, setSelectedPlaylistSongs] = useState<Song[]>([]);
    const [newPlaylistName, setNewPlaylistName] = useState('');
    const [newPlaylistImage, setNewPlaylistImage] =
        useState<ImagePicker.ImagePickerAsset | null>(null);

    const player = useAudioPlayer(null);
    const status = useAudioPlayerStatus(player);

    const songsRef = useRef<Song[]>([]);
    const queueRef = useRef<Song[]>([]);
    const remoteQueueRef = useRef<RemoteSong[]>([]);
    const currentSongIndexRef = useRef(-1);
    const currentSongRef = useRef<Song | null>(null);
    const connectedRef = useRef(false);
    const statusRef = useRef(status);
    const databaseRef = useRef<DatabaseService | null>(null);
    const selectedPCRef = useRef<DiscoveredPC | null>(null);
    const savedPCIdRef = useRef<string | null>(null);
    const refreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const musicControllerRef = useRef<MusicController | null>(null);
    const connectionControllerRef = useRef<ConnectionController | null>(null);
    const playbackControllerRef = useRef<PlaybackController | null>(null);
    const syncControllerRef = useRef<SyncController | null>(null);
    const albumControllerRef = useRef<AlbumController | null>(null);
    const playlistControllerRef = useRef<PlaylistController | null>(null);

    statusRef.current = status;

    const updateSongs = (updated: Song[]) => {
        songsRef.current = updated;
        setSongs(updated);
        albumControllerRef.current?.loadAlbums();
    };

    const updateCurrentSong = (song: Song) => {
        currentSongRef.current = song;
        setCurrentSong(song);
    };

    const updateQueue = (remoteSongs: RemoteSong[], index: number) => {
        remoteQueueRef.current = remoteSongs;
        currentSongIndexRef.current = index;

        const updatedQueue = remoteSongs.map(remoteSong => {
            const localSong = songsRef.current.find(
                song => song.id === remoteSong.id
            );

            return {
                id: remoteSong.id,
                title: remoteSong.title ?? localSong?.title ?? 'Onbekend nummer',
                artist: remoteSong.artist ?? localSong?.artist ?? 'Onbekende artiest',
                album: remoteSong.album ?? localSong?.album ?? '',
                duration: remoteSong.duration ?? localSong?.duration ?? 0,
                format: remoteSong.format ?? localSong?.format ?? null,
                fileSize: remoteSong.fileSize ?? localSong?.fileSize ?? 0,
                coverUrl: remoteSong.coverUrl ?? localSong?.coverUrl ?? null,
                localPath: localSong?.localPath ?? null
            };
        });

        queueRef.current = updatedQueue;
        setQueue(updatedQueue);
        setCurrentSongIndex(index);
    };

    const connectToPC = (pc: DiscoveredPC) => {
        selectedPCRef.current = pc;
        setSelectedPC(pc);
        setPcDropdownOpen(false);

        setPlaylists([]);
        setSelectedPlaylist(null);
        setSelectedPlaylistSongs([]);

        void playlistControllerRef.current
            ?.loadLocalPlaylists(pc.id)
            .catch(error => {
                console.error('Lokale playlists laden mislukt:', error);
            });

        const httpBaseUrl = `http://${pc.ip}:${pc.httpPort}`;
        playbackControllerRef.current?.setPcBaseUrl(httpBaseUrl);
        syncControllerRef.current?.setMusicBaseUrl(httpBaseUrl);
        connectionControllerRef.current?.connectToPC(pc);

        savedPCIdRef.current = pc.id;
        void databaseRef.current?.setSetting('selected_pc_id', pc.id);
        setDiscoveryMessage(`Verbinden met ${pc.name}...`);
    };

    const refreshConnection = () => {
        setIsRefreshing(true);

        if (refreshTimeoutRef.current) {
            clearTimeout(refreshTimeoutRef.current);
        }

        const connectionController = connectionControllerRef.current;

        if (selectedPCRef.current && connectionController) {
            connectionController.reconnectSelectedPC();
        } else if (discoveredPCs.length > 0) {
            connectToPC(discoveredPCs[0]);
        } else {
            setDiscoveryMessage('Zoeken naar pc...');
        }

        refreshTimeoutRef.current = setTimeout(() => {
            setIsRefreshing(false);
        }, 12000);
    };

    const formatTime = (seconds: number) => {
        if (!Number.isFinite(seconds)) return '0:00';

        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);

        return `${minutes}:${String(remaining).padStart(2, '0')}`;
    };

    const formatBytes = (bytes: number) => {
        if (!bytes || bytes <= 0) return 'Onbekend';

        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} KB`;
        }

        if (bytes < 1024 * 1024 * 1024) {
            return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        }

        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    };

    const selectPlaylistImage = async () => {
        try {
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                Alert.alert(
                    'Toegang nodig',
                    'Geef TextBridge toegang tot je fotos om een playlistafbeelding te kiezen.'
                );
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
                base64: true
            });

            if (!result.canceled) {
                setNewPlaylistImage(result.assets[0]);
            }
        } catch (error) {
            console.error('Afbeelding selecteren mislukt:', error);
            Alert.alert('Fout', 'De afbeelding kon niet worden geselecteerd.');
        }
    };

    useEffect(() => {
        let active = true;

        const database = new DatabaseService();
        const webSocket = new WebSocketService();

        const initialize = async () => {
            try {
                await database.initialize();
                databaseRef.current = database;
                savedPCIdRef.current = await database.getSetting('selected_pc_id');

                const model = new MusicModel(database);
                const musicController = new MusicController(model);
                const localSongs = await musicController.loadLocalSongs();

                if (!active) return;

                musicControllerRef.current = musicController;

                songsRef.current = localSongs;
                setSongs(localSongs);

                setDownloadedIds(
                    localSongs
                        .filter(song => song.localPath)
                        .map(song => song.id)
                );

                const audioService = new AudioService(player);
                const connectionController = new ConnectionController(webSocket);

                const playbackController = new PlaybackController(
                    audioService,
                    () => songsRef.current,
                    () => currentSongRef.current,
                    updateCurrentSong,
                    (command, songId, currentTime) =>
                        connectionController.sendCommand(command, songId, currentTime),
                    () => connectedRef.current,
                    () => statusRef.current.currentTime,
                    '',
                    () => queueRef.current
                );

                const syncController = new SyncController(
                    new DownloadService(database),
                    musicController,
                    ''
                );

                const albumController = new AlbumController(
                    new AlbumModel(),
                    () => songsRef.current,
                    updatedAlbums => {
                        setAlbums(updatedAlbums);
                    },
                    (album, albumSongs) => {
                        setSelectedAlbum(album);
                        setSelectedAlbumSongs(albumSongs);
                        setActiveView('album-detail');
                    }
                );

                const playlistController = new PlaylistController(
                    new PlaylistModel(),
                    connectionController,
                    updatedPlaylists => {
                        setPlaylists(updatedPlaylists);
                    },
                    (playlist, remoteSongs) => {
                        const mappedSongs = remoteSongs.map(remoteSong => {
                            const localSong = songsRef.current.find(
                                song => song.id === remoteSong.id
                            );

                            if (localSong) {
                                return {
                                    ...localSong,
                                    title: remoteSong.title || localSong.title,
                                    artist: remoteSong.artist || localSong.artist,
                                    album: remoteSong.album || localSong.album,
                                    duration: remoteSong.duration || localSong.duration
                                };
                            }

                            return {
                                ...remoteSong,
                                artist: remoteSong.artist || '',
                                album: remoteSong.album || '',
                                duration: remoteSong.duration || 0,
                                format: remoteSong.format || null,
                                fileSize: remoteSong.fileSize || 0,
                                coverUrl: remoteSong.coverUrl || null,
                                localPath: null
                            };
                        });

                        setSelectedPlaylist(playlist);
                        setSelectedPlaylistSongs(mappedSongs);
                        setActiveView('playlist-detail');
                    },
                    message => {
                        Alert.alert('Playlist', message);
                    },
                    database,
                    () => selectedPCRef.current?.id ?? null
                );

                connectionControllerRef.current = connectionController;
                playbackControllerRef.current = playbackController;
                syncControllerRef.current = syncController;
                albumControllerRef.current = albumController;
                playlistControllerRef.current = playlistController;

                albumController.loadAlbums();

                connectionController.startDiscovery(
                    {
                        onConnectionChange: value => {
                            connectedRef.current = value;

                            if (active) {
                                setConnected(value);
                                setDiscoveryMessage(
                                    value
                                        ? `Verbonden met ${selectedPCRef.current?.name || 'pc'}`
                                        : 'Verbinding verbroken'
                                );

                                if (value) {
                                    setIsRefreshing(false);
                                    if (refreshTimeoutRef.current) {
                                        clearTimeout(refreshTimeoutRef.current);
                                        refreshTimeoutRef.current = null;
                                    }
                                }
                            }
                        },

                        onLibrary: async (remoteSongs: RemoteSong[]) => {
                            try {
                                const merged = await musicController.receiveLibrary(
                                    remoteSongs,
                                    songsRef.current
                                );

                                if (!active) return;

                                updateSongs(merged);

                                updateQueue(
                                    remoteQueueRef.current,
                                    currentSongIndexRef.current
                                );

                                setDownloadedIds(
                                    merged
                                        .filter(song => song.localPath)
                                        .map(song => song.id)
                                );
                            } catch (error) {
                                console.error('Bibliotheekfout:', error);
                            }
                        },

                        onAlbums: () => {
                            if (active) {
                                albumController.loadAlbums();
                            }
                        },

                        onPlaylists: receivedPlaylists => {
                            if (active) {
                                void playlistController
                                    .loadPlaylists(receivedPlaylists)
                                    .catch(error => {
                                        console.error('Playlists opslaan mislukt:', error);
                                    });
                            }
                        },

                        onPlaylistActionResult: result => {
                            if (active) {
                                playlistController.handleActionResult(result);
                            }
                        },

                        onPlaybackCommand: data => {
                            playbackController.handleRemoteCommand(data);
                        },

                        onPlaybackState: remoteState => {
                            playbackController.handleRemoteState(remoteState);
                        },

                        onQueueState: state => {
                            updateQueue(
                                state.queue || [],
                                state.currentSongIndex ?? -1
                            );
                        }
                    },
                    pcs => {
                        if (!active) return;

                        setDiscoveredPCs(pcs);

                        if (savedPCIdRef.current) {
                            const savedPC = pcs.find(
                                pc => pc.id === savedPCIdRef.current
                            );

                            if (savedPC && selectedPCRef.current?.id !== savedPC.id) {
                                connectToPC(savedPC);
                            } else if (!savedPC && !selectedPCRef.current) {
                                setDiscoveryMessage('Opgeslagen pc zoeken...');
                            }
                        } else if (!selectedPCRef.current && pcs.length > 0) {
                            connectToPC(pcs[0]);
                        } else if (pcs.length === 0 && !connectedRef.current) {
                            setDiscoveryMessage('Zoeken naar pc...');
                        }
                    },
                    error => {
                        console.error('Netwerkdetectie mislukt:', error);

                        if (active) {
                            setDiscoveryMessage('Netwerkdetectie mislukt');
                        }
                    }
                );
            } catch (error) {
                console.error('Initialisatiefout:', error);

                Alert.alert(
                    'Fout',
                    'De lokale muziekbibliotheek kon niet worden geladen.'
                );
            }
        };

        void initialize();

        return () => {
            active = false;
            if (refreshTimeoutRef.current) {
                clearTimeout(refreshTimeoutRef.current);
            }
            connectionControllerRef.current?.stopDiscovery();
            connectionControllerRef.current?.disconnect();
            void database.close();
        };
    }, []);

    const songsToDownload = songs.filter(
        song => !downloadedIds.includes(song.id)
    );

    const totalDownloadSize = songsToDownload.reduce(
        (total, song) => total + song.fileSize,
        0
    );

    const startSync = () => {
        if (!connected) {
            Alert.alert(
                'Geen verbinding',
                'Maak eerst verbinding met je pc om muziek te synchroniseren.'
            );
            return;
        }

        if (songsToDownload.length === 0) {
            Alert.alert(
                'Alles gesynchroniseerd',
                'Alle beschikbare nummers staan al op je telefoon.'
            );
            return;
        }

        Alert.alert(
            'Synchroniseren',
            `Je gaat ${songsToDownload.length} nummers downloaden.\n\nGeschatte grootte: ${formatBytes(totalDownloadSize)}\n\nDoorgaan?`,
            [
                { text: 'Annuleren', style: 'cancel' },
                {
                    text: 'Downloaden',
                    onPress: () => {
                        void downloadSongs();
                    }
                }
            ]
        );
    };

    const downloadSongs = async () => {
        const controller = syncControllerRef.current;

        if (!controller) {
            Alert.alert('Fout', 'De lokale database is nog niet klaar.');
            return;
        }

        setIsDownloading(true);

        try {
            const pending = songsRef.current.filter(
                song => !downloadedIds.includes(song.id)
            );

            await controller.synchronize(
                pending,
                () => connectedRef.current,
                setDownloadProgress,
                updatedSong => {
                    const updated = songsRef.current.map(song =>
                        song.id === updatedSong.id ? updatedSong : song
                    );

                    updateSongs(updated);

                    setQueue(previous =>
                        previous.map(song =>
                            song.id === updatedSong.id ? updatedSong : song
                        )
                    );

                    queueRef.current = queueRef.current.map(song =>
                        song.id === updatedSong.id ? updatedSong : song
                    );

                    setSelectedPlaylistSongs(previous =>
                        previous.map(song =>
                            song.id === updatedSong.id ? updatedSong : song
                        )
                    );

                    setSelectedAlbumSongs(previous =>
                        previous.map(song =>
                            song.id === updatedSong.id ? updatedSong : song
                        )
                    );

                    if (currentSongRef.current?.id === updatedSong.id) {
                        updateCurrentSong(updatedSong);
                    }

                    setDownloadedIds(previous =>
                        previous.includes(updatedSong.id)
                            ? previous
                            : [...previous, updatedSong.id]
                    );
                }
            );

            Alert.alert(
                'Synchronisatie voltooid',
                'Alle nieuwe nummers zijn opgeslagen op je telefoon.'
            );
        } catch (error) {
            console.error('Syncfout:', error);

            Alert.alert(
                'Synchronisatie mislukt',
                error instanceof Error
                    ? error.message
                    : 'Er is iets misgegaan tijdens het downloaden.'
            );
        } finally {
            setIsDownloading(false);
            setDownloadProgress('');
        }
    };

    const playSong = (song: Song) => {
        const played =
            playbackControllerRef.current?.playSong(song) ?? false;

        if (!played) {
            Alert.alert(
                'Niet beschikbaar',
                'Dit nummer is niet gedownload en je telefoon heeft geen verbinding met de pc.'
            );
        }
    };

    const openAlbum = (album: Album) => {
        albumControllerRef.current?.openAlbum(album);
    };

    const createPlaylist = () => {
        const name = newPlaylistName.trim();

        if (!name) {
            Alert.alert('Playlist', 'Vul een naam in.');
            return;
        }

        if (!connected) {
            Alert.alert('Geen verbinding', 'Verbind eerst met je pc.');
            return;
        }

        if (newPlaylistImage && !newPlaylistImage.base64) {
            Alert.alert('Afbeelding', 'De afbeelding kon niet worden gelezen.');
            return;
        }

        playlistControllerRef.current?.createPlaylist(
            name,
            newPlaylistImage?.base64 || undefined,
            newPlaylistImage?.mimeType || 'image/jpeg'
        );

        setNewPlaylistName('');
        setNewPlaylistImage(null);
    };

    const openPlaylist = (playlist: Playlist) => {
        playlistControllerRef.current?.openPlaylist(playlist.id);
    };

    const deletePlaylist = (playlist: Playlist) => {
        Alert.alert(
            'Playlist verwijderen',
            `Weet je zeker dat je "${playlist.name}" wilt verwijderen?`,
            [
                { text: 'Annuleren', style: 'cancel' },
                {
                    text: 'Verwijderen',
                    style: 'destructive',
                    onPress: () => {
                        playlistControllerRef.current?.deletePlaylist(playlist.id);

                        if (selectedPlaylist?.id === playlist.id) {
                            setSelectedPlaylist(null);
                            setSelectedPlaylistSongs([]);
                            setActiveView('playlists');
                        }
                    }
                }
            ]
        );
    };

    const addSongToPlaylist = (song: Song) => {
        if (!selectedPlaylist) return;

        playlistControllerRef.current?.addSong(
            selectedPlaylist.id,
            song.id
        );
    };

    const removeSongFromPlaylist = (song: Song) => {
        if (!selectedPlaylist) return;

        playlistControllerRef.current?.removeSong(
            selectedPlaylist.id,
            song.id
        );

        setSelectedPlaylistSongs(previous =>
            previous.filter(item => item.id !== song.id)
        );
    };

    const goBack = () => {
        if (activeView === 'settings') {
            setActiveView('music');
            return;
        }

        if (activeView === 'album-detail') {
            setActiveView('albums');
            return;
        }

        if (activeView === 'playlist-detail') {
            setActiveView('playlists');
            return;
        }

        setActiveView('music');
    };

    const isMusicActive = activeView === 'music';
    const isAlbumsActive = activeView === 'albums' || activeView === 'album-detail';
    const isPlaylistsActive = activeView === 'playlists' || activeView === 'playlist-detail';
    const isQueueActive = activeView === 'queue';

    return (
        <SafeAreaView
            style={styles.container}
            edges={['top', 'left', 'right']}
        >
            <View style={styles.header}>
                <View>
                    <Text style={styles.title}>TextBridge</Text>
                    <Text style={styles.headerSubtitle}>Music player</Text>
                </View>

                <View style={styles.headerRight}>
                    <View style={styles.connectionContainer}>
                        <View
                            style={[
                                styles.connectionDot,
                                connected
                                    ? styles.connectionDotConnected
                                    : styles.connectionDotDisconnected
                            ]}
                        />
                        <Text style={styles.connection}>
                            {connected ? 'Verbonden' : discoveryMessage}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={styles.syncButton}
                        onPress={() => setActiveView('settings')}
                    >
                        <Text style={styles.syncButtonText}>⚙ Instellingen</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.content}>
                {(activeView === 'album-detail' || activeView === 'playlist-detail' || activeView === 'settings') && (
                    <TouchableOpacity onPress={goBack} style={styles.backButton}>
                        <Text style={styles.backButtonText}>‹ Terug</Text>
                    </TouchableOpacity>
                )}

                {activeView === 'music' && (
                    <View style={styles.page}>
                        <View style={styles.pageHeader}>
                            <View>
                                <Text style={styles.heading}>Muziekbibliotheek</Text>
                                <Text style={styles.pageSubtitle}>
                                    {songs.length} nummers
                                </Text>
                            </View>
                        </View>

                        <SongList
                            songs={songs}
                            currentSong={currentSong}
                            downloadedIds={downloadedIds}
                            connected={connected}
                            onSelect={playSong}
                            formatTime={formatTime}
                            refreshing={isRefreshing}
                            onRefresh={refreshConnection}
                        />
                    </View>
                )}

                {activeView === 'albums' && (
                    <View style={styles.page}>
                        <View style={styles.pageHeader}>
                            <View>
                                <Text style={styles.heading}>Albums</Text>
                                <Text style={styles.pageSubtitle}>
                                    {albums.length} albums
                                </Text>
                            </View>
                        </View>

                        <AlbumList
                            albums={albums}
                            onOpenAlbum={openAlbum}
                        />
                    </View>
                )}

                {activeView === 'album-detail' && selectedAlbum && (
                    <View style={styles.page}>
                        <AlbumSongs
                            album={selectedAlbum}
                            songs={selectedAlbumSongs}
                            onPlaySong={playSong}
                        />
                    </View>
                )}

                {activeView === 'playlists' && (
                    <View style={styles.page}>
                        <View style={styles.pageHeader}>
                            <View>
                                <Text style={styles.heading}>Playlists</Text>
                                <Text style={styles.pageSubtitle}>
                                    Je eigen muziekcollecties
                                </Text>
                            </View>
                        </View>

                        <View style={styles.createPlaylistContainer}>
                            <TextInput
                                value={newPlaylistName}
                                onChangeText={setNewPlaylistName}
                                placeholder="Naam van playlist..."
                                placeholderTextColor="#777777"
                                style={styles.playlistInput}
                            />

                            <TouchableOpacity
                                onPress={selectPlaylistImage}
                                style={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: 8,
                                    backgroundColor: '#292929',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    marginRight: 8
                                }}
                            >
                                <Text style={{ color: '#ffffff', fontSize: 20 }}>
                                    ▧
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={createPlaylist}
                                style={styles.createPlaylistButton}
                            >
                                <Text style={styles.createPlaylistButtonText}>+</Text>
                            </TouchableOpacity>
                        </View>

                        {newPlaylistImage && (
                            <View style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                marginBottom: 12,
                                gap: 10
                            }}>
                                <Image
                                    source={{ uri: newPlaylistImage.uri }}
                                    style={{
                                        width: 64,
                                        height: 64,
                                        borderRadius: 8
                                    }}
                                />

                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: '#ffffff' }}>
                                        Afbeelding geselecteerd
                                    </Text>
                                    <Text style={{ color: '#999999', fontSize: 12 }}>
                                        Wordt gebruikt als playlistcover
                                    </Text>
                                </View>

                                <TouchableOpacity
                                    onPress={() => setNewPlaylistImage(null)}
                                >
                                    <Text style={{
                                        color: '#ff6666',
                                        fontSize: 14
                                    }}>
                                        Verwijderen
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        <PlaylistList
                            playlists={playlists}
                            onOpenPlaylist={openPlaylist}
                            onDeletePlaylist={deletePlaylist}
                        />
                    </View>
                )}

                {activeView === 'playlist-detail' && selectedPlaylist && (
                    <View style={styles.page}>
                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={styles.detailContent}
                        >
                            <PlaylistSongs
                                playlist={selectedPlaylist}
                                songs={selectedPlaylistSongs}
                                onPlaySong={playSong}
                                onRemoveSong={removeSongFromPlaylist}
                            />

                            <Text style={styles.sectionHeading}>
                                Nummers toevoegen
                            </Text>

                            {songs.map(song => {
                                const alreadyAdded = selectedPlaylistSongs.some(
                                    item => item.id === song.id
                                );

                                if (alreadyAdded) return null;

                                return (
                                    <TouchableOpacity
                                        key={song.id}
                                        onPress={() => addSongToPlaylist(song)}
                                        style={styles.addSongRow}
                                    >
                                        <View style={styles.addSongInfo}>
                                            <Text style={styles.addSongTitle}>
                                                {song.title}
                                            </Text>
                                            <Text style={styles.addSongArtist}>
                                                {song.artist}
                                            </Text>
                                        </View>

                                        <Text style={styles.addSongIcon}>+</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    </View>
                )}

                {activeView === 'settings' && (
                    <View style={styles.page}>
                        <View style={styles.pageHeader}>
                            <View>
                                <Text style={styles.heading}>Instellingen</Text>
                                <Text style={styles.pageSubtitle}>
                                    Verbinding en synchronisatie
                                </Text>
                            </View>
                        </View>

                        <Text style={{ color: '#ffffff', fontSize: 16, marginBottom: 10 }}>
                            Geselecteerde pc
                        </Text>

                        <TouchableOpacity
                            onPress={() => setPcDropdownOpen(previous => !previous)}
                            style={{
                                backgroundColor: '#292929',
                                borderRadius: 8,
                                padding: 14,
                                marginBottom: 8,
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                            }}
                        >
                            <View>
                                <Text style={{ color: '#ffffff', fontSize: 15 }}>
                                    {selectedPC?.name || 'Geen pc geselecteerd'}
                                </Text>
                                <Text style={{ color: '#999999', fontSize: 12, marginTop: 4 }}>
                                    {selectedPC?.ip || 'Selecteer een gevonden pc'}
                                </Text>
                            </View>
                            <Text style={{ color: '#ffffff', fontSize: 18 }}>
                                {pcDropdownOpen ? '⌃' : '⌄'}
                            </Text>
                        </TouchableOpacity>

                        {pcDropdownOpen && (
                            <View style={{
                                backgroundColor: '#202020',
                                borderRadius: 8,
                                marginBottom: 16,
                                overflow: 'hidden'
                            }}>
                                {discoveredPCs.length === 0 ? (
                                    <Text style={{ color: '#999999', padding: 14 }}>
                                        Geen pc's gevonden op dit netwerk.
                                    </Text>
                                ) : discoveredPCs.map(pc => (
                                    <TouchableOpacity
                                        key={`${pc.id || pc.name}-${pc.ip}`}
                                        onPress={() => connectToPC(pc)}
                                        style={{
                                            padding: 14,
                                            borderBottomWidth: 1,
                                            borderBottomColor: '#383838'
                                        }}
                                    >
                                        <Text style={{ color: '#ffffff', fontSize: 15 }}>
                                            {pc.name}{selectedPC?.id === pc.id ? '  ✓' : ''}
                                        </Text>
                                        <Text style={{ color: '#999999', fontSize: 12, marginTop: 4 }}>
                                            {pc.ip}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        <Text style={{ color: connected ? '#70d18c' : '#ff7777', marginBottom: 18 }}>
                            {connected ? 'Verbonden' : discoveryMessage}
                        </Text>

                        <TouchableOpacity
                            style={styles.syncButton}
                            onPress={() => setSyncVisible(true)}
                        >
                            <Text style={styles.syncButtonText}>↻ Sync muziek</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {activeView === 'queue' && (
                    <View style={styles.page}>
                        <View style={styles.pageHeader}>
                            <View>
                                <Text style={styles.heading}>Afspeelwachtrij</Text>
                                <Text style={styles.pageSubtitle}>
                                    {queue.length} nummers
                                </Text>
                            </View>
                        </View>

                        <QueueList
                            queue={queue}
                            currentSongIndex={currentSongIndex}
                            onPlay={playSong}
                        />
                    </View>
                )}
            </View>

            <View style={styles.playerContainer}>
                <Player
                    currentSong={currentSong}
                    playing={status.playing}
                    currentTime={status.currentTime}
                    duration={status.duration}
                    isSeeking={isSeeking}
                    seekValue={seekValue}
                    onToggle={() =>
                        playbackControllerRef.current?.toggle(statusRef.current.playing)
                    }
                    onPrevious={() => playbackControllerRef.current?.previous()}
                    onNext={() => playbackControllerRef.current?.next()}
                    onSeekStart={() => {
                        setIsSeeking(true);
                        setSeekValue(status.currentTime);
                    }}
                    onSeekChange={value => {
                        if (isSeeking) setSeekValue(value);
                    }}
                    onSeekComplete={value => {
                        setSeekValue(value);
                        setIsSeeking(false);
                        playbackControllerRef.current?.seek(value);
                    }}
                    formatTime={formatTime}
                />
            </View>

            <View
                style={[
                    styles.navigation,
                    { paddingBottom: Math.max(insets.bottom, 10) }
                ]}
            >
                <TouchableOpacity
                    style={styles.navigationItem}
                    onPress={() => setActiveView('music')}
                >
                    <Text style={[
                        styles.navigationIcon,
                        isMusicActive && styles.navigationActive
                    ]}>♫</Text>
                    <Text style={[
                        styles.navigationLabel,
                        isMusicActive && styles.navigationActive
                    ]}>Muziek</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.navigationItem}
                    onPress={() => setActiveView('albums')}
                >
                    <Text style={[
                        styles.navigationIcon,
                        isAlbumsActive && styles.navigationActive
                    ]}>▦</Text>
                    <Text style={[
                        styles.navigationLabel,
                        isAlbumsActive && styles.navigationActive
                    ]}>Albums</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.navigationItem}
                    onPress={() => setActiveView('playlists')}
                >
                    <Text style={[
                        styles.navigationIcon,
                        isPlaylistsActive && styles.navigationActive
                    ]}>☷</Text>
                    <Text style={[
                        styles.navigationLabel,
                        isPlaylistsActive && styles.navigationActive
                    ]}>Playlists</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.navigationItem}
                    onPress={() => setActiveView('queue')}
                >
                    <Text style={[
                        styles.navigationIcon,
                        isQueueActive && styles.navigationActive
                    ]}>≡</Text>
                    <Text style={[
                        styles.navigationLabel,
                        isQueueActive && styles.navigationActive
                    ]}>Wachtrij</Text>
                </TouchableOpacity>
            </View>

            <SyncModal
                visible={syncVisible}
                songs={songs}
                downloadedIds={downloadedIds}
                connected={connected}
                isDownloading={isDownloading}
                downloadProgress={downloadProgress}
                totalDownloadSize={totalDownloadSize}
                onClose={() => setSyncVisible(false)}
                onConfirm={startSync}
                formatBytes={formatBytes}
            />
        </SafeAreaView>
    );
}
