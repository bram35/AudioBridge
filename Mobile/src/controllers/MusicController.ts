
import MusicModel from '../models/MusicModel';
import type { RemoteSong, Song } from '../models/Song';

export default class MusicController {
    constructor(private model: MusicModel) {}

    loadLocalSongs(): Promise<Song[]> {
        return this.model.getLocalSongs();
    }

    receiveLibrary(
        remoteSongs: RemoteSong[],
        currentSongs: Song[]
    ): Promise<Song[]> {
        return this.model.mergeRemoteSongs(remoteSongs, currentSongs);
    }

    saveSong(song: Song): Promise<void> {
        return this.model.saveSong(song);
    }

    async updateSong(updatedSong: Song): Promise<Song[]> {
        const songs = await this.model.getLocalSongs();

        const updatedSongs = songs.map(song =>
            song.id === updatedSong.id ? updatedSong : song
        );

        await this.model.saveSong(updatedSong);

        return updatedSongs;
    }
}
