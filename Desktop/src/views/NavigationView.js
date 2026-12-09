
const pageTitles = {
    home: ['Home', 'Your music, all in one place.'],
    albums: ['Albums', 'Your complete album collection.'],
    playlists: ['Playlists', 'Your personal music collections.'],
    library: ['Library', 'All tracks in your library.'],
    settings: ['Settings', 'Manage your connection and music library.'],
    'album-detail': ['Album', 'View the tracks in this album.'],
    'playlist-detail': ['Playlist', 'View and manage your playlist.']
};

export default class NavigationView {
    initialize() {
        document.querySelectorAll('.nav-button').forEach(button => {
            button.addEventListener('click', () => {
                this.showPage(button.dataset.page);
            });
        });

        document.querySelectorAll('[data-goto]').forEach(button => {
            button.addEventListener('click', () => {
                this.showPage(button.dataset.goto);
            });
        });
    }

    showPage(page) {
        document.querySelectorAll('.page').forEach(element => {
            element.classList.remove('active');
        });

        document.querySelectorAll('.nav-button').forEach(element => {
            element.classList.toggle(
                'active',
                element.dataset.page === page
            );
        });

        const pageElement = document.getElementById(`page-${page}`);

        if (pageElement) {
            pageElement.classList.add('active');
        }

        const title = pageTitles[page];

        if (title) {
            document.getElementById('page-title').textContent = title[0];
            document.getElementById('page-description').textContent = title[1];
        }
    }
}
