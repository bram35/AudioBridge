import type { Song } from './Song';

export interface Album {
    album: string;
    artist: string;
    songCount: number;
    firstSongId: number;
    coverUrl: string | null;
    songs: Song[];
}
