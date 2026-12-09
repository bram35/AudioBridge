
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
                        <Text style={styles.modalTitle}>Sync Music</Text>
                        <TouchableOpacity disabled={isDownloading} onPress={onClose}>
                            <Text style={styles.closeButton}>✕</Text>
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.modalDescription}>
                        Select the tracks you want to save on your phone.
                    </Text>

                    <View style={styles.totalContainer}>
                        <View>
                            <Text style={styles.totalLabel}>Remaining downloads</Text>
                            <Text style={styles.totalValue}>{songsToDownload.length} tracks</Text>
                        </View>
                        <View>
                            <Text style={styles.totalLabel}>Estimated size</Text>
                            <Text style={styles.totalValue}>{formatBytes(totalDownloadSize)}</Text>
                        </View>
                    </View>

                    <ScrollView style={styles.syncList}>
                        {songs.length === 0 ? (
                            <Text style={styles.empty}>No tracks received from the PC yet.</Text>
                        ) : songs.map(song => {
                            const downloaded = downloadedIds.includes(song.id);

                            return (
                                <View key={song.id} style={styles.syncSong}>
                                    <View style={styles.syncSongInfo}>
                                        <Text style={styles.syncSongTitle} numberOfLines={1}>{song.title}</Text>
                                        <Text style={styles.syncSongArtist} numberOfLines={1}>
                                            {song.artist || 'Unknown artist'}
                                        </Text>
                                    </View>
                                    <View style={styles.syncSongRight}>
                                        <Text style={styles.syncSongSize}>{formatBytes(song.fileSize)}</Text>
                                        <Text style={[
                                            styles.syncSongStatus,
                                            downloaded && styles.downloadedText
                                        ]}>
                                            {downloaded ? '✓ Downloaded' : 'New'}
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
                                ? 'Downloading...'
                                : !connected
                                    ? 'Not connected to PC'
                                    : songsToDownload.length === 0
                                        ? 'Everything is synced'
                                        : 'Confirm and download'}
                        </Text>
                    </TouchableOpacity>

                    {!connected && (
                        <Text style={styles.offlineMessage}>
                            Connect to your PC to download new music.
                        </Text>
                    )}
                </View>
            </View>
        </Modal>
    );
}