
import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    Image,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    Modal,
    ScrollView,
    Alert
} from 'react-native';
import Slider from '@react-native-community/slider';
import {
    useAudioPlayer,
    useAudioPlayerStatus
} from 'expo-audio';
import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';

interface Song {
    id: number;
    title: string;
    artist: string;
    album: string;
    duration: number;
    format: string | null;
    fileSize: number;
    coverUrl: string | null;
    localPath: string | null;
}

interface DatabaseSong {
    id: number;
    title: string;
    artist: string;
    album: string;
    duration: number;
    format: string | null;
    file_size: number;
    cover_url: string | null;
    local_path: string | null;
}

const PC_IP = '192.168.81.219';
const WS_PORT = 3001;
const HTTP_PORT = 3002;

const MUSIC_DIRECTORY = `${FileSystem.documentDirectory}music/`;

export default function App() {
    const [connected, setConnected] = useState(false);
    const [songs, setSongs] = useState<Song[]>([]);
    const [currentSong, setCurrentSong] = useState<Song | null>(null);
    const [isSeeking, setIsSeeking] = useState(false);
    const [seekValue, setSeekValue] = useState(0);

    const [syncVisible, setSyncVisible] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState('');
    const [downloadedIds, setDownloadedIds] = useState<number[]>([]);

    const socket = useRef<WebSocket | null>(null);
    const songsRef = useRef<Song[]>([]);
    const currentSongRef = useRef<Song | null>(null);
    const database = useRef<any>(null);

    const player = useAudioPlayer(null);
    const status = useAudioPlayerStatus(player);

    function updateSongs(updatedSongs: Song[]) {
        songsRef.current = updatedSongs;
        setSongs(updatedSongs);
    }

    async function initializeDatabase() {
        try {
            const db = await SQLite.openDatabaseAsync('textbridge.db');
            database.current = db;

            await db.execAsync(`
                CREATE TABLE IF NOT EXISTS songs (
                    id INTEGER PRIMARY KEY NOT NULL,
                    title TEXT NOT NULL,
                    artist TEXT,
                    album TEXT,
                    duration REAL,
                    format TEXT,
                    file_size INTEGER DEFAULT 0,
                    cover_url TEXT,
                    local_path TEXT
                );
            `);

            const savedSongs = await db.getAllAsync<DatabaseSong>(
                'SELECT * FROM songs ORDER BY title COLLATE NOCASE'
            );

            const loadedSongs: Song[] = [];
            const downloaded: number[] = [];

            for (const saved of savedSongs) {
                let localPath = saved.local_path;

                if (localPath) {
                    const info = await FileSystem.getInfoAsync(localPath);

                    if (info.exists) {
                        downloaded.push(saved.id);
                    } else {
                        localPath = null;

                        await db.runAsync(
                            'UPDATE songs SET local_path = NULL WHERE id = ?',
                            [saved.id]
                        );
                    }
                }

                loadedSongs.push({
                    id: saved.id,
                    title: saved.title,
                    artist: saved.artist || '',
                    album: saved.album || '',
                    duration: saved.duration || 0,
                    format: saved.format,
                    fileSize: saved.file_size || 0,
                    coverUrl: saved.cover_url,
                    localPath
                });
            }

            updateSongs(loadedSongs);
            setDownloadedIds(downloaded);
        } catch (error) {
            console.error('Databasefout:', error);
            Alert.alert('Fout', 'De lokale muziekbibliotheek kon niet worden geladen.');
        }
    }

    async function saveSong(song: Song) {
        if (!database.current) return;

        await database.current.runAsync(
            `INSERT INTO songs (
                id,
                title,
                artist,
                album,
                duration,
                format,
                file_size,
                cover_url,
                local_path
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                title = excluded.title,
                artist = excluded.artist,
                album = excluded.album,
                duration = excluded.duration,
                format = excluded.format,
                file_size = excluded.file_size,
                cover_url = excluded.cover_url,
                local_path = COALESCE(songs.local_path, excluded.local_path)`,
            [
                song.id,
                song.title,
                song.artist,
                song.album,
                song.duration,
                song.format,
                song.fileSize,
                song.coverUrl,
                song.localPath
            ]
        );
    }

    async function handleLibrary(remoteSongs: any[]) {
        const existingSongs = new Map(
            songsRef.current.map(song => [song.id, song])
        );

        const mergedSongs: Song[] = [];

        for (const remote of remoteSongs) {
            const existing = existingSongs.get(remote.id);

            let localPath = existing?.localPath || null;

            if (localPath) {
                const info = await FileSystem.getInfoAsync(localPath);

                if (!info.exists) {
                    localPath = null;
                }
            }

            const song: Song = {
                id: remote.id,
                title: remote.title || 'Onbekend nummer',
                artist: remote.artist || '',
                album: remote.album || '',
                duration: remote.duration || 0,
                format: remote.format || null,
                fileSize: remote.fileSize || 0,
                coverUrl: remote.coverUrl || null,
                localPath
            };

            mergedSongs.push(song);
            await saveSong(song);
        }

        updateSongs(mergedSongs);

        setDownloadedIds(
            mergedSongs
                .filter(song => song.localPath !== null)
                .map(song => song.id)
        );
    }

    function sendCommand(
        command: string,
        songId?: number,
        currentTime?: number
    ) {
        if (socket.current?.readyState !== WebSocket.OPEN) {
            return;
        }

        socket.current.send(JSON.stringify({
            type: 'playback-command',
            command,
            songId,
            currentTime: currentTime ?? status.currentTime
        }));
    }

    function playSong(song: Song, synchronize = true) {
        currentSongRef.current = song;
        setCurrentSong(song);

        const source = song.localPath ||
            `http://${PC_IP}:${HTTP_PORT}/music/${song.id}`;

        if (!song.localPath && !connected) {
            Alert.alert(
                'Niet beschikbaar',
                'Dit nummer is niet gedownload en je telefoon heeft geen verbinding met de pc.'
            );
            return;
        }

        player.replace({ uri: source });
        player.play();

        if (synchronize) {
            sendCommand('select', song.id, 0);
        }
    }

    function togglePlayback() {
        if (!currentSongRef.current) {
            if (songsRef.current.length > 0) {
                playSong(songsRef.current[0]);
            }

            return;
        }

        if (status.playing) {
            player.pause();
            sendCommand('pause');
        } else {
            player.play();
            sendCommand('play', currentSongRef.current.id);
        }
    }

    function playNext(synchronize = true) {
        const library = songsRef.current;

        if (library.length === 0) return;

        const index = library.findIndex(
            song => song.id === currentSongRef.current?.id
        );

        const next = library[(index + 1) % library.length];

        playSong(next, synchronize);
    }

    function playPrevious(synchronize = true) {
        const library = songsRef.current;

        if (library.length === 0) return;

        const index = library.findIndex(
            song => song.id === currentSongRef.current?.id
        );

        const previous =
            library[(index - 1 + library.length) % library.length];

        playSong(previous, synchronize);
    }

    function handleRemoteCommand(data: any) {
        const library = songsRef.current;

        if (data.command === 'select') {
            const song = library.find(
                item => item.id === data.songId
            );

            if (song) {
                playSong(song, false);
            }
        }

        if (data.command === 'play') {
            if (
                data.songId &&
                data.songId !== currentSongRef.current?.id
            ) {
                const song = library.find(
                    item => item.id === data.songId
                );

                if (song) {
                    playSong(song, false);
                }
            } else {
                player.play();
            }
        }

        if (data.command === 'pause') {
            player.pause();
        }

        if (data.command === 'next') {
            playNext(false);
        }

        if (data.command === 'previous') {
            playPrevious(false);
        }

        if (data.command === 'seek') {
            player.seekTo(data.currentTime);
        }
    }

    function formatTime(seconds: number) {
        if (!Number.isFinite(seconds)) return '0:00';

        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);

        return `${minutes}:${String(remaining).padStart(2, '0')}`;
    }

    function formatBytes(bytes: number) {
        if (!bytes || bytes <= 0) return 'Onbekend';

        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} KB`;
        }

        if (bytes < 1024 * 1024 * 1024) {
            return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        }

        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }

    const songsToDownload = songs.filter(
        song => !downloadedIds.includes(song.id)
    );

    const totalDownloadSize = songsToDownload.reduce(
        (total, song) => total + song.fileSize,
        0
    );

    async function startSync() {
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
                {
                    text: 'Annuleren',
                    style: 'cancel'
                },
                {
                    text: 'Downloaden',
                    onPress: () => {
                        void downloadSongs();
                    }
                }
            ]
        );
    }

    async function downloadSongs() {
        if (!database.current) {
            Alert.alert('Fout', 'De lokale database is nog niet klaar.');
            return;
        }

        setIsDownloading(true);

        try {
            await FileSystem.makeDirectoryAsync(
                MUSIC_DIRECTORY,
                { intermediates: true }
            ).catch(() => {});

            const pending = songsRef.current.filter(
                song => !downloadedIds.includes(song.id)
            );

            let completed = 0;

            for (const song of pending) {
                if (!connected) {
                    throw new Error('De verbinding met de pc is verbroken.');
                }

                completed++;

                setDownloadProgress(
                    `Downloaden ${completed} van ${pending.length}: ${song.title}`
                );

                const extension = (song.format || 'mp3')
                    .replace(/^\./, '')
                    .toLowerCase()
                    .replace(/[^a-z0-9]/g, '') || 'mp3';

                const destination = `${MUSIC_DIRECTORY}${song.id}.${extension}`;

                const existingFile = await FileSystem.getInfoAsync(destination);

                let localPath = destination;

                if (!existingFile.exists) {
                    const download = FileSystem.createDownloadResumable(
                        `http://${PC_IP}:${HTTP_PORT}/music/${song.id}`,
                        destination,
                        {},
                        progress => {
                            const percentage = progress.totalBytesExpectedToWrite > 0
                                ? Math.round(
                                    progress.totalBytesWritten /
                                    progress.totalBytesExpectedToWrite * 100
                                )
                                : 0;

                            setDownloadProgress(
                                `Downloaden ${completed} van ${pending.length}: ${song.title} (${percentage}%)`
                            );
                        }
                    );

                    const result = await download.downloadAsync();

                    if (!result?.uri) {
                        throw new Error(`Download mislukt: ${song.title}`);
                    }

                    localPath = result.uri;
                }

                const updatedSong: Song = {
                    ...song,
                    localPath
                };

                await saveSong(updatedSong);

                const updatedSongs = songsRef.current.map(item =>
                    item.id === song.id ? updatedSong : item
                );

                updateSongs(updatedSongs);

                setDownloadedIds(previous => [
                    ...previous,
                    song.id
                ]);
            }

            setDownloadProgress('');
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
    }

    function seekTo(value: number) {
        setSeekValue(value);
        setIsSeeking(false);

        player.seekTo(value);
        sendCommand('seek', currentSongRef.current?.id, value);
    }

    useEffect(() => {
        void initializeDatabase();

        return () => {
            if (database.current) {
                void database.current.closeAsync();
            }
        };
    }, []);

    useEffect(() => {
        let ws: WebSocket;

        const connect = () => {
            ws = new WebSocket(`ws://${PC_IP}:${WS_PORT}`);

            socket.current = ws;

            ws.onopen = () => {
                setConnected(true);
            };

            ws.onclose = () => {
                setConnected(false);
            };

            ws.onerror = () => {
                setConnected(false);
            };

            ws.onmessage = event => {
                try {
                    const data = JSON.parse(event.data);

                    if (data.type === 'library') {
                        void handleLibrary(data.songs);
                    }

                    if (data.type === 'playback-command') {
                        handleRemoteCommand(data);
                    }

                    if (data.type === 'playback-state') {
                        const state = data.state;

                        if (state.songId !== null) {
                            const song = songsRef.current.find(
                                item => item.id === state.songId
                            );

                            if (
                                song &&
                                song.id !== currentSongRef.current?.id
                            ) {
                                playSong(song, false);
                            }
                        }

                        if (state.isPlaying) {
                            player.play();
                        } else {
                            player.pause();
                        }
                    }
                } catch (error) {
                    console.error('WebSocket-fout:', error);
                }
            };
        };

        connect();

        return () => {
            if (ws) {
                ws.close();
            }

            socket.current = null;
        };
    }, []);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>TextBridge</Text>

                <View style={styles.headerRight}>
                    <Text style={styles.connection}>
                        {connected ? '● Verbonden' : '○ Niet verbonden'}
                    </Text>

                    <TouchableOpacity
                        style={[
                            styles.syncButton,
                            !connected && styles.syncButtonDisabled
                        ]}
                        onPress={() => setSyncVisible(true)}
                    >
                        <Text style={styles.syncButtonText}>↻ Sync</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <Text style={styles.heading}>Muziekbibliotheek</Text>

            {songs.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <ActivityIndicator color="white" />

                    <Text style={styles.empty}>
                        {connected
                            ? 'Muziekbibliotheek laden...'
                            : 'Verbinding met pc maken...'}
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={songs}
                    keyExtractor={song => String(song.id)}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={[
                                styles.song,
                                currentSong?.id === item.id && styles.active
                            ]}
                            onPress={() => playSong(item)}
                        >
                            {item.coverUrl ? (
                                <Image
                                    source={{ uri: item.coverUrl }}
                                    style={styles.coverSmall}
                                />
                            ) : (
                                <View style={styles.coverPlaceholder}>
                                    <Text style={styles.musicIcon}>♪</Text>
                                </View>
                            )}

                            <View style={styles.songInfo}>
                                <Text style={styles.songTitle} numberOfLines={1}>
                                    {item.title}
                                </Text>

                                <Text style={styles.artist} numberOfLines={1}>
                                    {item.artist}
                                </Text>
                            </View>

                            {downloadedIds.includes(item.id) && (
                                <Text style={styles.downloadedIcon}>✓</Text>
                            )}

                            <Text style={styles.duration}>
                                {formatTime(item.duration)}
                            </Text>
                        </TouchableOpacity>
                    )}
                />
            )}

            <View style={styles.player}>
                {currentSong?.coverUrl ? (
                    <Image
                        source={{ uri: currentSong.coverUrl }}
                        style={styles.coverLarge}
                    />
                ) : (
                    <View style={styles.coverLargePlaceholder}>
                        <Text style={styles.largeMusicIcon}>♪</Text>
                    </View>
                )}

                <Text style={styles.nowPlaying} numberOfLines={1}>
                    {currentSong?.title || 'Geen nummer geselecteerd'}
                </Text>

                <Text style={styles.artist}>
                    {currentSong?.artist || 'Selecteer een nummer'}
                </Text>

                <Slider
                    style={styles.slider}
                    minimumValue={0}
                    maximumValue={Math.max(status.duration || 1, 1)}
                    value={isSeeking ? seekValue : status.currentTime}
                    minimumTrackTintColor="#ffffff"
                    maximumTrackTintColor="#555555"
                    thumbTintColor="#ffffff"
                    onSlidingStart={() => {
                        setIsSeeking(true);
                        setSeekValue(status.currentTime);
                    }}
                    onValueChange={value => {
                        if (isSeeking) setSeekValue(value);
                    }}
                    onSlidingComplete={seekTo}
                />

                <View style={styles.timeContainer}>
                    <Text style={styles.time}>
                        {formatTime(isSeeking ? seekValue : status.currentTime)}
                    </Text>

                    <Text style={styles.time}>
                        {formatTime(status.duration)}
                    </Text>
                </View>

                <View style={styles.controls}>
                    <TouchableOpacity onPress={() => playPrevious()}>
                        <Text style={styles.control}>⏮</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.playButton}
                        onPress={togglePlayback}
                    >
                        <Text style={styles.playButtonText}>
                            {status.playing ? 'Ⅱ' : '▶'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => playNext()}>
                        <Text style={styles.control}>⏭</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <Modal
                visible={syncVisible}
                animationType="slide"
                transparent
                onRequestClose={() => {
                    if (!isDownloading) setSyncVisible(false);
                }}
            >
                <View style={styles.modalBackground}>
                    <View style={styles.modal}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                Muziek synchroniseren
                            </Text>

                            <TouchableOpacity
                                disabled={isDownloading}
                                onPress={() => setSyncVisible(false)}
                            >
                                <Text style={styles.closeButton}>✕</Text>
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.modalDescription}>
                            Selecteer de muzieknummers die je op je telefoon wilt opslaan.
                        </Text>

                        <View style={styles.totalContainer}>
                            <View>
                                <Text style={styles.totalLabel}>
                                    Nog te downloaden
                                </Text>

                                <Text style={styles.totalValue}>
                                    {songsToDownload.length} nummers
                                </Text>
                            </View>

                            <View>
                                <Text style={styles.totalLabel}>
                                    Geschatte grootte
                                </Text>

                                <Text style={styles.totalValue}>
                                    {formatBytes(totalDownloadSize)}
                                </Text>
                            </View>
                        </View>

                        <ScrollView style={styles.syncList}>
                            {songs.length === 0 ? (
                                <Text style={styles.empty}>
                                    Nog geen muzieknummers ontvangen van de pc.
                                </Text>
                            ) : (
                                songs.map(song => {
                                    const downloaded = downloadedIds.includes(song.id);

                                    return (
                                        <View
                                            key={song.id}
                                            style={styles.syncSong}
                                        >
                                            <View style={styles.syncSongInfo}>
                                                <Text
                                                    style={styles.syncSongTitle}
                                                    numberOfLines={1}
                                                >
                                                    {song.title}
                                                </Text>

                                                <Text
                                                    style={styles.syncSongArtist}
                                                    numberOfLines={1}
                                                >
                                                    {song.artist || 'Onbekende artiest'}
                                                </Text>
                                            </View>

                                            <View style={styles.syncSongRight}>
                                                <Text style={styles.syncSongSize}>
                                                    {formatBytes(song.fileSize)}
                                                </Text>

                                                <Text
                                                    style={[
                                                        styles.syncSongStatus,
                                                        downloaded && styles.downloadedText
                                                    ]}
                                                >
                                                    {downloaded ? '✓ Gedownload' : 'Nieuw'}
                                                </Text>
                                            </View>
                                        </View>
                                    );
                                })
                            )}
                        </ScrollView>

                        {isDownloading && (
                            <View style={styles.progressContainer}>
                                <ActivityIndicator color="white" />

                                <Text style={styles.progressText}>
                                    {downloadProgress}
                                </Text>
                            </View>
                        )}

                        <TouchableOpacity
                            style={[
                                styles.confirmButton,
                                (isDownloading || !connected ||
                                    songsToDownload.length === 0) &&
                                    styles.confirmButtonDisabled
                            ]}
                            disabled={
                                isDownloading ||
                                !connected ||
                                songsToDownload.length === 0
                            }
                            onPress={() => void startSync()}
                        >
                            <Text style={styles.confirmButtonText}>
                                {isDownloading
                                    ? 'Bezig met downloaden...'
                                    : !connected
                                        ? 'Niet verbonden met pc'
                                        : songsToDownload.length === 0
                                            ? 'Alles is gesynchroniseerd'
                                            : 'Bevestigen en downloaden'}
                            </Text>
                        </TouchableOpacity>

                        {!connected && (
                            <Text style={styles.offlineMessage}>
                                Verbind met je pc om nieuwe muziek te downloaden.
                            </Text>
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#181818',
        paddingHorizontal: 20,
        paddingTop: 60
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    headerRight: {
        alignItems: 'flex-end',
        gap: 8
    },
    title: {
        color: 'white',
        fontSize: 28,
        fontWeight: 'bold'
    },
    connection: {
        color: '#75d695',
        fontSize: 12
    },
    syncButton: {
        backgroundColor: '#444444',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 7
    },
    syncButtonDisabled: {
        opacity: 0.6
    },
    syncButtonText: {
        color: 'white',
        fontWeight: 'bold'
    },
    heading: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 25,
        marginBottom: 15
    },
    song: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#292929',
        padding: 10,
        borderRadius: 8,
        marginBottom: 8
    },
    active: {
        backgroundColor: '#444444'
    },
    coverSmall: {
        width: 48,
        height: 48,
        borderRadius: 5
    },
    coverPlaceholder: {
        width: 48,
        height: 48,
        borderRadius: 5,
        backgroundColor: '#444444',
        alignItems: 'center',
        justifyContent: 'center'
    },
    musicIcon: {
        color: '#aaaaaa',
        fontSize: 25
    },
    songInfo: {
        flex: 1,
        marginLeft: 12
    },
    songTitle: {
        color: 'white',
        fontWeight: 'bold'
    },
    artist: {
        color: '#999999',
        marginTop: 4
    },
    duration: {
        color: '#999999',
        fontSize: 12
    },
    downloadedIcon: {
        color: '#75d695',
        marginRight: 8,
        fontWeight: 'bold'
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 40
    },
    empty: {
        color: '#888888',
        marginTop: 12
    },
    player: {
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#444444',
        paddingTop: 15,
        paddingBottom: 25
    },
    coverLarge: {
        width: 110,
        height: 110,
        borderRadius: 8,
        marginBottom: 12
    },
    coverLargePlaceholder: {
        width: 110,
        height: 110,
        borderRadius: 8,
        backgroundColor: '#292929',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12
    },
    largeMusicIcon: {
        color: '#777777',
        fontSize: 50
    },
    nowPlaying: {
        color: 'white',
        fontSize: 17,
        fontWeight: 'bold'
    },
    slider: {
        width: '100%',
        height: 35,
        marginTop: 12
    },
    timeContainer: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    time: {
        color: '#999999',
        fontSize: 12
    },
    controls: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 35,
        marginTop: 12
    },
    control: {
        color: 'white',
        fontSize: 27
    },
    playButton: {
        width: 55,
        height: 55,
        backgroundColor: 'white',
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center'
    },
    playButtonText: {
        color: '#181818',
        fontSize: 24
    },
    modalBackground: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.75)',
        justifyContent: 'center',
        padding: 18
    },
    modal: {
        backgroundColor: '#202020',
        borderRadius: 14,
        padding: 18,
        maxHeight: '85%'
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    modalTitle: {
        color: 'white',
        fontSize: 21,
        fontWeight: 'bold'
    },
    closeButton: {
        color: '#aaaaaa',
        fontSize: 22,
        padding: 5
    },
    modalDescription: {
        color: '#aaaaaa',
        fontSize: 13,
        marginTop: 10,
        marginBottom: 15
    },
    totalContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#303030',
        padding: 13,
        borderRadius: 8,
        marginBottom: 12
    },
    totalLabel: {
        color: '#aaaaaa',
        fontSize: 11
    },
    totalValue: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
        marginTop: 4
    },
    syncList: {
        flexGrow: 0,
        maxHeight: 350
    },
    syncSong: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#383838'
    },
    syncSongInfo: {
        flex: 1,
        marginRight: 10
    },
    syncSongTitle: {
        color: 'white',
        fontWeight: 'bold'
    },
    syncSongArtist: {
        color: '#999999',
        fontSize: 12,
        marginTop: 4
    },
    syncSongRight: {
        alignItems: 'flex-end'
    },
    syncSongSize: {
        color: '#cccccc',
        fontSize: 12
    },
    syncSongStatus: {
        color: '#aaaaaa',
        fontSize: 11,
        marginTop: 4
    },
    downloadedText: {
        color: '#75d695'
    },
    confirmButton: {
        backgroundColor: 'white',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 15
    },
    confirmButtonDisabled: {
        opacity: 0.4
    },
    confirmButtonText: {
        color: '#181818',
        fontWeight: 'bold'
    },
    progressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 15
    },
    progressText: {
        color: '#cccccc',
        flex: 1,
        fontSize: 12
    },
    offlineMessage: {
        color: '#999999',
        textAlign: 'center',
        fontSize: 11,
        marginTop: 10
    }
});