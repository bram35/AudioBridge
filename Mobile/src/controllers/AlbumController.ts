
import AlbumModel from '../models/AlbumModel';
import type { Album } from '../models/Album';
import type { Song } from '../models/Song';

export default class AlbumController {
    private albums: Album[] = [];

    constructor(
        private model: AlbumModel,
        private getSongs: () => Song[],
        private onAlbumsChange: (albums: Album[]) => void,
        private onAlbumOpen: (album: Album, songs: Song[]) => void
    ) {}

    loadAlbums(): void {
        this.albums = this.model.getAlbums(this.getSongs());
        this.onAlbumsChange(this.albums);
    }

    openAlbum(album: Album): void {
        const songs = this.model.getAlbumSongs(album);
        this.onAlbumOpen(album, songs);
    }

    getAlbums(): Album[] {
        return this.albums;
    }
}