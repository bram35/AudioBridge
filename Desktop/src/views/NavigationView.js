const pageTitles = {
    home: ['Home', 'Je muziek, allemaal op één plek.'],
    albums: ['Albums', 'Je volledige albumcollectie.'],
    playlists: ['Playlists', 'Je eigen samengestelde muziek.'],
    library: ['Bibliotheek', 'Alle nummers in je bibliotheek.'],
    settings: ['Instellingen', 'Beheer je verbinding en muziekbibliotheek.'],
    'album-detail': ['Album', 'Bekijk de nummers van dit album.'],
    'playlist-detail': ['Playlist', 'Bekijk en beheer je playlist.']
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