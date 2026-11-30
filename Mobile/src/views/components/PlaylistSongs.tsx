
import React from 'react';
import {
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

import type { Playlist } from '../../models/Playlist';
import type { Song } from '../../models/Song';

interface PlaylistSongsProps {
    playlist: Playlist;
    songs: Song[];
    onPlaySong: (song: Song) => void;
    onRemoveSong: (song: Song) => void;
}

export default function PlaylistSongs({
    playlist,
    songs,
    onPlaySong,
    onRemoveSong
}: PlaylistSongsProps) {
    return (
        <View>
            <Text style={{
                color: '#ffffff',
                fontSize: 20,
                fontWeight: 'bold',
                padding: 12
            }}>
                {playlist.name}
            </Text>

            <ScrollView>
                {songs.map(song => (
                    <View
                        key={song.id}
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            padding: 12,
                            borderBottomWidth: 1,
                            borderBottomColor: '#444444'
                        }}
                    >
                        <TouchableOpacity
                            onPress={() => onPlaySong(song)}
                            style={{ flex: 1 }}
                        >
                            <Text style={{ color: '#ffffff' }}>
                                {song.title}
                            </Text>

                            <Text style={{ color: '#888888' }}>
                                {song.artist}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => onRemoveSong(song)}
                        >
                            <Text style={{ color: '#cc6666' }}>
                                Verwijderen
                            </Text>
                        </TouchableOpacity>
                    </View>
                ))}
            </ScrollView>
        </View>
    );
}
