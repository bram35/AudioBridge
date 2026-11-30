export interface Song {
    id: number;
    title: string;
    artist: string;
    album: string;
    duration: number;
    format: string | null;
    fileSize: number;
    coverUrl: string | null;
    localPath: string | null;
}

export interface RemoteSong {
    id: number;
    title?: string;
    artist?: string;
    album?: string;
    duration?: number;
    format?: string | null;
    fileSize?: number;
    coverUrl?: string | null;
}

export interface DatabaseSong {
    id: number;
    title: string;
    artist: string | null;
    album: string | null;
    duration: number | null;
    format: string | null;
    file_size: number | null;
    cover_url: string | null;
    local_path: string | null;
}
