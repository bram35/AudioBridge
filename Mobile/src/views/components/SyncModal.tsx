import React from 'react';
import {
    ActivityIndicator, Modal, ScrollView, Text,
    TouchableOpacity, View
} from 'react-native';
import { Song } from '../../models/Song';
import styles from '../../styles/styles';

interface Props {
    visible: boolean;
    songs: Song[];
    downloadedIds: number[];
    connected: boolean;
    isDownloading: boolean;
    downloadProgress: string;
    totalDownloadSize: number;
    onClose: () => void;
    onConfirm: () => void;
    formatBytes: (bytes: number) => string;
}

export default function SyncModal(props: Props) {
    const {
        visible, songs, downloadedIds, connected, isDownloading,
        downloadProgress, totalDownloadSize, onClose, onConfirm, formatBytes
    } = props;

    const songsToDownload = songs.filter(song => !downloadedIds.includes(song.id));

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent
            onRequestClose={() => {
                if (!isDownloading) onClose();
            }}
        >
            <View style={styles.modalBackground}>
                <View style={styles.modal}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Muziek synchroniseren</Text>
                        <TouchableOpacity disabled={isDownloading} onPress={onClose}>
                            <Text style={styles.closeButton}>✕</Text>
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.modalDescription}>
                        Selecteer de muzieknummers die je op je telefoon wilt opslaan.
                    </Text>

                    <View style={styles.totalContainer}>
                        <View>
                            <Text style={styles.totalLabel}>Nog te downloaden</Text>
                            <Text style={styles.totalValue}>{songsToDownload.length} nummers</Text>
                        </View>
                        <View>
                            <Text style={styles.totalLabel}>Geschatte grootte</Text>
                            <Text style={styles.totalValue}>{formatBytes(totalDownloadSize)}</Text>
                        </View>
                    </View>

                    <ScrollView style={styles.syncList}>
                        {songs.length === 0 ? (
                            <Text style={styles.empty}>Nog geen muzieknummers ontvangen van de pc.</Text>
                        ) : songs.map(song => {
                            const downloaded = downloadedIds.includes(song.id);

                            return (
                                <View key={song.id} style={styles.syncSong}>
                                    <View style={styles.syncSongInfo}>
                                        <Text style={styles.syncSongTitle} numberOfLines={1}>{song.title}</Text>
                                        <Text style={styles.syncSongArtist} numberOfLines={1}>
                                            {song.artist || 'Onbekende artiest'}
                                        </Text>
                                    </View>
                                    <View style={styles.syncSongRight}>
                                        <Text style={styles.syncSongSize}>{formatBytes(song.fileSize)}</Text>
                                        <Text style={[
                                            styles.syncSongStatus,
                                            downloaded && styles.downloadedText
                                        ]}>
                                            {downloaded ? '✓ Gedownload' : 'Nieuw'}
                                        </Text>
                                    </View>
                                </View>
                            );
                        })}
                    </ScrollView>

                    {isDownloading && (
                        <View style={styles.progressContainer}>
                            <ActivityIndicator color="white" />
                            <Text style={styles.progressText}>{downloadProgress}</Text>
                        </View>
                    )}

                    <TouchableOpacity
                        style={[
                            styles.confirmButton,
                            (isDownloading || !connected || songsToDownload.length === 0) &&
                                styles.confirmButtonDisabled
                        ]}
                        disabled={isDownloading || !connected || songsToDownload.length === 0}
                        onPress={onConfirm}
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
    );
}
