import React from 'react';
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    Text,
    View
} from 'react-native';
import { Song } from '../../models/Song';
import SongItem from './SongItem';
import styles from '../../styles/styles';

interface Props {
    songs: Song[];
    currentSong: Song | null;
    downloadedIds: number[];
    connected: boolean;
    refreshing: boolean;
    onRefresh: () => void;
    onSelect: (song: Song) => void;
    formatTime: (seconds: number) => string;
}

export default function SongList(props: Props) {
    const {
        songs,
        currentSong,
        downloadedIds,
        connected,
        refreshing,
        onRefresh,
        onSelect,
        formatTime
    } = props;

    return (
        <FlatList
            data={songs}
            keyExtractor={song => String(song.id)}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    tintColor="#ffffff"
                    colors={['#ffffff']}
                    progressBackgroundColor="#292929"
                />
            }
            ListEmptyComponent={
                <View style={styles.emptyContainer}>
                    {!refreshing && <ActivityIndicator color="white" />}
                    <Text style={styles.empty}>
                        {connected
                            ? 'Muziekbibliotheek laden...'
                            : 'Verbinding met pc maken...'}
                    </Text>
                </View>
            }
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
