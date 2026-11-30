
import React from 'react';
import {
    Text,
    TouchableOpacity,
    View,
    ScrollView
} from 'react-native';
import { Song } from '../../models/Song';

interface QueueListProps {
    queue: Song[];
    currentSongIndex: number;
    onPlay: (song: Song) => void;
}

export default function QueueList({
    queue,
    currentSongIndex,
    onPlay
}: QueueListProps) {
    if (queue.length === 0) {
        return (
            <View>
                <Text>De wachtrij is leeg.</Text>
            </View>
        );
    }

    return (
        <ScrollView>
            {queue.map((song, index) => {
                const isCurrent = index === currentSongIndex;

                return (
                    <TouchableOpacity
                        key={`${song.id}-${index}`}
                        onPress={() => onPlay(song)}
                        style={{
                            padding: 12,
                            backgroundColor: isCurrent ? '#333333' : 'transparent',
                            borderBottomWidth: 1,
                            borderBottomColor: '#444444'
                        }}
                    >
                        <Text style={{ color: isCurrent ? '#ffffff' : '#cccccc' }}>
                            {isCurrent ? '▶ ' : ''}
                            {song.title}
                        </Text>

                        <Text style={{ color: '#888888' }}>
                            {song.artist}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
}
