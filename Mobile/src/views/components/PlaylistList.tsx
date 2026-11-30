
import React from 'react';
import {
    ScrollView,
    Text,
    TouchableOpacity,
    View,
    Image
} from 'react-native';

import type { Playlist } from '../../models/Playlist';

interface PlaylistListProps {
    playlists: Playlist[];
    onOpenPlaylist: (playlist: Playlist) => void;
    onDeletePlaylist: (playlist: Playlist) => void;
}

export default function PlaylistList({
    playlists,
    onOpenPlaylist,
    onDeletePlaylist
}: PlaylistListProps) {
    if (playlists.length === 0) {
        return (
            <View style={{ padding: 16 }}>
                <Text style={{ color: '#ffffff' }}>
                    Je hebt nog geen playlists.
                </Text>
            </View>
        );
    }

    return (
        <ScrollView>
            {playlists.map(playlist => (
                <View
                    key={playlist.id}
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: 12,
                        borderBottomWidth: 1,
                        borderBottomColor: '#444444'
                    }}
                >
                    <TouchableOpacity
                        onPress={() => onOpenPlaylist(playlist)}
                        style={{
                            flex: 1,
                            flexDirection: 'row',
                            alignItems: 'center'
                        }}
                    >
                        {playlist.coverUrl ? (
                            <Image
                                source={{ uri: playlist.coverUrl }}
                                style={{
                                    width: 58,
                                    height: 58,
                                    borderRadius: 6,
                                    marginRight: 12,
                                    backgroundColor: '#333333'
                                }}
                            />
                        ) : (
                            <View
                                style={{
                                    width: 58,
                                    height: 58,
                                    borderRadius: 6,
                                    marginRight: 12,
                                    backgroundColor: '#333333',
                                    justifyContent: 'center',
                                    alignItems: 'center'
                                }}
                            >
                                <Text style={{ color: '#888888' }}>
                                    ♪
                                </Text>
                            </View>
                        )}

                        <View style={{ flex: 1 }}>
                            <Text style={{ color: '#ffffff' }}>
                                {playlist.name}
                            </Text>

                            <Text style={{ color: '#888888' }}>
                                {playlist.songCount} nummers
                            </Text>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => onDeletePlaylist(playlist)}
                    >
                        <Text style={{ color: '#cc6666' }}>
                            Verwijderen
                        </Text>
                    </TouchableOpacity>
                </View>
            ))}
        </ScrollView>
    );
}