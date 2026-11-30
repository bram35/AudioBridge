import React, { useEffect, useRef, useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

import { Song, RemoteSong } from '../../models/Song';
import DatabaseService from '../../services/DatabaseService';
import WebSocketService from '../../services/WebSocketService';
import AudioService from '../../services/AudioService';
import DownloadService from '../../services/DownloadService';

import MusicModel from '../../models/MusicModel';
import ConnectionController from '../../controllers/ConnectionController';
import MusicController from '../../controllers/MusicController';
import PlaybackController from '../../controllers/PlaybackController';
import SyncController from '../../controllers/SyncController';

import SongList from '../components/SongList';
import Player from '../components/Player';
import SyncModal from '../components/SyncModal';
import styles from '../../styles/styles';

const PC_IP = '192.168.81.219';
const WS_PORT = 3001;
const HTTP_PORT = 3002;
const WS_URL = `ws://${PC_IP}:${WS_PORT}`;
const HTTP_BASE_URL = `http://${PC_IP}:${HTTP_PORT}`;

export default function MusicScreen() {
    const [connected, setConnected] = useState(false);
    const [songs, setSongs] = useState<Song[]>([]);
    const [currentSong, setCurrentSong] = useState<Song | null>(null);
    const [isSeeking, setIsSeeking] = useState(false);
    const [seekValue, setSeekValue] = useState(0);
    const [syncVisible, setSyncVisible] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState('');
    const [downloadedIds, setDownloadedIds] = useState<number[]>([]);

    const player = useAudioPlayer(null);
    const status = useAudioPlayerStatus(player);

    const songsRef = useRef<Song[]>([]);
    const currentSongRef = useRef<Song | null>(null);
    const connectedRef = useRef(false);
    const statusRef = useRef(status);
    const musicControllerRef = useRef<MusicController | null>(null);
    const connectionControllerRef = useRef<ConnectionController | null>(null);
    const playbackControllerRef = useRef<PlaybackController | null>(null);
    const syncControllerRef = useRef<SyncController | null>(null);

    statusRef.current = status;

    const updateSongs = (updated: Song[]) => {
        songsRef.current = updated;
        setSongs(updated);
    };

    const updateCurrentSong = (song: Song) => {
        currentSongRef.current = song;
        setCurrentSong(song);
    };

    const formatTime = (seconds: number) => {
        if (!Number.isFinite(seconds)) return '0:00';
        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);
        return `${minutes}:${String(remaining).padStart(2, '0')}`;
    };

    const formatBytes = (bytes: number) => {
        if (!bytes || bytes <= 0) return 'Onbekend';
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    };

    useEffect(() => {
        let active = true;
        const database = new DatabaseService();
        const webSocket = new WebSocketService();

        const initialize = async () => {
            try {
                await database.initialize();
                const model = new MusicModel(database);
                const musicController = new MusicController(model);
                const localSongs = await musicController.loadLocalSongs();

                if (!active) return;

                musicControllerRef.current = musicController;
                updateSongs(localSongs);
                setDownloadedIds(
                    localSongs.filter(song => song.localPath).map(song => song.id)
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
                    HTTP_BASE_URL
                );

                const syncController = new SyncController(
                    new DownloadService(),
                    musicController,
                    HTTP_BASE_URL
                );

                connectionControllerRef.current = connectionController;
                playbackControllerRef.current = playbackController;
                syncControllerRef.current = syncController;

                connectionController.connect(WS_URL, {
                    onConnectionChange: value => {
                        connectedRef.current = value;
                        setConnected(value);
                    },
                    onLibrary: async (remoteSongs: RemoteSong[]) => {
                        try {
                            const merged = await musicController.receiveLibrary(
                                remoteSongs,
                                songsRef.current
                            );

                            if (!active) return;

                            updateSongs(merged);
                            setDownloadedIds(
                                merged.filter(song => song.localPath).map(song => song.id)
                            );
                        } catch (error) {
                            console.error('Bibliotheekfout:', error);
                        }
                    },
                    onPlaybackCommand: data => {
                        playbackController.handleRemoteCommand(data);
                    },
                    onPlaybackState: state => {
                        playbackController.handleRemoteState(state);
                    }
                });
            } catch (error) {
                console.error('Initialisatiefout:', error);
                Alert.alert('Fout', 'De lokale muziekbibliotheek kon niet worden geladen.');
            }
        };

        void initialize();

        return () => {
            active = false;
            connectionControllerRef.current?.disconnect();
            void database.close();
        };
    }, []);

    const songsToDownload = songs.filter(song => !downloadedIds.includes(song.id));
    const totalDownloadSize = songsToDownload.reduce(
        (total, song) => total + song.fileSize,
        0
    );

    const startSync = () => {
        if (!connected) {
            Alert.alert('Geen verbinding', 'Maak eerst verbinding met je pc om muziek te synchroniseren.');
            return;
        }

        if (songsToDownload.length === 0) {
            Alert.alert('Alles gesynchroniseerd', 'Alle beschikbare nummers staan al op je telefoon.');
            return;
        }

        Alert.alert(
            'Synchroniseren',
            `Je gaat ${songsToDownload.length} nummers downloaden.\n\nGeschatte grootte: ${formatBytes(totalDownloadSize)}\n\nDoorgaan?`,
            [
                { text: 'Annuleren', style: 'cancel' },
                {
                    text: 'Downloaden',
                    onPress: () => { void downloadSongs(); }
                }
            ]
        );
    };

    const downloadSongs = async () => {
        const controller = syncControllerRef.current;
        const musicController = musicControllerRef.current;

        if (!controller || !musicController) {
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
                    setDownloadedIds(previous =>
                        previous.includes(updatedSong.id)
                            ? previous
                            : [...previous, updatedSong.id]
                    );
                }
            );

            Alert.alert('Synchronisatie voltooid', 'Alle nieuwe nummers zijn opgeslagen op je telefoon.');
        } catch (error) {
            console.error('Syncfout:', error);
            Alert.alert(
                'Synchronisatie mislukt',
                error instanceof Error ? error.message : 'Er is iets misgegaan tijdens het downloaden.'
            );
        } finally {
            setIsDownloading(false);
            setDownloadProgress('');
        }
    };

    const playSong = (song: Song) => {
        const played = playbackControllerRef.current?.playSong(song) ?? false;

        if (!played) {
            Alert.alert(
                'Niet beschikbaar',
                'Dit nummer is niet gedownload en je telefoon heeft geen verbinding met de pc.'
            );
        }
    };

    const playback = playbackControllerRef.current;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>TextBridge</Text>
                <View style={styles.headerRight}>
                    <Text style={styles.connection}>
                        {connected ? '● Verbonden' : '○ Niet verbonden'}
                    </Text>
                    <TouchableOpacity
                        style={[styles.syncButton, !connected && styles.syncButtonDisabled]}
                        onPress={() => setSyncVisible(true)}
                    >
                        <Text style={styles.syncButtonText}>↻ Sync</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <Text style={styles.heading}>Muziekbibliotheek</Text>

            <SongList
                songs={songs}
                currentSong={currentSong}
                downloadedIds={downloadedIds}
                connected={connected}
                onSelect={playSong}
                formatTime={formatTime}
            />

            <Player
                currentSong={currentSong}
                playing={status.playing}
                currentTime={status.currentTime}
                duration={status.duration}
                isSeeking={isSeeking}
                seekValue={seekValue}
                onToggle={() => playbackControllerRef.current?.toggle(statusRef.current.playing)}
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
        </View>
    );
}
