import React from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { Song } from '../../models/Song';
import SongItem from './SongItem';
import styles from '../../styles/styles';

interface Props {
    songs: Song[];
    currentSong: Song | null;
    downloadedIds: number[];
    connected: boolean;
    onSelect: (song: Song) => void;
    formatTime: (seconds: number) => string;
}

export default function SongList(props: Props) {
    const { songs, currentSong, downloadedIds, connected, onSelect, formatTime } = props;

    if (songs.length === 0) {
        return (
            <View style={styles.emptyContainer}>
                <ActivityIndicator color="white" />
                <Text style={styles.empty}>
                    {connected ? 'Muziekbibliotheek laden...' : 'Verbinding met pc maken...'}
                </Text>
            </View>
        );
    }

    return (
        <FlatList
            data={songs}
            keyExtractor={song => String(song.id)}
            renderItem={({ item }) => (
                <SongItem
                    song={item}
                    active={currentSong?.id === item.id}
                    downloaded={downloadedIds.includes(item.id)}
                    onPress={() => onSelect(item)}
                    formatTime={formatTime}
                />
            )}
        />
    );
}
