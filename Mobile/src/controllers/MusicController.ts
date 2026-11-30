import MusicModel from '../models/MusicModel';
import { RemoteSong, Song } from '../models/Song';

export default class MusicController {
    constructor(private model: MusicModel) {}

    loadLocalSongs(): Promise<Song[]> {
        return this.model.getLocalSongs();
    }

    receiveLibrary(remoteSongs: RemoteSong[], currentSongs: Song[]): Promise<Song[]> {
        return this.model.mergeRemoteSongs(remoteSongs, currentSongs);
    }

    saveSong(song: Song): Promise<void> {
        return this.model.saveSong(song);
    }
}
