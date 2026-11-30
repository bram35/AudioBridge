import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { Song } from '../../models/Song';
import styles from '../../styles/styles';

interface Props {
    song: Song;
    active: boolean;
    downloaded: boolean;
    onPress: () => void;
    formatTime: (seconds: number) => string;
}

export default function SongItem({ song, active, downloaded, onPress, formatTime }: Props) {
    return (
        <TouchableOpacity
            style={[styles.song, active && styles.active]}
            onPress={onPress}
        >
            {song.coverUrl ? (
                <Image source={{ uri: song.coverUrl }} style={styles.coverSmall} />
            ) : (
                <View style={styles.coverPlaceholder}>
                    <Text style={styles.musicIcon}>♪</Text>
                </View>
            )}

            <View style={styles.songInfo}>
                <Text style={styles.songTitle} numberOfLines={1}>{song.title}</Text>
                <Text style={styles.artist} numberOfLines={1}>{song.artist}</Text>
            </View>

            {downloaded && <Text style={styles.downloadedIcon}>✓</Text>}
            <Text style={styles.duration}>{formatTime(song.duration)}</Text>
        </TouchableOpacity>
    );
}
