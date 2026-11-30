
import { StyleSheet } from 'react-native';

export default StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#181818'
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#303030'
    },

    headerRight: {
        alignItems: 'flex-end',
        gap: 9
    },

    title: {
        color: '#ffffff',
        fontSize: 26,
        fontWeight: 'bold'
    },

    headerSubtitle: {
        color: '#888888',
        fontSize: 12,
        marginTop: 2
    },

    connectionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6
    },

    connectionDot: {
        width: 7,
        height: 7,
        borderRadius: 5
    },

    connectionDotConnected: {
        backgroundColor: '#75d695'
    },

    connectionDotDisconnected: {
        backgroundColor: '#888888'
    },

    connection: {
        color: '#aaaaaa',
        fontSize: 11
    },

    syncButton: {
        backgroundColor: '#333333',
        paddingHorizontal: 13,
        paddingVertical: 7,
        borderRadius: 6
    },

    syncButtonDisabled: {
        opacity: 0.6
    },

    syncButtonText: {
        color: '#ffffff',
        fontWeight: 'bold',
        fontSize: 12
    },

    content: {
        flex: 1,
        paddingHorizontal: 16,
        paddingTop: 8
    },

    page: {
        flex: 1
    },

    pageHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 12,
        marginBottom: 14
    },

    heading: {
        color: '#ffffff',
        fontSize: 21,
        fontWeight: 'bold'
    },

    pageSubtitle: {
        color: '#888888',
        fontSize: 12,
        marginTop: 4
    },

    backButton: {
        paddingVertical: 10,
        paddingHorizontal: 2
    },

    backButtonText: {
        color: '#aaaaaa',
        fontSize: 15
    },

    createPlaylistContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 15
    },

    playlistInput: {
        flex: 1,
        color: '#ffffff',
        backgroundColor: '#252525',
        borderWidth: 1,
        borderColor: '#3a3a3a',
        paddingHorizontal: 13,
        paddingVertical: 11,
        borderRadius: 7
    },

    createPlaylistButton: {
        width: 43,
        height: 43,
        backgroundColor: '#eeeeee',
        borderRadius: 7,
        alignItems: 'center',
        justifyContent: 'center'
    },

    createPlaylistButtonText: {
        color: '#181818',
        fontSize: 25,
        fontWeight: 'bold'
    },

    detailContent: {
        paddingBottom: 20
    },

    sectionHeading: {
        color: '#ffffff',
        fontSize: 17,
        fontWeight: 'bold',
        marginTop: 25,
        marginBottom: 12
    },

    addSongRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#303030'
    },

    addSongInfo: {
        flex: 1
    },

    addSongTitle: {
        color: '#ffffff',
        fontWeight: 'bold'
    },

    addSongArtist: {
        color: '#888888',
        fontSize: 12,
        marginTop: 4
    },

    addSongIcon: {
        color: '#ffffff',
        fontSize: 23,
        paddingHorizontal: 8
    },

    playerContainer: {
        paddingHorizontal: 16,
        backgroundColor: '#202020',
        borderTopWidth: 1,
        borderTopColor: '#383838'
    },

    navigation: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        backgroundColor: '#202020',
        borderTopWidth: 1,
        borderTopColor: '#383838',
        paddingTop: 9
    },

    navigationItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3
    },

    navigationIcon: {
        color: '#777777',
        fontSize: 21
    },

    navigationLabel: {
        color: '#777777',
        fontSize: 10
    },

    navigationActive: {
        color: '#ffffff',
        fontWeight: 'bold'
    },

    song: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#292929',
        padding: 10,
        borderRadius: 8,
        marginBottom: 8
    },

    active: {
        backgroundColor: '#444444'
    },

    coverSmall: {
        width: 48,
        height: 48,
        borderRadius: 5
    },

    coverPlaceholder: {
        width: 48,
        height: 48,
        borderRadius: 5,
        backgroundColor: '#444444',
        alignItems: 'center',
        justifyContent: 'center'
    },

    musicIcon: {
        color: '#aaaaaa',
        fontSize: 25
    },

    songInfo: {
        flex: 1,
        marginLeft: 12
    },

    songTitle: {
        color: '#ffffff',
        fontWeight: 'bold'
    },

    artist: {
        color: '#999999',
        marginTop: 4
    },

    duration: {
        color: '#999999',
        fontSize: 12
    },

    downloadedIcon: {
        color: '#75d695',
        marginRight: 8,
        fontWeight: 'bold'
    },

    emptyContainer: {
        alignItems: 'center',
        marginTop: 40
    },

    empty: {
        color: '#888888',
        marginTop: 12
    },

    // Compacte mediaspeler

    playerCollapsed: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 68,
        paddingVertical: 8,
        gap: 8
    },

    collapsedSongInfo: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        minWidth: 0
    },

    collapsedCover: {
        width: 44,
        height: 44,
        borderRadius: 5
    },

    collapsedCoverPlaceholder: {
        width: 44,
        height: 44,
        borderRadius: 5,
        backgroundColor: '#292929',
        alignItems: 'center',
        justifyContent: 'center'
    },

    collapsedMusicIcon: {
        color: '#777777',
        fontSize: 24
    },

    collapsedTextContainer: {
        flex: 1,
        marginLeft: 9,
        minWidth: 0
    },

    collapsedTitle: {
        color: '#ffffff',
        fontSize: 12,
        fontWeight: 'bold'
    },

    collapsedArtist: {
        color: '#999999',
        fontSize: 11,
        marginTop: 4
    },

    collapsedControls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9
    },

    collapsedControlButton: {
        padding: 3
    },

    collapsedControl: {
        color: '#ffffff',
        fontSize: 17
    },

    collapsedPlayButton: {
        width: 34,
        height: 34,
        backgroundColor: '#ffffff',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center'
    },

    collapsedPlayButtonText: {
        color: '#181818',
        fontSize: 17
    },

    collapsedTimeContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 38
    },

    collapsedTime: {
        color: '#aaaaaa',
        fontSize: 10
    },

    expandButton: {
        paddingHorizontal: 8,
        paddingTop: 3
    },

    expandButtonText: {
        color: '#aaaaaa',
        fontSize: 19
    },

    // Uitgeklapte mediaspeler

    player: {
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#444444',
        paddingTop: 8,
        paddingBottom: 12
    },

    playerExpandedHeader: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12
    },

    playerExpandedLabel: {
        color: '#888888',
        fontSize: 10,
        fontWeight: 'bold',
        letterSpacing: 1
    },

    collapseButton: {
        paddingHorizontal: 10,
        paddingVertical: 2
    },

    collapseButtonText: {
        color: '#aaaaaa',
        fontSize: 24
    },

    coverLarge: {
        width: 190,
        height: 190,
        borderRadius: 10,
        marginBottom: 18
    },

    coverLargePlaceholder: {
        width: 190,
        height: 190,
        borderRadius: 10,
        backgroundColor: '#292929',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 18
    },

    largeMusicIcon: {
        color: '#777777',
        fontSize: 65
    },

    nowPlaying: {
        color: '#ffffff',
        fontSize: 17,
        fontWeight: 'bold',
        width: '100%',
        textAlign: 'center'
    },

    slider: {
        width: '100%',
        height: 30,
        marginTop: 8
    },

    timeContainer: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between'
    },

    time: {
        color: '#999999',
        fontSize: 11
    },

    controls: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 30,
        marginTop: 8
    },

    control: {
        color: '#ffffff',
        fontSize: 24
    },

    playButton: {
        width: 50,
        height: 50,
        backgroundColor: '#ffffff',
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center'
    },

    playButtonText: {
        color: '#181818',
        fontSize: 23
    },

    modalBackground: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.75)',
        justifyContent: 'center',
        padding: 18
    },

    modal: {
        backgroundColor: '#202020',
        borderRadius: 14,
        padding: 18,
        maxHeight: '85%'
    },

    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },

    modalTitle: {
        color: '#ffffff',
        fontSize: 21,
        fontWeight: 'bold'
    },

    closeButton: {
        color: '#aaaaaa',
        fontSize: 22,
        padding: 5
    },

    modalDescription: {
        color: '#aaaaaa',
        fontSize: 13,
        marginTop: 10,
        marginBottom: 15
    },

    totalContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#303030',
        padding: 13,
        borderRadius: 8,
        marginBottom: 12
    },

    totalLabel: {
        color: '#aaaaaa',
        fontSize: 11
    },

    totalValue: {
        color: '#ffffff',
        fontSize: 16,
        fontWeight: 'bold',
        marginTop: 4
    },

    syncList: {
        flexGrow: 0,
        maxHeight: 350
    },

    syncSong: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#383838'
    },

    syncSongInfo: {
        flex: 1,
        marginRight: 10
    },

    syncSongTitle: {
        color: '#ffffff',
        fontWeight: 'bold'
    },

    syncSongArtist: {
        color: '#999999',
        fontSize: 12,
        marginTop: 4
    },

    syncSongRight: {
        alignItems: 'flex-end'
    },

    syncSongSize: {
        color: '#cccccc',
        fontSize: 12
    },

    syncSongStatus: {
        color: '#aaaaaa',
        fontSize: 11,
        marginTop: 4
    },

    downloadedText: {
        color: '#75d695'
    },

    confirmButton: {
        backgroundColor: '#ffffff',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 15
    },

    confirmButtonDisabled: {
        opacity: 0.4
    },

    confirmButtonText: {
        color: '#181818',
        fontWeight: 'bold'
    },

    progressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 15
    },

    progressText: {
        color: '#cccccc',
        flex: 1,
        fontSize: 12
    },

    offlineMessage: {
        color: '#999999',
        textAlign: 'center',
        fontSize: 11,
        marginTop: 10
    }
});
