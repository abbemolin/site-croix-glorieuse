# Site de la paroisse La Croix glorieuse

Site statique de croix-glorieuse.org (publication : GitHub Pages).

- `contenu/` : le contenu (pages, articles, menu, réglages) en JSON — c'est ce que modifie l'éditeur de la tuile « Site » de l'appli du secrétariat.
- `images/`, `statique/` : images, polices, logo.
- `gabarit/` : rendu HTML (`rendu.mjs`, partagé avec l'aperçu de l'éditeur), style et scripts.
  `lecteur.js` : lecteur des sons (bloc « Audio ») qui reste en bas de l'écran et continue quand on change de page.
- `contenu/sons.json` : séries et épisodes (podcasts, contes) ; les fichiers MP3 sont dans le dépôt `abbemolin/sons-croix-glorieuse`.
- `outils/construire.mjs` : construit le site dans `_site/` (`node outils/construire.mjs`).

Chaque envoi sur `main` reconstruit et publie le site automatiquement. L'historique Git sert d'historique des versions.
