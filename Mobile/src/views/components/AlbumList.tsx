
import React from 'react';
import {
    Image,
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

import type { Album } from '../../models/Album';

interface AlbumListProps {
    albums: Album[];
    onOpenAlbum: (album: Album) => void;
}

export default function AlbumList({
    albums,
    onOpenAlbum
}: AlbumListProps) {
    if (albums.length === 0) {
        return (
            <View>
                <Text>Geen albums gevonden.</Text>
            </View>
        );
    }

    return (
        <ScrollView>
            {albums.map(album => (
                <TouchableOpacity
                    key={`${album.album}-${album.artist}`}
                    onPress={() => onOpenAlbum(album)}
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: 12,
                        borderBottomWidth: 1,
                        borderBottomColor: '#444444'
                    }}
                >
                    {album.coverUrl ? (
                        <Image
                            source={{ uri: album.coverUrl }}
                            style={{
                                width: 56,
                                height: 56,
                                borderRadius: 4,
                                marginRight: 12
                            }}
                        />
                    ) : (
                        <View
                            style={{
                                width: 56,
                                height: 56,
                                backgroundColor: '#333333',
                                marginRight: 12,
                                justifyContent: 'center',
                                alignItems: 'center'
                            }}
                        >
                            <Text style={{ color: '#888888' }}>♪</Text>
                        </View>
                    )}

                    <View style={{ flex: 1 }}>
                        <Text style={{ color: '#ffffff' }}>
                            {album.album}
                        </Text>

                        <Text style={{ color: '#aaaaaa' }}>
                            {album.artist}
                        </Text>

                        <Text style={{ color: '#888888' }}>
                            {album.songCount} nummers
                        </Text>
                    </View>
                </TouchableOpacity>
            ))}
        </ScrollView>
    );
}