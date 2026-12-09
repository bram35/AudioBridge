
import React from 'react';
import {
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

import type { Album } from '../../models/Album';
import type { Song } from '../../models/Song';

interface AlbumSongsProps {
    album: Album;
    songs: Song[];
    onPlaySong: (song: Song) => void;
}

export default function AlbumSongs({
    album,
    songs,
    onPlaySong
}: AlbumSongsProps) {
    return (
        <View>
            <Text style={{
                color: '#ffffff',
                fontSize: 20,
                fontWeight: 'bold',
                paddingHorizontal: 12,
                paddingTop: 12
            }}>
                {album.album}
            </Text>

            <Text style={{
                color: '#aaaaaa',
                paddingHorizontal: 12,
                paddingBottom: 8
            }}>
                {album.artist}
            </Text>

            <ScrollView>
                {songs.map((song, index) => (
                    <TouchableOpacity
                        key={`${song.id}-${index}`}
                        onPress={() => onPlaySong(song)}
                        style={{
                            padding: 12,
                            borderBottomWidth: 1,
                            borderBottomColor: '#444444'
                        }}
                    >
                        <Text style={{ color: '#ffffff' }}>
                            {song.title}
                        </Text>

                        <Text style={{ color: '#888888' }}>
                            {song.artist}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </View>
    );
}